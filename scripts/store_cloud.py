"""Transfert des seuls JPEG produits par le job capture, sans clé permanente."""
import base64
from urllib.error import HTTPError
import hashlib, json, os, re, time
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

api='https://manhwarank.simon-minyem-mi-ngui-cbe.workers.dev/api/capture'
folder=Path('cloud-covers')
stamp=0
for url,entry in json.loads((folder/'index.json').read_text()).items():
    match=re.fullmatch(r'https://demonicscans\.org/manga/([A-Za-z0-9_%~-]{1,400})',url)
    name=entry['file']
    if not match or not re.fullmatch(r'[a-f0-9]{64}\.jpg',name): raise ValueError('Index invalide')
    data=(folder/name).read_bytes()
    if not data.startswith(b'\xff\xd8\xff') or hashlib.sha256(data).hexdigest()+'.jpg'!=name:
        raise ValueError('JPEG invalide')
    if not stamp or time.monotonic()-stamp>180:
        stamp=time.monotonic()
        endpoint=os.environ['ACTIONS_ID_TOKEN_REQUEST_URL']+'&'+urlencode({'audience':api})
        req=Request(endpoint,headers={'Authorization':'Bearer '+os.environ['ACTIONS_ID_TOKEN_REQUEST_TOKEN']})
        with urlopen(req,timeout=20) as res: token=json.load(res)['value']
        print('::add-mask::'+token,flush=True)
        claims=json.loads(base64.urlsafe_b64decode(token.split('.')[1]+'==='))
        print('Contexte public', {k:claims.get(k) for k in ('repository_id','ref','workflow_ref','event_name')})
    req=Request(api+'?'+urlencode({'slug':match[1]}),data=data,method='PUT',
                headers={'User-Agent':'ManhwaRank-GitHub-Actions/1.0','Authorization':'Bearer '+token,'Content-Type':'image/jpeg'})
    try:
        response=urlopen(req,timeout=30)
    except HTTPError as exc:
        print('Transfert refusé',exc.code,exc.headers.get('Content-Type'),exc.headers.get('cf-ray'))
        raise
    with response as res:
        if res.status not in (201,204): raise ValueError('Réponse inattendue')
        print('R2',res.status,match[1])
    with urlopen(api.replace('/capture','/series-cover')+'?'+urlencode({'url':url}),timeout=30) as res:
        if not res.headers.get_content_type().startswith('image/'): raise ValueError('Lecture impossible')
        body=res.read()
        if len(body)<64: raise ValueError('Image vide')
        print('Lecture OK',match[1],len(body))
