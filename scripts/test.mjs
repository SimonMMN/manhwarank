import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync as file} from 'node:fs'
import vm from 'node:vm'
import worker from '../api/worker.js'
const db=new DatabaseSync(':memory:')
db.exec(file('drizzle/0000_lists.sql','utf8'))
const DB={prepare(sql){const stmt=db.prepare(sql);return {bind(...args){return {first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>({meta:stmt.run(...args)})}}}}}
const admin=crypto.randomUUID()
const call=async (method,path='',body,status=200)=>{
 const req=new Request("https://example.test/api/lists"+path,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 const res=await worker.fetch(req,{DB,ADMIN_CODE:admin})
 const v=await res.json()
 assert.equal(res.status,status,JSON.stringify(v.error));return v
}
const source=file('docs/app.js','utf8')
const sourceData=process.argv[2]?JSON.parse(file(process.argv[2],'utf8')):Array.from({length:116},(_,i)=>({title:'Titre '+i,url:'https://demonicscans.org/manga/Title-'+i}))
const board={pool:[],rows:[{name:'S',color:'#ff1111',items:[]}]}
const context={tr:s=>s,URL,board,all:()=>board.pool,change:fn=>fn(),message:()=>{},sourceData}
vm.runInNewContext(source.slice(source.indexOf('function coverURL'),source.indexOf('const tried='))+';function fillMissing(){};add(sourceData)',context)
assert.equal(board.pool.length,sourceData.length)
assert.throws(()=>vm.runInNewContext('add(sourceData)',context))
vm.runInNewContext("add([{...sourceData[0],cover:'https://example.org/image.webp'}])",context)
assert.equal(board.pool[0].cover,'https://example.org/image.webp')
board.rows[0].items.push(board.pool.shift())
const data={...board,code:crypto.randomUUID(),title:'Murim test',author:'Test'}
const {id}=await call('POST','',data)
const list=await call('GET','?q=murim')
assert.equal(list.lists[0].size,116)
assert.equal(list.lists[0].cover,'https://example.org/image.webp')
assert.equal(list.lists[0].url,board.rows[0].items[0].url)
const path='/'+id
const saved=await call('GET',path)
assert(!('code' in saved || 'digest' in saved || 'salt' in saved || 'details' in saved.pool[0]))
await call('PUT',path,{...saved,code:'incorrect'},403)
await call('PUT',path,{...saved,code:data.code,title:'Autre titre'})
await call('PUT',path,{...saved,code:data.code},409)
const copy=await call('POST','',{...saved,code:'nouveau'})
assert.notEqual(copy.id,id)
const top=saved.pool.shift()
top.comment='note de test'
const rows=[{name:'S',color:'#ffffff',items:[]},{name:'A',color:'#ff0000',items:[top,...saved.rows[0].items]}]
await call('PUT','/'+copy.id,{...saved,rows,revision:1,code:'nouveau'})
const card=(await call('GET','?q='+copy.id)).lists[0]
assert.equal(card.url,top.url)
assert.equal(card.coverTitle,top.title)
assert.equal(card.cover,'')
assert.equal(card.title,saved.title)
assert(!('firstItem' in card||'comment' in card||'payload' in card))
console.log('OK couverture du premier rang occupé, égalité et image sans URL explicite')
await call('DELETE',path,{code:'incorrect'},403)
await call('DELETE',path,{code:data.code})
await call('DELETE','/'+copy.id,{code:admin})
assert.equal((await call('GET')).lists.length,0)
console.log('OK : 116 imports, doublons, enrichissement, recherche, aperçu, confidentialité, mise à jour, conflit, copie, suppression auteur et admin.')
