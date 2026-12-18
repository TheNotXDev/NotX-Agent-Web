const $=id=>document.getElementById(id)
const paths={
  telegram:'M3 11L21 4l-4 16-6-5-3 3v-5l9-6-11 5z',
  discord:'M8 20l-4-2-2-5 3-8 4-1 1 2h4l1-2 4 1 3 8-2 5-4 2-2-3h-4zM8 11v2m8-2v2',
  whatsapp:'M4 17a9 9 0 1 1 3 3l-5 2zM9 7Q7 9 11 13t6 1l-3-2-1 1-3-3 1-1z',
  Overview:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  Conversations:'M4 4h16v13H9l-5 4zM8 9h8M8 13h5',
  Projects:'M3 6V4h7l2 3h9v13H3zM3 10h18',
  Knowledge:'M5 3h14v18H6a2 2 0 0 1-2-2V5zM4 17h15M9 7h6M9 11h4',
  Runs:'M2 12h5l3-9 4 18 3-9h5',
  Providers:'M12 2l10 6-10 6L2 8zM2 12l10 6 10-6M2 16l10 6 10-6',
  Integrations:'M9 15l6-6M8 10l-3 3a4 4 0 0 0 6 6l3-3M16 14l3-3a4 4 0 0 0-6-6l-3 3',
  Settings:'M3 7h4m4 0h10M3 17h10m4 0h4M7 4h4v6H7zM13 14h4v6h-4z',
  plus:'M12 5v14M5 12h14',stop:'M5 5h14v14H5z',menu:'M3 6h18M3 12h18M3 18h18',
  send:'M12 20V4M5 11l7-7 7 7',attach:'M20 11L11 20A6 6 0 0 1 3 12L13 2A4 4 0 0 1 19 8L9 18A2 2 0 0 1 6 15L15 6',
  time:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l4 2',
  device:'M3 4h18v13H3zM8 21h8M12 17v4',calc:'M4 2h16v20H4zM8 7h8M8 12h1m6 0h1M8 17h1m6 0h1',
  brief:'M4 5h16M4 10h16M4 15h10M4 20h6',save:'M4 4h16v12l-5 5H4zM15 21v-6h5M8 9h8'
}
const icon=name=>'<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>'
const escapeHTML=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const time=n=>new Date(n).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})
const button=(action,text,id='',cls='')=>'<button type="button" class="'+cls+'" data-action="'+action+'" data-id="'+escapeHTML(id)+'">'+text+'</button>'
const panel=body=>'<section class="panel">'+body+'</section>'
const head=(name,desc)=>'<h2>'+name+'</h2><p>'+desc+'</p>'
const pages=['Overview','Conversations','Projects','Knowledge','Runs','Providers','Integrations','Settings']
function renderNavigation(pendingCount){
  const nav=$('nav')
  // Reuse the same buttons so polling does not steal focus from keyboard users.
  if(!nav.firstElementChild) nav.innerHTML=pages.map(name=>button('go',icon(name)+'<span></span>',name)).join('')
  for(const item of nav.children){
    const name=item.dataset.id,active=name===page
    const label=name+(name==='Runs'&&pendingCount?' ('+pendingCount+')':'')
    const caption=item.querySelector('span')
    item.classList.toggle('active',active)
    if(active)item.setAttribute('aria-current','page')
    else item.removeAttribute('aria-current')
    if(caption.textContent!==label)caption.textContent=label
  }
}
let state,page='Overview',thread='',project='personal',toastTimer,revision=0,last='',busy=false
const drafts=new Map(),attachments=new Map()
let filter='',runFilter='all'
const draftKey=()=>project+'/'+thread
function toast(msg) {
  $('toast').textContent=msg
  $('toast').hidden=false
  clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>$('toast').hidden=true,4500)
}
// Share the proof with same-origin tabs (including the tour's noopener links).
// When local storage is disabled, the current tab can still use its private link.
const proofKey='notx.apiProof'
let memoryProof=''
function readProof(){
  try{return localStorage.getItem(proofKey)||memoryProof}catch{return memoryProof}
}
function saveProof(proof){
  memoryProof=proof
  try{if(proof)localStorage.setItem(proofKey,proof);else localStorage.removeItem(proofKey)}catch{}
}
let version=''
async function api(route,data,conditional=false) {
  const protectedRoute=route==='/state'||route==='/action'
  if(!protectedRoute&&route!=='/login')throw Error('Unknown API route')
  const proof=protectedRoute?readProof():''
  const headers={'X-NotX':'web','X-Workspace-Version':conditional?version:'','Content-Type':'application/json'}
  if(proof)headers['X-NotX-Session']=proof
  const res=await fetch(route,{method:data?'POST':'GET',mode:'cors',credentials:'same-origin',redirect:'error',headers,body:JSON.stringify(data),signal:AbortSignal.timeout(25000)})
  if(res.status===204)return null
  const value=await res.json()
  if(res.status===401) {
    if(proof&&readProof()===proof)saveProof('')
    $('film').close()
    $('serviceModal').close()
    $('botModal').close()
    $('modal').close()
    $('shell').hidden=true
    $('lock').hidden=false
    $('lockText').textContent='Open the private link printed in the terminal after starting NotX.'
    state=null
  }
  if(!res.ok) throw Error(value.error||'Request failed')
  if(route==='/state')value.revision=res.headers.get('X-Workspace-Version')
  return value
}
async function refresh(force=false) {
  const token=++revision
  const data=await api('/state',undefined,!force&&!!last)
  if(token!==revision||!data)return
  version=data.revision
  const signature=version
  if(!force && signature===last)return
  state=data;last=signature
  for(const cache of [drafts,attachments])for(const key of cache.keys()){
    const [pid,tid]=key.split('/')
    if(!state.projects.some(p=>p.id===pid)||(tid&&!state.runs.some(r=>r.thread===tid&&r.project===pid)))cache.delete(key)
  }
  if(!state.projects.some(p=>p.id===project)||(thread&&!state.runs.some(r=>r.thread===thread))) {
    drafts.delete(draftKey())
    $('goal').value=''
    thread=''
    if(!state.projects.some(p=>p.id===project))project='personal'
  }
  render(!force)
}
async function act(data) {
  const result=await api('/action',data)
  await refresh(true)
  return result
}
function go(next,target='',pid=project) {
  drafts.set(draftKey(),$('goal').value)
  project=pid;thread=target;page=next;filter='';runFilter='all'
  $('goal').value=drafts.get(draftKey())||''
  $('schedule').hidden=$('picker').hidden=true
  $('when').value=''
  $('repeat').value=''
  syncRepeatCount()
  drawer(false)
  render()
  $('title').focus({preventScroll:true})
  $('page').classList.remove('enter')
  void $('page').offsetWidth
  $('page').classList.add('enter')
  window.scrollTo(0,0)
}
function list(runs,empty='No runs in this project yet.') {
  return runs.map(r=>button('detail',icon(r.source==='web'?'Conversations':'Integrations')+
    '<div><strong>'+escapeHTML(r.goal)+'</strong><small>'+escapeHTML(r.source)+' · '+time(r.at)+'</small></div>'+badge(r),r.id,'item')).join('')||'<p>'+empty+'</p>'
}
function badge(r){return '<span class="badge '+r.status+'">'+r.status+'</span>'}
const toolHelp={
  calc:'Example: /calc 12 * (3 + 2)',
  stats:'Example: /stats Text to measure',
  brief:'Add a paragraph after /brief to extract up to three sentences.',
  save:'Enter a note after /save. Review it before it is saved.',
  find:'Enter a search term after /find.',
  list:'List supported files in the selected folder.',
  read:'Example: /read checklist.md',
  delegate:'Send two or three independent questions to the model, one per line. No tool access.',
  skill:'Use /skill name input. Install local skills in Settings.',
  whatsapp:'Review a message for the configured WhatsApp recipient.',
  discord:'Review a message for the configured Discord channel.',
  github:'Use /github pr 4 or /github issue 1. Comments require write access.',
  browse:'Use /browse https://trusted.example/ to inspect a page.',
  mcp:'Use /mcp list or /mcp toolName followed by a JSON object.',
  patch:'Use /patch with a JSON array of file, find and replace entries.',
  code:'Search declarations, imports and source lines with /code query.',
  edit:'Use /edit filename.md, then a new line and the full replacement. Review before writing.',
  create:'Use /create checklist.md, then a new line with the file contents. Use Shift+Enter on desktop.',
  shell:'Enter a single command for review. It runs with your account permissions.'
}
function updateHint(){
  const key=$('goal').value.split(/\s/)[0].slice(1).toLowerCase()
  const text=$('goal').value.startsWith('/')&&Object.hasOwn(toolHelp,key)?toolHelp[key]:''
  $('hint').textContent=text
  $('hint').hidden=!text
}
function approvalCard(r) {
  const {name,id,input,output,ok,tool}=r.pending
  const model=escapeHTML(state.model)+' at '+escapeHTML(state.base||state.endpoint)
  if(name==='share')return '<div class="review"><strong>'+escapeHTML(tool)+(ok?' succeeded':' failed')+'</strong><p>Review the result for '+model+'. Remove anything private before sharing. Choose Finish locally to keep the result on this device.</p>'+
    '<label>Text to send<textarea rows="6" id="share-'+id+'" maxlength="12000" spellcheck="false">'+escapeHTML(output)+'</textarea></label>'+
    '<div class="row">'+button('approve','Send and continue',id,'primary')+button('deny','Finish locally',id)+'</div></div>'
  const title={
    shell:'Execute in '+escapeHTML(state.workspace)+' as your OS user? This can modify files, install software or access private data outside the folder.',
    save:'Save this note to the project?',
    list:'List text files in '+escapeHTML(state.filesRoot)+'?',
    read:'Read the file in '+escapeHTML(state.filesRoot)+'?',
    whatsapp:'Send this message using WhatsApp Business to +'+escapeHTML(state.connections.whatsapp?.target)+'?',
    discord:'Send this message to Discord channel '+escapeHTML(state.connections.discord?.target)+'?',
    github:(input.startsWith('comment ')?'Publish this comment to ':'Read from ')+escapeHTML(state.connections.github?.target)+'?',
    browse:'Open this URL with Obscura? Optional field values can be sent immediately by the page. Never enter secrets.',
    mcp:'Send this request to '+escapeHTML(state.mcp)+'? The tool may have external side effects.',
    patch:(r.pending.digest?'Apply these changes and save backups in ':'Read these files to preview proposed changes in ')+escapeHTML(state.patchRoot)+'?',
    code:'Index and search supported source files under '+escapeHTML(state.codeRoot)+' locally?',
    edit:r.pending.digest?'Replace the file and keep a private backup in the folder?':'Read the current file for a local comparison? This step makes no changes.',
    create:'Create this file in '+escapeHTML(state.filesRoot)+'? Existing files will not be overwritten.',
    find:r.source==='telegram'&&/^\/find\b/i.test(r.goal)?'Send these matching notes to your Telegram chat?':
      'Share the following notes with '+model+' for this run?'+(r.source==='telegram'?' The response goes to Telegram.':'')
  }[name]
  if(name==='patch'&&r.pending.digest)return '<div class="review"><strong>'+title+'</strong><pre dir="ltr">'+escapeHTML(r.pending.before)+'</pre><p>If a write fails, NotX will try to restore earlier files that still match this patch. Review the recovery report.</p><div class="row">'+button('approve','Apply patch',id,'primary')+button('deny','Deny',id)+'</div></div>'
  const comparison=r.pending.digest?'<h4>Before</h4><pre>'+escapeHTML(r.pending.before)+'</pre><h4>After · '+escapeHTML(input.split('\n')[0])+'</h4>':''
  return '<div class="review"><strong>'+title+'</strong>'+comparison+'<pre dir="ltr">'+escapeHTML(comparison?input.slice(input.indexOf('\n')+1):input)+'</pre>'+
    (name==='find'?'<pre>'+escapeHTML(output)+'</pre>':'')+
    '<div class="row">'+button('approve','Approve once',id,'primary')+button('deny','Deny',id)+'</div></div>'
}
function usageSummary(runs) {
  const sum=key=>runs.reduce((total,r)=>total+(r.usage?.[key]||0),0)
  const calls=sum('modelCalls'),measured=sum('measuredCalls')
  const parts=[calls+' model requests',sum('retries')+' retries',sum('inputChars')+' input characters',
    sum('responseMs')+' ms successful response time']
  if(measured)parts.push(sum('inputTokens')+' input tokens',sum('outputTokens')+' output tokens',
    'reported for '+measured+'/'+calls+' requests')
  else if(calls)parts.push('Token totals unavailable')
  if(runs.some(r=>r.usage?.cachedTokens!==undefined))parts.push(sum('cachedTokens')+' reported cached tokens')
  if(runs.some(r=>r.usage?.estimatedUSD!==undefined))parts.push('Estimated USD '+sum('estimatedUSD').toFixed(6)+' for priced usage')
  return '<small>'+escapeHTML(parts.join(' · '))+'</small>'
}
function taskBoard(p) {
  const tasks=p.tasks||[]
  const rows=tasks.map(t=>{
    const before=tasks.find(x=>x.id===t.after)
    const blocked=before&&before.status!=='done'
    return '<details data-run="task-'+t.id+'"><summary>'+escapeHTML(t.title)+' · '+(blocked?'blocked':escapeHTML(t.status))+'</summary>'+
      (before?'<small>After '+escapeHTML(before.title)+'</small>':'')+
      t.history.map(h=>'<small>'+time(h.at)+' · '+escapeHTML(h.status)+'</small>').join('')+
      (blocked?'':button('taskStatus',t.status==='todo'?'Start':t.status==='active'?'Complete':'Reopen',t.id))+'</details>'
  }).join('')
  return panel('<h3>'+escapeHTML(p.name)+' tasks</h3><p>'+tasks.filter(t=>t.status==='done').length+' of '+tasks.length+' complete · '+escapeHTML(state.profile)+'</p>'+
    rows+button('task','Add task',p.id))
}
function runCard(r) {
  let html='<div class="row">'+badge(r)+'<small>'+time(r.at)+' · '+r.source+'</small></div><div class="copy"><b>'+escapeHTML(r.goal)+'</b></div>'
  if(r.attachment)html+='<details data-run="attachment-'+r.id+'"><summary>'+escapeHTML(r.attachment.name)+'</summary><pre>'+escapeHTML(r.attachment.text)+'</pre>'+button('deleteAttachment','Delete attachment',r.id)+'</details>'
  if(r.steps) {
    const items=r.steps.map(step=>{
      const link=step.recovers?' · revises #'+step.recovers:step.dependsOn.length?' · after #'+step.dependsOn.join(', #'):''
      return '<li>'+escapeHTML(step.title)+' · '+escapeHTML(step.status+link)+'</li>'
    })
    html+='<details data-run="steps-'+r.id+'"><summary>Execution · revision '+escapeHTML(String(r.steps.at(-1).revision))+' · '+escapeHTML(r.steps.at(-1).status)+'</summary><ol>'+items.join('')+'</ol></details>'
  }
  if(r.plan)html+='<details data-run="plan-'+r.id+'"><summary>Proposed plan · '+r.plan.length+' steps</summary><ol>'+r.plan.map(x=>'<li>'+escapeHTML(x)+'</li>').join('')+'</ol></details>'
  if(r.budget&&r.usage)html+='<small>'+escapeHTML('Tool actions '+r.usage.tools+'/'+r.budget.maxTools+' · Model requests '+r.usage.modelCalls+'/'+r.budget.maxModelCalls+' · Retries '+r.usage.retries+'/'+r.budget.maxRetries)+'</small>'
  if(r.status==='scheduled')html+='<p>Scheduled for '+time(r.time)+'</p>'
  if(r.usage?.modelCalls)html+=usageSummary([r])
  if(r.series)html+='<small>'+escapeHTML(r.series.repeat+' · '+r.series.zone+' · '+r.series.remaining+' subsequent occurrences planned')+'</small>'
  if(r.pending)html+=approvalCard(r)
  if(r.status==='running'||r.status==='queued')html+='<p role="status" class="working">'+escapeHTML(r.events.at(-1).label)+'</p>'
  if(r.stream)html+='<small>Receiving response · '+escapeHTML(r.stream.count)+' characters</small><div class="copy">'+escapeHTML(r.stream.text)+'</div>'
  if(r.responseSource==='model')html+='<small>Model response · review claims against the recorded actions.</small>'
  for(const item of r.evidence||[])html+='<small>'+escapeHTML(item.kind==='command'?
    'Command exit '+(item.exit??item.signal??'unavailable')+(item.testsPassed?' · passing test summary detected':''):
    'File content verified · '+item.operation)+'</small>'
  if(r.answer)html+='<div class="copy">'+escapeHTML(r.answer)+'</div><div class="row">'+button('copy','Copy result',r.id,'flat')+(window.showSaveFilePicker&&!state.stopped?button('saveDevice','Save on device',r.id,'flat'):button('download','Save as text',r.id,'flat'))+'</div>'
  html+='<details data-run="'+r.id+'"><summary>Run history · '+r.events.length+' events</summary>'+r.events.map(e=>'<small>'+time(e.at)+' · '+escapeHTML(e.label)+'</small>').join('')+'</details>'
  if(['scheduled','running','queued','approval'].includes(r.status))html+='<br>'+button('cancel','Cancel run',r.id,'danger')
  else if(r.needsModel)html+=state.model?button('continueWithModel','Review and resume',r.id,'primary'):button('go','Connect a model','Providers','primary')
  else if(r.resumable)html+=button('reviewAgain','Request fresh review',r.id,'primary')
  else if(r.source==='web')html+=button('retry','Use this objective again',r.id,'flat')
  return panel(html)
}
function cards() {
  return '<div class="cards">'+[['brief','Extract key lines','Paste text'],['calc','Calculate','Math expression'],['save','Save a note','Project memory']].map(([k,n,d])=>button('tool',icon(k)+n+'<small>'+d+'</small>',k,'card')).join('')+'</div>'
}
let desktopOperation
async function saveOnDevice(r) {
  if(state.stopped||desktopOperation||typeof window.showSaveFilePicker!=='function')return
  const control=new AbortController()
  desktopOperation=control
  const signal=control.signal
  let writer
  try {
    toast('Choose a destination. Cancel the file picker to stop.')
    const handle=await window.showSaveFilePicker({suggestedName:'result.txt',types:[{description:'Plain text',accept:{'text/plain':['.txt']}}]})
    signal.throwIfAborted()
    if(!handle.name.toLowerCase().endsWith('.txt')||!confirm('Save the visible answer to '+handle.name+'? Existing contents will be replaced.'))return
    writer=await handle.createWritable()
    signal.throwIfAborted()
    await writer.write(r.answer)
    signal.throwIfAborted()
    await writer.close()
    writer=null
    const file=await handle.getFile()
    if(file.size!==new Blob([r.answer]).size||await file.text()!==r.answer)throw Error('Verification failed.')
    toast('Text saved and verified.')
  } catch(error){
    if(writer)await writer.abort().catch(()=>{})
    toast(error.name==='AbortError'?'Save cancelled.':'Unable to save or verify the file.')
  } finally {desktopOperation=null}
}
let discovered={}
const providerNames={OpenAI:'OpenAI',Claude:'Claude',Gemini:'Gemini',Groq:'Groq',DeepSeek:'DeepSeek',
  OpenRouter:'OpenRouter',Ollama:'Ollama',llama:'llama.cpp',Custom:'Custom endpoint'}
const keyLinks={
  OpenAI:'https://platform.openai.com/api-keys',Claude:'https://platform.claude.com/settings/keys',
  Gemini:'https://aistudio.google.com/apikey',Groq:'https://console.groq.com/keys',
  DeepSeek:'https://platform.deepseek.com/api_keys',OpenRouter:'https://openrouter.ai/settings/keys'
}
function savedProvider(p){
  const label=escapeHTML(p.label)
  const name=escapeHTML(providerNames[p.kind])
  const header='<h3 id="provider-'+p.id+'">'+label+(p.id===state.account?' · Active':'')+
    '</h3><p>'+name+' · '+escapeHTML(p.base)+'</p>'
  const remove=button('providerDelete','Delete configuration',p.id,'flat')
  if(state.localOnly&&p.disabled)return panel(header+'<small>Unavailable in Local only mode.</small><div class="row">'+remove+'</div>')
  const link=Object.hasOwn(keyLinks,p.kind)?
    '<a target="_blank" rel="noopener noreferrer" href="'+keyLinks[p.kind]+'">Get a key from '+name+
    '<svg aria-hidden="true" viewBox="0 0 16 16"><path d="m3 13 10-10M4 3h9v9"/></svg></a>':''
  return panel(header+'<small>'+escapeHTML(p.status)+' · '+(p.hasKey?'Session key set':'No key')+
    ' · '+(p.answerOnly?'Answers only':'Tools')+(p.stream?' · Streaming':'')+'</small>'+
    '<form data-key-id="'+p.id+'" autocomplete="off"><label>Session API key<input type="password" name="key" autocomplete="new-password" required minlength="8" maxlength="4096" spellcheck="false"></label>'+
    '<button>Set or replace key</button></form>'+(link?'<small class="keyLink">'+link+'</small>':'')+
    '<label>Selected model<input id="m-'+p.id+'" maxlength="150" list="choices-'+p.id+'" value="'+escapeHTML(p.model)+'"></label>'+
    '<datalist id="choices-'+p.id+'">'+(discovered[p.id]||[]).map(m=>'<option value="'+escapeHTML(m)+'"></option>').join('')+'</datalist>'+
    '<div class="row">'+button('providerUse','Use model',p.id,'primary')+
    (state.account===p.id?button('discover','Discover models',p.id):'')+
    (p.hasKey?button('providerKey','Remove key',p.id):'')+remove+'</div>')
}
function providerCards(){
  const kinds=Object.keys(state.bases).filter(k=>!state.localOnly||['Ollama','llama','Custom'].includes(k))
  const choices=kinds.map(k=>'<option value="'+k+'">'+providerNames[k]+'</option>').join('')
  const card=panel('<h3>Add a provider</h3><p>Use your own account or model server. Saving makes no network request. You can add a session key after saving.</p>'+
    '<form id="newProvider"><label>Service<select name="kind">'+choices+'</select></label>'+
    '<label>Configuration name · optional<input name="label" maxlength="50"></label>'+
    '<label class="wide">Model ID<input name="model" required maxlength="150" placeholder="Exact name from your provider" autocomplete="off" spellcheck="false"></label>'+
    '<label class="wide">API base · never include a key<input name="base" type="url" required autocomplete="off" spellcheck="false"></label>'+
    '<label>Capability<select name="mode"><option value="answers">Answers only</option><option value="tools">Can propose tools</option></select></label>'+
    '<label>Response<select name="response"><option>Regular</option><option>Streaming</option></select></label><button class="primary">Save configuration</button></form>')
  return state.providers.map(savedProvider).join('')+card
}
function bindProviders(){
  const form=$('newProvider')
  if(!form)return
  const {kind,base,label}=form.elements
  function suggestedName(){
    const prefix=providerNames[kind.value]
    let counter=1,name=prefix
    while(state.providers.some(item=>item.label===name))name=prefix+' '+(++counter)
    return name
  }
  kind.onchange=()=>{
    base.value=state.bases[kind.value]
    base.readOnly=!['Custom','Ollama','llama'].includes(kind.value)
    base.placeholder=state.localOnly?'http://127.0.0.1:8080/v1':'https://your-provider.example/v1'
    label.placeholder=suggestedName()
  }
  kind.onchange()
  form.onsubmit=async e=>{
    e.preventDefault()
    const d=Object.fromEntries(new FormData(form))
    d.label=d.label.trim()||suggestedName()
    d.model=d.model.trim()
    d.base=d.base.trim()
    try{
      await act({...d,type:'providerAdd',answerOnly:d.mode==='answers',stream:d.response==='Streaming'})
      const saved=state.providers.find(item=>item.label===d.label.trim())
      if(saved){
        const panel=$('provider-'+saved.id)?.closest('.panel')
        panel?.scrollIntoView({block:'start'})
        panel?.querySelector('input[type=password]')?.focus({preventScroll:true})
      }
      toast('Configuration saved. Add a key if required, then choose Use model.')
    }
    catch(err){toast(err.message)}
  }
  for(const f of document.querySelectorAll('[data-key-id]'))f.onsubmit=async e=>{
    e.preventDefault()
    const key=f.elements.key.value.trim()
    f.reset()
    try{await act({type:'providerKey',id:f.dataset.keyId,key});toast('Key set for this session. Select Use model.')}
    catch(err){toast(err.message)}
  }
}

let lastFormMarkup=''
function render(background=false) {
  if(!state)return
  if(state.stopped)desktopOperation?.abort()
  const runs=state.runs.filter(r=>r.project===project)
  const chain=runs.filter(r=>r.thread===thread).reverse()
  const matchingThreads=()=>{
    const seen=new Set()
    const query=filter.trim().toLowerCase()
    return runs.filter(r=>{
      if(seen.has(r.thread)||!((r.goal+' '+(r.answer||'')).toLowerCase().includes(query)))return false
      seen.add(r.thread)
      return true
    })
  }
  const pending=state.runs.filter(r=>r.status==='approval')
  $('lock').hidden=true
  $('shell').hidden=false
  $('title').textContent=page
  // Every view has a top-level heading, including an open conversation.
  if(page==='Overview') {
    $('title').removeAttribute('role')
    $('title').removeAttribute('aria-level')
  } else {
    $('title').setAttribute('role','heading')
    $('title').setAttribute('aria-level','1')
  }
  $('page').dataset.page=page
  $('welcome').hidden=!!state.onboarded
  $('returning').hidden=!state.onboarded
  $('greeting').textContent=state.stopped?'Resume the workspace before starting a new objective.':
    state.model?'Describe a goal or choose a local tool.':'Start with a local tool or connect your own AI model.'
  $('project').innerHTML=state.projects.map(p=>'<option value="'+p.id+'">'+escapeHTML(p.name)+'</option>').join('')
  $('project').value=project
  renderNavigation(pending.length)
  $('machine').innerHTML=icon('device')+'<div>Profile · '+escapeHTML(state.profile)+'<br><small>'+escapeHTML(state.platform)+' · Node '+escapeHTML(state.version)+'</small></div>'
  $('stop').innerHTML=icon('stop')+(state.stopped?'Resume':'Stop all')
  $('status').textContent=state.stopped?'Stopped':state.localOnly?'Local only':'Local server'
  $('status').classList.toggle('off',state.stopped)
  $('hero').hidden=page!=='Overview'
  $('composer').hidden=!(page==='Overview'||(page==='Conversations'&&chain[0]?.source==='web'))
  $('send').disabled=busy||state.stopped
  updateHint()
  showAttachment()
  $('model').textContent=state.account?state.providerLabel+' · '+state.model:state.model||'Local tools'
  $('model').title=state.model?'Change model · '+state.model:'Use a local or hosted AI model'
  $('destination').textContent=state.model?'Model destination · '+(state.providerLabel?state.providerLabel+' · ':'')+(state.base||state.endpoint):''
  $('picker').innerHTML=['calc','brief','stats','save','find',...(state.model?['delegate']:[]),...(state.skills.length?['skill']:[]),...Object.keys(state.connections),...(state.browser?['browse']:[]),...(state.mcp?['mcp']:[]),...(state.patchRoot?['patch']:[]),...(state.codeRoot?['code']:[]),...(state.filesRoot?['list','read','create','edit']:[]),...(state.workspace?['shell']:[])].map(t=>button('tool','/'+t,t)).join('')
  let view='',after=''
  if(page==='Overview') {
    after=cards()
    if(!state.onboarded)after+=panel('<div class="row"><strong class="setupTitle">Set up this workspace</strong>'+button('onboard','Done','','flat')+'</div>'+
      '<p>Local tools are ready. <a href="/tour" target="_blank" rel="noopener noreferrer">Take a quick tour</a></p>'+
      '<div class="row setupActions">'+button('go',icon('Providers')+'Choose model','Providers')+
      (state.localOnly?'':button('go',icon('Integrations')+'Connect apps','Integrations'))+button('go',icon('Settings')+'Review access','Settings')+'</div>')
    if(runs.length)after+='<div class="row activity"><h3>Recent activity</h3><div class="spacer"></div>'+button('go','All runs','Runs','flat')+'</div>'+list(runs.slice(0,4))
    else if(state.onboarded)after+=panel('<div class="row"><strong>Start a project</strong>'+button('create','Create project')+'</div><p>Group related conversations, tasks and notes.</p>')
    if(pending.length)view+=button('detail',pending.length+' pending · Review next request',pending[0].id,'danger')+'<br>'
  }
  if(page==='Conversations'){
    if(thread)view='<div class="row">'+button('go','All conversations','Conversations')+'<div class="spacer"></div>'+button('remove','Delete conversation',thread,'danger')+'</div>'+chain.map(runCard).join('')
    else view=head('Conversations','Open a thread to read its history or continue working.')+
      '<input id="search" type="search" aria-label="Search conversations" placeholder="Search goals and results…" value="'+escapeHTML(filter)+'"><div id="matches">'+list(matchingThreads(),filter?'No matching conversations.':'No conversations yet.')+'</div>'
  }
  if(page==='Runs'){
    const groups={all:runs,active:runs.filter(r=>['running','queued'].includes(r.status)),
      scheduled:runs.filter(r=>r.status==='scheduled'),attention:runs.filter(r=>['failed','interrupted','denied'].includes(r.status)),
      plans:runs.filter(r=>r.steps?.length)}
    view=head('Runs','Execution history for the selected project.')+panel('<strong>Project usage</strong>'+usageSummary(runs))+
      (pending.length?'<h3>Awaiting approval across projects</h3>'+list(pending)+'<h3>Current project</h3>':'')+
      '<div class="row">'+Object.entries(groups).map(([key,items])=>button('runFilter',key+' · '+items.length,key,key===runFilter?'primary':'')).join('')+'</div>'+
      list(groups[runFilter],'No runs in this view.')
  }
  if(page==='Projects')view=head('Projects','Keep conversations and notes together on this device.')+button('create','New project','','primary')+state.projects.map(p=>panel('<div class="row"><strong>'+escapeHTML(p.name)+'</strong>'+button('open','Open',p.id)+(p.id!=='personal'?button('deleteProject','Delete',p.id,'danger'):'')+'</div><small>'+state.runs.filter(r=>r.project===p.id).length+' runs</small>')).join('')
  if(page==='Projects')view+=taskBoard(state.projects.find(p=>p.id===project))
  if(page==='Knowledge')view=head('Knowledge','Search saved notes with /find. Model access requires approval.')+button('note','Add note','','primary')+state.notes.filter(n=>n.project===project).map(n=>panel('<div class="copy">'+escapeHTML(n.text)+'</div><div class="row"><small>'+time(n.at)+'</small><div class="spacer"></div>'+button('editNote','Edit',n.id)+button('deleteNote','Delete',n.id)+'</div>')).join('')
  if(page==='Providers')view=head('Providers','You choose the model. Notes and built-in tools work without one.')+
    panel('<div class="row"><strong>'+escapeHTML(state.model||'Local tools only')+'</strong>'+
      (state.model?button('probe','Test connection')+button('providerOff','Turn AI off'):'')+
      (state.fixed?button('providerDefault','Use .env'):'')+'</div>'+
      (state.model?'<p>'+escapeHTML(state.base||state.endpoint)+'</p>':'')+
      (state.localOnly?'<p>Local only mode allows loopback model servers. A separate model server may use the internet.</p>':
        '<p>Hosted models receive your prompts and selected context and may charge for usage. Session keys stay in memory until shutdown.</p>')+
      '<details data-run="provider-help"><summary>Server defaults and privacy</summary><p>Saved configurations stay in this profile. Restarting restores the server configuration or the last local setup. Up to eight earlier turns may be sent for context.</p>'+
      '<p>For a server default, configure .env and restart. Use a compatible chat endpoint or set NOTX_PROVIDER=ollama with the server root.</p>'+
      '<pre>NOTX_API_BASE=http://127.0.0.1:8080/v1\nNOTX_MODEL=your-model-name</pre></details>')
  if(page==='Providers')view+=providerCards()
  if(page==='Providers'&&!state.fixed)view+=panel('<strong>Connect a local model</strong><p>Start your model server, then enter its port and exact model name. NotX tests the connection before saving. Only 127.0.0.1 is used here.</p><form id="connect"><label>Protocol<select name="adapter"><option value="openai">OpenAI compatible / llama.cpp</option><option value="ollama">Ollama native</option></select></label><label>Port<input type="number" name="port" min="1024" max="65535" value="8080" required></label><label>Model capability<select name="mode"><option value="tools">Can propose tools</option><option value="answers">Answers only</option></select></label><label>Model name<input name="name" maxlength="150" required placeholder="Name shown in your local server"></label><div class="row"><button class="primary">Test and save</button>'+(state.model?button('disconnect','Disconnect'):'')+'</div></form>')
  if(page==='Integrations')view=integrationCards()
  if(page==='Settings'){
    view=head('Settings','Your workspace runs on this computer at 127.0.0.1.')+
      panel('<div class="row"><strong>'+(state.localOnly?'Local only':'Network access')+'</strong><div class="spacer"></div>'+
        '<a href="/tour" target="_blank" rel="noopener noreferrer">Take a quick tour</a></div>'+
        (state.localOnly?'<p>Hosted models, external integrations and terminal access are off. A separate local model server can still use the internet.</p>':
          '<p>Connected services may receive your prompts or messages. To disable external connections, stop this server and restart using '+
          (state.platform==='win32'?'the <strong>NotX Agent Web (Local only)</strong> shortcut or ':'')+
          '<code>node server.mjs --local-only</code>.</p>'))
    if(!state.localOnly)view+=panel('<strong>Terminal · '+(state.workspace?'Approval required':'Off')+'</strong><p>'+escapeHTML(state.workspace||'Start with a working folder to enable one-command approvals.')+'</p><pre>'+(state.platform==='win32'?'.\\start.bat --terminal .':'node server.mjs --terminal .')+'</pre><p>Use /shell followed by one command. The command runs with your account permissions, outside any sandbox. For a model request, review the output before sending it back.</p>')
    view+=panel('<strong>Storage and privacy</strong><p>Workspace data is stored as plain text on this computer. Keep backups private. Deleting a conversation removes its local turns, not messages already delivered to another service.</p>'+button('export','Export local data')+'<p>Stop all cancels every scheduled and current run. Resuming allows new runs only.</p>')
    view+=panel('<strong>Local text files · '+(state.filesRoot?'Approval required':'Off')+'</strong><p>'+escapeHTML(state.filesRoot||'Start with a trusted folder to enable text files.')+'</p><pre>'+(state.platform==='win32'?'.\\start.bat --files .':'node server.mjs --files .')+'</pre><p>Use /list, /read or /create with .txt, .md, .json and .csv files. Only files directly in this folder are available. Every action requires review.</p>')
    view+=panel('<h3>Local skills</h3><p>Version 1 templates use calc, stats or brief. No scripts or external requests.</p>'+
      state.skills.map(x=>'<p><strong>/skill '+escapeHTML(x.name)+'</strong> · '+escapeHTML(x.tool)+'<br>'+escapeHTML(x.description)+'</p>'+button('removeSkill','Remove',x.name)).join('')+
      button('installSkill','Install JSON template'))
    view+=panel('<strong>Device access</strong><p>'+(window.showSaveFilePicker?'Native text save with confirmation and read-back verification.':'Native save unavailable. Use text downloads.')+' Clipboard '+(navigator.clipboard?'available on request.':'unavailable.')+' No background desktop control.</p>')
    const select=(key,label,options)=>'<label>'+label+'<select name="'+key+'">'+
      options.map(([id,text])=>'<option value="'+id+'"'+((state.style?.[key]??(key==='length'?'balanced':null))===id?' selected':'')+'>'+text+'</option>').join('')+'</select></label>'
    view+=panel('<form id="voice"><h3>Model response style</h3>'+
      select('tone','Tone',[['neutral','Neutral'],['professional','Professional'],['witty','Intelligent and witty']])+
      select('sarcasm','Sarcasm in witty mode',[['off','Off'],['light','Light'],['moderate','Moderate']])+
      select('length','Detail',[['brief','Brief'],['balanced','Balanced'],['detailed','Detailed']])+
      '<button class="primary">Save style</button></form>')
  }
  // Don't replace live form controls during unrelated background updates.
  // Only compare markup derived from public state. Never copy typed keys.
  const settings=page==='Providers'||page==='Settings'
  if(background&&settings&&lastFormMarkup===view)return
  lastFormMarkup=settings?view:''
  const reviews=new Map([...document.querySelectorAll('.review textarea')].map(el=>[el.id,el.value]))
  const focused=document.activeElement
  const restore=focused?.matches('.review textarea, #connect input, #connect select, #search')?{id:focused.id,name:focused.name,start:focused.selectionStart,end:focused.selectionEnd}:null
  const open=[...document.querySelectorAll('details[data-run][open]')].map(d=>d.dataset.run)
  const old=$('connect')
  const form=old&&page==='Providers'?new FormData(old):null
  $('view').innerHTML=view
  bindProviders()
  if($('voice'))$('voice').onsubmit=async e=>{
    e.preventDefault()
    try{await act({type:'style',...Object.fromEntries(new FormData(e.currentTarget))});toast('Response style saved.')}
    catch(error){toast(error.message)}
  }
  if($('search'))$('search').oninput=e=>{
    filter=e.target.value
    $('matches').innerHTML=list(matchingThreads(),'No matching conversations.')
  }
  if($('connect')) {
    const f=$('connect')
    if(form)for(const [k,v] of form)f.elements.namedItem(k).value=v
    f.onsubmit=async e=>{
      e.preventDefault()
      const data=new FormData(f)
      const submit=f.querySelector('button')
      submit.disabled=true;submit.textContent='Connecting…'
      try{await act({type:'local',answerOnly:data.get('mode')==='answers',adapter:data.get('adapter'),port:Number(data.get('port')),name:data.get('name').trim()});toast(state.runs.some(r=>r.needsModel)?'Connected. Review waiting objectives in Runs.':'Local model connected.')}
      catch(error){toast(error.message)}
      finally{submit.disabled=false;submit.textContent='Test and save'}
    }
  }
  $('after').innerHTML=after
  for(const [id,value] of reviews)if($(id))$(id).value=value
  if(restore) {
    const el=restore.id?$(restore.id):$('connect')?.elements.namedItem(restore.name)
    el?.focus({preventScroll:true})
    // Selects and number inputs can regain focus but do not support a text caret.
    if(typeof el?.setSelectionRange==='function'&&Number.isInteger(restore.start)&&Number.isInteger(restore.end))
      el.setSelectionRange(restore.start,restore.end)
  }
  for(const d of document.querySelectorAll('details[data-run]'))d.open=open.includes(d.dataset.run)

}
function edit(type,note) {
  const target=project
  $('caption').textContent=note?'Edit note':type==='note'?'Add note':'Create project'
  $('entry').value=note?.text||''
  $('entry').maxLength=type==='note'?6000:50
  $('entry').rows=type==='note'?6:2
  $('editor').onsubmit=async e=>{
    e.preventDefault()
    try {
      const value=$('entry').value
      const result=await act(type==='note'?{type:note?'editNote':type,text:value,project:target,id:note?.id,version:note?.version??0}:{type:'newProject',name:value})
      $('modal').close()
      if(result.id)go('Overview','',result.id)
    } catch(err){alert(err.message)}
  }
  $('modal').showModal()
}
function download(filename,content,type) {
  const url=URL.createObjectURL(new Blob([content],{type}))
  const link=document.createElement('a')
  link.href=url;link.download=filename;link.click()
  setTimeout(()=>URL.revokeObjectURL(url),2000)
}
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-action]')
  if(!b||!state)return
  const {action,id}=b.dataset
  const run=state.runs.find(r=>r.id===id)
  try {
    switch(action) {
      case 'addService':openService(id);break
      case 'removeService':
        if(confirm('Forget this session and remove its destination?')) {
          await act({type:'disconnectMessaging',service:id})
          toast('Session disconnected.')
        }
        break
      case 'composeMessage':
        if(!state.connections[id])return toast('Refresh and check the connection first.')
        if((drafts.get(project+'/')||'').trim()||attachments.has(project+'/'))
          return toast('Finish your draft or remove its attachment before composing a message.')
        go('Overview')
        $('goal').value='/'+id+' '
        updateHint()
        $('goal').focus()
        break
      case 'bot':{
        $('botError').textContent=''
        $('pairHelp').open=false
        $('copyPair').textContent='Copy command'
        const code=Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('')
        $('pairCommand').textContent='/notx_pair '+code
        $('botModal').showModal()
        break
      }
      case 'unbot':if(confirm('Disconnect and cancel any active Telegram runs?'))await act({type:'disconnectTelegram'});break
      case 'onboard':await act({type:'onboard'});break
      case 'runFilter':runFilter=id;render();break
      case 'go':return go(id)
      case 'open':return go('Overview','',id)
      case 'detail':{
        go('Conversations',run.thread,run.project)
        const selected=document.querySelector('[data-run="'+run.id+'"]').closest('.panel')
        selected.scrollIntoView({block:'start'})
        return
      }
      case 'detach':attachments.delete(draftKey());showAttachment();break
      case 'deleteAttachment':
        if(confirm('Delete the attached text? Answers and provider copies may remain.'))await act({type:action,project:run.project,id})
        break
      case 'task':{
        const tasks=state.projects.find(p=>p.id===id).tasks||[]
        const text=prompt('Task title')
        if(!text)return
        const choice=tasks.length?prompt('Prerequisite number, or leave blank for none\n'+tasks.map((t,i)=>(i+1)+'. '+t.title).join('\n'),''):''
        if(choice===null)return
        const after=choice?tasks[Number(choice)-1]?.id:null
        if(choice&&!after)return toast('Choose a valid prerequisite number.')
        await act({type:'task',project:id,text,after})
        break
      }
      case 'taskStatus':{
        const task=state.projects.find(p=>p.id===project).tasks.find(t=>t.id===id)
        await act({type:action,project,id,status:task.status==='todo'?'active':task.status==='active'?'done':'todo'})
        break
      }
      case 'create':case 'note':return edit(action)
      case 'deleteProject':if(confirm('Delete local project tasks, conversations, attachments and notes? Backups, exports and provider copies remain.'))await act({type:action,project:id});break
      case 'editNote':
      case 'deleteNote':{
        const note=state.notes.find(n=>n.id===id&&n.project===project)
        if(!note)return toast('Note unavailable.')
        if(action==='editNote')return edit('note',note)
        if(confirm('Delete this note? Existing run history may retain copies.'))
          await act({type:action,id,project,version:note.version??0})
        break
      }
      case 'remove':if(confirm('Delete this conversation and its local attachments? Existing notes, exports, backups and provider copies remain.')){await act({type:'deleteThread',thread:id});go('Conversations')}break
      case 'cancel':await act({type:'cancel',id});break
      case 'approve':case 'deny':{
        const r=state.runs.find(x=>x.pending?.id===id)
        if(!r)throw Error('This request is no longer pending.')
        if(action==='approve'&&r.pending.name==='shell'&&!confirm('Execute as your OS user?\n\n'+r.pending.input))return
        const text=r.pending.name==='share'?$('share-'+id).value:undefined
        await act({type:'decision',id:r.id,request:id,approve:action==='approve',text})
        break
      }
      case 'tool':
        $('goal').value='/'+id+' '+$('goal').value.replace(/^\/\w*\s*/,'')
        $('picker').hidden=true
        updateHint()
        $('goal').focus()
        break
      case 'continueWithModel':
        if(confirm('Send this objective and '+(run.attachment?'the contents of '+run.attachment.name:'eligible conversation history')+' to '+state.model+' at '+(state.base||state.endpoint)+'?\n\n'+run.goal))
          await act({type:action,id,review:state.review,attachmentName:run.attachment?.name,model:state.model,endpoint:state.endpoint})
        break
      case 'installSkill':{
        const raw=prompt('Review a skill definition before installing.',JSON.stringify({schema:1,name:'double',description:'Double a number',tool:'calc',template:'2*({{input}})'}))
        if(!raw)return
        const {schema,name,description,template,tool}=JSON.parse(raw)
        if(confirm('Install '+name+' using '+tool+'?\n'+template))await act({type:action,schema,name,description,template,tool})
        break
      }
      case 'removeSkill':await act({type:action,name:id});break
      case 'reviewAgain':await act({type:action,id});break
      case 'retry':$('goal').value=run.goal;updateHint();$('goal').focus();break
      case 'saveDevice':await saveOnDevice(run);break
      case 'copy':if(!navigator.clipboard)return toast('Select and copy the text manually.');await navigator.clipboard.writeText(run.answer);toast('Result copied.');break
      case 'download':download('notx-'+run.id+'.txt',run.answer,'text/plain');break
      case 'providerUse':await act({type:action,id,model:$('m-'+id).value});break
      case 'providerDefault':case 'providerOff':await act({type:action});break
      case 'providerKey':case 'providerDelete':
        if(confirm('Remove this session key'+(action==='providerDelete'?' and configuration':'')+'?'))await act({type:action,id,key:''})
        break
      case 'discover':{
        const result=await act({type:action,review:state.review})
        discovered[id]=result.models
        render()
        toast(result.models.length+' models available in the model field.')
        break
      }
      case 'disconnect':await act({type:'disconnect'});toast('Local model disconnected.');break
      case 'probe':b.disabled=true;await act({type:'probe',review:state.review});toast('Model replied.');break
      case 'export':download('notx-export.json',JSON.stringify({projects:state.projects,notes:state.notes,runs:state.runs},null,2),'application/json');break
    }
  } catch(err){if(action==='probe')await refresh(true);toast(err.message)} finally {b.disabled=false}
})
$('botCancel').onclick=()=>$('botModal').close()
$('botModal').onclose=()=>{
  $('botForm').reset()
  $('pairCommand').textContent=''
}
$('copyPair').onclick=async()=>{
  try{
    await navigator.clipboard.writeText($('pairCommand').textContent)
    $('copyPair').textContent='Copied'
  }catch{$('botError').textContent='Select the command and copy it manually.'}
}
$('findOwner').onclick=async()=>{
  if($('botConnect').disabled||!$('botToken').reportValidity())return
  $('botConnect').disabled=$('botCancel').disabled=$('findOwner').disabled=true
  $('botToken').readOnly=true
  $('botError').textContent='Checking for the pairing message…'
  try{
    const data=await api('/action',{type:'findTelegramOwner',token:$('botToken').value.trim(),
      code:$('pairCommand').textContent.split(' ')[1]})
    $('pairHelp').open=false
    $('botOwner').value=data.owner
    $('botOwner').focus()
    $('botError').textContent='ID found. Check it before connecting.'
  }catch(error){$('botError').textContent=error.message}
  finally{
    $('botConnect').disabled=$('botCancel').disabled=$('findOwner').disabled=false
    $('botToken').readOnly=false
  }
}
$('botModal').oncancel=e=>{if($('botConnect').disabled)e.preventDefault()}
$('botForm').onsubmit=async e=>{
  e.preventDefault()
  if($('botConnect').disabled)return
  $('botConnect').disabled=$('botCancel').disabled=true
  $('botError').textContent='Checking with Telegram…'
  try {
    const request=act({type:'connectTelegram',owner:$('botOwner').value.trim(),token:$('botToken').value.trim()})
    $('botToken').value=''
    await request
    $('botModal').close()
    document.querySelector('[data-action="unbot"]')?.focus()
    toast('Bot verified. Check the connection status.')
  } catch(error){$('botError').textContent=error.message}
  finally{$('botConnect').disabled=$('botCancel').disabled=false}
}
$('composer').onsubmit=async e=>{
  e.preventDefault()
  if(busy||state.stopped)return
  if(!$('schedule').hidden&&!$('when').value)return toast('Choose a time or close the clock.')
  const time=$('when').value?new Date($('when').value).getTime():0
  if(time && time<=Date.now())return toast('Choose a future time.')
  const sentKey=draftKey(),sentGoal=$('goal').value,attachment=attachments.get(sentKey)
  if(attachment&&!/^\/(brief|stats)$/i.test(sentGoal.trim())&&state.model&&
    !confirm('Send '+attachment.name+' to '+state.model+' at '+(state.base||state.endpoint)+'?'))return
  busy=true
  $('send').disabled=true
  try {
    const result=await api('/action',{type:'run',review:state.review,project,thread,attachment,model:state.model,endpoint:state.endpoint,goal:sentGoal,time,repeat:time?$('repeat').value:'',count:Number($('count').value),zone:Intl.DateTimeFormat().resolvedOptions().timeZone})
    if(attachments.get(sentKey)===attachment)attachments.delete(sentKey)
    if(draftKey()===sentKey&&$('goal').value===sentGoal)$('goal').value=''
    if(drafts.get(sentKey)===sentGoal)drafts.delete(sentKey)
    await refresh(true)
    if(draftKey()!==sentKey || $('goal').value)return toast('Objective added to Runs.')
    const r=state.runs.find(x=>x.id===result.id)
    if(r)go('Conversations',r.thread,r.project)
    document.querySelector('[data-run="'+result.id+'"]')?.closest('.panel').scrollIntoView({block:'start'})
  } catch(err){toast(err.message)}finally{busy=false;$('send').disabled=!!state?.stopped}
}
$('goal').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&matchMedia('(pointer:fine)').matches){e.preventDefault();$('composer').requestSubmit()}}
$('goal').oninput=()=>{updateHint();$('picker').hidden=$('goal').value!=='/'}
$('new').innerHTML=icon('plus')+'New objective'
$('new').onclick=()=>{go('Overview');$('goal').value='';updateHint();$('goal').focus()}
$('project').onchange=e=>go('Overview','',e.target.value)
$('tools').onclick=()=>$('picker').hidden=!$('picker').hidden
$('dismiss').onclick=()=>$('modal').close()
function drawer(open){
  document.body.classList.toggle('drawer',open)
  document.querySelector('main').inert=open
  $('menu').setAttribute('aria-expanded',String(open))
  if(open)$('new').focus()
}
function closeDrawer(){
  drawer(false)
  $('menu').focus()
}
$('menu').onclick=()=>drawer(true)
$('shade').onclick=closeDrawer
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&document.body.classList.contains('drawer'))closeDrawer()
})
matchMedia('(max-width:900px)').addEventListener('change',()=>drawer(false))
$('stop').onclick=async()=>{
  desktopOperation?.abort()
  if(state.stopped&&!confirm('Allow new runs?'))return
  try{await act({type:state.stopped?'resume':'stop'})}catch(e){toast(e.message)}
}
for(const [id,k] of Object.entries({timer:'time',attach:'attach',send:'send',menu:'menu'}))$(id).innerHTML=icon(k)
function syncRepeatCount(){
  const enabled=!$('schedule').hidden&&!!$('repeat').value
  $('countLabel').hidden=!enabled
  $('count').disabled=!enabled
}
$('repeat').onchange=syncRepeatCount
$('timer').onclick=()=>{$('schedule').hidden=!$('schedule').hidden;$('when').value='';syncRepeatCount()}
$('attach').onclick=()=>$('file').click()
$('file').onchange=async e=>{
  const f=e.target.files[0]
  e.target.value=''
  if(!f)return
  const key=draftKey()
  if(f.size>24000||!/\.(txt|md|csv|json)$/i.test(f.name))return toast('Choose a text file up to 24 KB.')
  try {
    const text=new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer())
    if(!text.trim()||text.includes('\0')||text.length>6000)return toast('Use plain text up to 6,000 characters.')
    if(key!==draftKey())return
    attachments.set(key,{name:f.name,text})
    showAttachment()
  }catch{toast('Choose a readable UTF-8 file.')}
}
function showAttachment(){
  const file=attachments.get(draftKey())
  $('attachment').hidden=!file
  $('attachment').innerHTML=file?'<details><summary>'+escapeHTML(file.name)+'</summary><pre>'+escapeHTML(file.text)+'</pre></details>'+button('detach','Remove attachment'):''
}
function integrationCards(){
  const title=head('Integrations','Choose where to work. The local server must stay open for connections to work.')
  if(state.localOnly)return title+panel('<strong>Local-only mode</strong><p>External integrations are disabled. No messaging services will be contacted.</p>')
  const intro='<div class="notice">'+icon('device')+'<span>Session tokens stay in memory. Review channel posts and business messages before sending.</span></div>'
  function service(name,label,status,body){
    return '<section class="panel service"><div class="row"><span class="serviceIcon">'+icon(name)+'</span><h3>'+label+'</h3><div class="spacer"></div><span class="badge">'+escapeHTML(status)+'</span></div>'+body+'</section>'
  }
  const tg=state.telegramMode==='off'?
    '<p>Send goals from your private chat and get replies. Approvals stay in the browser. Create a bot with <a target="_blank" rel="noreferrer noopener" href="https://t.me/BotFather">BotFather<svg aria-hidden="true" viewBox="0 0 16 16"><path d="m3 13 10-10M4 3h9v9"/></svg></a>.</p>'+button('bot','Connect Telegram','','primary'):
    '<p>Send /help in your private chat. Review pending requests under Runs. Telegram uses the Personal project.</p>'+
    (state.telegramMode==='session'?button('unbot','Disconnect Telegram','','danger'):'<small>Managed by the server. Edit the Telegram settings in .env and restart.</small>')
  let html=title+intro+service('telegram','Telegram',state.telegram,tg)
  for(const [id,name] of [['discord','Discord'],['whatsapp','WhatsApp Business']]){
    const item=state.connections[id]
    const label=item?(item.session?'Verified session':'Server settings'):'Not configured'
    const chat=id==='discord'&&state.discordChat
    const text=id==='discord'?'Review each post to one server channel. You can also enable private bot replies.':
      'Reply to one opted-in recipient with the Meta Cloud API. Outbound only.'
    const detail=chat?'<div class="dm"><strong>'+escapeHTML(chat.status)+'</strong><p>Owner '+escapeHTML(chat.owner)+
      ' · Try <code>!notx /calc 8 * 7</code> in a DM with your bot. Only your private chat receives automatic replies.</p></div>':''
    const destination=item?(id==='discord'?'Channel '+item.target:'Recipient +'+item.target):null
    const controls=item?'<p class="address">'+escapeHTML(destination)+(item.sender?' · Sender ID '+escapeHTML(item.sender):'')+'</p>'+
      '<div class="row">'+button('composeMessage','Draft message',id,'primary')+
      (item.session?button('removeService','Disconnect',id,'danger'):'<small>Managed in .env</small>')+'</div>':
      button('addService','Connect '+name,id,'primary')
    html+=service(id,name,label,'<p>'+text+'</p>'+detail+controls)
  }
  const git=state.connections.github
  if(git)html+=panel('<strong>GitHub</strong><p>'+escapeHTML(git.target)+' · '+(git.write?'Writes require approval':'Read only')+'</p>')
  return html
}

function openService(service){
  const discord=service==='discord'
  $('serviceForm').reset()
  $('serviceForm').dataset.service=service
  $('serviceForm').dataset.review=state.review
  $('chatFields').disabled=$('chatFields').hidden=true
  $('dmModel').textContent=state.model?
    'Questions and recent chat context go to '+state.model+' at '+(state.base||state.endpoint)+'. Usage charges may apply. Private chat cannot access your notes, files or terminal.':
    'Use /calc, /brief or /stats. To ask AI questions, choose a model before connecting private chat.'
  $('serviceTitle').textContent=discord?'Connect Discord':'Connect WhatsApp Business'
  $('serviceKeyLabel').textContent=discord?'Discord bot token':'WhatsApp access token'
  $('discordFields').disabled=$('discordFields').hidden=!discord
  $('whatsappFields').disabled=$('whatsappFields').hidden=discord
  $('serviceError').textContent=''
  $('serviceModal').showModal()
}
$('privateChat').onchange=()=>{
  const enabled=$('privateChat').checked
  $('chatFields').disabled=$('chatFields').hidden=!enabled
  if(enabled)$('serviceForm').elements.chatOwner.focus()
}
$('serviceModal').onclose=()=>$('serviceForm').reset()
$('serviceModal').oncancel=event=>{if($('serviceConnect').disabled)event.preventDefault()}
$('serviceCancel').onclick=()=>$('serviceModal').close()
$('serviceForm').onsubmit=async event=>{
  event.preventDefault()
  if($('serviceConnect').disabled)return
  const form=event.currentTarget
  const data=Object.fromEntries(new FormData(form))
  form.elements.token.value=''
  $('serviceConnect').disabled=$('serviceCancel').disabled=true
  $('serviceError').textContent='Checking access…'
  try{
    await act({...data,token:data.token.trim(),consent:!!data.consent,service:form.dataset.service,
      privateChat:!!data.privateChat,review:form.dataset.review,type:'connectMessaging'})
    $('serviceModal').close()
    document.querySelector('[data-action="composeMessage"][data-id="'+form.dataset.service+'"]')?.focus()
    toast(data.privateChat?'Channel verified. Check private chat status.':'Access verified for this session. No message sent.')
  }catch(e){$('serviceError').textContent=e.message}
  finally{$('serviceConnect').disabled=$('serviceCancel').disabled=false}
}
$('filmOpen').onclick=()=>{
  const player=$('movie')
  $('film').showModal()
  if(!player.hasAttribute('src')){
    player.poster='/poster.webp'
    player.src='/after-dark.mp4'
  }
  if(player.error) {
    $('filmError').hidden=true
    player.load()
  }
  if(player.ended)player.currentTime=0
  player.play().catch(()=>{}) // Native controls remain available.
}
$('movie').onerror=()=>$('filmError').hidden=false
$('film').onclose=()=>$('movie').pause()
$('filmClose').onclick=()=>$('film').close()
$('film').onclick=event=>{
  if(event.target!==$('film'))return
  const {left,right,top,bottom}=$('film').getBoundingClientRect()
  if(event.clientX<left||event.clientX>right||event.clientY<top||event.clientY>bottom)$('film').close()
}

// Pasting a fresh launch link into an already locked tab only changes the hash.
// Reload once to exchange the new fragment without leaving it in the address bar.
const launchFragment=()=>/^#[-_a-zA-Z0-9]{43}$/.test(location.hash)
addEventListener('hashchange',()=>{
  if(launchFragment())location.reload()
})
async function boot(){
  const key=launchFragment()?location.hash.slice(1):''
  const entry={'/providers':'Providers','/integrations':'Integrations','/settings':'Settings'}[location.pathname]
  history.replaceState(null,'','/')
  if(key)saveProof((await api('/login',{key})).apiProof)
  await refresh(true)
  if(entry)go(entry)
  setInterval(async()=>{
    if(!state||document.hidden||busy||document.body.classList.contains('drawer'))return
    try{await refresh()}catch{last='';$('status').textContent='Disconnected';$('status').classList.add('off')}
  },1600)
}
boot().catch(e=>$('lockText').textContent=e.message)
