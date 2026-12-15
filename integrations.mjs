import {check} from './engine.mjs'

export function connectors(env,transport=fetch) {
  const available={}
  async function request(url,token,signal,payload,authorization='Bearer') {
    const response=await transport(url,{
      method:payload?'POST':'GET',redirect:'error',
      signal:AbortSignal.any([signal,AbortSignal.timeout(15000)]),
      headers:{Authorization:authorization+' '+token,'Content-Type':'application/json',Accept:'application/json'},
      body:payload?JSON.stringify(payload):undefined
    })
    if(!response.ok){
      void response.body?.cancel().catch(()=>{})
      check(false,'Connector returned HTTP '+response.status+'. Verify delivery before retrying.',502)
    }
    const chunks=[]
    let size=0
    for await(const chunk of response.body){
      check((size+=chunk.length)<=512000,'Connector result too large.',502)
      chunks.push(chunk)
    }
    const text=Buffer.concat(chunks).toString()
    check(!text.includes(token),'Sensitive connector result discarded.',502)
    return JSON.parse(text)
  }
  const repo=env.NOTX_GITHUB_REPO,token=env.NOTX_GITHUB_TOKEN
  if(repo&&token){
    check(/^[\w-]+\/[\w.-]+$/.test(repo)&&!repo.endsWith('/.')&&!repo.endsWith('/..'),'Invalid GitHub repository.')
    const write=env.NOTX_GITHUB_COMMENTS==='1'
    available.github={target:repo,write,async run(input,signal){
      const match=input.match(/^(issue|pr|comment) ([1-9]\d{0,9})(?:\n([\s\S]{1,2000}))?$/)
      check(match,'Choose issue, pr or comment followed by a number.')
      const [,kind,n,body]=match
      const url='https://api.github.com/repos/'+repo+'/'+(kind==='pr'?'pulls':'issues')+'/'+n
      if(kind==='comment'){
        check(write&&body?.trim(),'Comment permission required.',403)
        const comment=await request(url+'/comments',token,signal,{body})
        check(comment.id&&comment.body===body,'Comment could not be verified. Check GitHub before retrying.')
        return 'GitHub confirmed comment '+comment.id
      }
      check(!body,'Unexpected read arguments.')
      const item=await request(url,token,signal)
      check(item.number===Number(n)&&typeof item.title==='string','Unexpected GitHub result.')
      return 'Untrusted GitHub content · '+repo+' #'+n+' · '+item.state+'\n'+item.title+'\n'+String(item.body||'').slice(0,5000)
    }}
  }
  const channel=env.NOTX_DISCORD_CHANNEL,bot=env.NOTX_DISCORD_TOKEN
  if(bot&&channel){
    check(/^\d{16,20}$/.test(channel),'Invalid Discord channel.')
    let last=0
    available.discord={target:channel,write:true,async run(input,signal){
      check(input.length<=1800&&!input.includes(bot),'Choose a shorter public message.')
      check(Date.now()-last>=5000,'Wait before sending another message.',429)
      last=Date.now()
      const receipt=await request('https://discord.com/api/v10/channels/'+channel+'/messages',bot,signal,
        {content:input,allowed_mentions:{parse:[]}},'Bot')
      check(receipt.channel_id===channel&&receipt.id&&receipt.content===input,'Unconfirmed message. Check Discord before retrying.')
      return 'Discord accepted message '+receipt.id
    }}
  }
  const number=env.NOTX_WHATSAPP_PHONE_ID,to=env.NOTX_WHATSAPP_TO,access=env.NOTX_WHATSAPP_TOKEN
  if(number&&to&&access){
    check(/^\d{6,24}$/.test(number)&&/^[1-9]\d{6,14}$/.test(to),'Invalid WhatsApp phone configuration.')
    let last=0
    available.whatsapp={target:to,write:true,async run(input,signal){
      check(input.length<=2000&&!input.includes(access),'Choose a shorter public message.')
      check(Date.now()-last>=5000,'Wait before sending another message.',429)
      last=Date.now()
      const data=await request('https://graph.facebook.com/v23.0/'+number+'/messages',access,signal,
        {messaging_product:'whatsapp',to,type:'text',text:{body:input,preview_url:false}})
      check(data.messaging_product==='whatsapp'&&data.messages?.[0]?.id,'Message status unknown. Check WhatsApp before retrying.')
      return 'WhatsApp accepted message '+data.messages[0].id+'. Delivery unconfirmed.'
    }}
  }
  return available
}
