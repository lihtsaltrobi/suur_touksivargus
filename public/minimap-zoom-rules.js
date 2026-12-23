// B1882: how far the round minimap reaches, by speed and, in the air, by height. Pure rules for map-view.js.
// All reaches are the metres from the player to the rim of the map at the player's own zoom step 0.
export const rules={
  near:82.35,   // standing and on foot: 210 px of the 420 px canvas at 2.55 px/m, as it always was
  slow:8,       // m/s up to which nothing changes: a car in a yard
  run:12.5,     // the same on foot: a boosted sprint
  ahead:8.3,    // metres of reach for each m/s above that: about eight seconds of travel
  high:.8,      // and for each metre of height in the air
  aloft:12,     // metres above the ground from which height counts (not a bridge or a bank)
  most:1500,
  hold:12,      // seconds a slower speed must last before the map closes in: a red light, a junction
  holdFoot:2.5, // the same on foot, so it is back soon after getting out
  band:.1,      // a wanted change smaller than this share is left alone
  out:1.15,back:.85, // stiffness of the spring, 1/s: opening is a little quicker than closing
  rate:.4,      // it never changes faster than this share of itself in a second
  every:.25,    // seconds between speed samples
}
// Pixels a metre below which the picture of the map is the aerial photo with streets; also the least of all zooms.
export const photoScale=.75,leastScale=.12
export const reach=(speed,height=0)=>Math.min(rules.most,rules.near+Math.max(0,speed-rules.slow)*rules.ahead+(height>rules.aloft?(height-rules.aloft)*rules.high:0))
// The player's step (px/m) with the reach of the moment: a step chosen by hand stays in force, and the speed opens
// the map from there. A step already wider than the least is kept as it is.
export const scaleFor=(step,reached)=>Math.max(Math.min(step,leastScale),step*rules.near/reached)

// zoom.at(x,z,seconds,{height,foot}) gives the reach now. Only places and times go in, so a passenger counts like a
// driver. The speed is the middle of the last seven quarter seconds (the mean of the middle three): one or two jumps
// (a teleport, a room, a late position) are not seen at all and uneven frames hardly. The widest reach wanted in the last `hold` seconds is what the map opens to.
export function autoZoom(){
  let last=null,sampled=null,past=[],speeds=[],aim=Math.log(rules.near),now=aim,v=0
  const still=()=>{past=[];speeds=[];sampled=null}
  return {
    get reach(){return Math.exp(now)},get aim(){return Math.exp(aim)},
    // Settled: the zoom is where it is going, so a picture can be drawn for exactly this zoom.
    get steady(){return now===aim},
    at(x,z,t,{height=0,foot=false}={}){
      if(last!==null&&(t-last>3||t<last)){still();last=t} // the tab slept
      const dt=last===null?0:t-last;last=t
      if(!sampled)sampled={x,z,t}
      else if(t-sampled.t>=rules.every){
        speeds.push(Math.hypot(x-sampled.x,z-sampled.z)/(t-sampled.t));if(speeds.length>7)speeds.shift()
        sampled={x,z,t}
        const q=[...speeds].sort((a,b)=>a-b),speed=q.length<7?0:(q[2]+q[3]+q[4])/3
        past.push([t,reach(foot&&speed<rules.run?0:speed,height)])
        const from=t-(foot?rules.holdFoot:rules.hold)
        while(past[0][0]<from)past.shift()
        const want=Math.log(Math.max(...past.map(q=>q[1])))
        if(Math.abs(want-aim)>rules.band||want===Math.log(rules.near))aim=want
      }
      if(now!==aim){
        // A critically damped spring on the logarithm, exact for any step, so a slow frame does not overshoot.
        const k=aim>now?rules.out:rules.back,d=now-aim,e=Math.exp(-k*dt),b=v+k*d
        let next=aim+(d+b*dt)*e;v=(v-k*b*dt)*e
        const most=rules.rate*dt
        if(Math.abs(next-now)>most){next=now+Math.sign(next-now)*most;v=Math.sign(v)*Math.min(Math.abs(v),rules.rate)}
        now=Math.abs(next-aim)<.002&&Math.abs(v)<.01?aim:next
        if(now===aim)v=0
      }
      return Math.exp(now)
    }
  }
}

// The kept picture of the ground (map-view.js): a square of 2 × half px, north up, for a scale of its own. The map is a
// circle of 210 px at the scale of the moment, so a picture serves a range of zooms and some way in every direction.
export const picture={half:436,radius:210}
// Metres the player may be from the middle of a picture of scale s0 before its edge shows at scale s.
export const spare=(s0,s,{half,radius}=picture)=>half/s0-radius/s
// The scale to draw the next picture for: the zoom it is going to, at most a quarter ahead of the zoom now.
export const nextScale=(s,goal)=>goal<s?Math.max(goal,s/1.25):Math.min(goal,s*1.25)
// Whether the next one is due: 'now' when the edge shows, 'soon' with room left, else ''. off: metres from the middle.
export function due(s0,s,goal,off,steady){
  const left=spare(s0,s),k=s0/s
  if(off>left||k<.5)return 'now' // far too coarse: a step chosen by hand
  return off>left*.45||k>1.2&&goal<s0||k<.8&&goal>s0||steady&&Math.abs(k-1)>.01?'soon':''
}
// /roads/i,j holds the streets of 7 × 7 tiles of 300 m, so every seventh one covers the ground without overlap: the
// keys of those a square of half size r round x,z touches.
export function roadBlocks(x,z,r){
  const out=[],k=v=>7*Math.floor((v+1050)/2100)
  for(let i=k(x-r);i<=k(x+r);i+=7)for(let j=k(z-r);j<=k(z+r);j+=7)out.push([i,j])
  return out
}
