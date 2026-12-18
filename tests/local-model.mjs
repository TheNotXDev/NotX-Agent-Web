// Explicit live smoke test. No external URL or inherited credentials.
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import {start} from '../server.mjs'

const [, ,adapter,port,name]=process.argv
assert(['openai','ollama'].includes(adapter)&&name,'Provide adapter, port and model name.')
const folder=mkdtempSync(join(tmpdir(),'notx-model-'))
const app=await start({folder,port:0,env:{NOTX_OUTPUT_TOKENS:'256',NOTX_STREAM:process.env.NOTX_STREAM}})
try {
  const headers={'x-notx':'web',origin:app.origin,'content-type':'application/json'}
  const post=(route,value)=>fetch(app.origin+route,{method:'POST',headers,body:JSON.stringify(value)})
  const login=await post('/login',{key:new URL(app.url).hash.slice(1)})
  headers.cookie=login.headers.get('set-cookie').split(';')[0]
  headers['x-notx-session']=(await login.json()).apiProof
  const setup=await post('/action',{type:'local',answerOnly:true,adapter,port:Number(port),name})
  assert.equal(setup.status,200,await setup.text())
  const {id}=await (await post('/action',{type:'run',goal:'Reply with just the word Ready.'})).json()
  assert(id)
  for(let attempt=0;attempt<240;attempt++){
    const state=await (await fetch(app.origin+'/state',{headers})).json()
    const run=state.runs.find(r=>r.id===id)
    if(['queued','running'].includes(run.status)){await delay(250);continue}
    assert.equal(run.status,'completed',run.status)
    assert(run.answer.trim().length>0&&run.usage.modelCalls>=1)
    console.log('Model responded',JSON.stringify({adapter,characters:run.answer.length,usage:run.usage}))
    break
  }
  const state=await (await fetch(app.origin+'/state',{headers})).json()
  assert.equal(state.runs[0].status,'completed')
} finally {
  app.close()
  rmSync(folder,{recursive:true,force:true})
}
