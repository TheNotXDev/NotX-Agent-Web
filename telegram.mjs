import {uid,addRun,stopAll,active,finish} from './engine.mjs'

export function receive(s,update,owner) {
  if(!Number.isSafeInteger(update.update_id)||update.update_id<s.telegram.offset) return
  s.telegram.offset=update.update_id+1
  const m=update.message
  if(m?.chat?.type!=='private'||String(m.from?.id)!==owner||String(m.chat.id)!==owner||m.from.is_bot||!m.text) return
  const text=m.text.trim()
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
  if(/^\/shell\b/i.test(text)) return 'Terminal is local only.'
  try {
    addRun(s,{goal:text,thread:s.telegram.thread},'telegram')
    return 'Queued in NotX.'
  } catch(e){return e.status?e.message:'Could not queue request.'}
}

export function startBot(store,env,wake,signal,transport=fetch) {
  const token=env.TELEGRAM_BOT_TOKEN,owner=env.TELEGRAM_OWNER_ID
  const status={state:'Not configured'}
  if(!token||!/^\d{1,18}$/.test(owner||'')) return status
  if(!/^\d+:[\w-]+$/.test(token)) return {state:'Invalid configuration'}
  if(store.read().telegram.owner!==owner) store.change(s=>{
    for(const r of s.runs) if(r.source==='telegram') r.notified='retired'
    s.telegram={thread:uid(),offset:0,owner}
  })
  async function call(method,body) {
    const response=await transport('https://api.telegram.org/bot'+token+'/'+method,{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),
      signal:AbortSignal.any([signal,AbortSignal.timeout(18000)]),redirect:'error'
    })
    const data=await response.json()
    if(!data.ok) throw Error('Telegram unavailable')
    return data.result
  }
  const send=text=>call('sendMessage',{chat_id:owner,text:text.slice(0,3900),link_preview_options:{is_disabled:true}})
  async function poll() {
    if(signal.aborted)return
    let delay=500
    try {
      const updates=await call('getUpdates',{offset:store.read().telegram.offset,timeout:3,limit:10,allowed_updates:['message']})
      status.state='Connected'
      for(const update of updates) {
        if(signal.aborted)return
        const reply=store.change(s=>receive(s,update,owner))
        wake()
        if(reply) await send(reply)
      }
      for(const r of store.read().runs) {
        if(signal.aborted)return
        if(r.source!=='telegram'||r.notified==='retired'||r.notified===r.status||['running','queued'].includes(r.status))continue
        const answer=r.status==='approval'?'Review the request in NotX Web.':r.answer||r.status
        await send(r.status+' · '+answer.slice(0,3700)+(answer.length>3700?'… Open NotX for the rest.':''))
        store.change(s=>{const x=s.runs.find(item=>item.id===r.id);if(x)x.notified=r.status})
      }
    } catch { status.state='Retrying'; delay=10000 }
    if(!signal.aborted)setTimeout(poll,delay).unref()
  }
  status.state='Connecting'
  poll()
  return status
}
