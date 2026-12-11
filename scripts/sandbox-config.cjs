/* eslint-disable @typescript-eslint/no-require-imports -- Isolated configuration loader. */
const fs=require('node:fs'),path=require('node:path'),{parseEnv}=require('node:util');
function sandboxConfig(file){
 const config=parseEnv(fs.readFileSync(file,'utf8'));
 const native=config.PAYMENTS_TEST_RUNTIME==='native-loopback';
 // Native tests have their own strict endpoint and never read Live files.
 const live=!native&&fs.existsSync('.env.local')?parseEnv(fs.readFileSync('.env.local','utf8')):{};
 if(config.PAYMENT_MODE!=='sandbox'||config.PAYMENT_DATABASE_MODE!=='supabase'||config.PAYMENTS_TEST_DATABASE_CONFIRMED!=='true')throw Error('Dedicated Sandbox and confirmed Supabase test project required');
 const required=['PAYMENTS_TEST_PROJECT_REF','PAYMENTS_TEST_SUPABASE_URL','PAYMENTS_TEST_SUPABASE_SERVICE_ROLE_KEY','PAYMENTS_SANDBOX_CLIENT_ID','PAYMENTS_SANDBOX_CLIENT_SECRET','PAYMENTS_SANDBOX_MERCHANT_ID','PAYMENTS_SANDBOX_WEBHOOK_ID','SITE_URL','PAYMENT_SHIPPING_COUNTRIES'];
 if(required.some(k=>!config[k]?.trim()))throw Error('Sandbox configuration incomplete');
 if(Object.keys(config).some(k=>/^PAYPAL_|^SUPABASE_|^NEXT_PUBLIC_|^PAYMENT_LIVE_|^PAYMENT_POLICIES_/.test(k)))throw Error('Production or public credential variables are forbidden in Sandbox file');
 const url=new URL(config.PAYMENTS_TEST_SUPABASE_URL);
 if(native){const allowed={'native-test-a':'http://127.0.0.1:55441/','native-test-a-pg17':'http://127.0.0.1:55451/'};if(process.env.NODE_ENV==='production'||process.env.VERCEL_ENV||allowed[config.PAYMENTS_TEST_PROJECT_REF]!==url.href)throw Error('Native endpoint is restricted to approved local profiles');}
 else if(!/^[a-z0-9]+$/.test(config.PAYMENTS_TEST_PROJECT_REF)||url.origin!==`https://${config.PAYMENTS_TEST_PROJECT_REF}.supabase.co`||url.pathname!=='/'||url.search||url.hash||url.username||url.password)throw Error('Test project identity mismatch');
 if([live.SUPABASE_URL,process.env.SUPABASE_URL].filter(Boolean).some(v=>new URL(v).hostname===url.hostname))throw Error('Production database reuse blocked');
 for(const [test,key]of [['PAYMENTS_TEST_SUPABASE_SERVICE_ROLE_KEY','SUPABASE_SERVICE_ROLE_KEY'],['PAYMENTS_SANDBOX_CLIENT_ID','PAYPAL_CLIENT_ID'],['PAYMENTS_SANDBOX_CLIENT_SECRET','PAYPAL_CLIENT_SECRET']])if([live[key],process.env[key]].filter(Boolean).includes(config[test]))throw Error('Production credential reuse blocked');
 const site=new URL(config.SITE_URL);if((site.protocol!=='https:'&&!(native&&site.origin==='http://127.0.0.1:3002'))||site.origin!==config.SITE_URL)throw Error('Exact test origin required');
 if(!config.PAYMENT_SHIPPING_COUNTRIES.split(',').every(c=>/^[A-Z]{2}$/.test(c.trim())))throw Error('Invalid test destination list');
 return config;
}
module.exports={sandboxConfig};
if(require.main===module){try{sandboxConfig(path.resolve(process.argv[2]??'.env.sandbox.local'));console.log('Sandbox configuration validated; no API request made.');}catch{console.error('Sandbox configuration rejected. Check template, isolation and required fields locally.');process.exitCode=1;}}
