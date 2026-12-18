// Optional live evaluation. Only a numeric loopback provider, no credentials or filesystem tools.
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {start} from '../server.mjs'

const [, ,port,model,adapter='openai',mode='stream']=process.argv
assert(model&&/^[0-9]+$/.test(port||'')&&Number.isInteger(+port)&&+port>=1024&&+port<=65535&&
  ['openai','ollama'].includes(adapter)&&['stream','regular'].includes(mode),
  'Use port, model name, optional openai|ollama and stream|regular')
const base='http://127.0.0.1:'+Number(port)+(adapter==='openai'?'/v1':'')
const expected=base+(adapter==='openai'?'/chat/completions':'/api/chat')
const media=mode==='regular'?/^application\/json(?:;|$)/i:
  adapter==='ollama'?/^application\/(?:x-)?ndjson(?:;|$)/i:/^text\/event-stream(?:;|$)/i
const folder=mkdtempSync(join(tmpdir(),'notx-live-'))
let app
try{
  app=await start({port:0,folder,env:{NOTX_LOCAL_ONLY:'1',NOTX_MODEL:model,NOTX_PROVIDER:adapter,
    NOTX_API_BASE:base,NOTX_OUTPUT_TOKENS:'192',
    NOTX_STREAM:mode==='stream'?'1':'0',NOTX_MAX_TOOL_CALLS:'3',NOTX_MAX_ACTIVE_MS:'90000'},
    transport:async(url,options)=>{
      assert.equal(url,expected)
      assert.equal(options.redirect,'error')
      assert.equal(JSON.parse(options.body).stream,mode==='stream')
      const response=await fetch(url,options)
      if(response.ok&&!media.test(response.headers.get('content-type')||'')){
        if(response.body)void response.body.cancel().catch(()=>{})
        throw Error('Unexpected provider response format for '+adapter+' '+mode)
      }
      return response
    }})
}catch(error){
  rmSync(folder,{recursive:true,force:true})
  throw error
}
try{
  const headers={origin:app.origin,'x-notx':'web','content-type':'application/json'}
  async function post(path,data){
    const response=await fetch(app.origin+path,{method:'POST',headers,body:JSON.stringify(data)})
    assert.equal(response.status,200)
    return response
  }
  const login=await post('/login',{key:new URL(app.url).hash.slice(1)})
  headers.cookie=login.headers.get('set-cookie').split(';')[0]
  headers['x-notx-session']=(await login.json()).apiProof
  const action=async data=>(await post('/action',data)).json()
  async function evaluate(label,goal,verify){
    const {id}=await action({type:'run',goal})
    const deadline=Date.now()+100000
    while(Date.now()<deadline){
      await wait(100)
      const r=(await (await fetch(app.origin+'/state',{headers})).json()).runs.find(x=>x.id===id)
      if(label==='cancel'&&r.status==='running'&&r.usage.modelCalls){await action({type:'cancel',id});continue}
      if(['running','queued'].includes(r.status))continue
      const pass=r.status===(label==='cancel'?'cancelled':'completed')&&verify(r)
      console.log(JSON.stringify({adapter,mode,label,pass,status:r.status,calls:r.usage.modelCalls,tools:r.usage.tools,steps:r.steps?.map(s=>s.status),characters:r.answer?.length}))
      if(!pass)process.exitCode=1
      if(r.status==='approval')await action({type:'cancel',id})
      return
    }
    assert.fail('Live evaluation timed out')
  }
  await action({type:'style',tone:'witty',length:'brief',sarcasm:'light'})
  await evaluate('English','Reply with just the word Ready.',r=>r.answer.trim()==='Ready')
  await evaluate('Hindi','केवल एक शब्द लिखें: नमस्ते',r=>r.answer.trim()==='नमस्ते')
  await evaluate('plan','Use the calc tool to multiply 137 by 29, then return just the result. Include a two-step plan in the tool request.',r=>
    r.answer.trim()==='3973'&&r.usage.tools===1&&r.plan?.length>=2&&r.steps?.[0].title==='Calculate expression'&&r.steps[1]?.dependsOn.includes(1))
  await evaluate('recovery','First use calc with input 5/0. If it fails, use calc with input 5/2 instead. Then reply with just the final numeric result.',r=>
    r.answer.trim()==='2.5'&&r.steps?.[0].status==='failed'&&r.steps[1]?.recovers===1&&r.steps[1].status==='completed')
  await evaluate('cancel','Write a long essay about trees.',r=>r.usage.modelCalls>0)
}finally{
  app.close()
  rmSync(folder,{recursive:true,force:true})
}
