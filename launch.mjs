// Only the local launcher calls this. No shell interpolation or public URLs.
import {spawn} from 'node:child_process'
import {existsSync} from 'node:fs'
import {win32} from 'node:path'

export function browserCommand(url,platform=process.platform,env=process.env,exists=existsSync) {
  if(!/^http:\/\/127\.0\.0\.1:\d{1,5}\/#[-_A-Za-z0-9]{43}$/.test(url))
    throw Error('Expected a private NotX launch URL.')
  if(platform==='win32'){
    for(const base of [env.ProgramFiles,env['ProgramFiles(x86)'],env.LOCALAPPDATA]){
      if(!base||!win32.isAbsolute(base))continue
      const exe=win32.join(base,'Google','Chrome','Application','chrome.exe')
      if(exists(exe))return [exe,[url]]
    }
    return [win32.join(env.SystemRoot||'C:\\Windows','explorer.exe'),[url]]
  }
  return platform==='darwin'?['/usr/bin/open',[url]]:['xdg-open',[url]]
}

export function openBrowser(url) {
  const fallback=()=>console.error('Open the private link above in your browser.')
  try {
    const [command,args]=browserCommand(url)
    const env=Object.fromEntries(Object.entries(process.env).filter(([name])=>
      !/^(NOTX_|TELEGRAM_|NODE_OPTIONS$)/i.test(name)))
    const child=spawn(command,args,{detached:true,stdio:'ignore',shell:false,env})
    child.once('error',fallback)
    child.unref()
  } catch {fallback()}
}
