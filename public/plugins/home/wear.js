// B2089: how worn a home's rooms are, seen on their walls and floors: stains, cracks, loose paper and scuffed boards, more of them the worse a room is;
// a repair takes them away, and a cheap one leaves patches of nearly the right colour and the tape. All of it lies flat on what is there, is part of
// the home's one mesh and stands in nobody's way. rooms: [{x, z, w, d, c, q}] from rent-rules.js; pure but for the box it is given.
export const from=60 // a room in a better state than that shows nothing
// The old wallpaper of a worn-out home stays until its rooms have been done.
export const tired=rooms=>!rooms||rooms.some(r=>!r.q||r.c<45)
export function wear({box,group,bare,rooms,plan,rm,wall,plain=true}){
  const W=rm.width/2,D=rm.depth/2,mix=(hex,to,k)=>[16,8,0].reduce((n,s)=>n|Math.round((hex>>s&255)*(1-k)+(to>>s&255)*k)<<s,0)
  rooms.forEach((r,n)=>{
    if(r.k==='terrass'||r.k==='saun')return
    let s=(n+1)*7919+Math.round(r.w*100);const rnd=()=>(s=(s*16807)%2147483647)/2147483647
    // Its outer walls: along x at the back and the front, along z at the sides.
    const sides=[]
    if(r.z-r.d/2<-D+.3)sides.push([r.x,-D+.013,0,r.w,'back'])
    if(r.x-r.w/2<-W+.3)sides.push([-W+.013,r.z,Math.PI/2,r.d,'side'])
    if(r.x+r.w/2>W-.3)sides.push([W-.013,r.z,-Math.PI/2,r.d,'side'])
    if(!sides.length)return
    const spot=(half,low,high)=>{
      for(let k=0;k<8;k++){
        const [x,z,a,len,kind]=sides[Math.floor(rnd()*sides.length)],u=(rnd()-.5)*Math.max(.2,len-half*2-.5),y=low+rnd()*(high-low)
        // Not over a window, nor the door.
        if(kind==='back'&&!plan.terrace&&Math.abs(Math.abs(x+u)-(rm.width>=8?rm.width/4:0))<1.15+half&&y>.6)continue
        return group(x+(a?0:u),y,z+(a?u:0),a)
      }
      return null
    }
    if(r.c<from&&(plain||r.c<45)){
      const bad=Math.ceil((from-r.c)/7)
      for(let i=0;i<bad;i++){
        const kind=i%3
        if(kind===0){const g=spot(.4,1.7,2.3);if(g){bare(g,mix(wall,0x6b5a2e,.35),0,0,0,.75,.42,.006);bare(g,mix(wall,0x6b5a2e,.5),.06,.03,.002,.42,.22,.008);bare(g,mix(wall,0x6b5a2e,.35),-.1,-.38,0,.07,.4,.006)}} // damp
        if(kind===1){const g=spot(.3,1,2);if(g){let x=0,y=.45;for(let k=0;k<6;k++){const to=x+(k%2?-1:1)*(.03+rnd()*.09),h=.1+rnd()*.09,m=bare(g,0x4a4238,(x+to)/2,y-h/2,.001,.012,Math.hypot(to-x,h)+.006,.006);m.rotation.z=Math.atan2(to-x,h);if(k===2){const o=bare(g,0x4a4238,to+.07,y-h-.05,.001,.008,.17,.006);o.rotation.z=.95}x=to;y-=h}}} // a crack
        if(kind===2){const g=spot(.35,.7,1.5);if(g){bare(g,mix(wall,0xffffff,.55),0,0,0,.34,.85,.006);const f=group(g.position.x,g.position.y-.52,g.position.z,g.rotation.y);f.rotation.x=-.5;bare(f,mix(wall,0x000000,.18),0,0,.07,.34,.3,.008)}} // a strip of paper come loose
      }
      for(let i=0;i<Math.ceil(bad/2);i++){const x=r.x+(rnd()-.5)*(r.w-1.6),z=r.z+(rnd()-.5)*(r.d-1.6);box(0x4b3b2c,x,.007,z,.5+rnd()*.5,.004,.035);box(0x4b3b2c,x+.1,.007,z+.09,.3+rnd()*.4,.004,.025)} // scuffs
    }
    if(r.q===2)for(let i=0;i<Math.min(4,1+Math.round((r.w+r.d)/4));i++){
      const g=spot(.45,1,1.8);if(!g)continue
      bare(g,mix(wall,i%2?0xffffff:0xd8c04a,.3),0,0,0,.85,.6,.006);bare(g,0x3f86c6,0,.31,.002,.95,.04,.008);if(i%2)bare(g,0x3f86c6,-.44,0,.002,.04,.62,.008)
    }
  })
}
