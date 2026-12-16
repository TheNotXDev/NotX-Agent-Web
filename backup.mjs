import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {randomBytes,scryptSync,createCipheriv,createDecipheriv} from 'node:crypto'
import {decodeState,encodeState} from './store.mjs'
import {check,initial,active,uid} from './engine.mjs'

const magic=Buffer.from('NOTXWEB1')
function load(file){
  const stat=fs.lstatSync(file)
  check(stat.isFile()&&stat.nlink===1&&stat.size<=65000000,'Choose one regular workspace or backup file.')
  return fs.readFileSync(file)
}
function install(file,bytes){
  const temp=file+'.'+uid()+'.tmp'
  try {
    fs.writeFileSync(temp,bytes,{flag:'wx',mode:0o600,flush:true})
    fs.linkSync(temp,file)
  } finally {fs.rmSync(temp,{force:true})}
}
export function backup(mode,folder,archive,password){
  check(typeof password==='string'&&password.length>=16,'Set a backup passphrase of at least 16 characters.')
  const file=path.join(folder,'workspace.json')
  if(mode==='create'){
    const data=decodeState(load(file).toString('utf8'))
    check(!data.runs.some(active),'Finish all active runs and schedules before backup.')
    // Never export connection settings, delivery cursors or resumable authorizations.
    delete data.local
    delete data.providers
    data.telegram=initial().telegram
    data.stopped=true
    for(const run of data.runs){
      delete run.checkpoint
      delete run.destination
      delete run.needsModel
      delete run.provider
      delete run.claim
      if(run.source==='telegram')run.notified='retired'
    }
    const salt=randomBytes(16),iv=randomBytes(12)
    const cipher=createCipheriv('aes-256-gcm',scryptSync(password,salt,32),iv)
    cipher.setAAD(magic)
    const body=Buffer.concat([cipher.update(encodeState(data)),cipher.final()])
    install(archive,Buffer.concat([magic,salt,iv,cipher.getAuthTag(),body]))
    return
  }
  check(mode==='restore','Use create or restore.')
  const raw=load(archive)
  check(raw.length>52&&raw.subarray(0,8).equals(magic),'Unknown backup version.')
  const decipher=createDecipheriv('aes-256-gcm',scryptSync(password,raw.subarray(8,24),32),raw.subarray(24,36))
  decipher.setAAD(magic)
  decipher.setAuthTag(raw.subarray(36,52))
  const state=decodeState(Buffer.concat([decipher.update(raw.subarray(52)),decipher.final()]).toString('utf8'))
  check(state.stopped&&!state.local&&!state.runs.some(active),'Unsafe restore state.')
  fs.mkdirSync(folder,{mode:0o700})
  install(file,encodeState(state))
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const [, ,mode,folder,archive]=process.argv
    check(folder&&archive,'Provide mode, workspace directory and archive path.')
    backup(mode,folder,archive,process.env.NOTX_BACKUP_PASSPHRASE)
    console.log(mode==='restore'?'Restored in stopped mode.':'Encrypted backup created.')
  }catch(e){
    console.error(e.status?e.message:'Operation failed. Check the passphrase, file integrity, permissions and destination.')
    process.exitCode=1
  }
}
