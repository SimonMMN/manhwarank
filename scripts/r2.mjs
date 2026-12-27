import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
const bucket='manhwarank-covers'
const cli=resolve('node_modules/wrangler/bin/wrangler.js')
function run(...args){execFileSync(process.execPath,[cli,...args],{stdio:'inherit'})}
const [action]=process.argv.slice(2)
if(action==='setup'){
 const path='wrangler.jsonc'
 const config=JSON.parse(readFileSync(path,'utf8'))
 if(config.name!=='manhwarank')throw Error('Vérifier le Worker')
 const bindings=config.r2_buckets??=[]
 if(bindings.some(b=>b.binding==='COVERS'&&b.bucket_name!==bucket))throw Error('Autre bucket déjà lié')
 try{run('r2','bucket','info',bucket)}catch{run('r2','bucket','create',bucket)}
 if(!bindings.some(b=>b.binding==='COVERS')){
  bindings.push({binding:'COVERS',bucket_name:bucket})
  writeFileSync(path,JSON.stringify(config,null,2)+'\n')
 }
 run('deploy')
}else throw Error('node scripts/r2.mjs setup')
