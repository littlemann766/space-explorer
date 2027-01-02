/* Optional report transport: no background upload, exact HTTPS destination,
   private opt-outs, idempotent retry headers and only valid acknowledgements. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const raw=fs.readFileSync(path.join(__dirname,'../chunks/p186_bug_report.js'),'utf8');
const src=JSON.parse(raw.match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);
const url='https://space-explorer-report-server-production.up.railway.app/api/v1/reports',key='3eb80a30-bda7-42a8-ad37-bb8f45d10b78',receipt='SE-56da57b1-57a3-4925-821d-aa6c9381a46b';
const calls=[];let response;
const c=vm.createContext({console,performance,URL,TextEncoder,Uint8Array,ErrorEvent:class{},setInterval(){},addEventListener(){},fetch:async(...a)=>{calls.push(a);return response;}});
c.window=c;vm.runInContext(src,c);
(async()=>{
  const P=c.P186,body=JSON.stringify({schema:'space-explorer-bug-v1',description:'Fixture only',screenshot:null,diagnostics:null});
  assert.equal(P.reportEndpoint,'https://space-explorer-report-server-production.up.railway.app/api/v1/reports');assert.equal(calls.length,0);
  for(const bad of ['','http://reports.example.test/api/v1/reports','https://name:pass@reports.example.test/api/v1/reports',url+'?redirect=evil','https://reports.example.test/admin/reports'])await assert.rejects(P.submitToServer(bad,body,key),/not configured/);
  await assert.rejects(P.submitToServer(url,body,'not-uuid'),/request ID/);
  await assert.rejects(P.submitToServer(url,'x'.repeat(2*1024*1024+1),key),/too large/);
  assert.equal(calls.length,0);
  response={ok:true,status:201,json:async()=>({id:receipt,status:'open'})};
  const r=await P.submitToServer(url,body,key);assert.equal(r.id,receipt);
  assert.equal(calls[0][0],url);assert.equal(calls[0][1].body,body);assert.equal(calls[0][1].headers['Idempotency-Key'],key);assert.equal(calls[0][1].credentials,'omit');assert.equal(calls[0][1].redirect,'error');assert.equal(calls[0][1].referrerPolicy,'no-referrer');
  response={ok:true,status:200,json:async()=>({id:receipt,status:'investigating'})};assert.equal((await P.submitToServer(url,body,key)).status,'investigating');assert.equal(calls[1][1].headers['Idempotency-Key'],key);
  response={ok:false,status:429};await assert.rejects(P.submitToServer(url,body,key),/rate limited/);
  response={ok:false,status:507};await assert.rejects(P.submitToServer(url,body,key),/storage is full/);
  response={ok:true,status:200,json:async()=>({id:'fake',status:'open'})};await assert.rejects(P.submitToServer(url,body,key),/valid report receipt/);
  assert(src.includes('if(item.sentBody!==body)'));assert(src.includes('send.hidden=!endpoint(REPORT_ENDPOINT)'));
  console.log('PASS explicit HTTPS report transport, private credential omission, retry id and verified receipt');
})().catch(e=>{console.error(e);process.exitCode=1;});
