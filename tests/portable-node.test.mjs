// Regression: Node CLI -> Python -> exact Node runtime, even if no node
// command is on the child PATH. Do not rely on machine-wide PATH mutation.
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname,delimiter} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=dirname(dirname(fileURLToPath(import.meta.url)));
const env={...process.env};
for(const k of Object.keys(env))if(k.toUpperCase()==='PATH')delete env[k];
const pathKey=Object.keys(process.env).find(k=>k.toUpperCase()==='PATH');
const paths=(process.env[pathKey]||'').split(delimiter).filter(p=>p&&p.toLowerCase()!==dirname(process.execPath).toLowerCase());
env.PATH=paths.join(delimiter);
const dir=mkdtempSync(join(tmpdir(),'esmin-portable-node-'));
try{
 const input=join(dir,'input.jsx'),output=join(dir,'output.jsx');
 writeFileSync(input,'#target illustrator\nvar value = 1 + 2;\\n'.replace('\\n','\n'));
 const r=spawnSync(process.execPath,[join(root,'bin','esmin.mjs'),'--in',input,'--config',join(root,'configs','conservative.json'),'--out',output],{env,encoding:'utf8',timeout:60000});
 assert.equal(r.status,0,r.stderr||r.error?.message);assert.match(readFileSync(output,'utf8'),/^#target illustrator\r?\n/);
 console.log('ESMIN portable Node subprocess regression PASS');
}finally{rmSync(dir,{recursive:true,force:true})}
