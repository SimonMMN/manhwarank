const thumbBase='https://readermc.org/images/thumbnails/'
let catalog={}
const brokenCovers=new Set()
const loadedCovers=new Set()
const coverKey=x=>JSON.stringify([x.url,x.cover])
function needsCover(x){return brokenCovers.has(coverKey(x))||(!loadedCovers.has(coverKey(x))&&!x.cover&&!localCover(x.url.toLowerCase()))}
fetch('covers/index.json',{cache:'no-cache'}).then(r=>r.json()).then(data=>{
 catalog=data
 document.querySelectorAll('img[data-series]').forEach(img=>{
  const file=localCover(img.dataset.series)
  if(file)img.src=file
 })
}).catch(()=>{})
function localCover(key){
 const file=catalog[key]?.file
 return /^[a-f0-9]{64}\.jpg$/.test(file)?'covers/'+file:''
}
function coverTag(x){
 const key=x.url?.toLowerCase()||''
 const auto=!x.cover||x.cover.startsWith(thumbBase)
 const remote=x.cover||(key?thumbBase+encodeURIComponent(x.title)+'.webp':'')
 if(!remote)return ''
 const cached=remote.startsWith(thumbBase)&&(window.API_BASE||globalThis.location?.protocol==='https:')?
  window.API_BASE+'/api/thumb?name='+encodeURIComponent(remote.slice(thumbBase.length)):remote
 const local=auto&&localCover(key)
 const alias=globalThis.coverAliases?.[x.url?.split('/').pop()]
 const exact=auto&&typeof alias==='string'?thumbBase+encodeURIComponent(alias):''
 const guessed=key?thumbBase+encodeURIComponent(x.title)+'.webp':''
 const persistent=auto&&key&&(window.API_BASE||globalThis.location?.protocol==='https:')?
  window.API_BASE+'/api/series-cover?url='+encodeURIComponent(x.url):''
 const sources=[...new Set([local,persistent,exact,remote,cached,guessed,guessed&&guessed.replace(/\.webp$/,'.jpg')].filter(Boolean))]
 return `<img alt="" loading="${auto?'eager':'lazy'}" referrerpolicy="no-referrer" data-item="${h(coverKey(x))}" data-series="${h(auto?key:'')}" data-next="${h(JSON.stringify(sources.slice(1)))}" src="${h(sources[0])}">`
}
document.addEventListener('error',e=>{
 const img=e.target
 if(!img.matches?.('img[data-next]'))return
 const next=JSON.parse(img.dataset.next)
 if(!next.length){
  if(img.isConnected&&img.closest('.tile')){
   brokenCovers.add(img.dataset.item)
   img.remove()
   if(typeof refreshCovers==='function')refreshCovers()
  }else img.remove()
  return
 }
 img.src=next.shift()
 img.dataset.next=JSON.stringify(next)
},true)

document.addEventListener('load',e=>{
 const img=e.target
 if(!img.matches?.('img[data-item]')||!img.closest('.tile'))return
 loadedCovers.add(img.dataset.item)
 brokenCovers.delete(img.dataset.item)
 if(typeof refreshCovers==='function')refreshCovers()
},true)
