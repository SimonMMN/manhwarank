import vm from 'node:vm'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const storage=new Map()
function load(){
 const nodes={},handlers={}
 const document={documentElement:{},querySelector:key=>nodes[key]??={close(){},focus(){}},querySelectorAll:()=>[],addEventListener:(k,v)=>handlers[k]=v}
 const ctx=vm.createContext({needsCover:()=>false,document,location:{hash:'#creation'},window:{addEventListener(){},scrollTo(){}},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}})
 for(const name of ['language','app'])vm.runInContext(readFileSync('docs/'+name+'.js','utf8'),ctx)
 return {ctx,nodes,toggle:()=>handlers.click({target:{closest:()=>({dataset:{a:'language'}})}})}
}
const {ctx,nodes,toggle}=load()
assert.match(nodes.main.innerHTML,/Publier/)
vm.runInContext("board.title='Mon classement';board.rows[0].name='Mes favoris';persist()",ctx)
toggle()
assert.match(nodes.main.innerHTML,/Publish/)
assert.match(nodes.main.innerHTML,/Mon classement/)
assert.match(nodes.main.innerHTML,/Mes favoris/)
assert.match(nodes.header.innerHTML,/Home/)
assert.match(load().nodes.main.innerHTML,/Publish/)
toggle()
assert.match(nodes.main.innerHTML,/Publier/)
console.log('OK FR/EN, persistance, titre et rang personnalisés')
