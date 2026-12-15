import fs from 'node:fs'
import path from 'node:path'
import {initial,finish,active,uid} from './engine.mjs'

// One local writer per data directory. Keep the previous file intact on write errors.
export function openStore(folder) {
  fs.mkdirSync(folder,{recursive:true,mode:0o700})
  const file=path.join(folder,'workspace.json'), lock=path.join(folder,'writer.lock')
  try {fs.writeFileSync(lock,String(process.pid),{flag:'wx',mode:0o600})}
  catch(e) {
    if(e.code!=='EEXIST') throw e
    const pid=Number(fs.readFileSync(lock,'utf8'))
    let dead=false
    try {process.kill(pid,0)} catch(err){dead=err.code==='ESRCH'}
    if(!dead) throw Error('Workspace already open. Stop the other instance first.')
    fs.renameSync(lock,lock+'.'+uid()+'.old')
    fs.writeFileSync(lock,String(process.pid),{flag:'wx',mode:0o600})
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
    const tmp=file+'.tmp'
    fs.writeFileSync(tmp,JSON.stringify(next),{mode:0o600,flush:true})
    fs.renameSync(tmp,file)
    state=next
    version=uid()
    return result
  }
  try {
    state=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):initial()
    change(s=>{
      for(const r of s.runs) if(active(r)&&r.status!=='scheduled')
        finish(r,'interrupted','NotX restarted. Review and retry manually.')
    })
    return {change,version:()=>version,read:()=>structuredClone(state),close}
  } catch(e){close();throw e}
}
