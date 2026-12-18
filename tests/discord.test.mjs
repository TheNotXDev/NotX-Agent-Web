// The public Discord gateway is never contacted. Test the actual session,
// persistence, permission, dispatch, disconnect and answer paths together.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {start} from '../server.mjs'

const channel='300000000000000001',bot='300000000000000002'
const owner='300000000000000003',dm='300000000000000004'
const other='300000000000000005'
const token='discord-private-fixture-only'
const connect={type:'connectMessaging',service:'discord',channel,token,chatOwner:owner,privateChat:true}

async function setup(t,{recipient=owner,gateway='wss://gateway.discord.gg',env={},modelReply='Answer from model'}={}) {
  const folder=mkdtempSync(join(tmpdir(),'notx-dms-'))
  t.after(()=>rmSync(folder,{recursive:true,force:true}))
  const sockets=[],sent=[],models=[],calls=[]
  class Socket extends EventTarget {
    constructor(url) {
      super()
      this.url=url
      this.frames=[]
      sockets.push(this)
    }
    send(data){this.frames.push(JSON.parse(data))}
    close(){this.closed=true}
    receive(packet){this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(packet)}))}
    identify(){
      this.receive({op:10,d:{heartbeat_interval:41250}})
      this.receive({op:0,s:1,t:'READY',d:{session_id:'session-test',user:{id:bot,bot:true},
        resume_gateway_url:'wss://gateway-us-east1-b.discord.gg'}})
    }
    msg(s,content,extras={}){
      this.receive({op:0,t:'MESSAGE_CREATE',s,d:{type:0,id:(400000000000000000n+BigInt(s)).toString(),
        author:{id:owner},channel_id:dm,content,...extras}})
    }
  }
  const transport=async(url,options)=>{
    if(url.startsWith('http://127.0.0.1:7701/')){
      models.push(JSON.parse(options.body))
      return Response.json({choices:[{message:{content:modelReply}}]})
    }
    assert(url.startsWith('https://discord.com/api/v10/'))
    assert.equal(options.headers.Authorization,'Bot '+token)
    assert.equal(options.redirect,'error')
    const route=url.substring('https://discord.com/api/v10'.length)
    calls.push(route)
    if(route==='/users/@me')return Response.json({id:bot,bot:true})
    if(route==='/channels/'+channel)return Response.json({id:channel,guild_id:other,type:0})
    if(route==='/gateway/bot')return Response.json({url:gateway,shards:1,session_start_limit:{remaining:35}})
    if(route==='/channels/'+dm)return Response.json({id:dm,type:1,recipients:[{id:recipient}]})
    if(route==='/channels/'+dm+'/messages'){
      sent.push(JSON.parse(options.body))
      return Response.json({channel_id:dm,id:'test-receipt'})
    }
    throw Error('Unexpected route')
  }
  const app=await start({folder,env,port:0,transport,discordSocket:Socket})
  t.after(app.close)
  const headers={origin:app.origin,'x-notx':'web','content-type':'application/json'}
  const post=(path,data)=>fetch(app.origin+path,{method:'POST',headers,body:JSON.stringify(data)})
  const auth=await post('/login',{key:app.url.split('#')[1]})
  headers.cookie=auth.headers.get('set-cookie').split(';')[0]
  headers['x-notx-session']=(await auth.json()).apiProof
  const state=async()=> (await fetch(app.origin+'/state',{headers})).json()
  const action=async(data,code=200)=>{
    const res=await post('/action',{review:(await state()).review,...data})
    assert.equal(res.status,code,await res.text())
  }
  return {folder,action,state,sockets,sent,models,calls}
}

async function until(test){
  for(let i=0;i<120;i++){if(await test())return;await wait(30)}
  assert.fail('Timed out waiting for the Discord fixture')
}

test('opt-in Discord DMs use only the owner, one verified DM and built-in commands',async t=>{
  const c=await setup(t)
  for(const bad of [{chatOwner:'123'},{chatOwner:channel},{token:channel},{channel:'not-id'}])
    await c.action({...connect,...bad},400)
  await c.action({...connect,review:'stale'},409)
  assert.deepEqual(c.calls,[])
  await c.action(connect)
  const socket=c.sockets[0]
  assert.equal(socket.url,'wss://gateway.discord.gg/?v=10&encoding=json')
  socket.msg(0,'!notx /calc 1')
  socket.identify()
  assert.equal(socket.frames[0].op,2)
  assert.equal(socket.frames[0].d.intents,4096)
  const state=await c.state()
  assert.equal(state.discordChat.owner,owner)
  assert.match(state.discordChat.status,/Listening/)
  assert(!JSON.stringify(state).includes(token))
  socket.msg(2,'!notx /calc 1',{guild_id:other})
  socket.msg(3,'!notx /calc 1',{author:{id:other}})
  socket.msg(4,'!notx /calc 1',{author:{id:owner,bot:true}})
  socket.msg(5,'!notx /calc 1',{webhook_id:other})
  socket.msg(6,'!notx '+token)
  socket.msg(7,'a private message without prefix')
  assert.equal((await c.state()).runs.length,0)
  socket.msg(8,'!notx /calc 6*7')
  await until(()=>c.sent.length===1)
  assert.deepEqual(c.sent[0],{content:'42',allowed_mentions:{parse:[]},flags:4})
  socket.msg(9,'!notx /calc 1',{id:'400000000000000008'})
  socket.msg(10,'!notx /save should-never-run')
  await until(()=>c.sent.length===2)
  assert.match(c.sent[1].content,/only available on your PC/)
  const result=await c.state()
  assert.equal(result.runs.length,1)
  assert.equal(result.runs[0].source,'discord')
  assert.equal(result.notes.length,0)
  assert.equal(result.review,state.review)
  assert(!c.calls.includes('/channels/'+channel+'/messages'))
  const disk=readFileSync(join(c.folder,'workspace.json'),'utf8')
  for(const name of [dm,token,channel,owner,'session-test'])assert(!disk.includes(name))
  await c.action({type:'stop'})
  await c.action({type:'resume'})
  socket.msg(11,'!notx /calc 99')
  assert.equal(socket.closed,true)
  assert.equal((await c.state()).runs.length,1)
  await c.action({type:'disconnectMessaging',service:'discord'})
  assert.equal((await c.state()).discordChat,undefined)
})

test('private chat requires a Discord gateway, a verified recipient and explicit consent',async t=>{
  const a=await setup(t,{gateway:'wss://example.invalid/'})
  await a.action(connect,502)
  assert.deepEqual(a.sockets,[])
  const b=await setup(t,{recipient:other})
  await b.action(connect)
  b.sockets[0].identify()
  b.sockets[0].msg(2,'!notx /calc 1')
  await until(()=>b.calls.includes('/channels/'+dm))
  assert.equal((await b.state()).runs.length,0)
  assert.deepEqual(b.sent,[])
  const c=await setup(t)
  await c.action({...connect,privateChat:false})
  assert.equal(c.sockets.length,0)
  assert.equal(c.calls.length,2)
  const d=await setup(t,{env:{NOTX_LOCAL_ONLY:'1'}})
  await d.action(connect,403)
  assert.deepEqual(d.calls,[])
})

test('Discord questions use an answer-only model, stop on model change and isolate chat history',async t=>{
  const env={NOTX_MODEL:'test',NOTX_API_BASE:'http://127.0.0.1:7701/v1'}
  const c=await setup(t,{env})
  await c.action({type:'note',text:'personal-only-marker',project:'personal'})
  await c.action(connect)
  const socket=c.sockets[0]
  socket.identify()
  socket.msg(2,'!notx Hello')
  await until(()=>c.sent.length===1)
  assert.equal(c.sent[0].content,'Answer from model')
  assert.match(c.models[0].messages[0].content,/no tools/i)
  assert(!JSON.stringify(c.models).includes('personal-only-marker'))
  await c.action({type:'providerOff'})
  socket.msg(3,'!notx Another question')
  assert.equal(socket.closed,true)
  assert.equal((await c.state()).runs.length,1)
  const guarded=await setup(t,{env,modelReply:JSON.stringify({name:'find',input:'anything'})})
  await guarded.action(connect)
  guarded.sockets[0].identify()
  guarded.sockets[0].msg(2,'!notx Lookup the notes')
  await until(()=>guarded.sent.length===1)
  assert.equal((await guarded.state()).runs[0].usage.tools,0)
})

test('Discord responds to heartbeats and resumes a dropped session without re-identifying',async t=>{
  const c=await setup(t)
  await c.action(connect)
  const socket=c.sockets[0]
  socket.identify()
  socket.receive({op:1})
  assert.deepEqual(socket.frames.at(-1),{op:1,d:1})
  socket.receive({op:11})
  socket.receive({op:7})
  await until(()=>c.sockets.length===2)
  const next=c.sockets[1]
  assert.equal(next.url,'wss://gateway-us-east1-b.discord.gg/?v=10&encoding=json')
  next.receive({op:10,d:{heartbeat_interval:41250}})
  assert.deepEqual(next.frames[0],{op:6,d:{token,session_id:'session-test',seq:1}})
  next.receive({op:0,t:'RESUMED',s:2})
  socket.msg(3,'!notx /calc 1')
  next.msg(3,'!notx /calc 2*3')
  await until(()=>c.sent.length===1)
  assert.equal(c.sent[0].content,'6')
  await c.action({type:'disconnectMessaging',service:'discord'})
  assert.equal(next.closed,true)
})
