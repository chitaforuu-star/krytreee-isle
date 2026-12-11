/* eslint-disable @typescript-eslint/no-require-imports -- Dedicated loopback-only test configuration; never loads Live files. */
const fs=require('node:fs'),path=require('node:path');
const profiles={
 pg15:{root:'D:/krytreee-test-a',host:'127.0.0.1',port:55439,database:'krytreee_test_a',postgrestPort:55440,apiPort:55441,api:'http://127.0.0.1:55441',projectRef:'native-test-a'},
 pg17:{root:'D:/krytreee-test-a-pg17',host:'127.0.0.1',port:55449,database:'krytreee_test_a_pg17',postgrestPort:55450,apiPort:55451,api:'http://127.0.0.1:55451',projectRef:'native-test-a-pg17'}
};
const profileName=process.env.KRYTREEE_NATIVE_PROFILE??'pg15';
if(!Object.hasOwn(profiles,profileName))throw Error('Unknown local native test profile');
const profile=profiles[profileName],root=profile.root;
function nativeConfig(){const c=JSON.parse(fs.readFileSync(path.join(root,'private/config.json'),'utf8'));for(const k of ['host','port','database','api'])if(c[k]!==profile[k])throw Error('Local test identity mismatch');return {...profile,...c,profileName};}
module.exports={root,profile,profileName,nativeConfig};
