import {check} from './engine.mjs'

// Streamable HTTP, JSON response profile. Never inherit provider credentials.
const protocol='2025-06-18'
const toolName=/^[a-zA-Z0-9_.-]{1,80}$/
export function mcpClient(env,transport=fetch) {
  if(!env.NOTX_MCP_URL)return null
  const url=new URL(env.NOTX_MCP_URL)
  check(url.protocol==='http:'&&url.hostname==='127.0.0.1'&&Number(url.port)>=1024&&
    !url.username&&!url.password&&!url.search&&!url.hash,'Choose a trusted loopback MCP URL.')
  const allowed=(env.NOTX_MCP_TOOLS||'').split(',').filter(Boolean)
  check(allowed.length<=30&&allowed.every(x=>toolName.test(x)),'Invalid MCP tool list.')
  async function run(input,abort) {
    const signal=AbortSignal.any([abort,AbortSignal.timeout(15000)])
    const headers={'Content-Type':'application/json',Accept:'application/json, text/event-stream'}
    let next=0
    async function rpc(method,params,notification=false) {
      const id=notification?undefined:++next
      const response=await transport(url.href,{method:'POST',headers:{...headers},redirect:'error',signal,
        body:JSON.stringify({jsonrpc:'2.0',id,method,params})})
      if(!response.ok){await response.body?.cancel();check(false,'MCP request failed.',502)}
      if(notification){await response.body?.cancel();return}
      if(method==='initialize'){
        const session=response.headers.get('mcp-session-id')
        if(session){
          check(/^[!-~]{1,256}$/.test(session),'Invalid MCP session.')
          headers['Mcp-Session-Id']=session
        }
      }
      check(response.headers.get('content-type')?.startsWith('application/json'),'MCP requires JSON responses.',502)
      const reader=response.body.getReader()
      const chunks=[]
      let bytes=0
      try {
        for(;;){
          const {value,done}=await reader.read()
          if(done)break
          bytes+=value.length
          check(bytes<=256000,'MCP response too large.',502)
          chunks.push(value)
        }
      } finally {void reader.cancel().catch(()=>{})}
      const data=JSON.parse(Buffer.concat(chunks).toString())
      check(data?.jsonrpc==='2.0'&&data.id===id&&!data.error&&data.result,'Invalid MCP response.',502)
      return data.result
    }
    const [name,...parts]=input.split(/\s+/)
    const discover=input==='list'
    check(discover||allowed.includes(name),'MCP tool not enabled.',403)
    let args={}
    if(!discover&&parts.length){
      try{args=JSON.parse(input.slice(name.length))}catch{check(false,'Use JSON arguments.')}
      check(args&&typeof args==='object'&&!Array.isArray(args),'Expected a JSON object.')
    }
    try {
      const init=await rpc('initialize',{protocolVersion:protocol,capabilities:{},clientInfo:{name:'notx-agent-web',version:'0.3.0-rc.1'}})
      check(init.protocolVersion===protocol&&init.capabilities?.tools,'Incompatible MCP server.')
      headers['MCP-Protocol-Version']=protocol
      await rpc('notifications/initialized',{},true)
      const visible=[],seen=new Set()
      let cursor
      do {
        signal.throwIfAborted()
        const listing=await rpc('tools/list',cursor?{cursor}:{})
        check(Array.isArray(listing.tools),'Invalid tool list.')
        for(const tool of listing.tools)if(allowed.includes(tool?.name)){
          check(!visible.some(t=>t.name===tool.name),'Duplicate MCP tool.')
          visible.push(tool)
        }
        cursor=listing.nextCursor
        if(cursor===undefined)break
        check(typeof cursor==='string'&&cursor.length>0&&cursor.length<=1024&&!seen.has(cursor)&&seen.size<7,
          'Invalid or excessive MCP pagination.')
        seen.add(cursor)
      }while(cursor)
      if(discover)return {ok:true,output:'Enabled MCP tools (untrusted metadata)\n'+
        visible.map(t=>t.name+' '+JSON.stringify(t.inputSchema)).join('\n').slice(0,10000)}
      check(visible.some(t=>t.name===name),'Tool not advertised by MCP server.')
      const result=await rpc('tools/call',{name,arguments:args})
      check(Array.isArray(result.content),'Invalid MCP tool result.')
      return {ok:!result.isError,output:'Untrusted MCP output\n'+result.content.filter(x=>x.type==='text'&&typeof x.text==='string')
        .map(x=>x.text).join('\n').slice(0,11000)}
    } finally {
      if(headers['Mcp-Session-Id']&&!signal.aborted)
        void transport(url.href,{method:'DELETE',headers,redirect:'error',signal}).then(r=>r.body?.cancel()).catch(()=>{})
    }
  }
  return {url:url.href,allowed,run}
}
