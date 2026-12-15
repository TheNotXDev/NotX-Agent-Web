// Explicitly selected, trusted local folder. Replacements require a reviewed snapshot.
import {createHash,randomUUID} from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import {check} from './engine.mjs'

const allowed=/^[\p{L}\p{N}_][\p{L}\p{M}\p{N}_ .-]{0,116}\.(txt|md|csv|json)$/iu
const reserved=/^(con|prn|aux|nul|com\d|lpt\d)\s*\./i
const valid=name=>allowed.test(name)&&!reserved.test(name)&&!/^workspace\.json$/i.test(name)
const max=24000

export function fileTools(directory) {
  const root=fs.realpathSync(directory)
  const identity=fs.statSync(root)
  check(identity.isDirectory(),'Choose an existing folder.')
  function use(name,input,expected) {
    const current=fs.lstatSync(root)
    check(!current.isSymbolicLink()&&current.dev===identity.dev&&current.ino===identity.ino,
      'The folder changed. Restart NotX.')
    if(name==='list') {
      const dir=fs.opendirSync(root)
      const names=[]
      try {
        for(let n=0;n<2000;n++) {
          const entry=dir.readSync()
          if(!entry) return names.sort().join('\n')||'No supported text files.'
          if(entry.isFile()&&valid(entry.name))names.push(entry.name)
          if(names.length>=60)break
        }
      } finally {dir.closeSync()}
      return names.sort().join('\n')+'\nListing limit reached.'
    }

    const [file,...lines]=input.split(/\r?\n/)
    check(valid(file),'Use a plain .txt, .md, .csv or .json filename in the chosen folder.')
    const target=path.join(root,file)
    if(name==='edit') {
      const text=lines.join('\n')
      check(text.trim()&&!text.includes('\0')&&Buffer.byteLength(text)<=max,'Include replacement text.')
      const previous=use('snapshot',file)
      if(!expected)return {before:previous.text,digest:previous.digest}
      check(expected===previous.digest,'File changed since preview. Review again.')
      const id=randomUUID()
      const tmp=path.join(root,'.notx-'+id+'.tmp')
      const backup='.notx-'+id+'.bak'
      fs.writeFileSync(tmp,text,{flag:'wx',mode:0o600,flush:true})
      try {
        check(fs.readFileSync(tmp,'utf8')===text,'Replacement verification failed.')
        fs.writeFileSync(path.join(root,backup),previous.bytes,{flag:'wx',mode:0o600,flush:true})
        check(use('snapshot',file).digest===expected,'File changed since preview. Review again.')
        fs.renameSync(tmp,target)
        check(use('snapshot',file).text===text,'Replacement could not be verified. Backup: '+backup)
        return 'Replaced and verified '+file+' · Local backup: '+backup
      } finally {fs.rmSync(tmp,{force:true})}
    }
    if(name==='create') {
      const text=lines.join('\n')
      check(text.trim() && !text.includes('\0') && Buffer.byteLength(text)<=max,
        'Add the file contents on the next line.')
      let fd
      try {
        fd=fs.openSync(target,'wx+',0o600)
        fs.writeFileSync(fd,text)
        fs.fsyncSync(fd)
        const bytes=Buffer.alloc(Buffer.byteLength(text))
        check(fs.readSync(fd,bytes,0,bytes.length,0)===bytes.length && bytes.toString()===text,
          'The file was written but verification failed.')
        return 'Created and verified '+file+' · '+bytes.length+' bytes'
      } catch(e) {
        if(e.status)throw e
        throw Object.assign(new Error(e.code==='EEXIST'?'File already exists. Nothing overwritten.':'Could not write file. Check the folder.'),{status:409})
      } finally {if(fd!==undefined)fs.closeSync(fd)}
    }
    check(['read','snapshot'].includes(name) && !lines.length,'Use /read filename.txt')
    const stat=fs.lstatSync(target)
    check(stat.isFile()&&stat.nlink===1&&stat.size<=max,'Select one regular text file up to 24 KB.')
    const fd=fs.openSync(target,fs.constants.O_RDONLY|(fs.constants.O_NOFOLLOW||0)|(fs.constants.O_NONBLOCK||0))
    try {
      const opened=fs.fstatSync(fd)
      check(opened.isFile()&&opened.dev===stat.dev&&opened.ino===stat.ino&&opened.nlink===1,'File changed.')
      const bytes=Buffer.alloc(max+1)
      const count=fs.readSync(fd,bytes,0,bytes.length,0)
      check(count<=max && count===opened.size,'File is too large or changed.')
      let text
      try {text=new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,count))}
      catch {check(false,'Choose UTF-8 text.')}
      check(!text.includes('\0')&&text.length<=12000,'Use plain text up to 12,000 characters.')
      if(name==='snapshot')return {text,bytes:bytes.subarray(0,count),
        digest:createHash('sha256').update(bytes.subarray(0,count)).digest('hex')}
      return text||'(Empty file)'
    } finally {fs.closeSync(fd)}
  }
  return {root,run(name,input,expected){
    try{return {ok:true,output:use(name,input,expected)}}
    catch(e){return {ok:false,output:e.status?e.message:'File unavailable. Check name and permissions.'}}
  }}
}
