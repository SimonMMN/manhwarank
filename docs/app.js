
'use strict'
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const escapeHTML=s=>String(s??'').replace(/[<>"'&]/g,c=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[c]))
const h=escapeHTML, main=$('main'), modal=$('#modal')
const paths={
 logo:'M2 7 12 2l10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5',
 plus:'M12 5v14M5 12h14', close:'M6 6l12 12M6 18 18 6',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 list:'M4 5h16M4 12h12M4 19h8', back:'M15 5l-7 7 7 7', right:'M9 5l7 7-7 7', down:'M5 9l7 7 7-7',up:'M5 15l7-7 7 7',
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6', bin:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7',
 undo:'M3 11l5-5M3 11l5 5M3 11h11a6 6 0 0 1 6 6', reset:'M3 10a9 9 0 1 1 2 9M3 4v6h6',
 edit:'M3 21l5-1L21 7l-4-4L4 16zM14 6l4 4', share:'M10 13a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2',
 send:'M4 14v6h16v-6M12 15V3M7 8l5-5 5 5',copy:'M8 8h13v13H8zM15 5V2H2v13h3', comment:'M3 4h18v13H9l-6 4z',
 text:'M4 7V4h16v3M12 4v16M8 20h8', check:'M4 13l5 5L20 6',
 fire:'M12 22c-7 0-11-8-6-14 0 3 2 4 2 4 4-4 1-7 5-10 0 5 7 7 7 13 0 4-3 7-8 7zM12 22c-4-2-2-6 1-8 0 3 4 4-1 8z',
 user:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2a8 6 0 0 1 16 0v2',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3c-1 .4-1 1-1 2M12 17v.1'
}
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`
const btn=(a,label,i='',cls='',extra='')=>`<button type="button" class="${cls}" data-a="${a}" ${extra}>${i?icon(i):''}${label}</button>`
const tiny=(a,label,i,extra='')=>btn(a,'',i,'tiny',`title="${h(label)}" aria-label="${h(label)}" ${extra}`)
const search=(id,ph)=>`<label class="search">${icon('search')}<input type="search" id="${id}" placeholder="${ph}" aria-label="${ph}"></label>`
const blank=()=>({title:'',author:'',rows:['S','A','B','C','D'].map((name,i)=>({name,color:['#ff848b','#ffb478','#ffda7c','#88dfbc','#91aeff'][i],items:[]})),pool:[]})
const demoTitles=['Solo Leveling','Chronicles of Heavenly Demon','The Great Mage Returns After 4000 Years','Reaper of the Drifting Moon','The Villainess Turns the Hourglass','The Beginning After the End']
const examples=['Les incontournables du Murim','Mes favoris de fantasy','Réincarnations et retours'].map((title,i)=>{
 const x=blank()
 const order=[[1,3,5],[0,2,5,4],[2,4,1,5,0]][i]
 order.forEach((v,n)=>x.rows[n].items.push({title:demoTitles[v],url:'https://demonicscans.org/manga/'+demoTitles[v].replaceAll(' ','-'),cover:`art/demo${v}.webp`,comment:''}))
 x.rows=x.rows.filter(r=>r.items.length)
 return {...x,id:'demo'+i,get title(){return tr(title)},author:'ManhwaRank',demo:true,size:order.length,cover:x.rows[0].items[0].cover}
})
let edit=false,board,historyStack=[],showNames=false,current='',timer,serial=0,query='',gallery=[],more=false
function message(t){clearTimeout(timer);$('#toast').hidden=false;$('#toast').textContent=t;timer=setTimeout(()=>$('#toast').hidden=true,4200)}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{message(tr('Stockage local indisponible. Garde cet onglet ouvert.'))}}
function read(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
const draftKey='mr-draft-v1'
showNames=!!read('names')
function dialog(title,content,submit,accept=tr('Valider')){
 modal.innerHTML=`<form><div class="line"><h2 id="modalTitle">${h(title)}</h2>${tiny('close',tr('Fermer'),'close')}</div>${content}<p role="alert"></p>${submit?`<button class="primary wide" type="submit">${accept}</button>`:''}</form>`
 modal.setAttribute('aria-labelledby','modalTitle')
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
 modal.querySelector('form').onsubmit=async e=>{
  e.preventDefault()
  if(!submit)return
  let b=e.submitter
  if(b)b.disabled=true
  try{await submit(new FormData(e.target))}catch(err){modal.querySelector('[role=alert]').textContent=err.message}finally{if(b)b.disabled=false}
 }
}
modal.onclick=e=>{if(e.target===modal)modal.close()}
const field=(label,key,value='',max=100,type='text',ph='',required=true)=>`<label>${label}<input autocomplete="off" name="${key}" maxlength="${max}" type="${type}" value="${h(value)}" placeholder="${h(ph)}" ${required?'required':''}></label>`
async function api(path,method='GET',body){
 if(window.API_PENDING)throw Error(tr('La publication attend la connexion à Cloudflare. Ton brouillon reste local.'))
 const res=await fetch(window.API_BASE+'/api/'+path,{method,signal:AbortSignal.timeout(20000),...(body?{body:JSON.stringify(body),headers:{'Content-Type':'application/json'}}:{})})
 if(!res.headers.get('content-type')?.includes('application/json'))throw Error(tr('API indisponible. Vérifie la configuration du serveur.'))
 const data=await res.json()
 if(!res.ok)throw Error(tr(data.error)||tr('Erreur du serveur'))
 return data
}
const anchor=(path,t,i,cls='')=>`<a class="btn ${cls}" href="#${path}">${i?icon(i):''}${t}</a>`
function languageSwitch(){
 const label=lang==='fr'?'Switch to English':'Passer en français'
 return '<button type="button" class="language" data-a="language" title="'+label+'" aria-label="'+label+'"><span lang="fr">FR</span><span lang="en">EN</span></button>'
}
function header(){
 $('header').innerHTML=`<nav class="wrap"><a class="brand" href="#accueil">${icon('logo')}<span>Manhwa<b>Rank</b></span></a><a class="nav ${current==='accueil'?'on':''}" href="#accueil">${tr('Accueil')}</a><a class="nav ${current==='galerie'?'on':''}" href="#galerie">Tier lists</a>${languageSwitch()}${btn('new',tr('Créer <span class="long">une tier list</span>'),'plus','primary')}</nav>`
}
function image(x,cls=''){
 return `<span class="picture ${cls}">${coverTag(x)}<span>${h(x.title)}</span></span>`
}
function cards(xs){
 return xs.map(x=>`<article><a href="#liste/${x.id}">${image(x.coverTitle?{...x,title:x.coverTitle}:x,'banner')}<span class="count">${icon('logo')}${x.size}${tr(' titres</span>')}<div class="info"><h3>${h(x.title)}</h3><div class="by">${icon('user')}${h(x.author)}${x.demo?tr('<span>Exemple</span>'):''}</div></div></a>${x.demo?'':tiny('delete:'+x.id,tr('Supprimer la liste'),'bin')}</article>`).join('')
}
function home(){
 main.innerHTML=`<section class="hero"><div class="wrap"><h1>${tr('Crée ta tier list<br><em>de manhwas.</em>')}</h1><p>${tr('Classe tes lectures et partage tes coups de cœur.')}</p><div class="actions">${btn('new',tr('Créer une tier list'),'plus','primary')}${anchor('galerie',tr('Explorer les listes'),'grid')}</div>${read(draftKey)?btn('resume',tr('Reprendre le brouillon'),'edit','ghost draft'):''}</div></section>
 <section class="wrap discover"><div class="line"><h2>${icon('fire')}<span id="latest">${tr('Tier lists à découvrir')}</span></h2><a href="#galerie" class="viewall">${tr('Tout voir')} ${icon('right')}</a></div><div class="cards" id="featured">${cards(examples)}</div></section>`
 api('lists').then(d=>{if(current==='accueil' && d.lists.length){$('#latest').textContent=tr('Dernières publications');$('#featured').innerHTML=cards(d.lists.slice(0,3))}}).catch(()=>{})
}
let generation=0
async function loadGallery(append=false){
 const n=++generation
 try{
  const {lists,more:m}=await api(`lists?q=${encodeURIComponent(query)}&offset=${append?gallery.length:0}`)
  if(n!==generation||current!=='galerie')return
  more=m;gallery=append?[...gallery,...lists]:lists
  const demos=examples.filter(x=>x.title.toLowerCase().includes(query.toLowerCase()))
  $('#results').innerHTML=(gallery.length?`<div class="cards">${cards(gallery)}</div>`:`<p class="empty">${query?tr('Aucune publication trouvée.'):tr('Pas encore de publication. Crée la première tier list !')}</p>`)+(more?btn('more',tr('Afficher la suite'),'','wide'):demos.length?`<h2 class="section">${tr('Exemples')}</h2><div class="cards">${cards(demos)}</div>`:'')
 }catch(e){if($('#results'))$('#results').innerHTML=`<p class="empty">${window.API_PENDING?tr('La galerie publique attend la connexion à Cloudflare.'):tr('Galerie indisponible.')+' '+btn('retry',tr('Réessayer'))}</p><div class="cards">${cards(examples)}</div>`}
}
function browse(initial=''){
 query=initial
 main.innerHTML=`<section class="wrap page"><div class="line"><h1>${tr('Tier lists publiques')}</h1>${search('query',tr('Rechercher un titre ou un ID'))}</div><div id="results">${tr('Chargement…')}</div></section>`
 $('#query').value=query
 let t
 $('#query').oninput=e=>{query=e.target.value.trim();clearTimeout(t);t=setTimeout(()=>loadGallery(),180)}
 loadGallery()
}
function go(path){modal.close();if(location.hash==='#'+path)route();else location.hash=path}
async function route(){
 const n=++serial
 modal.close();edit=false;board=null;window.scrollTo(0,0)
 const [p,id]=location.hash.slice(1).split('/')
 current=p||'accueil';header()
 if(p==='galerie')return browse()
 if(p==='creation'){
  edit=true;board=read(draftKey)||blank();historyStack=[];draw();fillMissing();return
 }
 if(p==='liste' && /^(demo[012]|[A-Z0-9]{10})$/.test(id)){
  main.innerHTML=`<section class="wrap page">${tr('Chargement…')}</section>`
  try{const x=examples.find(v=>v.id===id)||await api('lists/'+id);if(n===serial){board=structuredClone(x);draw()}}
  catch(e){if(n===serial)main.innerHTML=`<div class="wrap page"><h2>${h(e.message)}</h2>${anchor('galerie',tr('Retour à la galerie'),'back')}</div>`}
  return
 }
 home()
}


const group=i=>i<0?board.pool:board.rows[i].items
const all=()=>[...board.rows.flatMap(r=>r.items),...board.pool]
const ink=c=>[.299,.587,.114].reduce((v,w,i)=>v+w*parseInt(c.slice(i*2+1,i*2+3),16),0)>149?'#160f20':'#fff'
function tile(x,k,j){
 return `<button type="button" class="tile" data-a="item:${k}:${j}" data-pos="${k}:${j}" draggable="${edit}" title="${h(x.title)}" aria-label="${h(x.title)}">${image(x)}${x.comment?icon('comment'):''}${showNames?`<span class="caption">${h(x.title)}</span>`:''}</button>`
}
function draw(){
 const filter=$('#filter')?.value||''
 const row=(r,i)=>`<div class="tier"><button class="tiername" style="background:${r.color};color:${ink(r.color)}" ${edit?`data-a="row:${i}" title="${tr('Nom et couleur')}"`:'disabled'}>${h(r.name)}</button><div class="slot" data-slot="${i}">${r.items.map((x,j)=>tile(x,i,j)).join('')}</div>${edit?`<aside>${tiny('up:'+i,tr('Monter'),'up',i===0?'disabled':'')}${tiny('row:'+i,tr('Personnaliser la ligne'),'edit')}${tiny('down:'+i,tr('Descendre'),'down',i===board.rows.length-1?'disabled':'')}</aside>`:''}</div>`
 main.innerHTML=`<section class="wrap page editor"><div class="line"><div><h1>${h(board.title||tr('Nouvelle tier list'))}</h1><p>${edit?`${all().length-board.pool.length}${tr(' sur ')}${all().length}${tr(' titres classés')}`:`${tr('Par ')}${h(board.author)} · ${board.demo?tr('Exemple illustré'):`ID ${board.id}`}`}</p></div>
 <div class="actions">${edit?btn('import',tr('Ajouter'),'plus')+btn('publish',tr('Publier'),'send','primary'):btn('share',tr('Copier le lien'),'share')+btn('modify',tr('Modifier'),'edit','primary')}</div></div>
 <div class="bar">${btn('names',showNames?tr('Masquer les titres'):tr('Afficher les titres'),'text','ghost')}${edit?btn('export',tr('Exporter'),'down','ghost')+btn('undo',tr('Annuler'),'undo','ghost',historyStack.length?'':'disabled')+btn('reset',tr('Réinitialiser'),'reset','ghost'):!board.demo?btn('delete:'+board.id,tr('Supprimer'),'bin','ghost'):''}</div>
 <div class="tiers">${board.rows.map(row).join('')}</div>
 ${edit?btn('addrow',tr('Ajouter une ligne'),'plus','wide dashed'):''}
 ${edit||board.pool.length?`<div class="line section"><h2>${tr('Non classés')} (${board.pool.length})</h2>${search('filter',tr('Rechercher un manhwa'))}</div><div class="slot pool" data-slot="-1">${board.pool.map((x,j)=>tile(x,-1,j)).join('')}${!board.pool.length&&edit?btn('import',tr('Ajouter des manhwas'),'plus','ghost'):''}</div>`:''}
 ${edit?'<p class="note" id="progress">'+(all().some(needsCover)?btn('catalog',tr('Chercher les couvertures sur MangaUpdates'),'search','ghost'):'')+'</p>':''}</section>`
 if($('#filter')){
  $('#filter').value=filter
  $('#filter').oninput=()=>$$('.pool .tile').forEach(t=>t.hidden=!t.title.toLowerCase().includes($('#filter').value.toLowerCase()))
  $('#filter').oninput()
 }
}
function persist(){save(draftKey,board)}
function change(fn){
 historyStack.push(JSON.stringify(board));if(historyStack.length>30)historyStack.shift()
 fn();modal.close();persist();draw()
}
function move(k,j,to,index){
 if(k===to && j===index)return
 change(()=>{const [x]=group(k).splice(j,1);group(to).splice(index==null?group(to).length:index-(k===to&&j<index?1:0),0,x)})
}
let drag
main.ondragstart=e=>{
 const el=e.target.closest('.tile')
 if(!edit||!el){e.preventDefault();return}
 drag=el.dataset.pos.split(':').map(Number)
 e.dataTransfer.setData('text/plain',el.dataset.pos);e.dataTransfer.effectAllowed='move'
 el.classList.add('moving')
}
function clearDrag(){for(const t of $$('.over,.before,.after'))t.classList.remove('over','before','after')}
main.ondragover=e=>{
 const slot=e.target.closest('[data-slot]')
 if(!drag||!slot)return
 e.preventDefault();clearDrag();slot.classList.add('over')
 const el=e.target.closest('.tile')
 if(el)el.classList.add(e.clientX<el.getBoundingClientRect().left+el.offsetWidth/2?'before':'after')
}
main.ondrop=e=>{
 e.preventDefault()
 const slot=e.target.closest('[data-slot]'),t=e.target.closest('.tile')
 if(slot&&drag)move(...drag,+slot.dataset.slot,t?+t.dataset.pos.split(':')[1]+Number(t.classList.contains('after')):null)
 drag=null;clearDrag()
}
document.addEventListener('dragend',()=>{drag=null;clearDrag();$('.moving')?.classList.remove('moving')})
function detail(i,j){
 const x=group(i)[j]
 const pic=image(x,'large')+(/\.mangaupdates\.com\//i.test(x.cover)?`<p style="text-align:center"><a href="https://www.mangaupdates.com/" target="_blank" rel="noreferrer">${tr('Couverture via MangaUpdates')}</a></p>`:'')
 if(!edit)return dialog(x.title,pic+`<p class="comment">${h(x.comment||tr('Aucun commentaire.'))}</p>`)
 dialog(x.title,pic+`<label>${tr('Commentaire public')} <small id="length">${x.comment.length}/100</small><textarea name="comment" maxlength="100" placeholder="${tr('Ton avis sur ce manhwa…')}">${h(x.comment)}</textarea></label>
 <label>${tr('Classement')}<select name="dest">${[...board.rows,{name:tr('Non classés')}].map((r,k)=>{let v=k===board.rows.length?-1:k;return `<option value="${v}" ${v===i?'selected':''}>${h(r.name)}</option>`}).join('')}</select></label>
 <details><summary>${tr('Modifier la couverture ou le titre')}</summary>${field(tr('Titre'),'title',x.title,400)}${field(tr('URL de l’image HTTPS'),'cover',x.cover.startsWith('art/')?'':x.cover,2048,'url','https://…',false)}</details>
 ${btn('remove:'+i+':'+j,tr('Retirer de la liste'),'bin','danger ghost')}`,f=>{
  const c=f.get('cover').trim(),title=f.get('title').trim()
  if(!title||c&&!coverURL(c))throw Error(tr('Vérifie le titre et l’URL HTTPS.'))
  change(()=>{x.title=title;x.comment=f.get('comment');x.cover=c|| (x.cover.startsWith('art/')?x.cover:'')
   if(+f.get('dest')!==i)group(+f.get('dest')).push(group(i).splice(j,1)[0])})
 },tr('Enregistrer'))
 $('textarea').oninput=e=>$('#length').textContent=e.target.value.length+'/100'
}
function colorDialog(index){
 const r=board.rows[index]||{name:'',color:'#af85ff'}
 dialog(index==null?tr('Ajouter une ligne'):tr('Personnaliser la ligne'),field(tr('Nom'),'name',r.name,40)+`
 <div id="sv"><i></i></div><input id="hue" type="range" min="0" max="359" aria-label="${tr('Teinte')}"><div class="actions"><span id="swatch"></span><input id="hex" maxlength="7" pattern="#[a-fA-F0-9]{6}" required aria-label="${tr('Couleur hexadécimale')}"></div>
 ${index!=null?btn('droprow:'+index,tr('Supprimer la ligne'),'bin','ghost danger',board.rows.length===1?'disabled':''):''}`,f=>{
  if(!f.get('name').trim())throw Error(tr('Donne un nom à cette ligne.'))
  change(()=>{r.name=f.get('name').trim();r.color=$('#hex').value;if(index==null)board.rows.push({...r,items:[]})})
 },tr('Enregistrer'))
 let H,S,V
 const sv=$('#sv'),hex=$('#hex'),hue=$('#hue')
 function paint(){
  sv.style.backgroundColor=`hsl(${H} 100% 50%)`
  sv.firstChild.style.cssText=`left:${100*S}%;top:${100-100*V}%`
  const channel=n=>{let k=(n+H/60)%6;return Math.round(255*V*(1-S*Math.max(0,Math.min(k,4-k,1)))).toString(16).padStart(2,'0')}
  hex.value='#'+[5,3,1].map(channel).join('')
  $('#swatch').style.background=hex.value
 }
 function parse(c){
  if(!/^#[a-f\d]{6}$/i.test(c))return
  const [a,b,d]=c.slice(1).match(/../g).map(s=>parseInt(s,16)/255)
  V=Math.max(a,b,d);let delta=V-Math.min(a,b,d);S=V?delta/V:0
  H=delta?(360+60*(V===a?(b-d)/delta:V===b?2+(d-a)/delta:4+(a-b)/delta))%360:0
  hue.value=H;paint()
 }
 hex.oninput=()=>parse(hex.value);parse(r.color)
 hue.oninput=()=>{H=+hue.value;paint()}
 sv.onpointerdown=e=>{sv.setPointerCapture(e.pointerId);sv.onpointermove(e)}
 sv.onpointermove=e=>{if(!sv.hasPointerCapture(e.pointerId))return
  const b=sv.getBoundingClientRect(),clip=x=>Math.min(1,Math.max(0,x))
  S=clip((e.clientX-b.left)/b.width);V=1-clip((e.clientY-b.top)/b.height);paint()}
}
function coverURL(raw){
 try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&u.href.length<=2048?u.href:''}catch{return ''}
}
function seriesTitle(slug){
 let title=slug.replace(/[-_]+/g,' ')
 for(let i=0;i<3;i++){
  try{const next=decodeURIComponent(title);if(next===title)break;title=next}catch{break}
 }
 return title.replace(/\\(['"])/g,'$1').trim()
}
function normalize(x){
 try{
 const u=new URL(x.url)
 if(u.protocol!=='https:'||!['www.demonicscans.org','demonicscans.org'].includes(u.host)||!/^\/(manga|title)\/[^/]+\/?$/.test(u.pathname)||u.href.length>749)return null
 const slug=seriesTitle(u.pathname.split('/')[2])
 const title=typeof x.title==='string' && !/…|\.\.\./.test(x.title)?x.title.trim():''
 return {url:'https://demonicscans.org'+u.pathname.replace(/\/$/,''),title:(title||slug).slice(0,400),cover:coverURL(x.cover||x.imageUrl||x.coverUrl),comment:''}
 }catch{return null}
}
function add(xs){
 const existing=new Map(all().map(x=>[x.url.toLowerCase(),x])), seen=new Set(existing.keys()),added=[],updated=new Map()
 for(const raw of xs){
  const x=normalize(raw)
  if(!x)continue
  const old=existing.get(x.url.toLowerCase())
  if(old && x.cover && (!old.cover||old.cover.startsWith('art/')))updated.set(old,x.cover)
  if(seen.has(x.url.toLowerCase()))continue
  seen.add(x.url.toLowerCase());added.push(x)
 }
 if(!added.length&&!updated.size)throw Error(tr('Aucun nouveau lien valide. Vérifie le format et les doublons.'))
 if(all().length+added.length>1500)throw Error(tr('Maximum de 1 500 œuvres par liste.'))
 change(()=>{updated.forEach((v,x)=>x.cover=v);board.pool.push(...added)})
 message(`${added.length}${tr(' ajout(s) · ')}${updated.size}${tr(' image(s) complétée(s) · ')}${xs.length-added.length-updated.size}${tr(' doublon(s) ou lien(s) ignoré(s)')}`)
 fillMissing()
}
const tried=new Set()
let running=false
async function fillMissing(alternate=false){
 if(running||!edit||window.API_PENDING)return
 running=true
 let fails=0
 const active=board
 while(edit && board===active && board){
  const x=all().find(v=>needsCover(v) && !tried.has(v.url))
  if(!x)break
  tried.add(x.url)
  if(!alternate && typeof location!=='undefined' && location.protocol==='https:' && !brokenCovers.has(coverKey(x)))continue
  if($('#progress'))$('#progress').textContent=tr('Recherche des couvertures…')
  try{
   const data=await api('cover?url='+encodeURIComponent(x.url)+(alternate?'&source=mu':''))
   if(coverURL(data.cover)&&edit&&board&&all().includes(x)&&needsCover(x)){
    x.cover=data.cover;fails=0;persist()
    const tile=$$('.tile').find(t=>{const [k,j]=t.dataset.pos.split(':').map(Number);return group(k)[j]===x})
    if(tile)tile.querySelector('.picture').outerHTML=image(x)
   }else fails++
  }catch{fails++}
  if(fails>=4 && alternate)break
  await new Promise(resolve=>setTimeout(resolve,alternate?2000:fails>=4?1200:450))
 }
 running=false
 if(edit&&board&&board!==active)return fillMissing()
 refreshCovers()
}
function refreshCovers(){
 if(!running&&$('#progress')&&edit&&board){const n=all().filter(needsCover).length
 $('#progress').innerHTML=n?`${n}${tr(' couverture(s) en attente ou indisponible(s). ')}`+btn('retrycover',tr('Réessayer'),'','ghost')+btn('catalog',tr('Chercher sur MangaUpdates'),'search','ghost'):''}
}
function importer(bulk=false){
 dialog(tr('Ajouter des manhwas'),`<div class="tabs">${btn('import',tr('Par lien'),'share',bulk?'':'selected')}${btn('bulk',tr('Fichier JSON'),'send',bulk?'selected':'')}</div>`+
 (bulk?`<label class="file">${tr('Choisir un fichier JSON')}<input required type="file" accept=".json,application/json" name="file"></label><p>${tr('Importe tes favoris Demonic Scans, complète les images avec le fichier index.json de ton dossier covers ou restaure une sauvegarde ManhwaRank dans une liste vide.')}</p>${btn('help',tr('Aide à l’importation'),'help','ghost')}`:
 field(tr('Lien Demonic Scans'),'url','',750,'url','https://demonicscans.org/manga/Magic-Emperor')+field(tr('URL de couverture (facultatif)'),'cover','',2048,'url','https://…',false)),async f=>{
 if(!bulk)return add([{url:f.get('url'),cover:f.get('cover')}])
 const file=f.get('file')
 if(file.size>5000000)throw Error(tr('Limite de 5 Mo.'))
 let xs
 try{xs=JSON.parse((await file.text()).replace(/^\uFEFF/,''))}catch{throw Error(tr('Fichier JSON illisible.'))}
 if(xs?.format==='manhwarank-v1'){
  if(all().length)throw Error(tr('Ouvre une liste vide pour restaurer un classement.'))
  const seen=new Set()
  const items=a=>a.map(v=>{
   const x=normalize(v)
   if(!x || seen.has(x.url))throw Error(tr('Fichier invalide ou doublon.'))
   seen.add(x.url)
   if(/^art\/demo[0-5]\.webp$/.test(v.cover))x.cover=v.cover
   x.comment=String(v.comment||'').slice(0,100)
   return x
  })
  if(!Array.isArray(xs.rows)||!xs.rows.length||xs.rows.length>40)throw Error(tr('Lignes invalides.'))
  const rows=xs.rows.map(r=>{
   if(!/^#[a-fA-F0-9]{6}$/.test(r.color))throw Error(tr('Couleur invalide.'))
   return {name:String(r.name).slice(0,40)||'Tier',color:String(r.color),items:items(r.items)}
  })
  const pool=items(xs.pool)
  if(seen.size>1500)throw Error(tr('Limite de 1 500 titres.'))
  change(()=>{board={rows,pool,title:String(xs.title||'').slice(0,100),author:String(xs.author||'').slice(0,48)}})
  return fillMissing()
 }
 if(xs && typeof xs==='object' && !Array.isArray(xs)){
  const entries=new Map(Object.entries(xs).map(([key,v])=>[key.toLowerCase(),v]))
  const fixes=[]
  for(const item of all()){
   const entry=entries.get(item.url.toLowerCase())
   if(!entry||!needsCover(item))continue
   const url=coverURL(entry.cover)
   if(url.startsWith(thumbBase)&&url!==item.cover)fixes.push([item,url])
  }
  if(!fixes.length)throw Error(tr('Aucune nouvelle adresse de couverture pour cette liste. Importe tes favoris avant index.json.'))
  change(()=>fixes.forEach(([item,url])=>item.cover=url))
  return message(fixes.length+tr(' adresse(s) de couverture mise(s) à jour.'))
 }
 if(!Array.isArray(xs))throw Error(tr('Le fichier doit contenir un tableau de favoris.'))
 add(xs)
 },bulk?tr('Importer'):tr('Ajouter'))
}
function help(){
 dialog(tr('Exporter tes favoris'),`<ol><li>${tr('Connecte-toi à Demonic Scans et ouvre tes')} <a href="https://demonicscans.org/bookmarks.php" target="_blank" rel="noreferrer">Bookmarks</a>.</li><li>${tr('Appuie sur F12 ou Fn + F12, puis ouvre la Console.')}</li><li>${tr('Lis le script ci-dessous. Il parcourt tes favoris et télécharge un JSON local. Exécute-le uniquement si tu le comprends.')}</li><li>${tr('Copie le script, colle-le dans la console puis appuie sur Entrée.')}</li><li>${tr('Laisse l’onglet ouvert jusqu’au téléchargement. Vérifie le total puis importe le fichier ici.')}</li></ol><textarea readonly id="script"></textarea>${btn('script',tr('Copier le script'),'copy','primary wide')}${btn('bulk',tr('Retour à l’import'),'back','ghost')}`)
 $('#script').value='('+exportBookmarks.toString()+')()'
}


function publish(){
 if(window.API_PENDING)return dialog(tr('Publication en attente'),tr('<p>La connexion à Cloudflare reste à configurer. Ton brouillon est enregistré sur cet appareil. Tu peux aussi l’exporter en JSON.</p>'))
 if(!all().length)return message(tr('Ajoute au moins un manhwa.'))
 const canReplace=board.id&&!board.demo
 dialog(tr('Publier la tier list'),(canReplace?`<label>${tr('Mode de publication')}<select name="mode"><option value="new">${tr('Créer une nouvelle tier list')}</option><option value="replace">${tr('Remplacer la liste d’origine')}</option></select></label>`:'')+field(tr('Titre'),'title',board.title)+field(tr('Auteur'),'author',board.author,48)+`<div id="secret">${field(tr('Choisis un code de modification'),'code','',128,'password')}</div><p>${tr('Les titres, les commentaires et les œuvres non classées seront publics. Garde ton code pour les modifications.')}</p>`,async f=>{
  const replace=f.get('mode')==='replace'
  const {id}=await api(replace?'lists/'+board.id:'lists',replace?'PUT':'POST',{rows:board.rows,pool:board.pool,revision:board.revision,title:f.get('title'),author:f.get('author'),code:f.get('code')})
  try{localStorage.removeItem(draftKey)}catch{}
  go('liste/'+id);message(tr('Liste publiée · ')+id)
 },tr('Publier'))
 if(canReplace)$('[name=mode]').onchange=e=>$('#secret').innerHTML=field(e.target.value==='new'?tr('Choisis un code de modification'):tr('Code de l’auteur'),'code','',128,'password')
}
function removeList(id){
 dialog(tr('Supprimer cette tier list ?'),`<p>${tr('Cette action est définitive.')}</p>${field(tr('Code de l’auteur ou de l’administrateur'),'code','',128,'password')}`,async f=>{
  await api('lists/'+id,'DELETE',{code:f.get('code')});go('galerie');message(tr('Tier list supprimée.'))
 },tr('Supprimer'))
}
function start(data){
 const begin=()=>{save(draftKey,data);go('creation')}
 if(!read(draftKey))return begin()
 dialog(tr('Un brouillon existe déjà'),`<p>${tr('Continuer remplacera le brouillon de ce navigateur.')}</p>${btn('resume',tr('Reprendre le brouillon'),'edit','wide')}`,begin,tr('Remplacer le brouillon'))
}
async function copy(text){
 try{await navigator.clipboard.writeText(text);message(tr('Copié dans le presse-papiers.'))}
 catch{if(!modal.open||!$('#script'))dialog(tr('Copier le lien'),'<textarea id="script" readonly></textarea>');$('#script').value=text;$('#script').select();message(tr('Utilise Ctrl+C ou Copier.'))}
}
document.addEventListener('click',e=>{
 const action=e.target.closest('[data-a]')?.dataset.a
 if(!action)return
 const [a,k,l]=action.split(':'),i=+k,j=+l
 switch(a){
  case 'language':{
   lang=lang==='fr'?'en':'fr'
   document.documentElement.lang=lang
   save('mr-language',lang)
   $('#toast').hidden=true
   header()
   if(board){draw();refreshCovers()}
   else if(current==='galerie')browse($('#query')?.value||'')
   else if(current==='accueil')home()
   else route()
   $('button.language').focus({preventScroll:true})
   return
  }
  case 'new':return start(blank())
  case 'resume':return go('creation')
  case 'modify':return start(structuredClone(board))
  case 'close':return modal.close()
  case 'share':return copy(location.href)
  case 'script':return copy($('#script').value)
  case 'retry':return loadGallery()
  case 'more':return loadGallery(true)
  case 'delete':return removeList(k)
  case 'names':showNames=!showNames;save('names',showNames);return draw()
  case 'item':return detail(i,j)
 }
 if(!edit)return
 switch(a){
  case 'export':{
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'manhwarank-v1',rows:board.rows,pool:board.pool,title:board.title,author:board.author},null,2)],{type:'application/json'}))
   a.download='mon-classement.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);return
  }
  case 'publish':return publish()
  case 'import':return importer()
  case 'bulk':return importer(true)
  case 'help':return help()
  case 'catalog':return dialog(tr('Chercher les couvertures manquantes'),tr('<p>Les titres sans image seront recherchés sur MangaUpdates, à partir de leur lien. Aucun commentaire ni chapitre lu ne sera transmis. Vérifie les images proposées avant de publier.</p>'),()=>{modal.close();tried.clear();fillMissing(true)},tr('Rechercher'))
  case 'retrycover':tried.clear();draw();return fillMissing()
  case 'remove':change(()=>group(i).splice(j,1));return message(tr('Œuvre retirée. Utilise Annuler pour la rétablir.'))
  case 'reset':return dialog(tr('Réinitialiser le classement ?'),tr('<p>Toutes les œuvres reviendront parmi les non-classés. Les commentaires seront conservés.</p>'),()=>change(()=>board.rows.forEach(r=>board.pool.push(...r.items.splice(0)))),tr('Réinitialiser'))
  case 'undo':if(historyStack.length){board=JSON.parse(historyStack.pop());persist();draw()}return
  case 'row':return colorDialog(i)
  case 'addrow':return board.rows.length<40?colorDialog():message(tr('Maximum de 40 lignes.'))
  case 'droprow':return change(()=>board.pool.push(...board.rows.splice(i,1)[0].items))
  case 'up':case 'down':return change(()=>board.rows.splice(i+(a==='up'?-1:1),0,board.rows.splice(i,1)[0]))
 }
})
window.addEventListener('hashchange',route)
route()

