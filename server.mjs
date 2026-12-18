import {providerBook,bases,discover} from './providers.mjs'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {randomBytes,createHash,timingSafeEqual} from 'node:crypto'
import {mutate,execute,check,configFor,complete,active,finish,uid,executionBudget} from './engine.mjs'
import {openStore,decodeState} from './store.mjs'
import {telegramManager} from './telegram.mjs'
import {browserTool} from './browser.mjs'
import {connectors,messagingSessions} from './integrations.mjs'
import {mcpClient} from './mcp.mjs'
import {codeIndex} from './code.mjs'
import {fileTools,patchTools} from './files.mjs'
import {terminal} from './terminal.mjs'
import {openBrowser} from './launch.mjs'
import {film,serveFilm} from './media.mjs'

const root=fileURLToPath(new URL('.',import.meta.url))
const files=new Map([
  ...['/','/providers','/integrations','/settings'].map(route=>[route,['app/home.html','text/html; charset=utf-8']]),
  ['/tour',['app/tour/index.html','text/html; charset=utf-8']],
  ['/tour.css',['app/tour/style.css','text/css; charset=utf-8']],
  ['/tour.js',['app/tour/site.js','text/javascript; charset=utf-8']],
  ['/ui.js',['app/ui.js','text/javascript; charset=utf-8']],
  ['/ui.css',['app/ui.css','text/css; charset=utf-8']],
  ['/inter.woff2',['assets/fonts/inter-latin-wght-normal.woff2','font/woff2']],
  ['/instrument.woff2',['assets/fonts/instrument-serif-latin-400-italic.woff2','font/woff2']],
  ['/poster.webp',['assets/film/after-dark.webp','image/webp']],
  ['/film.en.vtt',['assets/film/after-dark.en.vtt','text/vtt; charset=utf-8']],
  ['/notx.webp',['assets/notx.webp','image/webp']]
])
const secret=()=>randomBytes(32).toString('base64url')
async function body(req) {
  check(req.headers['content-type']==='application/json','JSON required.',415)
  const chunks=[]
  let size=0
  for await(const buf of req) {
    size+=buf.length
    check(size<=48000,'Request too large.',413)
    chunks.push(buf)
  }
  let data
  try {data=JSON.parse(Buffer.concat(chunks).toString())} catch {}
  check(data && typeof data==='object'&&!Array.isArray(data),'Invalid JSON.')
  return data
}
export async function start({env=process.env,folder=env.NOTX_HOME_DIR||path.join(os.homedir(),'.notx-web'),
  port=Number(env.PORT||8787),profile='default',workspace=null,filesRoot=null,codeRoot=null,patchRoot=null,transport=fetch,discordSocket=globalThis.WebSocket}={}) {
  check(Number.isInteger(port)&&port>=0&&port<=65535,'Invalid port.')
  check(['0','1',undefined].includes(env.NOTX_LOCAL_ONLY),'Set NOTX_LOCAL_ONLY to 0 or 1.')
  const localOnly=env.NOTX_LOCAL_ONLY==='1'
  const loopback=url=>['127.0.0.1','[::1]'].includes(new URL(url).hostname)
  if(localOnly){
    check(!workspace,'Terminal is unavailable in local-only mode.')
    const send=transport
    transport=(url,options)=>{
      check(loopback(url)&&options.redirect==='error','Blocked by local-only mode.',403)
      return send(url,options)
    }
  }
  if(workspace) {
    workspace=fs.realpathSync(workspace)
    check(fs.statSync(workspace).isDirectory(),'Invalid workspace.')
  }
  const launch=secret(),session=secret(),apiProof=secret()
  const credentials=[env.NOTX_API_KEY,env.TELEGRAM_BOT_TOKEN,env.NOTX_GITHUB_TOKEN,
    env.NOTX_DISCORD_TOKEN,env.NOTX_WHATSAPP_TOKEN,env.NOTX_BACKUP_PASSPHRASE,launch,session,apiProof].filter(Boolean)
  let bot,book,messaging
  const sensitive=value=>typeof value==='string'&&
    (credentials.some(token=>value.includes(token))||!!bot?.containsToken?.(value)||!!book?.contains(value)||!!messaging?.contains(value))
  const local={
    sensitive,
    integrations:localOnly?{}:connectors(env,transport),
    browser:localOnly?null:browserTool(env),
    mcp:localOnly?null:mcpClient(env,transport),
    patch:patchRoot?patchTools(patchRoot):null,
    code:codeRoot?codeIndex(codeRoot):null,
    files:filesRoot?fileTools(filesRoot):null,
    shell:workspace?(cmd,sig)=>terminal(cmd,workspace,sig):null
  }
  const partial=new Map()
  let streamVersion=0
  function onProgress(id,claim,text,count) {
    partial.set(id,{claim,text:sensitive(text)?'':text,count})
    streamVersion++
  }
  const capabilities={onProgress,sensitive,patch:!!local.patch,shell:!!workspace,files:!!local.files}
  const candidateConfig=configFor(env)
  const fixed=localOnly&&candidateConfig&&!loopback(candidateConfig.url)?null:candidateConfig
  const budget=executionBudget(env)
  const store=openStore(folder)
  const fromLocal=m=>configFor({...env,NOTX_ANSWER_ONLY:m.answerOnly?'1':'0',NOTX_PROVIDER:m.adapter||'openai',NOTX_API_KEY:undefined,NOTX_API_BASE:'http://127.0.0.1:'+m.port+(m.adapter==='ollama'?'':'/v1'),NOTX_MODEL:m.name})
  book=providerBook(store,localOnly,sensitive)
  const saved=store.read().local
  let config
  try{
    if(saved)check(Number.isInteger(saved.port)&&saved.port>=1024&&saved.port<=65535,'Invalid saved model port.')
    config=fixed || (saved?fromLocal(saved):null)
  }catch(error){store.close();throw error}
  if(config)Object.assign(config,capabilities)
  const exit=new AbortController(),jobs=new Map()
  messaging=messagingSessions({
    sessions:local.integrations,transport,signal:exit.signal,store,wake,
    Socket:discordSocket,protectedValue:sensitive,model:()=>config,
    idle:()=>!jobs.size&&!store.queue().runs.length,
    stopped:()=>store.queue().stopped,
    blocked:token=>sensitive(token)||JSON.stringify(store.read()).includes(token),
    changed:()=>{streamVersion++}
  })
  const destination=()=>{
    const connections=messaging.view()
    return createHash('sha256').update(JSON.stringify([config?.url,config?.model,...(config?.scope?[config.scope]:[]),workspace,local.files?.root,...(config?.answerOnly?['answer-only']:[]),...(Object.keys(connections).length?[connections]:[]),...(local.browser?[{binary:local.browser.binary,origins:local.browser.origins}]:[]),...(local.mcp?[{url:local.mcp.url,allowed:local.mcp.allowed}]:[]),...(local.patch?[{patch:local.patch.root}]:[]),...(local.code?[local.code.root]:[])])).digest('hex')
  }
  // A scheduled prompt must not silently go to a new model or working folder after restart.
  if(store.read().runs.some(r=>r.status==='scheduled' && r.destination!==destination())) {
    store.change(s=>{
      for(const r of s.runs)if(r.status==='scheduled' && r.destination!==destination())
        finish(r,'interrupted','Model or local folder changed. Review and reschedule manually.')
    })
  }
  let failures=0,windowStart=performance.now()
  let origin,cookie,closed=false,probe=null
  function wake() {
    if(closed)return
    const state=store.queue()
    for(const [id,control] of jobs) {
      if(!state.runs.some(r=>r.id===id && r.status==='running'))control.abort()
    }
    if(state.stopped){probe?.abort();bot?.cancelCheck();messaging.cancel();return}
    messaging.tick()
    for (const r of state.runs.reverse()) {
      if(jobs.size>=2) break
      if(!['queued','scheduled'].includes(r.status)||r.time>Date.now()||jobs.has(r.id)) continue
      const controller=new AbortController()
      jobs.set(r.id,controller)
      const signal=AbortSignal.any([exit.signal,controller.signal])
      execute(store,r.id,config,signal,transport,local,budget).then(()=>{if(!closed)setImmediate(wake)}).catch(()=>{
        if(!closed)console.error('Workspace update failed. Check free space and permissions.')
      }).finally(()=>{
        jobs.delete(r.id)
        if(partial.delete(r.id))streamVersion++
      })
    }
  }
  const server=http.createServer({requestTimeout:15000,headersTimeout:10000},async(req,res)=>{
    function json(status,payload){res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(payload))}
    try {
      res.setHeader('Cache-Control','no-store')
      res.setHeader('X-Content-Type-Options','nosniff')
      res.setHeader('Referrer-Policy','no-referrer')
      res.setHeader('Content-Security-Policy',"default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'none'")
      res.setHeader('Cross-Origin-Resource-Policy','same-origin')
      res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()')
      check(req.headers.host===origin.slice(7),'Loopback only.',403)
      if(req.headers.origin) check(req.headers.origin===origin,'Origin rejected.',403)
      const signedIn=req.headers.cookie?.split(/; */).includes(cookie)
      if(req.url==='/after-dark.mp4'&&['GET','HEAD'].includes(req.method)){
        check(signedIn,'Open the private URL printed by NotX.',401)
        return await serveFilm(req,res)
      }
      const file=files.get(req.url==='/tour'&&!signedIn?'/':req.url)
      if(req.method==='GET' && file) {
        const bytes=fs.readFileSync(path.join(root,file[0]))
        res.writeHead(200,{'Content-Type':file[1]})
        return res.end(bytes)
      }
      if(req.method==='GET'&&req.url==='/health') return json(200,{ok:true})
      check(req.headers['x-notx']==='web','NotX client required.',403)
      if(req.method==='POST')check(req.headers.origin===origin,'Origin required.',403)
      if(req.method==='POST'&&req.url==='/login') {
        const {key}=await body(req)
        const now=performance.now()
        if(now-windowStart>=60000){failures=0;windowStart=now}
        check(failures<10,'Too many invalid login attempts.',429)
        const valid=typeof key==='string'&&Buffer.byteLength(key)===launch.length&&
          timingSafeEqual(Buffer.from(key),Buffer.from(launch))
        if(!valid) {
          failures++
          check(false,'Open the private URL printed by NotX.',401)
        }
        res.setHeader('Set-Cookie',cookie+'; HttpOnly; SameSite=Strict; Path=/')
        return json(200,{ok:true,apiProof})
      }
      // Cookies are not port-scoped; private API calls also need this origin's login proof.
      const proof=req.headers['x-notx-session']
      check(signedIn&&typeof proof==='string'&&Buffer.byteLength(proof)===apiProof.length&&
        timingSafeEqual(Buffer.from(proof),Buffer.from(apiProof)),'Open the private URL printed by NotX.',401)
      if(req.method==='GET'&&req.url==='/state') {
        const tag=store.version()+'-'+bot.state+'-'+streamVersion
        res.setHeader('X-Workspace-Version',tag)
        if(req.headers['x-workspace-version']===tag){res.writeHead(204);return res.end()}
        const {runs,projects,notes,stopped,style,onboarded,skills=[]}=store.read()
        return json(200,{runs:runs.map(({claim,context,checkpoint,approved,command,provider,phaseStarted,...r})=>({...r,stream:r.status==='running'&&partial.get(r.id)?.claim===claim?{text:partial.get(r.id)?.text,count:partial.get(r.id)?.count}:undefined,resumable:!!checkpoint&&r.destination===destination()})),projects,notes,stopped,style,onboarded,skills,
          providers:book.view(),bases,account:config?.account,review:destination(),providerLabel:config?.label,base:config?.base,executionBudget:budget,fixed:!!fixed,model:config?.model||null,endpoint:config?new URL(config.url).origin:null,
          telegram:bot.state,telegramMode:bot.mode,profile,workspace,localOnly,connections:messaging.view(),discordChat:messaging.chat(),browser:local.browser?.origins,mcp:local.mcp?.url,adapter:config?.adapter,answerOnly:!!config?.answerOnly,patchRoot:local.patch?.root||null,codeRoot:local.code?.root||null,filesRoot:local.files?.root||null,platform:process.platform,version:process.version})
      }
      check(req.method==='POST'&&req.url==='/action','Not found.',404)
      const data=await body(req)
      if(data.type==='connectMessaging'||data.type==='disconnectMessaging'){
        check(!localOnly,'External integrations disabled.',403)
        if(data.type==='connectMessaging'&&data.privateChat===true)
          check(data.review===destination(),'Review the model and recipients again.',409)
        await messaging.configure(data)
        return json(200,{ok:true})
      }
      const telegramSetup=data.type==='connectTelegram'||data.type==='findTelegramOwner'
      if(telegramSetup||data.type==='providerKey'){
        const key=telegramSetup?data.token:data.key
        if(typeof key==='string'&&key){
          check(!messaging.contains(key),'Use a separate token for this service.')
          if(telegramSetup&&bot.mode==='off'){
            check(!sensitive(key)&&!JSON.stringify(store.read()).includes(key),'Use a dedicated bot token that has never been saved to the workspace.')
          }
          if(data.type==='providerKey')check(!bot.containsToken?.(key)&&
            ![env.TELEGRAM_BOT_TOKEN,env.NOTX_GITHUB_TOKEN,env.NOTX_DISCORD_TOKEN,env.NOTX_WHATSAPP_TOKEN].some(k=>k&&key.includes(k)),
            'Use a provider key separate from your integration tokens.')
        }
      }
      if(telegramSetup||data.type==='disconnectTelegram'){
        check(!localOnly,'External integrations disabled.',403)
        const result=await bot.configure(data)
        return json(200,{ok:true,...result})
      }
      for(const value of [data.goal,data.text,data.name,data.description,data.template,data.attachment?.text,data.attachment?.name]) {
        check(!sensitive(value),'Remove credentials before saving.')
      }
      if(['providerAdd','providerKey','providerUse','providerDelete','providerOff','providerDefault'].includes(data.type)){
        check(!probe&&!jobs.size&&!store.read().runs.some(active),'Finish or cancel active and scheduled runs first.',409)
        if(data.type==='providerOff'||data.type==='providerDefault'){
          config=data.type==='providerDefault'?fixed:null
          store.change(()=>{})
        }else{
          const selected=book.edit(data)
          if(selected)config={...selected,...capabilities}
          else if(data.id&&data.id===config?.account)config=null
        }
        return json(200,{ok:true})
      }
      if(config?.account&&['run','continueWithModel','probe','discover'].includes(data.type)||data.review!==undefined)
        check(data.review===destination(),'Provider changed. Refresh and review the destination.',409)
      if(['local','disconnect','probe','discover'].includes(data.type)) {
        check(!probe && !store.read().stopped,'Unavailable while stopped or busy.',409)
        const changeAllowed=()=>check(!fixed && !store.read().runs.some(active),'Finish outstanding runs and remove any model settings in .env first.',409)
        let candidate=config,settings
        if(!['probe','discover'].includes(data.type)) {
          changeAllowed()
          if(data.type==='disconnect'){
            store.change(s=>{delete s.local})
            config=null
            return json(200,{ok:true})
          }
          check(Number.isInteger(data.port)&&data.port>=1024&&data.port<=65535&&data.port!==server.address().port,'Invalid model port.')
          check(typeof data.name==='string'&&/^[a-zA-Z0-9._:/+-]{1,150}$/.test(data.name),'Check model name.')
          check(['openai','ollama'].includes(data.adapter??'openai'),'Unsupported adapter.')
          settings={port:data.port,name:data.name,answerOnly:data.answerOnly===true,adapter:data.adapter??'openai'}
          candidate=fromLocal(settings)
        }
        check(candidate,'No model configured.')
        probe=new AbortController()
        try {
          if(data.type==='discover'){
            check(candidate.account,'Select a saved provider.')
            const models=await discover(candidate,transport,AbortSignal.any([exit.signal,probe.signal,AbortSignal.timeout(15000)]))
            probe.signal.throwIfAborted()
            return json(200,{models})
          }
          await complete(candidate,[{role:'user',content:'Reply with OK.'}],AbortSignal.any([exit.signal,probe.signal,AbortSignal.timeout(20000)]),transport)
          probe.signal.throwIfAborted()
          if(candidate.account){book.status.set(candidate.account,'Connected');streamVersion++}
          if(settings) {
            changeAllowed()
            store.change(s=>{s.local=settings})
            config={...candidate,...capabilities}
          }
          return json(200,{ok:true})
        } catch(error){
          if(candidate.account){book.status.set(candidate.account,'Check failed');streamVersion++}
          throw error
        } finally {probe=null}
      }
      const id=store.change(s=>{
        if(data.type==='continueWithModel'){
          const r=s.runs.find(x=>x.id===data.id)
          check(config&&data.model===config.model&&data.endpoint===new URL(config.url).origin,'Review the connected model first.',409)
          check(r?.status==='failed'&&r.needsModel&&r.source==='web'&&!s.stopped&&!r.usage.tools&&!r.usage.modelCalls,
            'Run cannot be resumed.',409)
          check(s.runs.find(x=>x.thread===r.thread)===r&&s.runs.filter(active).length<20,'Conversation changed or queue full.',409)
          check(!r.attachment||data.attachmentName===r.attachment.name,'Review the attachment before sending.',409)
          delete r.needsModel
          delete r.answer
          r.status='queued'
          r.context=[]
          r.destination=destination()
          r.events.push({at:Date.now(),label:'Operator confirmed model destination'})
          return r.id
        }
        if(data.type==='reviewAgain'){
          const r=s.runs.find(x=>x.id===data.id)
          check(r?.status==='interrupted'&&r.source==='web'&&r.checkpoint&&r.destination===destination()&&!s.stopped,
            'Review unavailable. Check the model, workspace and stop status.',409)
          check(!s.runs.some(x=>x.thread===r.thread&&x!==r&&x.at>=r.at)&&s.runs.filter(active).length<20,
            'Conversation changed or queue full.',409)
          for(const key of Object.keys(budget))r.budget[key]=Math.min(r.budget[key],budget[key])
          check(r.usage.activeMs<r.budget.maxActiveMs&&r.usage.modelCalls<=r.budget.maxModelCalls,'Budget exhausted.',409)
          r.pending={...r.checkpoint,id:uid()}
          delete r.checkpoint
          delete r.answer
          r.context=[]
          r.status='approval'
          r.steps.at(-1).status='approval'
          r.events.push({at:Date.now(),label:'Fresh review after restart'})
          return r.id
        }
        const result=mutate(s,data)
        if(data.type==='run'&&data.attachment&&!/^\/(brief|stats)$/i.test(String(data.goal).trim())&&config){
          check(data.model===config.model&&data.endpoint===new URL(config.url).origin,'Review the attachment destination again.',409)
        }
        if(data.type==='run')s.runs[0].destination=destination()
        return result
      })
      wake()
      json(200,{ok:true,id})
    } catch(e) {
      json(e.status||500,{error:e.status?e.message:'Request failed. Check model connectivity and disk access.'})
    }
  })
  server.maxConnections=40
  try {
    await new Promise((resolve,reject)=>{
      server.once('error',reject)
      server.listen(port,'127.0.0.1',resolve)
    })
    origin='http://127.0.0.1:'+server.address().port
    cookie='notx_'+server.address().port+'='+session
    bot=localOnly?{state:'Local only',mode:'disabled',cancelCheck(){}}:telegramManager(store,env,wake,exit.signal,transport,sensitive)
  } catch(e){store.close();throw e}
  const tick=setInterval(wake,750)
  function close() {
    if(closed)return
    closed=true
    clearInterval(tick)
    exit.abort()
    server.close()
    server.closeAllConnections()
    store.close()
  }
  return {origin,url:origin+'/#'+launch,close}
}

export async function runCli() {
  try {
    const args=process.argv.slice(2)
    if(args[0]==='start')args.shift()
    if(args.includes('--help')) {
      console.log('notx-web [start] [--open] [--local-only] [--profile <name>] [--check] [--terminal <working-directory>] [--files <text-folder>] [--code <source-folder>] [--patch <trusted-folder>] [--port <number>]')
      return
    }
    const opts={}
    while(args.length) {
      const arg=args.shift()
      if(arg==='--terminal') opts.workspace=fs.realpathSync(args.shift())
      else if(arg==='--patch') opts.patchRoot=fs.realpathSync(args.shift())
      else if(arg==='--code') opts.codeRoot=fs.realpathSync(args.shift())
      else if(arg==='--files') opts.filesRoot=fs.realpathSync(args.shift())
      else if(arg==='--port') opts.port=Number(args.shift())
      else if(arg==='--profile') {
        const name=args.shift()
        check(name && /^[a-z0-9][a-z0-9_-]{0,31}$/.test(name) &&
          !/^(con|prn|aux|nul|com\d|lpt\d|default)$/.test(name),
          'Use a unique profile name of up to 32 lowercase letters, numbers, underscores or dashes.')
        opts.profile=name
      }
      else if(arg==='--check') opts.check=true
      else if(arg==='--open') opts.open=true
      else if(arg==='--local-only') opts.localOnly=true
      else check(false,'Unknown option. Use --help.')
    }
    if(opts.profile) {
      opts.folder=path.join(os.homedir(),'.notx-web','profiles',opts.profile)
      // Never carry a default profile's credentials into a named profile.
      const file=path.join(opts.folder,'.env')
      opts.env=fs.existsSync(file)?(await import('node:util')).parseEnv(fs.readFileSync(file,'utf8')):{}
      opts.port??=Number(opts.env.PORT||0)
    } else {
      const dot=path.join(root,'.env')
      if(fs.existsSync(dot))process.loadEnvFile(dot)
      opts.env=process.env
    }
    if(opts.localOnly)opts.env={...opts.env,NOTX_LOCAL_ONLY:'1'}
    if(opts.check) {
      executionBudget(opts.env)
      if(opts.env.NOTX_LOCAL_ONLY==='1')check(!opts.workspace,'Terminal is unavailable in local-only mode.')
      else {
        mcpClient(opts.env)
        browserTool(opts.env)
        connectors(opts.env)
      }
      if(opts.patchRoot)patchTools(opts.patchRoot)
      if(opts.codeRoot)codeIndex(opts.codeRoot)
      if(opts.filesRoot)fileTools(opts.filesRoot)
      if(opts.workspace)check(fs.statSync(opts.workspace).isDirectory(),'Invalid workspace.')
      check(fs.statSync(film).size>0,'The product film is missing.')
      for(const [name] of files.values())fs.accessSync(path.join(root,name))
      const folder=opts.folder||opts.env.NOTX_HOME_DIR||path.join(os.homedir(),'.notx-web')
      const file=path.join(folder,'workspace.json')
      const saved=fs.existsSync(file)&&decodeState(fs.readFileSync(file,'utf8')).local
      const localOnly=opts.env.NOTX_LOCAL_ONLY==='1'
      const configured=configFor(opts.env)
      const permitted=configured&&(!localOnly||['127.0.0.1','[::1]'].includes(new URL(configured.url).hostname))
      console.log('Node',process.version,process.platform,'· app assets OK · model',
        (permitted||saved)?'configured':'off',localOnly?'· local only':'','· connectivity not tested')
      return
    }
    let app
    try {app=await start(opts)}
    catch(e) {
      if(e.code!=='EADDRINUSE'||opts.port!==undefined||opts.env.PORT)throw e
      app=await start({...opts,port:0})
    }
    console.log('\nWelcome to NotX Agent Web!\nNotX Web · '+(opts.profile||'default')+' · private local link (keep it secret)\n'+app.url+'\n\nTerminal '+(opts.workspace?'requires approval in '+opts.workspace:'disabled')+' · Files '+(opts.filesRoot||'disabled')+' · Ctrl+C to stop')
    if(opts.env.NOTX_LOCAL_ONLY==='1')console.log('Local only · hosted models, messaging and terminal disabled')
    if(opts.open)openBrowser(app.url)
    for(const sig of ['SIGINT','SIGTERM'])process.once(sig,app.close)
  } catch(e){
    const reason=e.code==='EADDRINUSE'?'Port in use. Try --port 0.':
      e.code==='ELOCKED'||e.status?e.message:
      e.code==='ENOENT'?'Folder not found. Check --files and --terminal paths.':
      'Check .env, the workspace file and permissions. Use --help for options.'
    console.error('NotX could not start.',reason)
    process.exitCode=1
  }
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) await runCli()
