import {createHash} from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import {initial,finish,active,uid,advanceSeries} from './engine.mjs'

function requireValid(condition) {
  if(!condition)throw Object.assign(Error('Invalid workspace format or checksum. Preserve the file and restore a trusted backup.'),{status:409})
}
const digest=data=>createHash('sha256').update(JSON.stringify(data)).digest('hex')
export function validateState(s) {
  const id=x=>typeof x==='string'&&/^[a-f0-9-]{36}$/.test(x)
  requireValid(s&&typeof s.stopped==='boolean'&&id(s.telegram?.thread))
  for(const [items,max] of [[s.projects,30],[s.runs,150],[s.notes,60]]){
    requireValid(Array.isArray(items)&&items.length<=max)
    requireValid(new Set(items.map(x=>x?.id)).size===items.length)
  }
  if(s.providers!==undefined){
    requireValid(Array.isArray(s.providers)&&s.providers.length<=16)
    requireValid(new Set(s.providers.map(p=>p.id)).size===s.providers.length)
    for(const p of s.providers)requireValid(id(p.id)&&id(p.scope)&&
      ['kind','label','base','model'].every(k=>typeof p[k]==='string')&&
      Object.keys(p).every(k=>['id','scope','kind','label','base','model','stream','answerOnly'].includes(k)))
  }
  const projects=new Set(s.projects.map(p=>p.id))
  requireValid(projects.has('personal'))
  for(const p of s.projects){
    requireValid((p.id==='personal'||id(p.id))&&typeof p.name==='string')
    for(const task of p.tasks||[])requireValid(id(task.id)&&Array.isArray(task.history)&&['todo','active','done'].includes(task.status))
  }
  for(const n of s.notes)requireValid(id(n.id)&&projects.has(n.project)&&typeof n.text==='string')
  for(const r of s.runs){
    requireValid(id(r.id)&&id(r.thread)&&projects.has(r.project)&&['web','telegram','discord'].includes(r.source))
    requireValid(typeof r.goal==='string'&&Array.isArray(r.events)&&
      (active(r)||['failed','cancelled','denied','completed','interrupted'].includes(r.status)))
  }
  return s
}
export function decodeState(text) {
  const {schema,checksum,...data}=JSON.parse(text)
  if(schema!==undefined||checksum!==undefined)requireValid(schema===1&&checksum===digest(data))
  return validateState(data)
}
export function encodeState(data) {
  validateState(data)
  return JSON.stringify({...data,schema:1,checksum:digest(data)})
}

// One local writer per data directory. Keep the previous file intact on write errors.
export function openStore(folder) {
  fs.mkdirSync(folder,{recursive:true,mode:0o700})
  const file=path.join(folder,'workspace.json'), lock=path.join(folder,'writer.lock')
  try {fs.writeFileSync(lock,String(process.pid),{flag:'wx',mode:0o600})}
  catch(e) {
    if(e.code!=='EEXIST') throw e
    // Serialize stale lock decisions. A previous PID observation can be obsolete.
    const guard=lock+'.recovery'
    const busy=()=>Object.assign(Error('Workspace already open or recovering. Check for another instance.'),{code:'ELOCKED'})
    try {fs.mkdirSync(guard,{mode:0o700})}
    catch(error){if(error.code==='EEXIST')throw busy();throw error}
    try {
      const info=fs.lstatSync(lock)
      if(!info.isFile()||info.nlink!==1||info.size>16)throw busy()
      const pid=Number(fs.readFileSync(lock,'utf8'))
      if(!Number.isSafeInteger(pid)||pid<1||pid>2147483647)throw busy()
      try {process.kill(pid,0);throw busy()} catch(err){if(err.code!=='ESRCH')throw busy()}
      fs.renameSync(lock,lock+'.'+uid()+'.old')
      fs.writeFileSync(lock,String(process.pid),{flag:'wx',mode:0o600})
    } finally {fs.rmdirSync(guard)}
  }
  let closed=false
  function close() {
    if(!closed) {closed=true;fs.rmSync(lock,{force:true})}
  }
  let state,version
  function change(fn) {
    if(closed) throw Error('Workspace closed')
    const next=structuredClone(state)
    const result=fn(next)
    advanceSeries(next)
    const tmp=file+'.'+uid()+'.tmp'
    try {
      fs.writeFileSync(tmp,encodeState(next),{mode:0o600,flag:'wx',flush:true})
      fs.renameSync(tmp,file)
    } catch(error) {
      fs.rmSync(tmp,{force:true})
      throw error
    }
    state=next
    version=uid()
    return result
  }
  try {
    if(fs.existsSync(file)){
      const stats=fs.lstatSync(file)
      requireValid(stats.isFile()&&stats.nlink===1&&stats.size<=64000000)
      state=decodeState(fs.readFileSync(file,'utf8'))
    }else state=initial()
    change(s=>{
      for(const r of s.runs) if(active(r)&&r.status!=='scheduled') {
        // An interrupted process cannot measure active time while it was offline.
        delete r.phaseStarted
        // A durable, unapproved first proposal has no side effects to replay.
        if(r.source==='web'&&r.destination&&r.status==='approval'&&r.pending&&
           !r.private&&!r.approved&&!r.pending.digest&&!r.context?.length&&r.usage?.tools===1&&
           !['share','find'].includes(r.pending.name)) {
          r.checkpoint={name:r.pending.name,input:r.pending.input,direct:r.pending.direct}
        }
        finish(r,'interrupted',r.checkpoint?'Approval expired. Request a fresh review to continue.':
          'NotX restarted. Inspect any side effects before retrying manually.')
      }
    })
    // Scheduler needs only status, not 150 conversations or their text.
    const queue=()=>({stopped:state.stopped,runs:state.runs.filter(active).map(({id,time,status})=>({id,time,status}))})
    return {change,queue,version:()=>version,read:()=>structuredClone(state),close}
  } catch(e){close();throw e}
}
