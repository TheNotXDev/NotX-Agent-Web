// Run from the installer or the checkout with an optional extracted package path.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,mkdirSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
const base=resolve(process.argv[2]||'.')
const {start}=await import(pathToFileURL(join(base,'server.mjs')))
const parent=mkdtempSync(join(tmpdir(),'notx install '))
const folder=join(parent,'private'),files=join(parent,'work space')
mkdirSync(files)
try{
  const windows=process.platform==='win32'
  const args=windows?['/d','/s','/c','""'+join(base,'start.bat')+'" --check --files "work space""']:
    [join(base,'start.sh'),'--check','--files','work space']
  const env={...process.env,NOTX_HOME_DIR:folder}
  for(const key of Object.keys(env))if(key.startsWith('NOTX_')&&key!=='NOTX_HOME_DIR'||key.startsWith('TELEGRAM_'))delete env[key]
  const launcher=windows?process.env.ComSpec:'sh'
  const output=execFileSync(launcher,args,{cwd:parent,env,timeout:15000,windowsVerbatimArguments:windows,encoding:'utf8'})
  assert.match(output,/assets OK/)
  const app=await start({port:0,folder,filesRoot:files,env:{NOTX_LOCAL_ONLY:'1'}})
  try{
    const url=new URL(app.url)
    assert.equal(url.hostname,'127.0.0.1')
    assert(url.hash.length>32)
    assert.deepEqual(await (await fetch(app.origin+'/health')).json(),{ok:true})
    assert.equal((await fetch(app.origin+'/state')).status,403)
    const headers={origin:app.origin,'Content-Type':'application/json','x-notx':'web'}
    const login=await fetch(app.origin+'/login',{method:'POST',headers,body:JSON.stringify({key:url.hash.slice(1)})})
    assert.equal(login.status,200)
    headers.cookie=login.headers.get('set-cookie').split(';')[0]
    const {apiProof}=await login.json()
    assert.match(apiProof,/^[A-Za-z0-9_-]{43}$/)
    assert(!headers.cookie.includes(apiProof))
    assert.equal((await fetch(app.origin+'/state',{headers})).status,401)
    assert.equal((await fetch(app.origin+'/state',{headers:{'x-notx':'web','x-notx-session':apiProof}})).status,401)
    headers['x-notx-session']=apiProof
    assert.equal((await (await fetch(app.origin+'/state',{headers})).json()).localOnly,true)
    assert.equal((await fetch(app.origin+'/state',{headers:{...headers,origin:'https://other.invalid'}})).status,403)
  }finally{app.close()}
  assert(!existsSync(join(folder,'writer.lock')))
  await assert.rejects(fetch(app.origin+'/health',{signal:AbortSignal.timeout(1500)}))
  console.log(process.platform,process.arch,process.version,'launcher, health, login, loopback origin and shutdown passed')
}finally{rmSync(parent,{recursive:true,force:true})}
