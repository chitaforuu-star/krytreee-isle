/* eslint-disable @typescript-eslint/no-require-imports -- Launch an isolated test working copy only. */
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{sandboxConfig}=require('./sandbox-config.cjs');
try{
 const file=process.argv[2]??'.env.sandbox.local';const config=sandboxConfig(file);
 if(fs.readdirSync('.').some(f=>f.startsWith('.env')&&!f.endsWith('.example')&&path.resolve(f)!==path.resolve(file)))throw Error('Use a separate test working copy without existing environment files');
 const env={...process.env};for(const k of Object.keys(env))if(/^(PAYPAL_|PAYMENTS_|SUPABASE_|PAYMENT_|SITE_URL$|NEXT_PUBLIC_)/.test(k))delete env[k];
 Object.assign(env,config,{NODE_ENV:'development',PAYMENT_LIVE_RELEASE_APPROVED:'false',PAYMENT_POLICIES_APPROVED:'false'});
 const child=spawn(process.execPath,[require.resolve('next/dist/bin/next'),'dev','-p','3002','--hostname','127.0.0.1'],{env,stdio:'inherit',windowsHide:true});
 child.on('exit',code=>{process.exitCode=code??1;});
}catch{console.error('Sandbox not started. Use a separate working copy and valid dedicated configuration.');process.exitCode=1;}
