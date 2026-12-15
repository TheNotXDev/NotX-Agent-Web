import {spawn} from 'node:child_process'
import {isAbsolute,join} from 'node:path'
import {StringDecoder} from 'node:string_decoder'

// Only called after a local decision for the exact stored command.
export function terminal(command,cwd,signal,timeout=60000) {
  signal.throwIfAborted()
  const windows=process.platform==='win32'
  const shell=windows ? process.env.ComSpec || 'cmd.exe'
    : isAbsolute(process.env.PREFIX||'') && process.platform==='android' ? process.env.PREFIX+'/bin/sh'
    : process.env.PREFIX?.includes('com.termux') ? process.env.PREFIX+'/bin/sh' : '/bin/sh'
  const args=windows?['/d','/s','/c','"'+command+'"']:['-c',command]
  // Pass only the OS and toolchain paths required to start local programs.
  const allowed=/^(PATH|PATHEXT|HOME|USER|USERPROFILE|USERNAME|SYSTEMROOT|WINDIR|COMSPEC|TEMP|TMP|TMPDIR|LANG|LC_[A-Z_]+|TZ|PREFIX|ANDROID_ROOT|ANDROID_DATA|APPDATA|LOCALAPPDATA|PROGRAMFILES|PROGRAMFILES\(X86\)|PROGRAMDATA|HOMEDRIVE|HOMEPATH)$/i
  const env={}
  for(const [k,v] of Object.entries(process.env))
    if(allowed.test(k)) env[k]=v
  return new Promise((resolve,reject)=>{
    const child=spawn(shell,args,{cwd,env,detached:!windows,windowsHide:true,windowsVerbatimArguments:windows,stdio:['ignore','pipe','pipe']})
    const streams=[child.stdout,child.stderr].map(stream=>({stream,decoder:new StringDecoder('utf8')}))
    let output='',size=0,reason=''
    function kill(message) {
      if(reason) return
      reason=message
      if(child.pid) {
        if(windows) {
          const task=spawn(join(process.env.SystemRoot||'C:\\Windows','System32','taskkill.exe'),['/pid',String(child.pid),'/t','/f'],{windowsHide:true,stdio:'ignore'})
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
    for(const {stream,decoder} of streams) stream.on('data',buf=>{
      size+=buf.length
      if(size>32000) return kill('Output exceeded 32 KB')
      output+=decoder.write(buf)
    })
    child.once('error',()=>{cleanup();reject(new Error('Shell unavailable'))})
    child.once('close',(code,termination)=>{
      cleanup()
      for(const {decoder} of streams)output+=decoder.end()
      const status=reason||(termination?'Signal '+termination:'Exit '+code)
      const text=status+'\n'+output
      resolve({ok:!reason&&code===0,code,signal:termination,
        output:text.length>12000?text.slice(0,11980)+'\n[truncated]':text})
    })
  })
}
