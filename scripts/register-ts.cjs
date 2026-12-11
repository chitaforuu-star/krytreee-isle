/* eslint-disable @typescript-eslint/no-require-imports -- Minimal Node TypeScript loader for local operational commands. */
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
const load=Module._load;Module._load=function(name,parent,main){if(name==='server-only')return{};return load.call(this,name.startsWith('@/')?path.join(process.cwd(),'src',name.slice(2)):name,parent,main);};
require.extensions['.ts']=function(module,filename){module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,filename);};
