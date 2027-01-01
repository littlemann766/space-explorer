import { createServer } from 'node:http';
import { randomUUID, createHash, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const MiB=1024*1024, MAX_BODY=2*MiB, MAX_SHOT=1.65*MiB, MAX_DIAG=96*1024;
const CATEGORIES=new Set(['Roads and intersections','Buildings','Terrain and elevation','Trees and vegetation','Traffic and NPCs','Lighting and shadows','Vehicle physics','Frozen 3D view or idle resume','Construction and jobs','Performance and stuttering','Audio','Multiplayer','Missing real-world objects','Other']);
const SEVERITIES=new Set(['minor','moderate','major','critical']);
const STATUSES=new Set(['open','investigating','fixed','ready_for_retesting','closed']);
const DIAGNOSTIC_KEYS=new Set(['mode','vehicle','position','elevation','settings','frameTimes','buildings','roadScenery','vectorStreaming','reconstruction','materialDelivery','retail','npcFreight','retailEconomy','traffic','railway','railRoadTransfer','railwayDestination','railwayDeparture','railwayYardService','railwayYardMovement','railwayYards','railwayContinuity','viewRecovery','viewState','render','gpuObjects','jsMemoryBytes','chunkLoad','failedChunks','runtimeErrors','screen']);
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const sha=x=>createHash('sha256').update(x).digest();
class HttpError extends Error{constructor(status,message){super(message);this.status=status;}}
function check(ok,status,message){if(!ok)throw new HttpError(status,message);}
function envInt(v,fallback,min,max){if(v===undefined||v==='')return fallback;const n=Number(v);if(!Number.isSafeInteger(n)||n<min||n>max)throw new Error('Invalid numeric server configuration');return n;}
function queryInt(v,fallback,min,max){try{return envInt(v??undefined,fallback,min,max);}catch{throw new HttpError(400,'Invalid pagination.');}}
function validateTree(value,depth=0,state={nodes:0}){
  if(++state.nodes>5000||depth>6)return false;
  if(value===null||typeof value==='boolean')return true;
  if(typeof value==='number')return Number.isFinite(value);
  if(typeof value==='string')return value.length<=200;
  if(Array.isArray(value))return value.length<=100&&value.every(v=>validateTree(v,depth+1,state));
  return object(value)&&Object.keys(value).length<=100&&Object.entries(value).every(([k,v])=>/^[A-Za-z0-9_]{1,80}$/.test(k)&&!['constructor','prototype','__proto__'].includes(k)&&validateTree(v,depth+1,state));
}
function validateReport(b){
  check(object(b),400,'Expected a JSON object.');
  const keys=['schema','createdAt','build','category','severity','description','screenshot','diagnostics'];
  check(Object.keys(b).length===keys.length&&keys.every(k=>Object.hasOwn(b,k)),400,'Unexpected or missing report fields.');
  check(b.schema==='space-explorer-bug-v1',400,'Unsupported report schema.');
  check(typeof b.createdAt==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(b.createdAt)&&Number.isFinite(Date.parse(b.createdAt)),400,'Invalid report timestamp.');
  check(typeof b.build==='string'&&/^[A-Za-z0-9._ -]{1,120}$/.test(b.build),400,'Invalid game build.');
  check(CATEGORIES.has(b.category)&&SEVERITIES.has(b.severity),400,'Invalid category or severity.');
  check(typeof b.description==='string'&&b.description.length<=3000,400,'Description is too long or invalid.');
  if(b.screenshot!==null){
    check(typeof b.screenshot==='string'&&b.screenshot.length<=MAX_SHOT&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(b.screenshot),400,'Screenshot must be a bounded JPEG data URL.');
    const base64=b.screenshot.slice(23),buf=Buffer.from(base64,'base64');
    check(buf.length>=4&&buf[0]===255&&buf[1]===216&&buf[buf.length-2]===255&&buf[buf.length-1]===217&&buf.toString('base64')===base64,400,'Invalid JPEG bytes.');
  }
  if(b.diagnostics!==null){
    check(object(b.diagnostics)&&Object.keys(b.diagnostics).every(k=>DIAGNOSTIC_KEYS.has(k))&&validateTree(b.diagnostics)&&Buffer.byteLength(JSON.stringify(b.diagnostics))<=MAX_DIAG,400,'Invalid or oversized diagnostics.');
  }
  return Object.fromEntries(keys.map(k=>[k,b[k]]));
}
async function readJson(req,max){
  check(/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers['content-type']||''),415,'Use application/json.');
  check(!req.headers['content-encoding']||req.headers['content-encoding']==='identity',415,'Compression is not accepted.');
  const length=req.headers['content-length'];
  check(length===undefined||(/^\d+$/.test(length)&&Number(length)<=max),413,'Report is too large.');
  const chunks=[];let bytes=0;
  // Rather than keeping an unbounded request or destroying the socket before
  // a useful 413 response, reject excessive input while draining it.
  const raw=await new Promise((ok,fail)=>{
    let done=false;
    const reject=err=>{if(!done){done=true;fail(err);}};
    req.on('data',chunk=>{
      if(done)return;
      bytes+=chunk.length;
      if(bytes>max){chunks.length=0;reject(new HttpError(413,'Report is too large.'));return;}
      chunks.push(chunk);
    });
    req.on('end',()=>{if(!done){done=true;ok(Buffer.concat(chunks,bytes));}});
    req.on('error',()=>reject(new HttpError(400,'Interrupted request.')));
    req.on('aborted',()=>reject(new HttpError(400,'Interrupted request.')));
  });
  let body;try{body=JSON.parse(raw.toString('utf8'));}catch{throw new HttpError(400,'Invalid JSON.');}
  return {raw,body};
}
function respond(res,status,body,headers={}){
  if(res.destroyed||res.writableEnded)return;
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'",...headers});
  res.end(body===null?undefined:JSON.stringify(body));
}
export function createReportServer(config={}){
  const env=config.env||process.env;
  const token=env.REPORT_ADMIN_TOKEN||'';
  if(token.length<32||token.length>512||!/^[!-~]+$/.test(token))throw new Error('Set REPORT_ADMIN_TOKEN to a strong, private token of at least 32 characters.');
  const tokenHash=sha(token);
  // REPORT_ALLOWED_ORIGIN may list several exact HTTPS origins separated by commas
  // (for example the live game plus a temporary preview). Wildcards are rejected.
  const origins=(env.REPORT_ALLOWED_ORIGIN||'https://littlemann766.github.io').split(',').map(s=>s.trim()).filter(Boolean);
  if(!origins.length)throw new Error('REPORT_ALLOWED_ORIGIN must list at least one exact HTTPS origin.');
  for(const origin of origins){
    if(origin.includes('*')||new URL(origin).origin!==origin||!origin.startsWith('https://'))throw new Error('REPORT_ALLOWED_ORIGIN must be exact HTTPS origins (no path, trailing slash or wildcard).');
  }
  const origin=origins[0];
  const dataDir=resolve(env.REPORT_DATA_DIR||'./data');
  // On Railway, fail closed if the expected persistent volume is absent,
  // instead of silently storing reports on its ephemeral filesystem.
  if((env.RAILWAY_ENVIRONMENT||env.RAILWAY_PROJECT_ID)&&(!env.RAILWAY_VOLUME_MOUNT_PATH||resolve(env.RAILWAY_VOLUME_MOUNT_PATH)!==dataDir))throw new Error('Attach a persistent volume at REPORT_DATA_DIR before starting the Railway service.');
  mkdirSync(dataDir,{recursive:true,mode:0o700});
  const db=new DatabaseSync(join(dataDir,'reports.sqlite'));
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS reports(
      id TEXT PRIMARY KEY, request_key TEXT UNIQUE NOT NULL, content_hash TEXT NOT NULL,
      received_at TEXT NOT NULL, updated_at TEXT NOT NULL, status TEXT NOT NULL,
      category TEXT NOT NULL, severity TEXT NOT NULL, build TEXT NOT NULL,
      report_json TEXT NOT NULL, bytes INTEGER NOT NULL
    ); CREATE INDEX IF NOT EXISTS report_order ON reports(received_at DESC,id DESC);
    CREATE INDEX IF NOT EXISTS report_status_order ON reports(status,received_at DESC,id DESC);`);
  const maxReports=envInt(env.REPORT_MAX_COUNT,2000,1,100000),maxBytes=envInt(env.REPORT_MAX_BYTES,512*MiB,1,10*1024*MiB);
  const requestLimit=envInt(env.REPORT_REQUESTS_PER_10_MIN,120,1,10000);
  const q={
    duplicate:db.prepare('SELECT id,status,content_hash FROM reports WHERE request_key=?'),
    stats:db.prepare('SELECT COUNT(*) AS count,COALESCE(SUM(bytes),0) AS bytes FROM reports'),
    insert:db.prepare('INSERT INTO reports VALUES(?,?,?,?,?,?,?,?,?,?,?)'),
    list:db.prepare('SELECT id,received_at AS receivedAt,updated_at AS updatedAt,status,category,severity,build,bytes FROM reports WHERE (? IS NULL OR status=?) ORDER BY received_at DESC,id DESC LIMIT ? OFFSET ?'),
    get:db.prepare('SELECT id,received_at AS receivedAt,updated_at AS updatedAt,status,report_json FROM reports WHERE id=?'),
    update:db.prepare('UPDATE reports SET status=?,updated_at=? WHERE id=?')
  };
  let rateStart=Date.now(),attempts=0,active=0;
  const authenticate=req=>{
    const header=req.headers.authorization||'';
    return typeof header==='string'&&header.startsWith('Bearer ')&&timingSafeEqual(sha(header.slice(7)),tokenHash);
  };
  const cors={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Idempotency-Key','Access-Control-Max-Age':'600','Vary':'Origin'};
  const server=createServer({requestTimeout:15000,headersTimeout:10000,maxHeaderSize:8192,keepAliveTimeout:5000},async(req,res)=>{
    const headers=origins.includes(req.headers.origin)?{...cors,'Access-Control-Allow-Origin':req.headers.origin}:{};
    let counted=false;
    try{
      const u=new URL(req.url,'http://localhost'),method=req.method,path=u.pathname;
      if(path==='/healthz'&&method==='GET'){db.prepare('SELECT 1').get();return respond(res,200,{ok:true});}
      if(path==='/api/v1/reports'&&(method==='OPTIONS'||method==='POST')){
        check(origins.includes(req.headers.origin),403,'Game origin is not allowed.');
        if(method==='OPTIONS')return respond(res,204,null,headers);
        const now=Date.now();if(now-rateStart>=600000){rateStart=now;attempts=0;}
        if(++attempts>requestLimit)return respond(res,429,{error:'Reporting is temporarily rate limited. Try again later or download the report.'},{...headers,'Retry-After':String(Math.max(1,Math.ceil((600000-(now-rateStart))/1000)))});
        check(active<8,503,'Report server is busy. Try again shortly.');
        active++;counted=true;
        const key=req.headers['idempotency-key'];
        check(typeof key==='string'&&UUID.test(key),400,'Missing or invalid report request ID.');
        const {raw,body}=await readJson(req,MAX_BODY),report=validateReport(body),hash=sha(raw).toString('hex'),json=JSON.stringify(report),bytes=Buffer.byteLength(json);
        db.exec('BEGIN IMMEDIATE');let receipt,duplicate=false;
        try{
          const prior=q.duplicate.get(key);
          if(prior){
            check(prior.content_hash===hash,409,'This request ID belongs to a different report.');
            receipt={id:prior.id,status:prior.status};duplicate=true;
          }else{
            const size=q.stats.get();
            check(size.count<maxReports&&size.bytes+bytes<=maxBytes,507,'Report storage is full; download the report and contact the game team.');
            const id='SE-'+randomUUID(),stamp=new Date().toISOString();
            q.insert.run(id,key,hash,stamp,stamp,'open',report.category,report.severity,report.build,json,bytes);
            receipt={id,status:'open'};
          }
          db.exec('COMMIT');
        }catch(err){db.exec('ROLLBACK');throw err;}
        return respond(res,duplicate?200:201,receipt,headers);
      }
      if(path==='/api/v1/admin/reports'||path.startsWith('/api/v1/admin/reports/')){
        check(authenticate(req),401,'Unauthorized.');
        if(path==='/api/v1/admin/reports'&&method==='GET'){
          const status=u.searchParams.get('status'),limit=queryInt(u.searchParams.get('limit'),50,1,100),offset=queryInt(u.searchParams.get('offset'),0,0,100000);
          check(status===null||STATUSES.has(status),400,'Invalid status.');
          return respond(res,200,{reports:q.list.all(status,status,limit,offset)});
        }
        const id=path.slice('/api/v1/admin/reports/'.length);
        check(id.startsWith('SE-')&&UUID.test(id.slice(3)),404,'Report not found.');
        if(method==='GET'){
          const r=q.get.get(id);check(r,404,'Report not found.');
          const {report_json,...metadata}=r;return respond(res,200,{...metadata,report:JSON.parse(report_json)});
        }
        if(method==='PATCH'){
          const {body}=await readJson(req,2048);
          check(object(body)&&Object.keys(body).length===1&&STATUSES.has(body.status),400,'Specify a valid report status.');
          const updatedAt=new Date().toISOString(),result=q.update.run(body.status,updatedAt,id);
          check(result.changes===1,404,'Report not found.');
          return respond(res,200,{id,status:body.status,updatedAt});
        }
      }
      return respond(res,404,{error:'Not found.'},headers);
    }catch(e){
      const status=e instanceof HttpError?e.status:500;
      // Never log report contents, screenshots, IDs, coordinates or tokens.
      if(status===500)console.error('Report service internal error:',e.code||e.name||'Error');
      respond(res,status,{error:status===500?'Report service error. Your report was not confirmed.':e.message},headers);
    }finally{if(counted)active--;if(!req.complete&&!req.destroyed)req.resume();}
  });
  server.maxConnections=100;
  server.on('close',()=>db.close());
  return server;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const port=envInt(process.env.PORT,8080,1,65535),server=createReportServer();
  server.listen(port,'0.0.0.0',()=>console.log('Space Explorer report service ready'));
  for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>{server.close(()=>process.exit(0));setTimeout(()=>process.exit(1),10000).unref();});
}
