/* Run only after the service is deployed. Creates one clearly marked synthetic test report.
   If REPORT_ADMIN_TOKEN is provided via the bot's secret store, also checks private read and closes it. */
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
const base=new URL(process.env.REPORT_SERVER_URL||'');
if(base.protocol!=='https:'||base.username||base.password||base.search||base.hash||base.pathname!=='/')throw new Error('Set REPORT_SERVER_URL to the HTTPS service origin without a path.');
const url=base.origin,origin=process.env.REPORT_ALLOWED_ORIGIN||'https://littlemann766.github.io',key=randomUUID();
const data={schema:'space-explorer-bug-v1',createdAt:new Date().toISOString(),build:'railway-smoke-test',category:'Other',severity:'minor',description:'SYNTHETIC DEPLOYMENT TEST — not a player bug',screenshot:null,diagnostics:null};
const headers={Origin:origin,'Content-Type':'application/json','Idempotency-Key':key};
const req=(path,init={})=>fetch(url+path,{redirect:'error',signal:AbortSignal.timeout(15000),...init});
assert.equal((await req('/healthz')).status,200);
const preflight=await req('/api/v1/reports',{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type,idempotency-key'}});
assert.equal(preflight.status,204);assert.equal(preflight.headers.get('access-control-allow-origin'),origin);
const post=()=>req('/api/v1/reports',{method:'POST',headers,body:JSON.stringify(data)});
const r=await post();assert.equal(r.status,201);const receipt=await r.json();assert.match(receipt.id,/^SE-[0-9a-f-]{36}$/);
const retry=await post();assert.equal(retry.status,200);assert.equal((await retry.json()).id,receipt.id);
assert.equal((await req('/api/v1/admin/reports/'+receipt.id)).status,401);
if(process.env.REPORT_ADMIN_TOKEN){
  const auth={Authorization:'Bearer '+process.env.REPORT_ADMIN_TOKEN};
  const get=await req('/api/v1/admin/reports/'+receipt.id,{headers:auth});assert.equal(get.status,200);assert.deepEqual((await get.json()).report,data);
  const close=await req('/api/v1/admin/reports/'+receipt.id,{method:'PATCH',headers:{...auth,'Content-Type':'application/json'},body:JSON.stringify({status:'closed'})});assert.equal(close.status,200);
}
console.log('Deployment smoke test passed. Public report endpoint: '+url+'/api/v1/reports');
