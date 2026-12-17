// Serve one packaged film. Video elements send the session cookie but cannot
// add the X-NotX header, so this route never handles user-supplied paths.
import fs from 'node:fs'
import {pipeline} from 'node:stream/promises'
import {check} from './engine.mjs'

export const film=new URL('./assets/film/after-dark.mp4',import.meta.url)

export async function serveFilm(req,res) {
  const size=fs.statSync(film).size
  let start=0,end=size-1
  const range=req.headers.range
  res.setHeader('Accept-Ranges','bytes')
  if(range!==undefined){
    const match=/^bytes=(\d{0,15})-(\d{0,15})$/.exec(range)
    if(match&&match[1]){
      start=Number(match[1])
      if(match[2])end=Math.min(end,Number(match[2]))
    }else if(match&&match[2]){
      start=Math.max(0,size-Number(match[2]))
    }else start=size
    if(start>end){
      res.writeHead(416,{'Content-Range':'bytes */'+size})
      return res.end()
    }
    res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size)
  }
  check(size>0,'Film unavailable.',404)
  res.writeHead(range===undefined?200:206,{'Content-Type':'video/mp4','Content-Length':end-start+1})
  if(req.method==='HEAD')return res.end()
  try{
    await pipeline(fs.createReadStream(film,{start,end}),res)
  }catch{
    // Seeking and closing the dialog can both terminate a byte-range request.
    res.destroy()
  }
}
