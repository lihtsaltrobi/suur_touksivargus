// B1377: new phone identities and flats are database rows, so making them is capped per connection and
// per client address. A player makes one phone ID and one flat, a rename another phone ID: 4 a connection
// is room to spare. 20 at once and 20 an hour per address let a whole office behind one NAT join on the
// same day. Reopening what already exists (a reload with its token or key) is not a creation.
// Env: CREATE_PER_CONN, CREATE_BURST, CREATES_PER_HOUR; loopback (tests, a local server) is free of the
// defaults, not of a set env, as in conn-limit.mjs.
import {BlockList,isIP} from 'node:net'
import {clientIp} from './conn-limit.mjs'
import {bucket} from './upload-limit.mjs'

export function createLimit(env=process.env,ipOf=clientIp){
  const set=k=>env[k]!==undefined&&env[k]!==''&&+env[k]>=0
  const num=(k,d)=>set(k)?+env[k]:d
  const perConn=num('CREATE_PER_CONN',4),burst=num('CREATE_BURST',20),rate=num('CREATES_PER_HOUR',20)/3600000
  const loop=new BlockList();loop.addSubnet('127.0.0.0',8,'ipv4');loop.addAddress('::1','ipv6')
  const local=a=>{const v=isIP(a);return !v||loop.check(a,v===6?'ipv6':'ipv4')}
  const per=new Map()
  return {
    // One per socket: may() says whether one more row may be made now and, if so, charges it.
    // Nothing is spent on a refusal.
    conn(req){
      const ip=ipOf(req),free=local(ip)
      let made=0
      return {
        ip,
        may(now=Date.now()){
          if(!(free&&!set('CREATE_PER_CONN'))&&made>=perConn)return false
          const ipCap=!(free&&!set('CREATE_BURST')&&!set('CREATES_PER_HOUR'))
          let b=per.get(ip)
          if(ipCap&&!b)per.set(ip,b=bucket(burst,rate))
          if(ipCap&&b.wait(1,now))return false
          ipCap&&b.take(1,now);made++
          return true
        }
      }
    },
    // Full buckets are forgotten, so a scan of many addresses doesn't grow the map for good.
    sweep(now=Date.now()){for(const [ip,b] of per)if(b.full(now))per.delete(ip)},
    size:()=>per.size
  }
}
