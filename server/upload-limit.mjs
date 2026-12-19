// B1376: photo uploads per client address. Two token buckets: a count (burst UPLOAD_BURST, refilled
// UPLOADS_PER_MIN) and bytes (UPLOAD_BYTES_PER_MIN, also the burst). A player may share one photo per
// 20 s (photo.gap), so 10 at once and 10 a minute leave room for an office behind one NAT; 1 MB a minute
// is ten bodies at the 100 kB cap.
import {clientIp} from './conn-limit.mjs'

// Up to cap tokens, rate more a millisecond. wait() says how long until n are there; take() spends them; level() is what is there.
export function bucket(cap,rate){
  let have=cap,at=0
  const level=now=>Math.min(cap,have+Math.max(0,now-at)*rate)
  return {
    wait:(n,now)=>{const l=level(now);return l>=n?0:Math.ceil((n-l)/rate)},
    take(n,now){have=level(now)-n;at=now},
    full:now=>level(now)>=cap,
    level // B1633: the tokens there now (server/money.mjs room: how much of an earning the caps let through)
  }
}

export function uploadLimit(env=process.env,ipOf=clientIp){
  const num=(k,d)=>env[k]!==undefined&&env[k]!==''&&+env[k]>=0?+env[k]:d
  const burst=num('UPLOAD_BURST',10),count=num('UPLOADS_PER_MIN',10)/60000,bytes=num('UPLOAD_BYTES_PER_MIN',1<<20)
  const per=new Map()
  return {
    store:num('UPLOAD_STORE_MAX',16<<20), // bytes of photos kept on disk before new ones are refused
    // Null when the upload may go ahead (and size bytes are charged), else {ip,status,retry?,why}.
    // Nothing is spent on a refusal, so a client that keeps knocking only waits out its own debt.
    admit(req,size,now=Date.now()){
      const ip=ipOf(req)
      if(size>bytes)return {ip,status:413,why:'upload-size'}
      let b=per.get(ip)
      if(!b)per.set(ip,b={n:bucket(burst,count),bytes:bucket(bytes,bytes/60000)})
      const wait=Math.max(b.n.wait(1,now),b.bytes.wait(size,now))
      if(wait)return {ip,status:429,retry:Math.ceil(wait/1000),why:'upload-rate'}
      b.n.take(1,now);b.bytes.take(size,now)
      return null
    },
    // Full buckets are forgotten, so a scan of many addresses doesn't grow the map for good.
    sweep(now=Date.now()){for(const [ip,b] of per)if(b.n.full(now)&&b.bytes.full(now))per.delete(ip)},
    size:()=>per.size
  }
}
