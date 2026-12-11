/* eslint-disable @typescript-eslint/no-require-imports -- Provision this isolated local cluster only. Bootstrap admin is not a test business role. */
const fs=require('node:fs'),crypto=require('node:crypto'),{spawnSync}=require('node:child_process'),{Client}=require('pg');
const {root,profile,profileName}=require('./native-test-config.cjs');
const secret=()=>crypto.randomBytes(32).toString('hex');
const jwt=(role,key)=>{const b=x=>Buffer.from(JSON.stringify(x)).toString('base64url');const data=b({alg:'HS256',typ:'JWT'})+'.'+b({role,iss:'krytreee-native-test',exp:Math.floor(Date.now()/1000)+86400*30});return data+'.'+crypto.createHmac('sha256',key).update(data).digest('base64url');};
(async()=>{
 const reportPath='docs/reports/native-'+profileName+'-migration.json';
 if(fs.existsSync(reportPath))throw Error('Cluster already initialized; do not replay migrations');
 const existing=fs.existsSync(root+'/private/config.json');
 const c=existing?require('./native-test-config.cjs').nativeConfig():{host:profile.host,port:profile.port,database:profile.database,api:profile.api,adminPassword:secret(),ownerPassword:secret(),authPassword:secret(),jwtSecret:secret()};
 c.serviceKey=jwt('service_role',c.jwtSecret);c.anonKey=jwt('anon',c.jwtSecret);c.authenticatedKey=jwt('authenticated',c.jwtSecret);
 fs.writeFileSync(root+'/private/config.json',JSON.stringify(c));fs.writeFileSync(root+'/private/init-password',c.adminPassword);
 const bin=root+'/tools/bin/';
 function run(file,args){const r=spawnSync(bin+file,args,{stdio:'ignore',windowsHide:true});if(r.status!==0)throw Error('Local process failed: '+file);}
 if(!existing)run('initdb.exe',['-D',root+'/cluster','-U','kry_bootstrap','--pwfile='+root+'/private/init-password','--auth-host=scram-sha-256','--auth-local=scram-sha-256','--encoding=UTF8','--locale=C']);
 fs.appendFileSync(root+'/cluster/postgresql.conf',`\nlisten_addresses='127.0.0.1'\nport=${profile.port}\npassword_encryption='scram-sha-256'\nlog_statement='none'\n`);
 if(spawnSync(bin+'pg_ctl.exe',['-D',root+'/cluster','status'],{stdio:'ignore',windowsHide:true}).status!==0)run('pg_ctl.exe',['-D',root+'/cluster','-l',root+'/logs/postgres.log','-w','start']);
 const admin=new Client({host:c.host,port:c.port,user:'kry_bootstrap',database:'postgres',password:c.adminPassword});await admin.connect();
 try{await admin.query(`create role kry_owner login password '${c.ownerPassword}' nosuperuser nobypassrls nocreatedb nocreaterole; create role anon nologin nosuperuser nobypassrls; create role authenticated nologin nosuperuser nobypassrls; create role service_role nologin nosuperuser bypassrls; create role authenticator login password '${c.authPassword}' noinherit nosuperuser nobypassrls nocreatedb nocreaterole; grant anon,authenticated,service_role to authenticator;`);await admin.query('create database '+profile.database+' owner kry_owner');}finally{await admin.end();}
 const owner=new Client({host:c.host,port:c.port,database:c.database,user:'kry_owner',password:c.ownerPassword});await owner.connect();
 const migration=[];
 try{
  for(const file of ['supabase/schema.sql','supabase/migrations/20260829_secure_payment_tables.sql','supabase/migrations/20261209_01_payment_expand.sql','supabase/migrations/20261209_02_payment_rpcs.sql']){const sql=fs.readFileSync(file,'utf8');await owner.query(sql);migration.push({file,sha256:crypto.createHash('sha256').update(sql).digest('hex'),executedUnmodified:true});}
  const version=(await owner.query('select version() as version,current_user as migration_role')).rows[0];
  fs.writeFileSync(reportPath,JSON.stringify({profile:profileName,version,migration,productionVersion:'17.6',productionVersionConfirmedByUser:true},null,2)+'\n');
 }finally{await owner.end();}
 const conf=`db-uri = "postgresql://authenticator:${c.authPassword}@127.0.0.1:${profile.port}/${profile.database}"\ndb-schemas = "public"\ndb-anon-role = "anon"\njwt-secret = "${c.jwtSecret}"\nserver-host = "127.0.0.1"\nserver-port = ${profile.postgrestPort}\nlog-level = "error"\n`;
 fs.writeFileSync(root+'/private/postgrest.conf',conf);
 fs.writeFileSync(root+'/private/.env.native-test.local',`PAYMENT_MODE=sandbox\nPAYMENT_CREATE_ENABLED=false\nPAYMENT_DATABASE_MODE=supabase\nPAYMENTS_TEST_DATABASE_CONFIRMED=true\nPAYMENTS_TEST_RUNTIME=native-loopback\nPAYMENTS_TEST_PROJECT_REF=${profile.projectRef}\nPAYMENTS_TEST_SUPABASE_URL=${c.api}\nPAYMENTS_TEST_SUPABASE_SERVICE_ROLE_KEY=${c.serviceKey}\nPAYMENTS_TEST_SUPABASE_ANON_KEY=${c.anonKey}\nPAYMENTS_SANDBOX_CLIENT_ID=\nPAYMENTS_SANDBOX_CLIENT_SECRET=\nPAYMENTS_SANDBOX_MERCHANT_ID=\nPAYMENTS_SANDBOX_WEBHOOK_ID=\nSITE_URL=http://127.0.0.1:3002\nPAYMENT_SHIPPING_COUNTRIES=US\n`);
 console.log('Isolated cluster initialized; baseline and all three payment migrations executed unchanged under non-superuser owner. No production or PayPal connection.');
})().catch(()=>{console.error('Native setup stopped; inspect only private local logs. No production fallback.');process.exitCode=1;});
