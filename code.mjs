import fs from 'node:fs'
import path from 'node:path'
import {check} from './engine.mjs'

const source=/^[\w-][\w.-]*\.(?:[cm]?[jt]sx?|py|go|rs|java|css|html)$/i
const ignored=new Set(['node_modules','vendor','dist','build','target','__pycache__','venv'])
const declaration=/\b(?:class|function|const|def|fn|func|interface|type|enum|struct)\s+([\w$]+)/
const dependency=/(?:\bfrom\s+|\bimport\s+|require\s*\(\s*)['"]?([\w@./-]+)/

// Local lexical index. Recheck the root and file identity before using cached lines.
export function codeIndex(directory) {
  const root=fs.realpathSync(directory)
  const initial=fs.statSync(root)
  check(initial.isDirectory(),'Choose a code directory.')
  const cache=new Map()
  function search(input) {
    const query=input.trim().toLowerCase()
    check(query.length>0&&query.length<=100,'Use a search of 1–100 characters.')
    const current=fs.lstatSync(root)
    check(current.isDirectory()&&current.dev===initial.dev&&current.ino===initial.ino,'Code directory changed.')
    let visited=0,bytes=0,changed=0,limited=false
    const found=[],seen=new Set()
    function visit(folder,depth) {
      const dir=fs.opendirSync(folder)
      try {
        for(let entry; (entry=dir.readSync()); ){
          if(++visited>3000||bytes>=4000000){limited=true;break}
          const name=entry.name
          if(!/^[\w-][\w.-]*$/.test(name)||ignored.has(name)||entry.isSymbolicLink())continue
          const file=path.join(folder,name)
          if(entry.isDirectory()){
            if(depth<5&&fs.lstatSync(file).isDirectory())visit(file,depth+1)
            else limited=true
            continue
          }
          if(!entry.isFile()||!source.test(name))continue
          const info=fs.lstatSync(file,{bigint:true})
          if(!info.isFile()||info.nlink!==1n||info.size>128000n){limited=true;continue}
          bytes+=Number(info.size)
          const key=[info.dev,info.ino,info.mtimeNs,info.ctimeNs,info.size].join(':')
          let item=cache.get(file)
          if(item?.key!==key) {
            const fd=fs.openSync(file,fs.constants.O_RDONLY|(fs.constants.O_NOFOLLOW||0)|(fs.constants.O_NONBLOCK||0))
            try {
              const opened=fs.fstatSync(fd,{bigint:true})
              check(opened.isFile()&&opened.dev===info.dev&&opened.ino===info.ino&&opened.nlink===1n,'Source changed.')
              const data=Buffer.alloc(Number(info.size)+1)
              check(fs.readSync(fd,data)===Number(info.size),'Source changed.')
              const text=data.toString('utf8',0,Number(info.size))
              if(text.includes('\0'))continue
              const lines=text.split(/\r?\n/,4001).map((line,i)=>({
                number:i+1,line:line.trim().slice(0,400),symbol:line.match(declaration)?.[1],
                dependency:line.match(dependency)?.[1]})).filter(row=>row.line)
              item={key,lines}
              cache.set(file,item)
              changed++
            } finally {fs.closeSync(fd)}
          }
          if(item.lines.length>=4000)limited=true
          seen.add(file)
          for(const row of item.lines) {
            const kind=row.symbol?'symbol':row.dependency?'dependency':'match'
            if(!row.line.toLowerCase().includes(query))continue
            if(found.length<200)found.push({kind,text:path.relative(root,file)+':'+row.number+' ['+kind+'] '+row.line})
            else limited=true
          }
        }
      } finally {dir.closeSync()}
    }
    visit(root,0)
    for(const file of cache.keys())if(!seen.has(file))cache.delete(file)
    found.sort((a,b)=>Number(b.kind==='symbol')-Number(a.kind==='symbol')||a.text.localeCompare(b.text))
    const summary=seen.size+(seen.size===1?' file · ':' files · ')+changed+' refreshed'+(limited||found.length>25?' · partial results':'')
    return summary+'\n'+(found.slice(0,25).map(x=>x.text).join('\n').slice(0,11000)||'No matches.')
  }
  return {root,search}
}
