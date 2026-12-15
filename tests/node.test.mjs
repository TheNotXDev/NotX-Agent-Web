import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,existsSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {start} from '../server.mjs'
import {calculate,initial,mutate,configFor,stopAll,active} from '../engine.mjs'
import {openStore} from '../store.mjs'
import {receive,startBot} from '../telegram.mjs'
import {terminal} from '../terminal.mjs'

function temp(t) {
  const dir=mkdtempSync(join(tmpdir(),'notx-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  return dir
}
async function client(t,options={}) {
  const folder=options.folder||temp(t)
  const app=await start({folder,port:0,env:{},...options})
  t.after(app.close)
  const origin=app.origin
  const headers={'x-notx':'web',origin,'content-type':'application/json'}
  const post=(route,data,extra={})=>fetch(origin+route,{method:'POST',headers:{...headers,...extra},body:JSON.stringify(data)})
  const login=await post('/login',{key:app.url.split('#')[1]})
  assert.equal(login.status,200)
  headers.cookie=login.headers.get('set-cookie').split(';')[0]
  async function action(data) {
    const res=await post('/action',data)
    const body=await res.json()
    assert.equal(res.status,200,body.error)
    return body.id
  }
  const state=async()=> (await fetch(origin+'/state',{headers})).json()
  async function until(id,status) {
    let run
    for(let i=0;i<120;i++) {
      run=(await state()).runs.find(r=>r.id===id)
      if(run.status===status)return run
      await wait(30)
    }
    assert.fail(JSON.stringify(run))
  }
  return {origin,folder,post,action,state,until,close:app.close}
}
test('arithmetic grammar handles signs, precedence and refuses code',()=>{
  assert.equal(calculate('-(2+4)/3 + 2.5*4'),'8')
  for(const expr of ['1/0','(4','Math.random()','3..2','2**3','', '1+'.repeat(90)])assert.throws(()=>calculate(expr))
})
test('HTTP private link, no credential in state or public assets, origin and input checks',async t=>{
  const c=await client(t)
  for(const file of ['/','/ui.js','/ui.css','/notx.webp','/health'])assert.equal((await fetch(c.origin+file)).status,200)
  assert.equal((await fetch(c.origin+'/state')).status,403)
  assert.equal((await fetch(c.origin+'/state',{headers:{'x-notx':'web'}})).status,401)
  assert.equal((await c.post('/login',{key:'wrong'})).status,401)
  assert.equal((await c.post('/action',{type:'stop'},{origin:'https://example.com'})).status,403)
  assert.equal((await c.post('/action',{type:'run',goal:'a'.repeat(49000)})).status,413)
  assert.equal((await c.post('/action',{type:'run',goal:''})).status,400)
  assert.equal((await c.post('/.env',{})).status,404)
  assert.equal((await c.state()).stopped,false)
})
test('two installs isolated, approval bound to request, project search and deletion',async t=>{
  const c=await client(t), other=await client(t)
  const project=await c.action({type:'newProject',name:'Work'})
  const id=await c.action({type:'run',goal:'/save test idea',project})
  const r=await c.until(id,'approval')
  const a={type:'decision',id,request:r.pending.id,approve:true}
  assert.equal((await c.post('/action',{...a,request:'stale'})).status,409)
  assert.equal((await c.state()).notes.length,0)
  await c.action(a)
  assert.equal((await c.post('/action',a)).status,409)
  assert.equal((await other.state()).notes.length,0)
  const find=await c.action({type:'run',goal:'/find idea'})
  assert.equal((await c.until(find,'completed')).answer,'No matching notes.')
  assert.equal((await c.post('/action',{type:'run',thread:r.thread,goal:'leak'})).status,400)
  await c.action({type:'deleteProject',project})
  assert.equal((await c.state()).notes.length,0)
})
test('shell off by default, explicit approval before execution, denial and replay',async t=>{
  const c=await client(t)
  await c.until(await c.action({type:'run',goal:'/shell echo live'}),'failed')
  const cwd=temp(t),enabled=await client(t,{workspace:cwd})
  for(const approve of [false,true]){
    const id=await enabled.action({type:'run',goal:'/shell echo hello > sample.txt'})
    const r=await enabled.until(id,'approval')
    assert(!existsSync(join(cwd,'sample.txt')))
    const a={type:'decision',approve,request:r.pending.id,id}
    await enabled.action(a)
    await enabled.until(id,approve?'completed':'denied')
    assert.equal((await enabled.post('/action',a)).status,409)
  }
  assert.equal(readFileSync(join(cwd,'sample.txt'),'utf8').trim(),'hello')
})
test('bounded terminal timeout',async t=>{
  const result=await terminal('node -e "setTimeout(()=>{},10000)"',temp(t),new AbortController().signal,200)
  assert.equal(result.ok,false)
  assert.match(result.output,/timed out/)
})
test('restart interrupts pending work, keeps schedule and stop latch',async t=>{
  const folder=temp(t),c=await client(t,{folder})
  const id=await c.action({type:'run',goal:'/save old'})
  await c.until(id,'approval')
  const scheduled=await c.action({type:'run',goal:'/stats one two',time:Date.now()+500})
  c.close()
  const next=await client(t,{folder})
  await next.until(id,'interrupted')
  assert.match((await next.until(scheduled,'completed')).answer,/2 words/)
  await next.action({type:'stop'})
  next.close()
  const third=await client(t,{folder})
  assert.equal((await third.post('/action',{type:'run',goal:'5'})).status,409)
  await third.action({type:'resume'})
  await third.until(await third.action({type:'run',goal:'/brief Some words. More text.'}),'completed')
})
test('workspace single writer and fail-closed read',t=>{
  const folder=temp(t),store=openStore(folder)
  assert.throws(()=>openStore(folder))
  store.close()
})
const env={NOTX_MODEL:'fake',NOTX_API_BASE:'http://127.0.0.1:5000/v1',NOTX_API_KEY:'private-test-value'}
const reply=content=>Response.json({choices:[{message:{content}}]})
test('model loop adapts to tool errors, sees context, keeps key on server',async t=>{
  let calls=0
  const c=await client(t,{env,transport:async(url,opts)=>{
    assert.equal(url,env.NOTX_API_BASE+'/chat/completions')
    const msgs=JSON.parse(opts.body).messages
    if(++calls===1)return reply('{"name":"calc","input":"1/0"}')
    if(calls===2){assert.match(msgs.at(-1).content,/Tool error/);return reply('{"name":"calc","input":"20+2"}')}
    if(calls===3)assert.match(msgs.at(-1).content,/22/)
    if(calls===4)assert.equal(msgs[2].content,'The answer is 22')
    return reply('The answer is 22')
  }})
  const r=await c.until(await c.action({type:'run',goal:'calculate'}),'completed')
  await c.until(await c.action({type:'run',goal:'repeat',thread:r.thread}),'completed')
  assert.equal(calls,4)
  assert(!JSON.stringify(await c.state()).includes(env.NOTX_API_KEY))
  assert.throws(()=>configFor({...env,NOTX_API_BASE:'http://example.org'}))
})
test('stop cancels an in-flight call and prevents late completion',async t=>{
  let release
  const c=await client(t,{env,transport:()=>new Promise(r=>{release=r})})
  const id=await c.action({type:'run',goal:'work'})
  await c.until(id,'running')
  await c.action({type:'stop'})
  release(reply('late'))
  await wait(30)
  await c.until(id,'cancelled')
})
test('Telegram private owner, deduplication, no terminal and scoped controls',()=>{
  const s=initial()
  const message=(id,text,user=1,type='private')=>receive(s,{update_id:id,message:{text,from:{id:user},chat:{id:user,type}}},'1')
  assert.equal(message(1,'oops',2),undefined)
  assert.equal(message(2,'oops',1,'group'),undefined)
  assert.match(message(3,'/shell echo no'),/local only/)
  assert.match(message(4,'hi'),/Queued/)
  assert.equal(message(4,'hi'),undefined)
  assert.equal(s.runs.length,1)
  assert.equal(message(5,'/cancel'),'Cancelled.')
  message(6,'/stop')
  assert.equal(s.stopped,true)
})
test('Telegram adapter exercises getUpdates and sendMessage against fixture',async t=>{
  const store=openStore(temp(t)),ctrl=new AbortController()
  t.after(()=>{ctrl.abort();store.close()})
  const calls=[]
  const status=startBot(store,{TELEGRAM_BOT_TOKEN:'1:fixture',TELEGRAM_OWNER_ID:'42'},()=>{},ctrl.signal,async(url,options)=>{
    calls.push([url.split('/').pop(),JSON.parse(options.body)])
    return Response.json({ok:true,result:[{update_id:2,message:{chat:{type:'private',id:42},from:{id:42},text:'/calc 2+3'}}]})
  })
  await wait(40)
  assert.equal(status.state,'Connected')
  assert.equal(calls[1][1].chat_id,'42')
  assert.equal(store.read().runs[0].goal,'/calc 2+3')
})
