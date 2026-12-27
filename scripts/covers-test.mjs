import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import worker from '../api/worker.js'
const file='a'.repeat(64)+'.jpg'
const url='https://demonicscans.org/manga/Player'
const ctx=vm.createContext({tr:s=>s,window:{API_BASE:''},document:{addEventListener(){},querySelectorAll:()=>[]},h:String,fetch:async()=>({json:()=>({[url.toLowerCase()]:{file}})})})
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
const objects=new Map()
const env={COVERS:{
 async get(k){return objects.get(k)},
 async put(k,body,opt){objects.set(k,{body,httpMetadata:opt.httpMetadata})}
}}
const endpoint='https://example.test/api/series-cover?url='+encodeURIComponent(url)
const meta=new URL('/api/cover',endpoint)
meta.searchParams.set('url',url)
saved.set(meta.href,Response.json({cover:'https://readermc.org/images/thumbnails/Player.webp'}))
const jpg=new Uint8Array(100)
jpg.set([255,216,255])
globalThis.fetch=async()=>new Response(jpg,{headers:{'Content-Type':'image/jpeg'}})
const first=await worker.fetch(new Request(endpoint),env)
assert.equal(first.status,200)
assert.equal(first.headers.get('cache-control'),'public, max-age=2592000')
const cached=await worker.fetch(new Request(endpoint),{COVERS:{get:()=>{throw Error('unexpected R2 read')}}})
assert.equal(cached.status,200)
assert.equal(cached.headers.get('cache-control'),'public, max-age=2592000')
assert.equal(objects.size,1)
saved.clear()
globalThis.fetch=async()=>{throw Error('offline')}
const offline=await worker.fetch(new Request(endpoint),env)
assert.equal(offline.status,200)
assert.deepEqual(new Uint8Array(await offline.arrayBuffer()),jpg)
assert.equal((await worker.fetch(new Request(endpoint.replace('demonicscans.org','example.org')),env)).status,400)
console.log('OK lecture R2 simulée sans cache ni accès à la source')
globalThis.fetch=async u=>u==='https://readermc.org/images/thumbnails/World-Saving%20is%20a%20Skill.jpg'?
 new Response(jpg,{headers:{'Content-Type':'image/jpeg'}}):new Response(null,{status:404})
const extra=endpoint.replace('Player',encodeURIComponent('World%25252DSaving-is-a-Skill'))
assert.equal((await worker.fetch(new Request(extra),env)).status,200)
assert.equal(objects.size,2)
assert.equal(vm.runInNewContext(app.slice(app.indexOf('function seriesTitle'),app.indexOf('function normalize'))+";seriesTitle('World%25252DSaving-is-a-Skill')"),'World-Saving is a Skill')
console.log('OK JPG, tiret encodé et stockage après échec de la fiche')
