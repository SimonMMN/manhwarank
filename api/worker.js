// API commune à l'aperçu et au Worker autonome.
const json = (body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
function check(ok,message='Données invalides.',status=400){
 if(!ok) throw Object.assign(new Error(message),{status})
}
function field(v,max,required=true){
 check(typeof v==='string' && v.length<=max && (!required || v.trim()))
 return v.trim()
}
const random = n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('').toUpperCase()
async function digest(code,salt){
 const enc=new TextEncoder()
 const key=await crypto.subtle.importKey('raw',enc.encode(code),'PBKDF2',false,['deriveBits'])
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(salt),iterations:100000},key,256)
 return btoa(String.fromCharCode(...new Uint8Array(bits)))
}
function validLink(url){
 return typeof url==='string' && /^https:\/\/(?:www\.)?demonicscans\.org\/(?:manga|title)\/[^/?#\\\s]+\/?$/.test(url) && url.length<750 && new URL(url).pathname.split('/')[2]
}
function validCover(s){
 if(!s || /^art\/demo[0-5]\.webp$/.test(s)) return true
 if(!/^https:\/\/[^/@\s]+\/\S+$/i.test(s))return false
 try{let u=new URL(s);return !u.username && !u.password && u.protocol==='https:'}catch{return false}
}
function sanitize(value){
 const seen=new Set()
 function items(a){
  check(Array.isArray(a))
  return a.map(x=>{
   check(x && validLink(x.url) && !seen.has(x.url),'Lien invalide ou en double.')
   seen.add(x.url)
   const cover=field(x.cover||'',2048,false)
   check(validCover(cover),'Couverture invalide.')
   return {title:field(x.title,400),url:x.url,cover,comment:field(x.comment||'',100,false)}
  })
 }
 check(Array.isArray(value?.rows) && value.rows.length && value.rows.length<=40)
 const rows=value.rows.map(r=>{
  check(r && /^#[\da-f]{6}$/i.test(r.color))
  return {name:field(r.name,40),color:r.color,items:items(r.items)}
 })
 const pool=items(value.pool)
 check(seen.size>0 && seen.size<=1500,'Ajoute entre 1 et 1 500 œuvres.')
 return {rows,pool}
}
// Catalogue de secours, uniquement sur demande. Aucune donnée de lecture.
async function lookupCover(target){
 check(validLink(target),'Lien invalide.')
 const title=decodeURIComponent(new URL(target).pathname.split('/')[2]).replace(/[-_]+/g,' ').trim()
 const norm=s=>String(s||'').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'')
 const key=norm(title)
 if(!key||title.length>300)return ''
 const aliases=key==='magicemperor'?['magicemperor','demonicemperor','thedevilbutler','themagicemperor','mo huang da guanjia','housekeeperisthemagicemperor'].map(norm):[key]
 const cache=caches.default
 const request=new Request('https://manhwarank.simon-minyem-mi-ngui-cbe.workers.dev/cache/mu/'+encodeURIComponent(title.toLowerCase()))
 const cached=await cache.match(request)
 if(cached)return cached.text()
 const res=await fetch('https://api.mangaupdates.com/v1/series/search',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json','User-Agent':'ManhwaRank/1.0 (https://github.com/SimonMMN/manhwarank)'},body:JSON.stringify({search:title,perpage:8}),signal:AbortSignal.timeout(6000)})
 if(!res.ok)return ''
 const found=(await res.json()).results||[]
 let cover=''
 for(const item of found){
  const r=item.record
  if(!r||/novel/i.test(r.type||'')||![r.title,item.hit_title,r.hit_title].some(s=>aliases.includes(norm(s))))continue
  const candidate=r.image?.url?.original||r.image?.url?.thumb
  if(candidate&&validCover(candidate)&&new URL(candidate).hostname.endsWith('.mangaupdates.com')){cover=candidate;break}
 }
 await cache.put(request,new Response(cover,{headers:{'Cache-Control':'public, max-age='+(cover?86400:1800)}}))
 return cover
}
function seriesTitle(slug){
 let title=slug.replace(/[-_]+/g,' ')
 for(let i=0;i<3;i++){
  try{const next=decodeURIComponent(title);if(next===title)break;title=next}catch{break}
 }
 return title.replace(/\\(['"])/g,'$1').trim()
}
async function thumbnail(req,name){
 let decoded
 try{decoded=decodeURIComponent(name)}catch{}
 check(decoded && /^[^/\\\x00-\x1f]{1,400}\.(?:webp|jpe?g|png)$/i.test(decoded),'Nom invalide.')
 const url='https://readermc.org/images/thumbnails/'+encodeURIComponent(decoded)
 const cache=globalThis.caches?.default
 const key=new URL('/api/thumb',req.url)
 key.searchParams.set('name',encodeURIComponent(decoded))
 const hit=await cache?.match(key.href)
 if(hit)return new Response(hit.body,hit)
 const src=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(8000),headers:{Referer:'https://demonicscans.org/'}})
 const type=src.headers.get('content-type')?.split(';')[0]
 check(src.ok && /^image\/(webp|jpeg|png)$/.test(type),'Image indisponible.',404)
 const result=new Response(src.body,{headers:{'Content-Type':type,'Cache-Control':'public, max-age=86400','X-Content-Type-Options':'nosniff'}})
 if(cache)await cache.put(key.href,result.clone()).catch(()=>{})
 return result
}
async function metadata(target,alternate,req){
 check(validLink(target),'Lien Demonic Scans invalide.')
 if(alternate){try{return json({cover:await lookupCover(target)})}catch{return json({cover:''})}}
 const cache=globalThis.caches?.default
 const key=new URL('/api/cover',req.url)
 key.searchParams.set('url',target)
 const hit=await cache?.match(key.href)
 if(hit)return new Response(hit.body,hit)
 let cover='',title=''
 try{
  const page=await fetch(target,{redirect:'error',signal:AbortSignal.timeout(6200),headers:{Accept:'text/html'}})
  if(page.ok && typeof HTMLRewriter!=='undefined'){
   const take=s=>{if(!s||cover)return; try{const u=new URL(s,target);if(validCover(u.href))cover=u.href}catch{}}
   await new HTMLRewriter().on('img.border-box[alt][src*="/images/thumbnails/"]',{element(e){take(e.getAttribute('src'))}})
   .on('#manga-info-container h1',{text(s){title+=s.text}}).transform(page).text()
  }
 }catch{}
 const response=json({cover,title:title.trim().slice(0,400)})
 if(cache&&cover){
  response.headers.set('Cache-Control','public, max-age=86400')
  await cache.put(key.href,response.clone()).catch(()=>{})
 }
 return response
}
async function seriesCover(req,env,target){
 check(validLink(target),'Fiche invalide.')
 check(env.COVERS,'Stockage non configuré.',503)
 const path=new URL(target).pathname.replace(/\/$/,'').toLowerCase()
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(path))
 const id=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')
 const objectKey='series/'+id
 const cache=globalThis.caches?.default
 const cacheKey=new URL('/api/series-cover/v2/'+id,req.url).href
 const hit=await cache?.match(cacheKey)
 if(hit)return new Response(hit.body,hit)
 let stored=await env.COVERS.get(objectKey)
 let body=stored?.body,type=stored?.httpMetadata?.contentType
 if(!stored){
  const {cover}=await (await metadata(target,false,req)).json()
  const base='https://readermc.org/images/thumbnails/'
  const title=seriesTitle(new URL(target).pathname.split('/')[2])
  const names=new Set()
  if(cover?.startsWith(base))names.add(new URL(cover).pathname.slice('/images/thumbnails/'.length))
  for(const ext of ['webp','jpg','png'])names.add(encodeURIComponent(title+'.'+ext))
  let src
  for(const name of names){
   try{src=await thumbnail(req,name);break}
   catch(e){if(e.status!==404&&e.status!==400)throw e}
  }
  check(src,'Couverture introuvable.',404)
  type=src.headers.get('content-type')
  const limit=2*1024*1024
  const reader=src.body.getReader(),parts=[]
  let size=0
  while(true){
   const {done,value}=await reader.read()
   if(done)break
   size+=value.length
   if(size>limit){await reader.cancel();check(false,'Image trop grande.',413)}
   parts.push(value)
  }
  body=await new Blob(parts).arrayBuffer()
  const bytes=new Uint8Array(body)
  const magic=(...values)=>values.every((v,i)=>bytes[i]===v)
  check(size>64 && ((type==='image/jpeg'&&magic(255,216,255))||
   (type==='image/png'&&magic(137,80,78,71,13,10,26,10))||
   (type==='image/webp'&&magic(82,73,70,70)&&String.fromCharCode(...bytes.slice(8,12))==='WEBP')),'Image invalide.',422)
  await env.COVERS.put(objectKey,body,{httpMetadata:{contentType:type},onlyIf:{etagDoesNotMatch:'*'}})
 }
 check(/^image\/(jpeg|png|webp)$/.test(type),'Format invalide.',415)
 const result=new Response(body,{headers:{'Content-Type':type,'Cache-Control':'public, max-age=2592000','X-Content-Type-Options':'nosniff'}})
 if(cache)await cache.put(cacheKey,result.clone()).catch(()=>{})
 return result
}
async function handle(req,env){
 const {pathname,searchParams}=new URL(req.url)
 const method=req.method
 if(pathname==='/api/capture' && method==='PUT')return (await import('./capture.js')).upload(req,env)
 if(pathname==='/api/series-cover' && method==='GET')return seriesCover(req,env,searchParams.get('url'))
 if(pathname==='/api/cover' && method==='GET')return metadata(searchParams.get('url'),searchParams.get('source')==='mu',req)
 if(pathname==='/api/thumb' && method==='GET')return thumbnail(req,searchParams.get('name'))
 const match=pathname.match(/^\/api\/lists(?:\/([A-Z0-9]{10}))?$/)
 check(match,'Adresse inconnue.',404)
 const id=match[1],db=env.DB
 check(db,'Base de données indisponible.',503)
 const stmt=(sql,...args)=>db.prepare(sql).bind(...args)
 if(method==='GET' && !id){
  const skip=Math.max(0,parseInt(searchParams.get('offset'))||0)
  const q=(searchParams.get('q')||'').trim().slice(0,100)
  // Résoudre aussi les couvertures des listes publiées avant cette modification.
  const result=await stmt(`SELECT id,title,author,cover,size,updated,
    COALESCE((SELECT json_extract(r.value,'$.items[0]')
      FROM json_each(l.payload,'$.rows') AS r
      WHERE json_array_length(r.value,'$.items')>0
      ORDER BY r.key LIMIT 1), json_extract(l.payload,'$.pool[0]')) AS firstItem
    FROM lists AS l WHERE instr(lower(title),lower(?))>0 OR id=upper(?)
    ORDER BY updated DESC,id LIMIT 31 OFFSET ?`,q,q,skip).all()
  const lists=result.results.slice(0,30).map(({firstItem,...list})=>{
   const item=JSON.parse(firstItem||'null')
   return item?{...list,url:item.url,coverTitle:item.title,cover:item.cover||''}:list
  })
  return json({lists,more:result.results.length>30})
 }
 const existing=id && await stmt('SELECT * FROM lists WHERE id=?',id).first()
 if(id)check(existing,'Classement introuvable.',404)
 if(method==='GET')return json({id,title:existing.title,author:existing.author,revision:existing.revision,...JSON.parse(existing.payload)})
 check(id ? ['PUT','DELETE'].includes(method) : method==='POST','Action impossible.',405)
 check(req.headers.get('content-type')?.startsWith('application/json'))
 const raw=await req.text()
 check(raw.length<1200000,'Liste trop volumineuse.',413)
 let b
 try{b=JSON.parse(raw)}catch{check(false)}
 const code=field(b?.code,128)
 const salt=existing?.salt||random(16),hash=await digest(code,salt)
 if(id){
  const admin=method==='DELETE' && env.ADMIN_CODE && code===env.ADMIN_CODE
  check(admin||hash===existing.digest,'Code incorrect.',403)
  if(method==='DELETE'){
   await stmt('DELETE FROM lists WHERE id=?',id).run()
   return json({ok:true})
  }
 }
 const title=field(b.title,100),author=field(b.author,48)
 const data=sanitize(b)
 const first=data.rows.find(r=>r.items.length)?.items[0]||data.pool[0]
 const size=data.rows.reduce((n,r)=>n+r.items.length,data.pool.length)
 const args=[title,author,first.cover,size,JSON.stringify(data),Date.now()]
 const key=id||random(5)
 if(id){
  const result=await stmt('UPDATE lists SET title=?,author=?,cover=?,size=?,payload=?,updated=?,revision=revision+1 WHERE id=? AND revision=?',...args,id,Number(b.revision)||0).run()
  check(result.meta.changes,'Cette liste a changé. Recharge-la avant de la remplacer.',409)
 }else await stmt('INSERT INTO lists (title,author,cover,size,payload,updated,id,salt,digest) VALUES (?,?,?,?,?,?,?,?,?)',...args,key,salt,hash).run()
 return json({id:key})
}
async function serve(req,env){
 const origin=req.headers.get('Origin')
 const allowed=env.FRONTEND_ORIGIN || new URL(req.url).origin
 if(origin && origin!==allowed && origin!==new URL(req.url).origin)return json({error:'Origine non autorisée.'},403)
 let res
 try{res=req.method==='OPTIONS'?new Response(null,{status:204}):await handle(req,env)}
 catch(e){res=json({error:e.status?e.message:'Service indisponible. Réessaie dans un instant.'},e.status||500)}
 res.headers.set('Access-Control-Allow-Origin',allowed)
 res.headers.set('Access-Control-Allow-Methods','GET,POST,PUT,DELETE,OPTIONS')
 res.headers.set('Access-Control-Allow-Headers','Content-Type')
 return res
}
export default {fetch:serve}
