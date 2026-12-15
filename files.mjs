// Explicitly selected, trusted local folder. No recursive walks or overwrites.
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
  function use(name,input) {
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
    check(name==='read' && !lines.length,'Use /read filename.txt')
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
      return text||'(Empty file)'
    } finally {fs.closeSync(fd)}
  }
  return {root,run(name,input){
    try{return {ok:true,output:use(name,input)}}
    catch(e){return {ok:false,output:e.status?e.message:'File unavailable. Check name and permissions.'}}
  }}
}
