// B2394: how the kind `wake` (mission-wake.js) looks: the sea, the stones and the lent boats of `salvage`, the boat that flees with its captain, and what it throws overboard; its words.
import {T,sign,dispose} from './art.js'
import {thing} from './mission-art.js'
import {seaArts,seaDoes,seaLevel} from './mission-sea-art.js'
import {toSea,ofSea,swellOf} from './mission-sea.js'
import {K} from './mission-wake.js'
import {rival,sample} from './mission-cast.js'
import {boatModel,shove} from './boats.js'
import {halo} from './mission-isle-art.js'
import {fires} from './light-kit.js'
import * as sound from './sound.js'
import {G,p,net,outside,distance} from './game.js'
const none={c:[],need:0,got:0,kand:0,riv:0,hit:{}},FAR=420
// By night a boat is its lamps and its foam. The lamps: white astern and on the bow, red to port, green to starboard, and a light on him who steers; at: the boat's own frame.
const LAMPS=[[0xfff2cf,0,2.5,2.7,2.2],[0xfff2cf,0,1.7,-3.2,1.8],[0xff5a4d,-1.2,1.35,-1.6,1.5],[0x58e08a,1.2,1.35,-1.6,1.5]],TRAIL={n:22,step:1.7,life:3600}
// His firm's name, painted on a board over the stern, to be read from before and behind, and along both sides.
const boards=g=>{for(const [x,y,z,a,w,h] of [[0,1.72,2.72,0,2,.42],[0,1.72,2.68,Math.PI,2,.42],[1.3,.78,.3,Math.PI/2,2.3,.34],[-1.3,.78,.3,-Math.PI/2,2.3,.34]])sign(g,'KANDI ABI',x,y,z,w,h,'#e8762c','#fff9e9').rotation.y=a
  for(const x of [-.9,.9]){const m=new T.Mesh(new T.BoxGeometry(.05,1.3,.03),new T.MeshLambertMaterial({color:0xd9dde0}));m.position.set(x,1.25,2.7);g.add(m)}}
const lamps=g=>{for(const [c,x,y,z,k] of LAMPS){const h=halo(c);h.position.set(x,y,z);h.scale.setScalar(k);g.add(h)}}
// The foam: soft patches flat on the water where it has been, that spread and fade.
function trail(){
  const l=Array.from({length:TRAIL.n},()=>{const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:halo().material.map,color:0xcfe6ea,transparent:true,depthWrite:false,fog:false,blending:T.AdditiveBlending}));m.rotation.x=-Math.PI/2;m.visible=false;outside.add(m);return {m,t:-1e9,x:0,z:0}});let i=0,at=null
  return {
    draw(x,z,a,now,level){
      const sx=x+Math.sin(a)*3,sz=z+Math.cos(a)*3
      if(!at||Math.hypot(sx-at.x,sz-at.z)>TRAIL.step){at={x:sx,z:sz};const q=l[i=(i+1)%l.length];Object.assign(q,{t:now,x:sx,z:sz})}
      for(const q of l){const k=(now-q.t)/TRAIL.life;q.m.visible=k>=0&&k<1;if(!q.m.visible)continue;q.m.position.set(q.x,level(q.x,q.z),q.z);q.m.scale.setScalar(2.6+5.4*k);q.m.material.opacity=.75*(1-k)**1.4}
    },
    clear(){for(const q of l){q.m.removeFromParent();q.m.geometry.dispose();q.m.material.dispose()}}
  }
}
export const wakeArts={wake(o){
  const {d,def}=o,water=seaArts.salvage(o),junk=new Map();let y=null,boat=null,ring=null,foam=null,last=0,n=-1,bumped=0
  const glow=reach=>{const q={x:0,y:0,z:0,foot:0,r:1,g:.9,b:.72,power:0,reach};fires.add(q);return q},his=glow(9),ahead=glow(18) // on him, and from the bow of one's own boat: what floats there shows in time
  return {
    cast:()=>boat?[{i:0,x:boat.g.position.x,z:boat.g.position.z,a:boat.g.rotation.y}]:[],from:()=>boat?.g.position,
    draw(s,now,time,v,m,body){
      const dt=Math.min(.1,Math.max(.001,time-last));last=time;water.draw(none,now,time,v,m,body)
      if(y===null){y=seaLevel(d.home.x,d.home.z);if(y===null)return}
      const q=sample(0,now,dt)
      if(q){
        boat??=(()=>{const c=rival(d.name,0,{person:def().folk[d.who]});boatModel(c.g,'kaater',0xe8762c);boards(c.g);lamps(c.g);foam=trail();return c})()
        const [a,b]=toSea(d,q.x,q.z),h=swellOf(d,a,b,now),g=boat.g;g.visible=distance(q)<FAR;g.position.set(q.x,y+.12+h*.9,q.z);g.rotation.set(q.st==='run'?.07:0,q.a,.05*Math.sin(time*2.1),'YXZ')
        const j=boat.actor.userData.joints;j.arms[0].rotation.set(1.1,0,-.2);j.arms[1].rotation.set(1.1,0,.2)
        foam.draw(q.x,q.z,q.a,now,(x,z)=>{const [u,w]=toSea(d,x,z);return y+.16+swellOf(d,u,w,now)});Object.assign(his,{x:q.x,y:g.position.y+2.6,z:q.z,foot:y-2,power:g.visible?22:0})
        // The ring beside which one has to stay; it fills with green.
        if(!ring){ring=new T.Mesh(new T.RingGeometry(K.near-.35,K.near,56),new T.MeshBasicMaterial({transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,fog:false}));ring.rotation.x=-Math.PI/2;ring.renderOrder=8;outside.add(ring)}
        const l=distance(q);ring.visible=!!G.boat&&l<70&&s.n<d.holds;ring.position.set(q.x,y+.4+h*.6,q.z);ring.material.color.setHex(s.grip>0&&l<K.near?0x5ef08a:0xffd34d);ring.material.opacity=.35+.6*s.grip
        // Two hulls cannot be in one place.
        const mine=G.boat;Object.assign(ahead,mine?{x:mine.x-Math.sin(mine.a)*6,y:y+2.4,z:mine.z-Math.cos(mine.a)*6,foot:y-2,power:26}:{power:0});if(mine?.lent&&l<5.4){const x=mine.x-q.x,z=mine.z-q.z,sa=Math.sin(q.a),ca=Math.cos(q.a),k=Math.hypot((x*sa+z*ca)/5.4,(x*ca-z*sa)/2.5)||.1;if(k<1)shove(q.x+x/k,q.z+z/k)} // long and narrow, as they are
        if(mine?.lent&&s.hit[m]>now){mine.speed=Math.min(6,mine.speed);if(s.hit[m]!==bumped){bumped=s.hit[m];G.shake=.35;sound.thud(2);sound.splash(.7)}}
      }
      const left=new Set(junk.keys())
      for(const [id,u,w,k] of s.junk){
        left.delete(id);let g=junk.get(id);if(!g){g=thing(d.things[k]);const h=halo(0xfff2cf);h.scale.setScalar(2);h.position.y=.6;h.material.opacity=.5;g.add(h);junk.set(id,g);if(time-last<1)sound.splash(.3)}
        const at=ofSea(d,u,w),h=swellOf(d,u,w,now);g.visible=distance(at)<260;g.position.set(at.x,y-.2+h,at.z);g.rotation.set(.18*Math.sin(now/700+id),id*1.7+.3*Math.sin(now/2300+id),.16*Math.sin(now/900+id*2))
      }
      for(const id of left){dispose(junk.get(id));junk.delete(id)}
      if(n>=0&&s.n>n){sound.ping();sound.beep(true)}n=s.n
    },
    clear(){water.clear();fires.delete(his);fires.delete(ahead);foam?.clear();for(const g of junk.values())dispose(g);if(boat)dispose(boat.g);if(ring){ring.removeFromParent();ring.geometry.dispose();ring.material.dispose()}}
  }
}}
export const wakeDoes=(t,ask)=>{
  const shore=seaDoes(t,ask).salvage
  return {wake:{
    line(s,d){
      const left=Math.max(0,Math.ceil((s.until-net.now())/1000)),q=sample(0,net.now(),0),l=q?Math.round(distance(q)):0,n=s.n+'/'+d.holds
      if(!G.boat)return n+' · istu kummipaati'
      return [n,l<K.near?'hoia kõrval '+Math.round(s.grip*100)+'%':'Kand '+l+' m · sõida kõrvale',Math.floor(left/60)+':'+String(left%60).padStart(2,'0')].join(' · ')
    },
    prompt:shore.prompt,
    afloat:()=>false, // nothing to press at the helm; that it is here lets one who swims climb in (mission.js)
    goal(s,d){if(!G.boat)return d.boats.reduce((a,b)=>distance(b)<distance(a)?b:a);const q=sample(0,net.now(),0);return q?{x:Math.round(q.x/3)*3,z:Math.round(q.z/3)*3}:null}
  }}
}
