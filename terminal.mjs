import {spawn} from 'node:child_process'
import {isAbsolute} from 'node:path'
import {StringDecoder} from 'node:string_decoder'

// Only called after a local decision for the exact stored command.
export function terminal(command,cwd,signal,timeout=60000) {
  signal.throwIfAborted()
  const windows=process.platform==='win32'
  const shell=windows ? process.env.ComSpec || 'cmd.exe'
    : isAbsolute(process.env.PREFIX||'') && process.platform==='android' ? process.env.PREFIX+'/bin/sh'
    : process.env.PREFIX?.includes('com.termux') ? process.env.PREFIX+'/bin/sh' : '/bin/sh'
  const args=windows?['/d','/s','/c','"'+command+'"']:['-c',command]
  const env={}
  for(const [k,v] of Object.entries(process.env))
    if(!/^(NOTX_|TELEGRAM_)|TOKEN|SECRET|PASSWORD|API_KEY/i.test(k)) env[k]=v
  return new Promise((resolve,reject)=>{
    const child=spawn(shell,args,{cwd,env,detached:!windows,windowsHide:true,windowsVerbatimArguments:windows,stdio:['ignore','pipe','pipe']})
    const decoder=new StringDecoder('utf8')
    let output='',size=0,reason=''
    function kill(message) {
      if(reason) return
      reason=message
      if(child.pid) {
        if(windows) {
          const task=spawn('taskkill.exe',['/pid',String(child.pid),'/t','/f'],{windowsHide:true,stdio:'ignore'})
          task.on('error',()=>child.kill())
          task.on('exit',code=>{if(code) child.kill()})
        } else {
          try {process.kill(-child.pid,'SIGKILL')} catch {child.kill('SIGKILL')}
        }
      }
      child.stdout.destroy()
      child.stderr.destroy()
    }
    const abort=()=>kill('Stopped')
    const timer=setTimeout(()=>kill('Command timed out'),timeout)
    signal.addEventListener('abort',abort,{once:true})
    function cleanup(){clearTimeout(timer);signal.removeEventListener('abort',abort)}
    for(const stream of [child.stdout,child.stderr]) stream.on('data',buf=>{
      size+=buf.length
      if(size>32000) return kill('Output exceeded 32 KB')
      output+=decoder.write(buf)
    })
    child.once('error',()=>{cleanup();reject(new Error('Shell unavailable'))})
    child.once('close',code=>{
      cleanup()
      resolve({ok:!reason&&code===0,output:((reason||'Exit '+code)+'\n'+output+decoder.end()).slice(0,12000)})
    })
  })
}
