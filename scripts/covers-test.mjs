import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import worker from '../api/worker.js'
const file='a'.repeat(64)+'.jpg'
const url='https://demonicscans.org/manga/Player'
const ctx=vm.createContext({window:{API_BASE:''},document:{addEventListener(){},querySelectorAll:()=>[]},h:String,fetch:async()=>({json:()=>({[url.toLowerCase()]:{file}})})})
vm.runInContext(readFileSync('docs/covers.js','utf8'),ctx)
await new Promise(r=>setImmediate(r))
assert.ok(ctx.coverTag({url,title:'Player'}).includes('src="covers/'+file+'"'))
const saved=new Map()
globalThis.caches={default:{match:k=>saved.get(k)?.clone(),put:async(k,v)=>saved.set(k,v)}}
let calls=0
globalThis.fetch=async u=>{
 assert.equal(u,'https://readermc.org/images/thumbnails/Magic%20Emperor.webp')
 calls++
 return new Response('ok',{headers:{'Content-Type':'image/webp'}})
}
for(let i=0;i<2;i++){
 const res=await worker.fetch(new Request('https://example.test/api/thumb?name=Magic%2520Emperor.webp'),{})
 assert.equal(await res.text(),'ok')
}
assert.equal(calls,1)
console.log('OK catalogue et cache simulé')
const app=readFileSync('docs/app.js','utf8')
const pool=Array.from({length:6},(_,i)=>({url:url+i,cover:''}))
let attempts=0
Object.assign(ctx,{board:{pool},edit:true,all:()=>pool,$:()=>null,$$:()=>[],persist(){},coverURL:String,setTimeout:fn=>fn(),api:async()=>{
 if(++attempts<=5)throw Error('indisponible')
 return {cover:'https://readermc.org/images/thumbnails/Player.webp'}
}})
await vm.runInContext(app.slice(app.indexOf('const tried='),app.indexOf('function importer('))+';fillMissing()',ctx)
assert.equal(attempts,6)
assert.ok(pool[5].cover)
vm.runInContext('brokenCovers.add(coverKey(board.pool[5]))',ctx)
assert.ok(ctx.needsCover(pool[5]))
console.log('OK reprise après cinq erreurs et détection des liens cassés')
