/* eslint-disable @typescript-eslint/no-require-imports -- Read-only source verification and sanitized report generation. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const mapping=JSON.parse(fs.readFileSync('docs/product-image-mapping.json','utf8'));
const digest=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const failures=[];
for(const row of mapping.files){const target=path.resolve('public','.'+row.publicPath);if(!target.startsWith(path.resolve('public')+path.sep)||!fs.existsSync(row.source)||!fs.existsSync(target)||digest(row.source)!==digest(target))failures.push(row.publicPath);}
fs.writeFileSync('docs/reports/asset-integrity.json',JSON.stringify({checked:mapping.files.length,failures},null,2)+'\n');
const clientRoot='.next/static';
const clients=fs.existsSync(clientRoot)?fs.readdirSync(clientRoot,{recursive:true}).filter(f=>/\.js$/.test(f)).map(f=>fs.readFileSync(path.join(clientRoot,f),'utf8')):[];
if(!clients.length)throw Error('Build required before client bundle verification');
const checks={};
if(fs.existsSync('.env.local'))for(const line of fs.readFileSync('.env.local','utf8').split(/\r?\n/)){const match=line.match(/^\s*([A-Z0-9_]*(?:SECRET|TOKEN|SERVICE_ROLE_KEY|PRIVATE_KEY)[A-Z0-9_]*)\s*=\s*(.*?)\s*$/);if(!match)continue;const value=match[2].replace(/^(["'])(.*)\1$/,'$2');if(value.length<8)continue;checks[match[1]]=clients.some(s=>s.includes(value))?'FOUND — release blocked':'not present in client bundles';}
fs.writeFileSync('docs/reports/client-secret-scan.json',JSON.stringify({filesScanned:clients.length,checks},null,2)+'\n');
console.log(JSON.stringify({assetsChecked:mapping.files.length,assetFailures:failures.length,clientFilesScanned:clients.length,secretMatches:Object.values(checks).filter(v=>v.startsWith('FOUND')).length}));
if(failures.length||Object.values(checks).some(v=>v.startsWith('FOUND')))process.exitCode=1;
