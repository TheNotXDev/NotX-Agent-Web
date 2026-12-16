// Explicitly selected, trusted local folder. Replacements require a reviewed snapshot.
import {createHash,randomUUID} from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import {check} from './engine.mjs'

const allowed=/^[\p{L}\p{N}_][\p{L}\p{M}\p{N}_ .-]{0,116}\.(txt|md|csv|json)$/iu
const reserved=/^(con|prn|aux|nul|com\d|lpt\d)\s*\./i
const valid=name=>allowed.test(name)&&!reserved.test(name)&&!/^workspace\.json$/i.test(name)
const max=24000

const sourceName=/^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,110}\.(?:[cm]?[jt]sx?|py|go|rs|java|html|css)$/
export function fileTools(directory,sourceOnly=false) {
  const root=fs.realpathSync(directory)
  const identity=fs.statSync(root)
  check(identity.isDirectory(),'Choose an existing folder.')
  function staged(text,install) {
    const tmp=path.join(root,'.notx-'+randomUUID()+'.tmp')
    const fd=fs.openSync(tmp,'wx+',0o600)
    try {
      try {
        fs.writeFileSync(fd,text)
        fs.fsyncSync(fd)
        const bytes=Buffer.alloc(Buffer.byteLength(text))
        check(fs.readSync(fd,bytes,0,bytes.length,0)===bytes.length&&bytes.toString()===text,
          'Staged file verification failed.')
      } finally {fs.closeSync(fd)}
      return install(tmp)
    } finally {fs.rmSync(tmp,{force:true})}
  }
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
    check(sourceOnly?sourceName.test(file)&&!reserved.test(file):valid(file),'Use a plain .txt, .md, .csv or .json filename in the chosen folder.')
    const target=path.join(root,file)
    if(name==='edit') {
      const text=sourceOnly?input.slice(input.indexOf('\n')+1):lines.join('\n')
      check(text.trim()&&!text.includes('\0')&&Buffer.byteLength(text)<=max,'Include replacement text.')
      const previous=use('snapshot',file)
      if(!expected)return {before:previous.text,digest:previous.digest}
      check(expected===previous.digest,'File changed since preview. Review again.')
      const backup='.notx-'+randomUUID()+'.bak'
      return staged(text,tmp=>{
        if(process.platform!=='win32'&&previous.mode&0o100)fs.chmodSync(tmp,0o700)
        fs.writeFileSync(path.join(root,backup),previous.bytes,{flag:'wx',mode:0o600,flush:true})
        check(use('snapshot',file).digest===expected,'File changed since preview. Review again.')
        fs.renameSync(tmp,target)
        check(use('snapshot',file).text===text,'Replacement could not be verified. Backup: '+backup)
        return 'Replaced and verified '+file+' · Local backup: '+backup
      })
    }
    if(name==='create') {
      const text=sourceOnly?input.slice(input.indexOf('\n')+1):lines.join('\n')
      check(text.trim() && !text.includes('\0') && Buffer.byteLength(text)<=max,
        'Add the file contents on the next line.')
      try {
        staged(text,tmp=>fs.linkSync(tmp,target))
        return 'Created and verified '+file+' · '+Buffer.byteLength(text)+' bytes'
      } catch(e) {
        if(e.status)throw e
        throw Object.assign(new Error(e.code==='EEXIST'?'File already exists. Nothing overwritten.':'Check the folder and hard link support.'),{status:409})
      }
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
      try {text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:sourceOnly}).decode(bytes.subarray(0,count))}
      catch {check(false,'Choose UTF-8 text.')}
      check(!text.includes('\0')&&text.length<=12000,'Use plain text up to 12,000 characters.')
      if(name==='snapshot')return {text,mode:opened.mode,bytes:bytes.subarray(0,count),
        digest:createHash('sha256').update(bytes.subarray(0,count)).digest('hex')}
      return text||'(Empty file)'
    } finally {fs.closeSync(fd)}
  }
  return {root,run(name,input,expected){
    try{return {ok:true,output:use(name,input,expected)}}
    catch(e){return {ok:false,output:e.status?e.message:'File unavailable. Check name and permissions.'}}
  }}
}

// A patch has one exact replacement per file. Preflight the entire batch before writing.
// Each rename is atomic. Cross-file atomicity is not guaranteed by the filesystem.
export function patchTools(directory) {
  const files=fileTools(directory,true)
  function run(input,expected) {
    let changes
    try{changes=JSON.parse(input)}catch{check(false,'Use a JSON array of replacements.')}
    check(Array.isArray(changes)&&changes.length>0&&changes.length<=6,'Choose one to six source files.')
    const names=new Set()
    const edits=changes.map(change=>{
      const {file,find,replace}=change||{}
      check(typeof file==='string'&&sourceName.test(file)&&!names.has(file.toLowerCase()),'Use a unique top-level source filename.')
      names.add(file.toLowerCase())
      check(typeof find==='string'&&find&&typeof replace==='string'&&find!==replace,'Specify an exact change.')
      const read=files.run('snapshot',file)
      check(read.ok,'Cannot read '+file+'.')
      const {text,digest}=read.output
      const at=text.indexOf(find)
      check(at>=0&&at===text.lastIndexOf(find),'Expected exactly one match in '+file+'.')
      const next=text.slice(0,at)+replace+text.slice(at+find.length)
      check(next.trim()&&!next.includes('\0')&&next.length<=12000&&Buffer.byteLength(next)<=max,'Invalid replacement in '+file+'.')
      return {file,digest,next,original:text,preview:'--- '+file+'\n-'+find.replaceAll('\n','\n-')+'\n+'+replace.replaceAll('\n','\n+')}
    })
    const digest=createHash('sha256').update(JSON.stringify(edits)).digest('hex')
    if(!expected)return {ok:true,output:{digest,before:edits.map(e=>e.preview).join('\n')}}
    check(expected===digest,'Source changed. Preview again.')
    const results=[],written=[]
    for(const edit of edits){
      const result=files.run('edit',edit.file+'\n'+edit.next,edit.digest)
      results.push(result.output)
      if(!result.ok){
        results.push('Write failed for '+edit.file+'. Check that file and its backups.')
        for(const prior of written.reverse()){
          // Restore only bytes installed by this batch. A newer edit belongs to its author.
          const installed=createHash('sha256').update(prior.next).digest('hex')
          const recovery=files.run('edit',prior.file+'\n'+prior.original,installed)
          results.push((recovery.ok?'Restored ':'Manual recovery required for ')+prior.file+' · '+recovery.output)
        }
        return {ok:false,output:'Patch failed. Inspect the recovery report.\n'+results.join('\n')}
      }
      written.push(edit)
    }
    return {ok:true,output:results.join('\n')+'\nVerify with the project test command. Tests have not run.'}
  }
  return {root:files.root,run}
}
