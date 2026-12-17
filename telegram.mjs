import {createHash} from 'node:crypto'
import {check,uid,addRun,stopAll,active,finish} from './engine.mjs'

export function receive(s,update,owner) {
  if(!Number.isSafeInteger(update.update_id)||update.update_id<s.telegram.offset) return
  s.telegram.offset=update.update_id+1
  const m=update.message
  if(m?.chat?.type!=='private'||String(m.from?.id)!==owner||String(m.chat.id)!==owner||m.from.is_bot||!m.text) return
  const text=m.text.trim()
  if(/^\/notx_pair\b/i.test(text))return
  if(text==='/new'){s.telegram.thread=uid();return 'New conversation started.'}
  if(text==='/start'||text==='/help') return 'Send a goal. Local tools: /calc /stats /brief /find /save. Controls: /new /status /cancel /stop. Review permissions on localhost.'
  if(text==='/stop'){stopAll(s);return 'Emergency stop activated. Resume locally.'}
  const last=s.runs.find(r=>r.thread===s.telegram.thread)
  if(text==='/status') return s.stopped?'Stopped':last?.status||'Ready'
  if(text==='/cancel') {
    if(!last||!active(last)) return 'Nothing to cancel.'
    finish(last,'cancelled','Cancelled from Telegram')
    last.notified=last.status
    return 'Cancelled.'
  }
  if(/^\/(github|mcp|browse|skill|delegate|discord|whatsapp)\b/i.test(text))return 'Use this capability locally.'
  if(/^\/shell\b/i.test(text)) return 'Terminal is local only.'
  if(/^\/(read|list|create|edit|code|patch)\b/i.test(text))return 'Files are local only.'
  if(s.stopped)return 'Stopped. Resume locally.'
  const now=Date.now()
  s.telegram.recent=(s.telegram.recent||[]).filter(at=>at>now-60000)
  if(s.telegram.recent.length>=10)return 'Request limit reached. Try again in a minute.'
  s.telegram.recent.push(now)
  try {
    addRun(s,{goal:text,thread:s.telegram.thread},'telegram')
    return 'Queued in NotX.'
  } catch(e){return e.status?e.message:'Could not queue request.'}
}

const validOwner=value=>typeof value==='string' && /^[1-9]\d{0,15}$/.test(value) && Number.isSafeInteger(Number(value))

async function telegramJson(response,signal) {
  if(!response.ok||signal.aborted){
    void response.body?.cancel().catch(()=>{})
    throw Error('Telegram unavailable')
  }
  const chunks=[]
  let size=0
  for await(const chunk of response.body){
    signal.throwIfAborted()
    if((size+=chunk.byteLength)>512000)throw Error('Telegram reply too large')
    chunks.push(chunk)
  }
  signal.throwIfAborted()
  return JSON.parse(Buffer.concat(chunks).toString())
}

export function startBot(store,env,wake,signal,transport=fetch,protectedValue=()=>false,minimumOffset=0) {
  const token=env.TELEGRAM_BOT_TOKEN,owner=env.TELEGRAM_OWNER_ID
  let cycle
  const status={state:'Not configured',pause(){cycle?.abort()}}
  if(!token&&!owner)return status
  if(!token||!validOwner(owner))return {state:'Invalid configuration'}
  if(!/^\d+:[\w-]+$/.test(token)) return {state:'Invalid configuration'}
  const botId=token.split(':')[0]
  const previous=store.read().telegram
  if(previous.owner!==owner||previous.botId!==botId) store.change(s=>{
    for(const r of s.runs) if(r.source==='telegram') r.notified='retired'
    s.telegram={thread:uid(),offset:minimumOffset,owner,botId}
  })
  else if(previous.offset<minimumOffset)store.change(s=>{s.telegram.offset=minimumOffset})
  async function call(method,body) {
    const request=AbortSignal.any([signal,cycle.signal,AbortSignal.timeout(18000)])
    request.throwIfAborted()
    const response=await transport('https://api.telegram.org/bot'+token+'/'+method,{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),
      signal:request,redirect:'error'
    })
    const data=await telegramJson(response,request)
    if(!data.ok) throw Error('Telegram unavailable')
    return data.result
  }
  const send=text=>call('sendMessage',{chat_id:owner,text:text.slice(0,3900),link_preview_options:{is_disabled:true}})
  async function poll() {
    if(signal.aborted)return
    if(store.queue().stopped){setTimeout(poll,1000).unref();return}
    cycle=new AbortController()
    let delay=500
    try {
      const updates=await call('getUpdates',{offset:store.read().telegram.offset,timeout:3,limit:10,allowed_updates:['message']})
      if(signal.aborted)return
      cycle.signal.throwIfAborted()
      if(!Array.isArray(updates)||updates.length>10)throw Error('Invalid Telegram updates')
      status.state='Connected'
      for(const update of updates) {
        if(signal.aborted)return
        if(cycle.signal.aborted||store.queue().stopped)break
        const message=update.message?.text
        const sensitive=typeof message==='string'&&(protectedValue(message)||[token,env.NOTX_API_KEY,env.NOTX_GITHUB_TOKEN,env.NOTX_DISCORD_TOKEN,env.NOTX_WHATSAPP_TOKEN].some(key=>key&&message.includes(key)))
        const reply=store.change(s=>receive(s,sensitive?{update_id:update.update_id}:update,owner))
        wake()
        if(reply && !signal.aborted) await send(reply)
      }
      for(const r of store.read().runs) {
        if(signal.aborted)return
        if(cycle.signal.aborted||store.queue().stopped)break
        if(r.source!=='telegram'||r.notified==='retired'||r.notified===r.status||['running','queued'].includes(r.status))continue
        const answer=r.status==='approval'?'Review the request in NotX Web.':r.answer||r.status
        await send(r.status+' · '+answer.slice(0,3700)+(answer.length>3700?'… Open NotX for the rest.':''))
        if(signal.aborted)return
        store.change(s=>{const x=s.runs.find(item=>item.id===r.id);if(x)x.notified=r.status})
      }
    } catch {
      if(!cycle.signal.aborted){status.state='Retrying';delay=10000}
    }
    if(!signal.aborted)setTimeout(poll,delay).unref()
  }
  status.state='Connecting'
  poll()
  return status
}

// A browser connection lasts only for this process. The token never enters the store.
export function telegramManager(store,env,wake,signal,transport=fetch,protectedValue=()=>false) {
  const fixed=!!(env.TELEGRAM_BOT_TOKEN||env.TELEGRAM_OWNER_ID)
  let client=startBot(store,env,wake,signal,transport,protectedValue)
  let controller,sessionToken,checking=null,lookup
  const digest=value=>createHash('sha256').update(value).digest('hex')
  return {
    get state(){return client.state},
    containsToken(value){return !!sessionToken&&value.includes(sessionToken)},
    cancelCheck(){checking?.abort();client.pause?.()},
    get mode(){return fixed?'environment':controller?'session':'off'},
    async configure(data) {
      check(!fixed,'Telegram is managed in .env.',409)
      check(!checking,'Connection test already in progress.',409)
      if(data.type==='disconnectTelegram') {
        check(controller,'Telegram is not connected.',409)
        controller.abort()
        controller=null
        sessionToken=undefined
        client={state:'Not configured'}
        store.change(s=>{
          for(const r of s.runs) if(r.source==='telegram') {
            if(active(r))finish(r,'cancelled','Telegram disconnected')
            r.notified='retired'
          }
          s.telegram.thread=uid()
        })
        wake()
        return
      }
      check(!controller,'Disconnect the existing bot first.',409)
      check(!store.read().stopped,'Resume NotX first.',409)
      const {token,owner}=data
      const finding=data.type==='findTelegramOwner'
      if(finding)check(typeof data.code==='string'&&/^[a-f0-9]{24}$/.test(data.code),'Reopen Telegram setup for a fresh code.')
      else check(validOwner(owner),'Enter your positive numeric Telegram user ID.')
      check(typeof token==='string'&&/^\d{1,16}:[\w-]{15,150}$/.test(token),'Check the bot token format.')
      sessionToken=token
      checking=new AbortController()
      const verification=AbortSignal.any([signal,checking.signal,AbortSignal.timeout(10000)])
      try {
        if(finding){
          // No offset here. Looking up an ID must not acknowledge pending updates.
          const result=await transport('https://api.telegram.org/bot'+token+'/getUpdates',{
            method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({limit:100,timeout:0}),
            redirect:'error',signal:verification
          })
          const updates=await telegramJson(result,verification)
          check(!verification.aborted&&!store.read().stopped,'Connection cancelled.',409)
          if(!updates.ok||!Array.isArray(updates.result)||updates.result.length>100)throw Error()
          const now=Date.now()/1000
          const match=updates.result.findLast(({message:m,update_id:id})=>
            Number.isSafeInteger(id)&&id>=0&&Number.isSafeInteger(id+1)&&
            m?.chat?.type==='private'&&m.from?.is_bot===false&&m.from.id===m.chat.id&&
            validOwner(String(m.from.id))&&Number.isInteger(m.date)&&Math.abs(now-m.date)<=180&&
            m.text==='/notx_pair '+data.code)
          check(match,'No recent private pairing message found.',400)
          const owner=String(match.message.from.id)
          lookup={key:digest(token),owner,offset:match.update_id+1}
          return {owner}
        }
        const reply=await transport('https://api.telegram.org/bot'+token+'/getMe',{
          method:'POST',redirect:'error',signal:verification
        })
        const body=await telegramJson(reply,verification)
        check(reply.ok&&body.ok&&body.result?.is_bot&&String(body.result.id)===token.split(':')[0],
          'Telegram did not verify this bot.',400)
        check(!verification.aborted&&!store.read().stopped,'Connection cancelled.',409)
        const pending=new AbortController()
        const offset=lookup?.key===digest(token)&&lookup.owner===owner?lookup.offset:0
        lookup=null
        client=startBot(store,{TELEGRAM_BOT_TOKEN:token,TELEGRAM_OWNER_ID:owner},wake,
          AbortSignal.any([signal,pending.signal]),transport,protectedValue,offset)
        controller=pending
      } catch(e) {
        if(checking.signal.aborted||e.status===409)check(false,'Connection cancelled.',409)
        if(finding)check(false,'ID not found. Send the current code in a private chat within three minutes. Check the bot token and disable other polling clients or webhooks.',400)
        if(e.status===400)check(false,'Telegram did not verify this bot.',400)
        check(false,'Telegram unavailable. Check your internet connection and bot settings.',502)
      } finally {
        checking=null
        if(!controller)sessionToken=undefined
      }
    }
  }
}
