/* eslint-disable @typescript-eslint/no-require-imports -- Only starts approved loopback services from the dedicated D drive directory. */
const fs=require('node:fs'),net=require('node:net'),path=require('node:path'),{spawn,spawnSync}=require('node:child_process'),{root,nativeConfig}=require('./native-test-config.cjs');
const listening=port=>new Promise(resolve=>{const socket=net.connect({host:'127.0.0.1',port});socket.on('connect',()=>{socket.end();resolve(true);});socket.on('error',()=>resolve(false));});
function background(exe,args,name,env=process.env){const out=fs.openSync(root+'/logs/'+name+'.log','a');const child=spawn(exe,args,{cwd:process.cwd(),env,detached:true,windowsHide:true,stdio:['ignore',out,out]});child.unref();fs.closeSync(out);}
(async()=>{
 const c=nativeConfig();
 if(!await listening(c.port)){const r=spawnSync(root+'/tools/bin/pg_ctl.exe',['-D',root+'/cluster','-l',root+'/logs/postgres.log','-w','start'],{windowsHide:true,stdio:'ignore'});if(r.status!==0)throw Error();}
 if(!await listening(c.postgrestPort))background(root+'/tools/postgrest/postgrest.exe',[root+'/private/postgrest.conf'],'postgrest',{...process.env,PATH:root+'/tools/bin;'+process.env.PATH});
 if(!await listening(c.apiPort))background(process.execPath,[path.resolve('scripts/native-api-proxy.cjs')],'proxy');
 console.log(`Local test services requested on 127.0.0.1:${c.port}/${c.postgrestPort}/${c.apiPort}. No public listener or PayPal request.`);
})().catch(()=>{console.error('Native stack did not start; do not fall back to production.');process.exitCode=1;});
