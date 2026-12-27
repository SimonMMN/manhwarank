"""Captures GitHub Actions, indépendantes du catalogue local."""
from pathlib import Path
from urllib.parse import urlsplit
import hashlib, json, os, re, sys, time

root = Path(__file__).resolve().parents[1]
folder = root / 'cloud-covers'
index = folder / 'index.json'
default = 'Magic-Emperor,Player,Hero-Has-Returned,Reaper-of-the-Drifting-Moon,The-Great-Mage-Returns-After-4000-Years'

def series():
    slugs = list(dict.fromkeys(x.strip() for x in (os.getenv('SERIES') or default).split(',')))
    if len(slugs)>150 or not all(re.fullmatch(r'[A-Za-z0-9_%~-]{1,400}',s) for s in slugs):
        raise ValueError('Identifiants invalides')
    return ['https://demonicscans.org/manga/'+s for s in slugs]

# Adresses de couvertures relevées sur les cinq fiches publiques.
verified = {slug: 'https://readermc.org/images/thumbnails/'+slug.replace('-', '%20')+'.webp'
            for slug in default.split(',')}

def direct_image(page,url):
    slug=url.rsplit('/',1)[1]
    response=page.goto(verified[slug],wait_until='load',timeout=20000)
    if not response or not response.ok or not response.headers.get('content-type','').startswith('image/'):
        raise ValueError(f'CDN HTTP {response.status if response else "?"}')
    image=page.locator('img').first
    page.wait_for_function("document.images[0]?.naturalWidth >= 80 && document.images[0].naturalHeight >= 100",timeout=6000)
    data=image.screenshot(type='jpeg',quality=89,timeout=8000)
    name=hashlib.sha256(data).hexdigest()+'.jpg'
    (folder/name).write_bytes(data)
    return dict(title=slug.replace('-', ' '),file=name)

def capture():
    sys.path.insert(0,str(root))
    import miniatures
    folder.mkdir(exist_ok=False)
    miniatures.out = folder
    data = {}
    urls = series()
    with miniatures.sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={'width':1366,'height':900})
        for url in urls:
            try:
                entry = direct_image(page,url) if url.rsplit("/",1)[1] in verified else miniatures.capture(page,url)
                data[url] = {'title':entry['title'],'file':entry['file']}
                index.write_text(json.dumps(data,indent=2),encoding='utf8')
                print('OK',url,flush=True)
            except Exception as exc:
                print('Échec',url,str(exc).splitlines()[0],flush=True)
                if str(exc).endswith(('HTTP 403','HTTP 429')): break
            time.sleep(2)
        browser.close()
    print(len(data),'captures sur',len(urls))
    if not data: raise SystemExit(1)

def save():
    account,key,secret = [os.getenv(k) for k in ('R2_ACCOUNT_ID','R2_ACCESS_KEY_ID','R2_SECRET_ACCESS_KEY')]
    if not all((account,key,secret)):
        print('::warning::R2 non configuré. Captures dans l’artefact uniquement.')
        return
    if not re.fullmatch('[a-f0-9]{32}',account): raise ValueError('Compte invalide')
    import boto3
    client=boto3.client('s3',region_name='auto',endpoint_url=f'https://{account}.r2.cloudflarestorage.com',
                        aws_access_key_id=key,aws_secret_access_key=secret)
    for url,entry in json.loads(index.read_text()).items():
        name=entry['file']
        if not re.fullmatch(r'[a-f0-9]{64}\.jpg',name): raise ValueError('Fichier invalide')
        image=(folder/name).read_bytes()
        if len(image)>2097152 or not image.startswith(b'\xff\xd8\xff') or hashlib.sha256(image).hexdigest()+'.jpg'!=name:
            raise ValueError('Capture invalide')
        ident=hashlib.sha256(urlsplit(url).path.lower().encode()).hexdigest()
        try:
            client.put_object(Bucket='manhwarank-covers',Key='series/'+ident,Body=image,ContentType='image/jpeg',IfNoneMatch='*')
        except client.exceptions.ClientError as exc:
            if exc.response['ResponseMetadata']['HTTPStatusCode']!=412: raise
        print('R2',url)

if __name__=='__main__':
    save() if '--save' in sys.argv else capture()
