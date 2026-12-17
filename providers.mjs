import {check,configFor,auth} from './engine.mjs'
import {randomUUID} from 'node:crypto'

export const bases={
  OpenAI:'https://api.openai.com/v1',Claude:'https://api.anthropic.com/v1',
  Gemini:'https://generativelanguage.googleapis.com/v1beta/openai',
  OpenRouter:'https://openrouter.ai/api/v1',Groq:'https://api.groq.com/openai/v1',
  DeepSeek:'https://api.deepseek.com',Custom:'',Ollama:'http://127.0.0.1:11434',llama:'http://127.0.0.1:8080/v1'
}
export function providerBook(store,localOnly,sensitive){
  const keys=new Map(),status=new Map()
  const list=()=>store.read().providers||[]
  function loopback(base){
    try{return ['127.0.0.1','[::1]'].includes(new URL(base).hostname)}
    catch{return false}
  }
  function build(p,key){
    check(Object.hasOwn(bases,p.kind),'Unsupported provider.')
    let url
    try{url=new URL(p.base)}catch{check(false,'Invalid API base.')}
    const local=loopback(p.base)
    check(['Custom','llama','Ollama'].includes(p.kind)||p.base===bases[p.kind],'Check the provider base.')
    check(local||(!localOnly&&url.protocol==='https:'),'Remote connection disabled.')
    check(!['Ollama','llama'].includes(p.kind)||local,'Choose a loopback server.')
    const c=configFor({NOTX_PROVIDER:p.kind==='Ollama'?'ollama':'openai',NOTX_MODEL:p.model,
      NOTX_API_BASE:p.base,NOTX_API_KEY:key,NOTX_STREAM:p.stream?'1':'0',NOTX_ANSWER_ONLY:p.answerOnly?'1':'0'})
    if(p.kind==='Claude'){c.adapter='claude';c.url=p.base+'/messages'}
    return {...c,account:p.id,scope:p.scope,label:p.label,base:p.base,sensitive}
  }
  function edit(d){
    const all=list()
    if(d.type==='providerAdd'){
      check(all.length<16&&Object.hasOwn(bases,d.kind),'Choose a supported provider (limit 16).')
      const base=['Custom','llama','Ollama'].includes(d.kind)?d.base:bases[d.kind]
      check(typeof base==='string'&&base.length<=300&&/^https?:\/\/[\w.:[\]-]+(?:\/[\w.-]+)*\/?$/.test(base),'Use an API base without credentials or query parameters.')
      check(typeof d.label==='string'&&/^[\p{L}\p{M}\p{N} _.-]{1,50}$/u.test(d.label)&&d.label.trim()&&!all.some(p=>p.label===d.label.trim()),'Choose a unique provider name.')
      check(typeof d.model==='string'&&d.model,'Enter a model ID.')
      const p={id:randomUUID(),scope:randomUUID(),kind:d.kind,base:base.replace(/\/$/,''),model:d.model,label:d.label.trim(),stream:d.stream===true,answerOnly:d.answerOnly!==false}
      build(p)
      check(!sensitive(JSON.stringify(p)),'Remove credentials from metadata.')
      store.change(s=>{s.providers=[...all,p]})
      return
    }
    const p=all.find(x=>x.id===d.id)
    check(p,'Provider unavailable.',409)
    if(d.type==='providerUse'){
      const next={...p,model:d.model??p.model}
      check(typeof next.model==='string'&&next.model&&!sensitive(next.model),'Check model ID.')
      const config=build(next,keys.get(p.id))
      check(config.key||['127.0.0.1','[::1]'].includes(new URL(p.base).hostname),'Enter a session key first.')
      store.change(s=>{s.providers=s.providers.map(x=>x.id===p.id?next:x)})
      status.delete(p.id)
      return config
    }
    if(d.type==='providerKey'){
      check(!d.key||!localOnly||loopback(p.base),'Hosted providers are disabled.',403)
      check(typeof d.key==='string'&&(!d.key||/^[!-~]{8,4096}$/.test(d.key)),'Check the session key.')
      check(!d.key||![...keys].some(([id,key])=>id!==p.id&&key===d.key),'Use a separate key for each configuration.')
      check(!d.key||!JSON.stringify(store.read()).includes(d.key),'Key matches saved data. Rotate it before use.')
      store.change(s=>{s.providers.find(x=>x.id===p.id).scope=randomUUID()})
      if(d.key)keys.set(p.id,d.key)
      else keys.delete(p.id)
    }else{
      check(d.type==='providerDelete','Unknown action.')
      store.change(s=>{s.providers=s.providers.filter(x=>x.id!==p.id)})
      keys.delete(p.id)
    }
    status.delete(p.id)
  }
  return {edit,status,contains:text=>Array.from(keys.values()).some(k=>text.includes(k)),
    view:()=>list().map(({id,label,kind,base,model,answerOnly,stream})=>({id,label,kind,base,model,answerOnly,stream,...(localOnly&&!loopback(base)?{disabled:true}:{}),hasKey:keys.has(id),status:status.get(id)||'Untested'}))}
}
export async function discover(c,transport,signal){
  const res=await transport(c.base+(c.adapter==='ollama'?'/api/tags':'/models'),{headers:auth(c),redirect:'error',signal})
  if(!res.ok){void res.body?.cancel();check(false,'Discovery unavailable. Enter a model manually.',502)}
  const chunks=[]
  let size=0
  for await(const chunk of res.body){
    signal.throwIfAborted()
    check((size+=chunk.length)<=4000000,'Model list too large.',502)
    chunks.push(chunk)
  }
  const data=JSON.parse(Buffer.concat(chunks).toString())
  const ids=(data.data||data.models||[]).map(x=>x.id||x.name).filter(x=>typeof x==='string'&&/^[a-zA-Z0-9._:/+-]{1,150}$/.test(x)&&!c.sensitive(x))
  return ids.slice(0,500)
}
