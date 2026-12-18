import {start} from '../server.mjs'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import assert from 'node:assert/strict'
const folder=mkdtempSync(join(tmpdir(),'notx-bench-'))
const t0=performance.now()
const app=await start({folder,port:0,env:{NOTX_LOCAL_ONLY:'1',NOTX_MODEL:'fixture',NOTX_API_BASE:'http://127.0.0.1:11111/v1'},
  transport:async()=>{await delay(40);return Response.json({choices:[{message:{content:'84'}}]})}})
const startup=performance.now()-t0
try{
  const headers={origin:app.origin,'x-notx':'web','content-type':'application/json'}
  const post=(path,data)=>fetch(app.origin+path,{method:'POST',headers,body:JSON.stringify(data)})
  const login=await post('/login',{key:app.url.split('#')[1]})
  headers.cookie=login.headers.get('set-cookie').split(';')[0]
  headers['x-notx-session']=(await login.json()).apiProof
  const latencies=[]
  const run=async(model=false)=>{
    const begin=performance.now()
    const {id}=await (await post('/action',{type:'run',goal:model?'Test response':'/calc (17+25)*2'})).json()
    for(let i=0;i<500;i++){
      const response=await fetch(app.origin+'/state',{headers})
      const data=await response.json()
      const r=data.runs.find(item=>item.id===id)
      if(r?.status==='completed'){
        assert.equal(r.answer,'84')
        assert.equal(r.usage.modelCalls,model?1:0)
        latencies.push(performance.now()-begin)
        return Buffer.byteLength(JSON.stringify(data))
      }
      await delay(10)
    }
    assert.fail('Run exceeded benchmark deadline')
  }
  let bytes=0
  for(let i=0;i<20;i++)bytes=await run()
  latencies.sort((a,b)=>a-b)
  const begin=performance.now()
  await Promise.all(Array.from({length:6},()=>run(true)))
  console.log(JSON.stringify({node:process.version,platform:process.platform,startupMs:startup,
    sequential20MedianMs:latencies[9],sequential20P95Ms:latencies[18],stateBytes20:bytes,
    six40msFixtureCallsMs:performance.now()-begin,rssMiB:process.memoryUsage().rss/1048576}))
}finally{app.close();rmSync(folder,{recursive:true,force:true})}
