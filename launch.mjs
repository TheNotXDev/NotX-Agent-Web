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

// A browser needs desktop and account paths, not the local server's credentials.
export function browserEnvironment(env) {
  const allowed=new Set(('HOME USER LOGNAME SHELL PATH LANG LANGUAGE LC_ALL LC_CTYPE TMP TEMP TMPDIR '+
    'USERPROFILE HOMEDRIVE HOMEPATH APPDATA LOCALAPPDATA PROGRAMDATA PROGRAMFILES PROGRAMFILES(X86) PROGRAMW6432 '+
    'COMMONPROGRAMFILES COMMONPROGRAMFILES(X86) SYSTEMROOT WINDIR SYSTEMDRIVE COMSPEC PATHEXT '+
    'DISPLAY WAYLAND_DISPLAY XAUTHORITY XDG_RUNTIME_DIR XDG_CURRENT_DESKTOP XDG_SESSION_TYPE XDG_DATA_DIRS '+
    'XDG_DATA_HOME XDG_CONFIG_HOME XDG_CACHE_HOME DESKTOP_SESSION DBUS_SESSION_BUS_ADDRESS').split(' '))
  return Object.fromEntries(Object.entries(env).filter(([key])=>allowed.has(key.toUpperCase())))
}
export function openBrowser(url) {
  const fallback=()=>console.error('Open the private link above in your browser.')
  try {
    const [command,args]=browserCommand(url)
    const env=browserEnvironment(process.env)
    const child=spawn(command,args,{detached:true,stdio:'ignore',shell:false,env})
    child.once('error',fallback)
    child.unref()
  } catch {fallback()}
}
