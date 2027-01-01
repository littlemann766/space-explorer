import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { createReportServer } from './server.mjs';

const origin='https://littlemann766.github.io', token='synthetic-test-token-do-not-use-in-production-123456789', admin={Authorization:'Bearer '+token};
const report={schema:'space-explorer-bug-v1',createdAt:'2027-01-01T12:00:00.000Z',build:'20270101-earth-overhaul-78-staffed-reconstruction',category:'Performance and stuttering',severity:'major',description:'Synthetic fixture: stutter near a building',screenshot:null,diagnostics:{mode:'Earth',frameTimes:{fps:25,p95Ms:85},position:{lat:0,lon:0}}};
async function start(env){
  const s=createReportServer({env});await new Promise((resolve,reject)=>{s.once('error',reject);s.listen(0,'127.0.0.1',resolve);});
  const url='http://127.0.0.1:'+s.address().port;
  return {s,url,close:()=>new Promise(resolve=>{s.close(resolve);s.closeAllConnections();})};
}
function submit(url,body=report,key=randomUUID(),from=origin){
  return fetch(url+'/api/v1/reports',{method:'POST',headers:{Origin:from,'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify(body)});
}
test('private report intake, durable receipt, idempotency, status and restart',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'se-report-'));
  let app;
  try{
    const env={REPORT_ADMIN_TOKEN:token,REPORT_DATA_DIR:dir,REPORT_ALLOWED_ORIGIN:origin,REPORT_MAX_COUNT:'2'};
    assert.throws(()=>createReportServer({env:{...env,REPORT_ADMIN_TOKEN:''}}),/REPORT_ADMIN_TOKEN/);
    assert.throws(()=>createReportServer({env:{...env,RAILWAY_ENVIRONMENT:'production'}}),/persistent volume/);
    app=await start(env);
    const url=app.url,post=url+'/api/v1/reports',list=url+'/api/v1/admin/reports';
    assert.equal((await fetch(url+'/healthz')).status,200);
    let r=await fetch(post,{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type,idempotency-key'}});
    assert.equal(r.status,204);assert.equal(r.headers.get('access-control-allow-origin'),origin);
    assert.equal((await submit(url,report,randomUUID(),'https://evil.example')).status,403);
    assert.equal((await submit(url,{...report,diagnostics:{secret:'not allowed'}})).status,400);
    assert.equal((await submit(url,{...report,screenshot:'data:image/svg+xml;base64,AAAA'})).status,400);
    assert.equal((await submit(url,{...report,screenshot:'data:image/jpeg;base64,AAAA'})).status,400);
    assert.equal((await submit(url,{...report,description:'x'.repeat(2*1024*1024)})).status,413);
    const key=randomUUID();r=await submit(url,report,key);
    assert.equal(r.status,201);const first=await r.json();assert.match(first.id,/^SE-[0-9a-f-]{36}$/);
    assert.equal(first.status,'open');assert.equal(r.headers.get('cache-control'),'no-store');
    r=await submit(url,report,key);assert.equal(r.status,200);assert.equal((await r.json()).id,first.id);
    assert.equal((await submit(url,{...report,description:'changed'},key)).status,409);
    assert.equal((await fetch(list)).status,401);
    assert.equal((await fetch(list+'/'+first.id)).status,401);
    assert.equal((await fetch(post+'/'+first.id)).status,404);
    r=await fetch(list,{headers:admin});const rows=(await r.json()).reports;assert.equal(rows.length,1);assert(!('report' in rows[0]));assert(!('diagnostics' in rows[0]));
    assert.equal((await fetch(list+'?limit=0',{headers:admin})).status,400);
    r=await fetch(list+'/'+first.id,{headers:admin});assert.deepEqual((await r.json()).report,report);
    r=await fetch(list+'/'+first.id,{method:'PATCH',headers:{...admin,'Content-Type':'application/json'},body:JSON.stringify({status:'investigating'})});
    assert.equal(r.status,200);assert.equal((await r.json()).status,'investigating');
    r=await fetch(list+'?status=investigating',{headers:admin});assert.equal((await r.json()).reports.length,1);
    const withoutExtras={...report,description:'No attachments',diagnostics:null,screenshot:null};
    r=await submit(url,withoutExtras);assert.equal(r.status,201);const second=await r.json();
    assert.equal((await submit(url)).status,507);
    await app.close();app=await start(env);
    r=await fetch(app.url+'/api/v1/admin/reports/'+first.id,{headers:admin});assert.equal((await r.json()).status,'investigating');
    r=await fetch(app.url+'/api/v1/admin/reports/'+second.id,{headers:admin});assert.deepEqual((await r.json()).report,withoutExtras);
    r=await submit(app.url,report,key);assert.equal(r.status,200);assert.equal((await r.json()).id,first.id);
  }finally{if(app)await app.close();rmSync(dir,{recursive:true,force:true});}
});
test('bounded intake rate limit',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'se-limit-'));let app;
  try{app=await start({REPORT_ADMIN_TOKEN:token,REPORT_DATA_DIR:dir,REPORT_REQUESTS_PER_10_MIN:'1'});assert.equal((await submit(app.url)).status,201);const r=await submit(app.url);assert.equal(r.status,429);assert(Number(r.headers.get('retry-after'))>0);}
  finally{if(app)await app.close();rmSync(dir,{recursive:true,force:true});}
});
