// B1370: one address may not take every player slot. A cap on open sockets and on new ones a minute,
// both high, since the whole office plays from one public address behind its NAT.
import {BlockList,isIP} from 'node:net'

// Loopback and private ranges are proxies we trust (Caddy sits on the Docker overlay), plus TRUSTED_PROXIES:
// a comma list of addresses or CIDRs, for a proxy with a public address.
export function trustList(extra=''){
  const b=new BlockList()
  const add=(s,type=s.includes(':')?'ipv6':'ipv4')=>{
    const [a,n]=s.split('/')
    if(!isIP(a))return
    n?b.addSubnet(a,+n,type):b.addAddress(a,type)
  }
  for(const s of ['127.0.0.0/8','10.0.0.0/8','172.16.0.0/12','192.168.0.0/16','::1/128','fc00::/7','fe80::/10'])add(s)
  for(const s of String(extra).split(','))if(s.trim())add(s.trim())
  return b
}
const plain=a=>String(a||'').trim().replace(/^::ffff:(?=\d+\.)/,'') // an IPv4 peer on a dual-stack socket
const trusts=(list,a)=>{const v=isIP(a);return !!v&&list.check(a,v===6?'ipv6':'ipv4')}
const trusted=trustList(process.env.TRUSTED_PROXIES)

// The client's address: X-Forwarded-For counts only when the socket peer is a trusted proxy, and then the
// right-most address no trusted proxy added, as the left part is whatever the client wrote itself.
export function clientIp(req,list=trusted){
  const peer=plain(req?.socket?.remoteAddress)
  if(!peer||!trusts(list,peer))return peer||undefined
  const hops=String(req?.headers?.['x-forwarded-for']||'').split(',').map(plain).filter(isIP)
  for(let i=hops.length-1;i>=0;i--)if(!trusts(list,hops[i]))return hops[i]
  return hops[0]||peer
}

// The caps: MAX_CONN_PER_IP open at once, MAX_NEW_CONN_PER_MIN accepted in a sliding minute. Defaults
// 16 and 20; a loopback client (tests, a local server) is free of the defaults, not of a set env.
export function connLimit(env=process.env,list=trusted){
  const set=k=>env[k]!==undefined&&env[k]!==''&&+env[k]>=0
  const open=set('MAX_CONN_PER_IP')?+env.MAX_CONN_PER_IP:16,rate=set('MAX_NEW_CONN_PER_MIN')?+env.MAX_NEW_CONN_PER_MIN:20
  const loop=new BlockList();loop.addSubnet('127.0.0.0',8,'ipv4');loop.addAddress('::1','ipv6')
  const local=a=>{const v=isIP(a);return !v||loop.check(a,v===6?'ipv6':'ipv4')}
  const count=new Map(),recent=new Map()
  return {
    // Null when the connection may open (and is counted), else why not: 'ip-open' or 'ip-rate'.
    admit(req,now=Date.now()){
      const ip=clientIp(req,list),free=local(ip)
      const times=(recent.get(ip)||[]).filter(t=>now-t<60000)
      if(!(free&&!set('MAX_CONN_PER_IP'))&&(count.get(ip)||0)>=open)return {ip,why:'ip-open'}
      if(!(free&&!set('MAX_NEW_CONN_PER_MIN'))&&times.length>=rate){recent.set(ip,times);return {ip,why:'ip-rate'}}
      times.push(now);recent.set(ip,times);count.set(ip,(count.get(ip)||0)+1)
      return {ip}
    },
    release(ip){const n=(count.get(ip)||1)-1;n>0?count.set(ip,n):count.delete(ip)},
    // Old minute lists go, so a scan of many addresses doesn't grow the map for good.
    sweep(now=Date.now()){for(const [ip,t] of recent)if(!t.length||now-t.at(-1)>=60000)recent.delete(ip)},
    open:ip=>count.get(ip)||0
  }
}
