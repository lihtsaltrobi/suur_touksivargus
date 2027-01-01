// B2394: how the kind `wake` (mission-wake.js) looks: the sea, the stones and the lent boats of `salvage`, the boat that flees with its captain, and what it throws overboard; its words.
import {T,sign,dispose} from './art.js'
import {thing} from './mission-art.js'
import {seaArts,seaDoes,seaLevel} from './mission-sea-art.js'
import {toSea,ofSea,swellOf} from './mission-sea.js'
import {K} from './mission-wake.js'
import {rival,sample} from './mission-cast.js'
import {boatModel,shove} from './boats.js'
import * as sound from './sound.js'
import {G,p,net,outside,distance} from './game.js'
const none={c:[],need:0,got:0,kand:0,riv:0,hit:{}},FAR=420
export const wakeArts={wake(o){
  const {d,def}=o,water=seaArts.salvage(o),junk=new Map();let y=null,boat=null,ring=null,last=0,n=-1,bumped=0
  return {
    cast:()=>boat?[{i:0,x:boat.g.position.x,z:boat.g.position.z,a:boat.g.rotation.y}]:[],from:()=>boat?.g.position,
    draw(s,now,time,v,m,body){
      const dt=Math.min(.1,Math.max(.001,time-last));last=time;water.draw(none,now,time,v,m,body)
      if(y===null){y=seaLevel(d.home.x,d.home.z);if(y===null)return}
      const q=sample(0,now,dt)
      if(q){
        boat??=(()=>{const c=rival(d.name,0,{person:def().folk[d.who]});boatModel(c.g,'kaater',0xe8762c);sign(c.g,'KANDI ABI',0,2.5,.6,2.2,.4,'#e8762c','#fff9e9',true);return c})()
        const [a,b]=toSea(d,q.x,q.z),h=swellOf(d,a,b,now),g=boat.g;g.visible=distance(q)<FAR;g.position.set(q.x,y+.12+h*.9,q.z);g.rotation.set(q.st==='run'?.07:0,q.a,.05*Math.sin(time*2.1),'YXZ')
        const j=boat.actor.userData.joints;j.arms[0].rotation.set(1.1,0,-.2);j.arms[1].rotation.set(1.1,0,.2)
        // The ring beside which one has to stay; it fills with green.
        if(!ring){ring=new T.Mesh(new T.RingGeometry(K.near-.35,K.near,56),new T.MeshBasicMaterial({transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,fog:false}));ring.rotation.x=-Math.PI/2;ring.renderOrder=8;outside.add(ring)}
        const l=distance(q);ring.visible=!!G.boat&&l<70&&s.n<d.holds;ring.position.set(q.x,y+.4+h*.6,q.z);ring.material.color.setHex(s.grip>0&&l<K.near?0x5ef08a:0xffd34d);ring.material.opacity=.35+.6*s.grip
        // Two hulls cannot be in one place.
        const mine=G.boat;if(mine?.lent&&l<3.4){const k=3.4/(l||1);shove(q.x+(mine.x-q.x)*k,q.z+(mine.z-q.z)*k)}
        if(mine?.lent&&s.hit[m]>now){mine.speed=Math.min(6,mine.speed);if(s.hit[m]!==bumped){bumped=s.hit[m];G.shake=.35;sound.thud(2);sound.splash(.7)}}
      }
      const left=new Set(junk.keys())
      for(const [id,u,w,k] of s.junk){
        left.delete(id);let g=junk.get(id);if(!g){g=thing(d.things[k]);junk.set(id,g);if(time-last<1)sound.splash(.3)}
        const at=ofSea(d,u,w),h=swellOf(d,u,w,now);g.visible=distance(at)<260;g.position.set(at.x,y-.2+h,at.z);g.rotation.set(.18*Math.sin(now/700+id),id*1.7+.3*Math.sin(now/2300+id),.16*Math.sin(now/900+id*2))
      }
      for(const id of left){dispose(junk.get(id));junk.delete(id)}
      if(n>=0&&s.n>n){sound.ping();sound.beep(true)}n=s.n
    },
    clear(){water.clear();for(const g of junk.values())dispose(g);if(boat)dispose(boat.g);if(ring){ring.removeFromParent();ring.geometry.dispose();ring.material.dispose()}}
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
