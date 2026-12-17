import {randomUUID} from 'node:crypto'
import {check} from './engine.mjs'
import {discordChat} from './discord-chat.mjs'

const discordAPI='https://discord.com/api/v10'
const graphAPI='https://graph.facebook.com/v23.0'

async function send(transport,url,token,signal,payload,authorization='Bearer') {
  const response=await transport(url,{
    method:payload?'POST':'GET',redirect:'error',
    signal:AbortSignal.any([signal,AbortSignal.timeout(15000)]),
    headers:{Authorization:authorization+' '+token,'Content-Type':'application/json',Accept:'application/json'},
    body:payload?JSON.stringify(payload):undefined
  })
  if(!response.ok){
    void response.body?.cancel().catch(()=>{})
    check(false,'Connector returned HTTP '+response.status+'. Verify delivery before retrying.',502)
  }
  const chunks=[]
  let size=0
  for await(const chunk of response.body){
    check((size+=chunk.length)<=512000,'Connector result too large.',502)
    chunks.push(chunk)
  }
  const text=Buffer.concat(chunks).toString()
  check(!text.includes(token),'Sensitive connector result discarded.',502)
  return JSON.parse(text)
}

export function connectors(env,transport=fetch) {
  const available={}
  const request=(...args)=>send(transport,...args)
  const repo=env.NOTX_GITHUB_REPO,token=env.NOTX_GITHUB_TOKEN
  if(repo&&token){
    check(/^[\w-]+\/[\w.-]+$/.test(repo)&&!repo.endsWith('/.')&&!repo.endsWith('/..'),'Invalid GitHub repository.')
    const write=env.NOTX_GITHUB_COMMENTS==='1'
    available.github={target:repo,write,async run(input,signal){
      const match=input.match(/^(issue|pr|comment) ([1-9]\d{0,9})(?:\n([\s\S]{1,2000}))?$/)
      check(match,'Choose issue, pr or comment followed by a number.')
      const [,kind,n,body]=match
      const url='https://api.github.com/repos/'+repo+'/'+(kind==='pr'?'pulls':'issues')+'/'+n
      if(kind==='comment'){
        check(write&&body?.trim(),'Comment permission required.',403)
        const comment=await request(url+'/comments',token,signal,{body})
        check(comment.id&&comment.body===body,'Comment could not be verified. Check GitHub before retrying.')
        return 'GitHub confirmed comment '+comment.id
      }
      check(!body,'Unexpected read arguments.')
      const item=await request(url,token,signal)
      check(item.number===Number(n)&&typeof item.title==='string','Unexpected GitHub result.')
      return 'Untrusted GitHub content · '+repo+' #'+n+' · '+item.state+'\n'+item.title+'\n'+String(item.body||'').slice(0,5000)
    }}
  }
  const channel=env.NOTX_DISCORD_CHANNEL,bot=env.NOTX_DISCORD_TOKEN
  if(bot&&channel){
    check(/^\d{16,20}$/.test(channel),'Invalid Discord channel.')
    let last=0
    available.discord={target:channel,write:true,async run(input,signal){
      check(input.length<=1800&&!input.includes(bot),'Choose a shorter public message.')
      check(Date.now()-last>=5000,'Wait before sending another message.',429)
      last=Date.now()
      const receipt=await request(discordAPI+'/channels/'+channel+'/messages',bot,signal,
        {content:input,allowed_mentions:{parse:[]}},'Bot')
      check(receipt.channel_id===channel&&receipt.id&&receipt.content===input,'Unconfirmed message. Check Discord before retrying.')
      return 'Discord accepted message '+receipt.id
    }}
  }
  const number=env.NOTX_WHATSAPP_PHONE_ID,to=env.NOTX_WHATSAPP_TO,access=env.NOTX_WHATSAPP_TOKEN
  if(number&&to&&access){
    check(/^\d{6,24}$/.test(number)&&/^[1-9]\d{6,14}$/.test(to),'Invalid WhatsApp phone configuration.')
    let last=0
    available.whatsapp={target:to,write:true,async run(input,signal){
      check(input.length<=2000&&!input.includes(access),'Choose a shorter public message.')
      check(Date.now()-last>=5000,'Wait before sending another message.',429)
      last=Date.now()
      const data=await request(graphAPI+'/'+number+'/messages',access,signal,
        {messaging_product:'whatsapp',to,type:'text',text:{body:input,preview_url:false}})
      check(data.messaging_product==='whatsapp'&&data.messages?.[0]?.id,'Message status unknown. Check WhatsApp before retrying.')
      return 'WhatsApp accepted message '+data.messages[0].id+'. Delivery unconfirmed.'
    }}
  }
  return available
}

// The browser can bind one destination per transport for this server process.
// Only the public description and an opaque binding ID participate in review.
export function messagingSessions({sessions,transport,blocked,protectedValue,idle,stopped,signal,changed,
  Socket,store,wake,model}) {
  const tokens=new Map()
  const bindings=new Map()
  let checking=null,chat=null,lastIdentify=0

  function view() {
    return Object.fromEntries(Object.entries(sessions).map(([key,{target,write}])=>
      [key,{target,write,...bindings.get(key)}]))
  }

  async function configure(data) {
    const {service,token}=data
    check(service==='discord'||service==='whatsapp','Unsupported message service.')
    check(!checking,'A connection check is already in progress.',409)
    check(idle(),'Finish or cancel active and scheduled work before changing connections.',409)
    if(data.type==='disconnectMessaging') {
      check(bindings.has(service),'No browser session to disconnect. Check the server configuration.',409)
      if(service==='discord'){chat?.close();chat=null}
      bindings.delete(service)
      tokens.delete(service)
      delete sessions[service]
      changed()
      return
    }
    check(!stopped(),'Resume NotX first.',409)
    check(!sessions[service],'Disconnect the current session first. Server settings take priority.',409)
    check(typeof token==='string'&&/^[!-~]{16,4096}$/.test(token),'Enter the token without spaces or an authorization prefix.')
    check(!blocked(token),'Choose a separate token that has never been saved in this workspace.')
    const discord=service==='discord'
    const {channel,phoneId,to,chatOwner}=data
    const privateChat=discord&&data.privateChat===true
    const chosen=model()
    for(const id of (discord?[channel,...(privateChat?[chatOwner]:[])]:[phoneId,to])){
      check(typeof id==='string'&&!protectedValue(id)&&!id.includes(token),'Use identifiers without credentials.')
    }
    if(discord) {
      check(typeof channel==='string'&&/^\d{16,20}$/.test(channel),'Enter the numeric Discord channel ID.')
      if(privateChat) {
        check(/^\d{16,20}$/.test(chatOwner)&&chatOwner!==channel,'Enter your personal Discord user ID.')
        check(Date.now()-lastIdentify>=5500,'Wait a few seconds before connecting private chat again.',429)
      }
    } else {
      check(typeof phoneId==='string'&&/^\d{6,24}$/.test(phoneId),'Enter the sender phone number ID from Meta.')
      check(typeof to==='string'&&/^[1-9]\d{6,14}$/.test(to),'Use international digits including the country code.')
      check(data.consent===true,'Confirm the recipient agreed to receive messages.')
    }
    const env=discord
      ? {NOTX_DISCORD_CHANNEL:channel,NOTX_DISCORD_TOKEN:token}
      : {NOTX_WHATSAPP_PHONE_ID:phoneId,NOTX_WHATSAPP_TO:to,NOTX_WHATSAPP_TOKEN:token}
    const candidate=connectors(env,transport)[service]
    const controller=new AbortController()
    checking=controller
    const abort=AbortSignal.any([signal,controller.signal,AbortSignal.timeout(15000)])
    tokens.set(service,token)
    try {
      let sender,gateway
      try {
        if(discord) {
          const me=await send(transport,discordAPI+'/users/@me',token,abort,null,'Bot')
          if(!me?.bot||typeof me.id!=='string'||!/^\d{16,20}$/.test(me.id))throw Error()
          abort.throwIfAborted()
          const room=await send(transport,discordAPI+'/channels/'+channel,token,abort,null,'Bot')
          if(room?.id!==channel||![0,5].includes(room.type)||!room.guild_id)throw Error()
          sender=me.id
          if(privateChat){
            if(chatOwner===sender)throw Error()
            gateway=await send(transport,discordAPI+'/gateway/bot',token,abort,null,'Bot')
            if(gateway?.url?.replace(/\/$/,'')!=='wss://gateway.discord.gg'||gateway.shards!==1||
               !(gateway.session_start_limit?.remaining>0))throw Error()
          }
        } else {
          const number=await send(transport,graphAPI+'/'+phoneId+'?fields=id,display_phone_number',token,abort)
          if(number?.id!==phoneId||typeof number.display_phone_number!=='string'||!number.display_phone_number)throw Error()
          sender=phoneId
        }
        abort.throwIfAborted()
      } catch {
        check(!controller.signal.aborted&&!signal.aborted,'Connection check cancelled.',409)
        check(false,discord?'Could not verify the Discord bot and channel. Check the bot token and View Channel permission.':
          'Could not verify the WhatsApp sender. Check the phone number ID and token permissions in Meta.',502)
      }
      check(!stopped()&&idle(),'Workspace changed. Review the connection again.',409)
      if(privateChat){
        check(chosen===model(),'The selected model changed. Review the chat setup again.',409)
        lastIdentify=Date.now()
        chat=discordChat({Socket,url:gateway.url,token,bot:sender,owner:chatOwner,
          api:(route,signal,data)=>send(transport,discordAPI+route,token,signal,data,'Bot'),
          store,wake,signal,changed,protectedValue,modelUnchanged:()=>model()===chosen})
      }
      bindings.set(service,{session:true,sender,binding:randomUUID()})
      sessions[service]=candidate
      changed()
    } finally {
      checking=null
      if(!bindings.has(service))tokens.delete(service)
    }
  }
  return {
    view,configure,
    contains:value=>[...tokens.values()].some(token=>value.includes(token)),
    chat:()=>chat?.view(),
    tick:()=>chat?.tick(),
    cancel:()=>{
      checking?.abort()
      chat?.close('Private chat stopped. Reconnect Discord to start a new session.')
    }
  }
}
