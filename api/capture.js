import {createRemoteJWKSet,jwtVerify} from 'jose'
const issuer='https://token.actions.githubusercontent.com'
const keys=createRemoteJWKSet(new URL(issuer+'/.well-known/jwks'))
const audience='https://manhwarank.simon-minyem-mi-ngui-cbe.workers.dev/api/capture'
export async function upload(req,env){
 const auth=req.headers.get('authorization')||''
 if(!auth.startsWith('Bearer '))return new Response(null,{status:401})
 let payload
 try{
  ;({payload}=await jwtVerify(auth.slice(7),keys,{issuer,audience,algorithms:['RS256'],maxTokenAge:'5m',requiredClaims:['exp','iat']}))
 }catch{return new Response(null,{status:401})}
 if(String(payload.repository_id)!=='1514240803'||payload.ref!=='refs/heads/main'||
    (payload.workflow_ref||'').toLowerCase()!=='simonmmn/manhwarank/.github/workflows/miniatures.yml@refs/heads/main'||
    !['push','workflow_dispatch'].includes(payload.event_name))return new Response(null,{status:403})
 const slug=new URL(req.url).searchParams.get('slug')
 if(!slug||!/^[a-z0-9_%~-]{1,400}$/i.test(slug)||req.headers.get('content-type')!=='image/jpeg'||
    !(Number(req.headers.get('content-length'))>0&&Number(req.headers.get('content-length'))<=2097152))return new Response(null,{status:400})
 const data=await req.arrayBuffer()
 const bytes=new Uint8Array(data)
 if(bytes.length<64||bytes[0]!==255||bytes[1]!==216||bytes[2]!==255||bytes.at(-2)!==255||bytes.at(-1)!==217)return new Response(null,{status:422})
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('/manga/'+slug.toLowerCase()))
 const id=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')
 const result=await env.COVERS.put('series/'+id,data,{httpMetadata:{contentType:'image/jpeg'},onlyIf:{etagDoesNotMatch:'*'}})
 return new Response(null,{status:result?201:204})
}
