// Exercise the installed package from a private path containing spaces.
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const root=mkdtempSync(join(tmpdir(),'notx install '))
try{
  const npm=(...args)=>execFileSync(process.execPath,[process.env.npm_execpath,...args,'--offline','--ignore-scripts','--no-audit','--no-fund'],{encoding:'utf8'})
  const filename=npm('pack','--silent','--pack-destination',root).trim()
  const prefix=join(root,'client')
  npm('install','--prefix',prefix,join(root,filename))
  const app=join(prefix,'node_modules','notx-agent-web')
  for(const path of ['.env','workspace.json','tests','.git'])assert(!existsSync(join(app,path)))
  execFileSync(process.execPath,['tests/platform.mjs',app],{stdio:'inherit'})
  execFileSync(process.execPath,[join(app,'bin/notx-web.mjs'),'start','--check'],{stdio:'inherit',env:{...process.env,NOTX_HOME_DIR:join(root,'storage')}})
}finally{rmSync(root,{recursive:true,force:true})}
