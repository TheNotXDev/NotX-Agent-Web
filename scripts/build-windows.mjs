// Package an offline per-user setup. The only runtime dependency is official Node.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {pipeline} from 'node:stream/promises'

const root=fileURLToPath(new URL('../',import.meta.url))
const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'))
const out=path.resolve(process.argv[2]||'dist')
const name='NotX-Agent-Web-'+pkg.version+'-win-x64.exe'
const version='v24.24.0'
const zipName='node-'+version+'-win-x64.zip'
const expected='97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc'
const stage=fs.mkdtempSync(path.join(os.tmpdir(),'notx-build-'))
async function hash(file){
  const h=createHash('sha256')
  for await(const chunk of fs.createReadStream(file))h.update(chunk)
  return h.digest('hex')
}
const copy=(src,dest)=>{
  const file=path.join(stage,dest)
  fs.mkdirSync(path.dirname(file),{recursive:true})
  fs.copyFileSync(src,file)
}
try {
  const archive=process.env.NOTX_NODE_ZIP?path.resolve(process.env.NOTX_NODE_ZIP):path.join(stage,zipName)
  if(!process.env.NOTX_NODE_ZIP) {
    const req=await fetch('https://nodejs.org/dist/'+version+'/'+zipName,{
      redirect:'error',signal:AbortSignal.timeout(180000)
    })
    if(!req.ok)throw Error('Node download unavailable. Use NOTX_NODE_ZIP with the official '+zipName)
    await pipeline(req.body,fs.createWriteStream(archive,{flags:'wx'}))
  }
  if(await hash(archive)!==expected)throw Error('Unexpected SHA-256 for '+zipName)
  const prefix=zipName.slice(0,-4)
  const files=[prefix+'/node.exe',prefix+'/LICENSE']
  const windows=process.platform==='win32'
  execFileSync(windows?'tar.exe':'unzip',windows?['-xf',archive,...files]:['-q',archive,...files],{cwd:stage})
  copy(path.join(stage,files[0]),'payload/runtime/node.exe')
  copy(path.join(stage,files[1]),'payload/runtime/LICENSE')
  copy(path.join(root,'packaging/windows/NotX.ico'),'payload/NotX.ico')
  copy(path.join(root,'packaging/windows/installer.nsi'),'installer.nsi')
  copy(path.join(root,'packaging/windows/welcome.bmp'),'welcome.bmp')
  // Explicit allowlist shared with npm pack. Never copy the checkout or a user profile.
  const bundled=['package.json',...pkg.files]
  for(const item of bundled){
    if(!/^[\w./-]+$/.test(item)||item.startsWith('/')||item.includes('..')||item==='.env')
      throw Error('Unexpected package filename')
    copy(path.join(root,item),'payload/'+item)
  }
  bundled.push('runtime/node.exe','runtime/LICENSE','NotX.ico')
  const dirs=new Set()
  const erase=bundled.map(item=>{
    let dir=path.posix.dirname(item)
    while(dir!=='.'){dirs.add(dir);dir=path.posix.dirname(dir)}
    return 'Delete "$INSTDIR\\'+item.replaceAll('/','\\')+'"'
  })
  for(const dir of [...dirs].sort((a,b)=>b.length-a.length))
    erase.push('RMDir "$INSTDIR\\'+dir.replaceAll('/','\\')+'"')
  fs.writeFileSync(path.join(stage,'remove.nsh'),erase.join('\n')+'\n')
  const defaultCompiler=windows&&path.join(process.env['ProgramFiles(x86)']||'C:\\Program Files (x86)','NSIS','makensis.exe')
  const compiler=process.env.MAKENSIS||(defaultCompiler&&fs.existsSync(defaultCompiler)?defaultCompiler:'makensis')
  const numbers=/^(\d+)\.(\d+)\.(\d+)(?:-rc\.(\d+))?$/.exec(pkg.version)
  if(!numbers)throw Error('Expected a release or release candidate version.')
  const fileVersion=[...numbers.slice(1,4),numbers[4]||'0'].join('.')
  const flag=windows?'/':'-'
  execFileSync(compiler,[flag+'V2',flag+'DVERSION='+pkg.version,flag+'DFILEVERSION='+fileVersion,'installer.nsi'],{cwd:stage,stdio:'inherit'})
  fs.mkdirSync(out,{recursive:true})
  const dest=path.join(out,name)
  fs.copyFileSync(path.join(stage,'notx-win-x64.exe'),dest)
  fs.writeFileSync(dest+'.sha256',await hash(dest)+'  '+name+'\n')
  console.log('Created',dest)
}finally{
  fs.rmSync(stage,{recursive:true,force:true})
}
