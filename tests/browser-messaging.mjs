// Synthetic transport for browser_node.py. Run through node --input-type=module
// from the checkout or an isolated installation. Never forward traffic.
import assert from 'node:assert/strict'
import {appendFileSync} from 'node:fs'
import {join} from 'node:path'
import {start} from './server.mjs'

const folder=process.env.NOTX_BROWSER_TEST_FOLDER
assert(folder)
const record=name=>appendFileSync(join(folder,'calls.txt'),name+'\n')
const channel='123456789012345678'
const phoneId='12345001'
class FixtureSocket extends EventTarget {
  constructor(url){
    super()
    assert.equal(url,'wss://gateway.discord.gg/?v=10&encoding=json')
    setImmediate(()=>this.receive({op:10,d:{heartbeat_interval:41250}}))
  }
  receive(payload){this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(payload)}))}
  send(value){
    if(JSON.parse(value).op===2)this.receive({op:0,s:1,t:'READY',d:{
      user:{id:'999999999999999999',bot:true},session_id:'browser-session',resume_gateway_url:'wss://gateway.discord.gg'}})
  }
  close(){}
}
const transport=async(url,options)=>{
  assert.equal(options.redirect,'error')
  const {pathname,origin}=new URL(url)
  if(origin==='https://api.telegram.org'){
    assert.equal(options.method,'POST')
    if(pathname.endsWith('/getMe'))return Response.json({ok:true,result:{is_bot:true,id:42}})
    if(pathname.endsWith('/getUpdates')){
      if(JSON.parse(options.body).limit===100){
        const {readFileSync}=await import('node:fs')
        const text=readFileSync(join(folder,'fixture-dm.txt'),'utf8')
        return Response.json({ok:true,result:[{update_id:10,message:{from:{id:77,is_bot:false},
          chat:{id:77,type:'private'},date:Math.floor(Date.now()/1000),text}}]})
      }
      return Response.json({ok:true,result:[]})
    }
  }
  if(origin==='https://discord.com'){
    if(options.method==='GET'&&pathname==='/api/v10/gateway/bot')
      return Response.json({url:'wss://gateway.discord.gg',shards:1,session_start_limit:{remaining:5}})
    if(options.method==='GET'&&pathname==='/api/v10/users/@me'){
      if(options.headers.Authorization==='Bot invalid-browser-key')return new Response('',{status:401})
      return Response.json({id:'999999999999999999',bot:true})
    }
    if(options.method==='GET'&&pathname==='/api/v10/channels/'+channel)
      return Response.json({id:channel,type:0,guild_id:'999999999999999998'})
    if(options.method==='POST'&&pathname==='/api/v10/channels/'+channel+'/messages'){
      const data=JSON.parse(options.body)
      assert.deepEqual(data,{content:'Hello from the browser',allowed_mentions:{parse:[]}})
      record('discord')
      return Response.json({channel_id:channel,id:'101',content:data.content})
    }
  }
  if(origin==='https://graph.facebook.com'){
    if(options.method==='GET'&&pathname==='/v23.0/'+phoneId)
      return Response.json({id:phoneId,display_phone_number:'+1 202 555 0111'})
    if(options.method==='POST'&&pathname==='/v23.0/'+phoneId+'/messages'){
      const data=JSON.parse(options.body)
      assert.equal(data.to,'12025550123')
      assert.equal(data.text.body,'Hello from the browser')
      record('whatsapp')
      return Response.json({messaging_product:'whatsapp',messages:[{id:'receipt'}]})
    }
  }
  record('unexpected')
  throw Error('Unexpected external request')
}
const app=await start({folder,port:0,env:{},transport,discordSocket:FixtureSocket})
console.log(app.url)
process.once('SIGTERM',app.close)
