'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const html = fs.readFileSync(path.join(__dirname,'dashboard.html'),'utf8');
const fields = ['voltage','current','power','energy','frequency','pf'];
const history = [];
const port = Number(process.env.PORT || 3000);
const deviceKey = process.env.DEVICE_KEY || '';
const dashboardPassword = process.env.DASHBOARD_PASSWORD || '';
function same(a,b) { const x=Buffer.from(a||''),y=Buffer.from(b||''); return x.length===y.length && crypto.timingSafeEqual(x,y); }
function send(res,status,value,type='application/json; charset=utf-8',headers={}) {
 res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers});
 res.end(type.startsWith('application/json') ? JSON.stringify(value) : value);
}
const json=(res,status,value)=>send(res,status,value);
function dashboardAuth(req,res) {
 if(dashboardPassword.length<12){json(res,503,{error:'Dashboard password not configured'});return false;}
 const expected='Basic '+Buffer.from('hydrominds:'+dashboardPassword).toString('base64');
 if(!same(req.headers.authorization,expected)){send(res,401,'Login required','text/plain; charset=utf-8',{'WWW-Authenticate':'Basic realm="HydroMinds"'});return false;}
 return true;
}
const landing='<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>HydroMinds</title><style>body{font:18px system-ui;background:#eff5f7;color:#163447;margin:0;display:grid;place-items:center;min-height:100vh}main{background:white;border:1px solid #d7e3e9;border-radius:16px;padding:32px;max-width:85vw}a{display:inline-block;background:#087f8c;color:white;padding:12px 18px;border-radius:8px;text-decoration:none}</style><main><small>HYDROMINDS / ELECTRICAL MONITORING</small><h1>Energy Meter</h1><p>Server aktif. Masuk untuk melihat data perangkat.</p><a href="/dashboard">Buka dashboard</a></main></html>';
const server=http.createServer(async(req,res)=>{
 try {
  const route = new URL(req.url,'http://localhost').pathname;
  if(req.method==='GET' && route==='/health') return json(res,200,{ok:true});
  if((req.method==='GET'||req.method==='HEAD') && route==='/') return send(res,200,req.method==='HEAD'?'':landing,'text/html; charset=utf-8');
  if(req.method==='GET' && route==='/dashboard') {if(!dashboardAuth(req,res))return;return send(res,200,html,'text/html; charset=utf-8');}
  if(req.method==='GET' && route==='/api/latest') {if(!dashboardAuth(req,res))return;const latest=history.at(-1)||null;return json(res,200,{latest,online:!!latest&&Date.now()-latest.receivedAt<20000,history});}
  if(req.method==='POST' && route==='/meter') {
   if(deviceKey.length<16)return json(res,503,{error:'device key not configured'});
   if(!same(req.headers['x-device-key'],deviceKey))return json(res,401,{error:'unauthorized'});
   if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))return json(res,415,{error:'application/json required'});
   let bytes=0;const chunks=[];
   for await(const chunk of req){bytes+=chunk.length;if(bytes>8192){json(res,413,{error:'request too large'});return;}chunks.push(chunk);}
   let p;try{p=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{return json(res,400,{error:'invalid JSON'});}
   if(!p||p.device_id!=='HM-001'||!fields.every(k=>typeof p[k]==='number'&&Number.isFinite(p[k])&&p[k]>=0)||p.pf>1||p.voltage<=0||p.frequency<=0)return json(res,400,{error:'invalid measurement'});
   const sample={device_id:p.device_id,receivedAt:Date.now()};for(const k of fields)sample[k]=p[k];history.push(sample);if(history.length>120)history.shift();return json(res,200,{ok:true});
  }
  return json(res,404,{error:'not found'});
 }catch(e){console.error(e.message);if(!res.headersSent)json(res,500,{error:'server error'});else res.end();}
});
server.listen(port,'0.0.0.0',()=>console.log('HydroMinds Lite listening on 0.0.0.0:'+port));
