const crypto = require('node:crypto');
function same(a,b) { const x=Buffer.from(a || ''), y=Buffer.from(b || ''); return x.length===y.length && crypto.timingSafeEqual(x,y); }
module.exports = {
 uiPort: Number(process.env.PORT || 1880), uiHost: '0.0.0.0',
 httpAdminRoot: false, httpNodeRoot: '/', flowFile:'flows.json',
 httpNodeMiddleware: function(req,res,next) {
  if (req.method === 'GET' && req.path === '/health') return next();
  if (req.method === 'POST' && req.path === '/meter') {
   const key=process.env.DEVICE_KEY;
   if (!key || key.length<16) return res.status(503).json({error:'device key not configured'});
   if (!same(req.get('X-Device-Key'),key)) return res.status(401).json({error:'unauthorized'});
   return next();
  }
  const pw=process.env.DASHBOARD_PASSWORD;
  if (!pw || pw.length<12) return res.status(503).send('Dashboard password not configured');
  const expected='Basic '+Buffer.from('hydrominds:'+pw).toString('base64');
  if (!same(req.get('Authorization'),expected)) {res.set('WWW-Authenticate','Basic realm="HydroMinds"'); return res.status(401).send('Login required');}
  return next();
 }
};
