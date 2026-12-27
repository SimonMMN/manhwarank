import http from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync as file} from 'node:fs'
import worker from '../api/worker.js'
const db=new DatabaseSync(process.env.TEST_DB||'local.sqlite')
db.exec(file('drizzle/0000_lists.sql','utf8'))
const DB={prepare(sql){const stmt=db.prepare(sql);return {bind(...args){return {first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>({meta:stmt.run(...args)})}}}}}
const types={jpg:'image/jpeg',json:'application/json',js:'text/javascript',css:'text/css',html:'text/html',webp:'image/webp',woff:'font/woff'}
const opt=(name,fallback)=>process.argv.includes(name)?process.argv[process.argv.indexOf(name)+1]:fallback
http.createServer(async(req,res)=>{
 try{
 const url=new URL(req.url,'http://'+req.headers.host)
 if(url.pathname.startsWith('/api/')){
  const chunks=[]
  for await (const chunk of req)chunks.push(chunk)
  const r=await worker.fetch(new Request(url,{method:req.method,headers:{'Content-Type':'application/json'},body:chunks.length?Buffer.concat(chunks):undefined}),{DB,ADMIN_CODE:process.env.ADMIN_CODE})
  res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));return
 }
 const path=url.pathname==='/'?'/index.html':url.pathname
 const data=file('docs'+path)
 res.setHeader('content-type',(types[path.split('.').pop()]||'text/plain')+'; charset=utf-8');res.end(data)
 }catch{res.writeHead(404);res.end()}
}).listen(+opt('--port',process.env.PORT||5173),opt('--host','127.0.0.1'))
