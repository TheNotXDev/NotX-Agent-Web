import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {isAbsolute} from 'node:path'
import {realpathSync} from 'node:fs'
import {check} from './engine.mjs'

export function browserTool(env) {
  if(!env.NOTX_OBSCURA)return null
  check(isAbsolute(env.NOTX_OBSCURA),'Use an absolute path to Obscura.')
  const binary=realpathSync(env.NOTX_OBSCURA)
  const origins=(env.NOTX_BROWSER_ORIGINS||'').split(',').filter(Boolean)
  check(origins.length&&origins.every(x=>x.startsWith('https://')&&new URL(x).origin===x),'Choose trusted HTTPS browser origins.')
  const childEnv=Object.fromEntries(Object.entries(process.env).filter(([key])=>
    /^(PATH|SYSTEMROOT|WINDIR|TEMP|TMP|TMPDIR|LANG|HTTPS_PROXY|HTTP_PROXY|NO_PROXY|SSL_CERT_FILE)$/i.test(key)))
  async function run(input,abort) {
    const [address,selector,value,...rest]=input.split(/\r?\n/)
    const url=new URL(address)
    check(origins.includes(url.origin)&&!url.username&&!url.password&&!url.hash&&!rest.length,'Choose an authorized page.')
    if(selector!==undefined)check(/^#[a-zA-Z][\w-]{0,50}$/.test(selector)&&value&&value.length<=120,'Use a field ID and a short public value.')
    const signal=AbortSignal.any([abort,AbortSignal.timeout(20000)])
    signal.throwIfAborted()
    const child=spawn(binary,['mcp'],{env:childEnv,windowsHide:true,stdio:['pipe','pipe','ignore']})
    const closed=once(child,'close')
    closed.catch(()=>{})
    child.stdin.on('error',()=>child.kill())
    const stop=()=>child.kill('SIGKILL')
    signal.addEventListener('abort',stop,{once:true})
    const iter=child.stdout[Symbol.asyncIterator]()
    let seq=0,buffer='',bytes=0
    child.stdout.setEncoding('utf8')
    async function rpc(method,params,notify=false) {
      signal.throwIfAborted()
      const id=notify?undefined:++seq
      child.stdin.write(JSON.stringify({jsonrpc:'2.0',method,params,id})+'\n')
      if(notify)return
      while(!buffer.includes('\n')){
        const part=await iter.next()
        check(!part.done&&(bytes+=part.value.length)<128000,'Invalid browser response.')
        buffer+=part.value
      }
      const split=buffer.indexOf('\n')
      const data=JSON.parse(buffer.slice(0,split))
      buffer=buffer.slice(split+1)
      check(data.id===id&&data.result&&!data.result.isError,'Browser operation failed.')
      return data.result
    }
    const call=(name,args)=>rpc('tools/call',{name:'browser_'+name,arguments:args})
    const snapshot=async()=>{
      const text=(await call('snapshot',{max_chars:5000})).content[0].text
      check(text.startsWith('URL: '+url.href+'\n'),'Page changed. No further interaction.')
      return text
    }
    try {
      const init=await rpc('initialize',{protocolVersion:'2024-11-05',capabilities:{},clientInfo:{name:'notx-web',version:'0.3.0-rc.1'}})
      check(init.serverInfo?.name==='obscura-mcp'&&init.serverInfo.version==='0.2.8','Expected Obscura 0.2.8.')
      await rpc('notifications/initialized',{},true)
      await call('navigate',{url:url.href})
      let text=await snapshot()
      if(selector){
        await call('fill',{selector,value})
        text=await snapshot()
        check(text.includes('value="'+value+'"'),'Field value was not confirmed.')
      }
      await call('close',{})
      child.stdin.end()
      const [code]=await closed
      check(code===0,'Browser did not close normally.')
      return {ok:true,output:'Untrusted page text\n'+text.slice(0,6000)}
    } finally {
      signal.removeEventListener('abort',stop)
      if(child.exitCode===null)stop()
    }
  }
  return {binary,origins,run}
}
