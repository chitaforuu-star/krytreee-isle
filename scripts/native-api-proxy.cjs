/* eslint-disable @typescript-eslint/no-require-imports -- Loopback-only test API-key boundary and /rest/v1 mapping. */
const http=require('node:http'),{nativeConfig}=require('./native-test-config.cjs');
const c=nativeConfig();
http.createServer((req,res)=>{
 if(!['127.0.0.1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)||!req.url.startsWith('/rest/v1/')||![c.serviceKey,c.anonKey,c.authenticatedKey].includes(req.headers.apikey)){res.writeHead(401,{'Content-Type':'application/json'});res.end('{"code":"TEST_API_ACCESS_DENIED"}');return;}
 const upstream=http.request({hostname:'127.0.0.1',port:c.postgrestPort,path:req.url.slice('/rest/v1'.length),method:req.method,headers:{...req.headers,host:'127.0.0.1:'+c.postgrestPort}},r=>{res.writeHead(r.statusCode,r.headers);r.pipe(res);});upstream.on('error',()=>{if(!res.headersSent)res.writeHead(503);res.end();});req.pipe(upstream);
}).listen(c.apiPort,'127.0.0.1',()=>console.log('Native test API proxy bound to loopback only.'));
