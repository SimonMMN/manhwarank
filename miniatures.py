"""Capture ciblée des fiches DemonicScans et mise à jour du catalogue statique."""
import argparse, json, hashlib, re, time
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
out = root / 'docs' / 'covers'
index = out / 'index.json'
selector = 'img.border-box[alt][src*="/images/thumbnails/"]'

def capture(page, url):
    res = page.goto(url, wait_until='domcontentloaded', timeout=30000)
    if not res or not res.ok:
        raise ValueError(f'HTTP {res.status if res else "?"}')
    page.wait_for_function("""s => [...document.querySelectorAll(s)].some(i =>
        i.alt.trim()===document.querySelector('h1')?.innerText.trim() &&
        i.complete && i.naturalWidth>=80 && i.clientHeight>=100)""", arg=selector, timeout=15000)
    title = page.locator('h1').first.inner_text().strip()
    image = page.locator(selector).and_(page.get_by_alt_text(title, exact=True)).first
    image.scroll_into_view_if_needed()
    if not image.evaluate("""i=>{const r=i.getBoundingClientRect();return [.2,.5,.8].every(y=>
        document.elementFromPoint(r.left+r.width/2,r.top+r.height*y)===i)}"""):
        raise ValueError('Image masquée')
    data = image.screenshot(type='jpeg', quality=89, animations='disabled', timeout=8000)
    name = hashlib.sha256(data).hexdigest()+'.jpg'
    if not (out/name).exists():
        (out/name).write_bytes(data)
    return dict(title=title, file=name, cover=image.evaluate('i=>i.currentSrc'))

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('json', nargs='?', default=root/'demonicscans_bookmarks.json', type=Path)
    parser.add_argument('--all',action='store_true')
    parser.add_argument('--force',action='store_true')
    args=parser.parse_args()
    urls={}
    for row in json.loads(args.json.read_text(encoding='utf-8-sig')):
        url=row['url'].rstrip('/')
        if re.fullmatch(r'https://demonicscans\.org/manga/[^/?#\s\\]+',url):
            urls[url.lower()]=url
    if not args.all:
        magic='https://demonicscans.org/manga/Magic-Emperor'
        urls=dict(list({magic.lower():magic,**urls}.items())[:5])
    out.mkdir(exist_ok=True)
    catalog=json.loads(index.read_text('utf8')) if index.exists() else {}
    errors=0
    with sync_playwright() as pw:
        browser=pw.chromium.launch()
        page=browser.new_page(viewport={'width':1366,'height':900})
        for i,(key,url) in enumerate(urls.items(),1):
            print(i,len(urls),url,flush=True)
            if not args.force and key in catalog and (out/catalog[key]['file']).is_file():
                continue
            try:
                entry=capture(page,url)
                catalog[key]=entry
                tmp=index.with_suffix('.tmp')
                tmp.write_text(json.dumps(catalog,indent=2),encoding='utf8')
                tmp.replace(index)
                print(entry['file'])
            except Exception as exc:
                errors+=1
                print(str(exc).splitlines()[0])
                if str(exc) in ('HTTP 403','HTTP 429'): break
            time.sleep(1.5)
        browser.close()
    print(len(catalog),'fiches en cache,',errors,'erreurs')
    if errors: raise SystemExit(1)

if __name__=='__main__':
    main()
