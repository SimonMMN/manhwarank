// Exécuté uniquement par le lecteur dans sa propre page de favoris.
async function exportBookmarks() {
  if (!/^(www\.)?demonicscans\.org$/.test(location.hostname) || !location.pathname.startsWith('/bookmarks'))
    throw Error('Ouvre la page Bookmarks de Demonic Scans.')
  const found = new Map(), wait = ms => new Promise(resolve => setTimeout(resolve, ms))
  const clean = s => (s || '').replace(/\s+/g,' ').trim()
  let idle = 0, last = ''
  for (let step=0; step<500 && idle<7; step++) {
    const rows = document.querySelectorAll('li.book-elements')
    for (const row of rows) {
      const a = Array.from(row.querySelectorAll('a[href]')).find(el => el.origin===location.origin && /^\/(manga|title)\/[^/]+\/?$/.test(el.pathname))
      if (!a) continue
      const url = a.origin + a.pathname, img = row.querySelector('img')
      const slug = decodeURIComponent(a.pathname.split('/')[2]).replace(/[-_]+/g,' ')
      const title = [a.title, a.innerText, img?.alt].map(clean).find(s=>s && !/(\.\.\.|…|^cover$|^image$)/i.test(s) && s.length>=slug.length-4) || slug
      const raw = img?.dataset.src || img?.dataset.original || img?.dataset.lazySrc || img?.currentSrc || img?.src
      let cover = found.get(url)?.cover || ''
      if (raw && !/placeholder|loading|blank\./i.test(raw)) {
        try {
          const u = new URL(raw,location.href)
          if (u.protocol==='https:' && !u.username && !u.password) cover = u.origin + u.pathname
        } catch {}
      }
      const lines = row.innerText.split('\n').map(clean).filter(Boolean)
      const idx = lines.findIndex(s=>/^Last Chapter Read/i.test(s))
      const read = lines.join(' ').match(/Last Chapter Read:\s*([\d.]+)/i)?.[1]
      const latest = lines.join(' ').match(/Last Chapter Uploaded:\s*([\d.]+)/i)?.[1]
      found.set(url,{title,url,cover,genres:idx>1 ? lines[idx-1] : '',read,latest})
    }
    const root = document.scrollingElement
    let box = rows[0]?.parentElement
    while(box && box!==root && !(box.scrollHeight>box.clientHeight && /(auto|scroll)/.test(getComputedStyle(box).overflowY))) box=box.parentElement
    box ||= root
    const key = [found.size,box.scrollHeight,box.scrollTop].join('/')
    idle = key===last ? idle+1 : 0
    last=key
    console.log(found.size,'titres récupérés')
    box.scrollBy(0,Math.max(550,box.clientHeight*.92))
    await wait(idle ? 1550 : 550)
  }
  if (!found.size) throw Error('Aucun favori détecté. Vérifie la page et ta connexion.')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify([...found.values()],null,2)],{type:'application/json'}))
  a.download='demonicscans_bookmarks.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  console.log('Export terminé. Vérifie le total avec tes favoris.',found.size)
}
