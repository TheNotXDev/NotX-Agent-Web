// Optional, owner-only Discord DMs. No public listener or privileged intents.
// The channel connector is separate and never receives these messages.
import {addRun,uid} from './engine.mjs'

const validId=value=>typeof value==='string'&&/^\d{16,20}$/.test(value)
const gateway=url=>typeof url==='string'&&/^wss:\/\/gateway(?:-[a-z0-9-]+)?\.discord\.gg\/?$/.test(url)
const prefix=/^!notx\s+([\s\S]+)$/i
const local=/^\/(calc|brief|stats)\s/i
const reconnect='Private chat offline. Disconnect Discord and reconnect to try again.'

export function discordChat({Socket,url,token,bot,owner,api,store,wake,signal,changed,protectedValue,modelUnchanged}) {
  const life=new AbortController()
  const thread=uid()
  let socket,timer,helloTimer,resumeTimer,sequence=null,session,resumeUrl,attempts=0
  let status='Connecting private chat',lastMessage=0n,dm='',pending='',sending=false,seen=[]
  const view=()=>({owner,status})
  const setStatus=next=>{if(status!==next){status=next;changed()}}
  function detach(code=1000) {
    clearTimeout(timer)
    clearTimeout(helloTimer)
    clearTimeout(resumeTimer)
    const current=socket
    socket=null
    try {current?.close(code)} catch {}
  }
  function close(message=reconnect) {
    if(life.signal.aborted)return
    signal.removeEventListener('abort',shutdown)
    life.abort()
    detach()
    pending=''
    setStatus(message)
  }
  const shutdown=()=>close('Disconnected')
  signal.addEventListener('abort',shutdown,{once:true})
  function ready() {
    if(life.signal.aborted||signal.aborted)return false
    if(store.queue().stopped||!modelUnchanged()){
      close('Private chat paused. Reconnect Discord to start a new session.')
      return false
    }
    return true
  }
  async function reply(channel,text) {
    if(!ready()||protectedValue(text))return
    sending=true
    try {
      const content=text.length>1800?text.slice(0,1770)+'… See Runs in NotX.':text
      const result=await api('/channels/'+channel+'/messages',life.signal,
        {content,allowed_mentions:{parse:[]},flags:4})
      if(!result.id||result.channel_id!==channel)throw Error()
    } catch {
      // Discord may already have accepted this response. Never send it again.
      if(!life.signal.aborted)setStatus('Reply unconfirmed. Check Discord and Runs.')
    } finally {sending=false}
  }
  async function incoming(event) {
    if(!ready()||!session||pending||sending||event?.type!==0||event.guild_id!=null||
       event.webhook_id||event.author?.bot||event.author?.id!==owner||
       !validId(event.id)||!validId(event.channel_id)||BigInt(event.id)<=lastMessage||
       (dm&&dm!==event.channel_id)||typeof event.content!=='string'||event.content.length>2000)return
    const goal=prefix.exec(event.content.trim())?.[1].trim()
    if(!goal||protectedValue(goal))return
    lastMessage=BigInt(event.id)
    const now=Date.now()
    seen=seen.filter(t=>now-t<60000)
    if(seen.length>=6)return
    seen.push(now)
    sending=true
    try {
      if(!dm){
        const channel=await api('/channels/'+event.channel_id,life.signal)
        if(!ready()||channel.id!==event.channel_id||channel.type!==1||
           channel.recipients?.length!==1||channel.recipients[0].id!==owner)return
        dm=channel.id
      }
      if(goal.startsWith('/')&&!local.test(goal)){
        await reply(dm,'Try !notx /calc 8 * 7, /brief or /stats. Other commands are only available on your PC.')
        return
      }
      pending=store.change(s=>addRun(s,{thread,goal},'discord'))
      wake()
    } catch {
      if(!life.signal.aborted)setStatus('Request unavailable. Check the account and Runs.')
    } finally {sending=false}
  }
  function tick() {
    if(!ready()||!pending||sending||store.queue().runs.some(r=>r.id===pending))return
    const run=store.read().runs.find(r=>r.id===pending)
    pending=''
    if(!run||run.source!=='discord'||run.thread!==thread||run.status==='cancelled')return
    const text=run.status==='completed'&&run.answer&&!protectedValue(run.answer)?
      run.answer:'Could not answer. Check Runs and your selected model in NotX.'
    void reply(dm,text)
  }
  function resume() {
    detach(4000)
    if(!ready())return
    // Reuse the session only. Never loop on new Identify requests or authentication failures.
    if(!session||!gateway(resumeUrl)||attempts>=3)return close()
    setStatus('Reconnecting private chat')
    resumeTimer=setTimeout(()=>connect(resumeUrl),1500*2**attempts++)
    resumeTimer.unref()
  }
  function connect(base) {
    if(!ready())return
    if(!gateway(base))return close()
    let ws
    try {ws=new Socket(base.replace(/\/$/,'')+'/?v=10&encoding=json')} catch {return close()}
    socket=ws
    let acknowledged=true,identified=false,active=false
    const transmit=(op,d)=>{
      if(ws!==socket||!ready())return
      try {ws.send(JSON.stringify({op,d}))} catch {resume()}
    }
    function heartbeat(interval){
      if(ws!==socket||!ready())return
      if(!acknowledged)return resume()
      acknowledged=false
      transmit(1,sequence)
      if(ws===socket)timer=setTimeout(heartbeat,interval,interval).unref()
    }
    helloTimer=setTimeout(()=>{if(ws===socket)resume()},18000).unref()
    ws.addEventListener('error',()=>{if(ws===socket)resume()})
    ws.addEventListener('close',event=>{
      if(ws!==socket)return
      if([4004,4007,4009,4010,4011,4012,4013,4014].includes(event.code))close()
      else resume()
    })
    ws.addEventListener('message',event=>{
      if(ws!==socket||!ready())return
      try {
        if(typeof event.data!=='string'||event.data.length>1048576)throw Error()
        const {op,d,t,s}=JSON.parse(event.data)
        if(op===10){
          const interval=d.heartbeat_interval
          if(identified||!Number.isSafeInteger(interval)||interval<1000||interval>180000)throw Error()
          identified=true
          timer=setTimeout(heartbeat,Math.floor(Math.random()*interval),interval).unref()
          if(session)transmit(6,{token,session_id:session,seq:sequence})
          else transmit(2,{token,intents:1<<12,properties:{os:process.platform,browser:'NotX',device:'NotX'}})
        }else if(op===1&&identified)transmit(1,sequence)
        else if(op===11)acknowledged=true
        else if(op===7)resume()
        else if(op===9){if(d===true)resume();else close()}
        else if(op===0&&identified){
          if(!Number.isSafeInteger(s)||s<0)throw Error()
          if(sequence!==null&&s<=sequence)return
          sequence=s
          if(t==='READY'){
            if(session||d.user?.id!==bot||!d.user.bot||!d.session_id||!gateway(d.resume_gateway_url))throw Error()
            session=d.session_id
            resumeUrl=d.resume_gateway_url
          }
          if((t==='READY'||t==='RESUMED')&&session){
            clearTimeout(helloTimer)
            attempts=0
            active=true
            setStatus('Listening for your DMs')
          }else if(active&&t==='MESSAGE_CREATE')void incoming(d).catch(()=>close())
        }
      } catch {close()}
    })
  }
  connect(url)
  return {view,close,tick}
}
