// B2394: how the kind `salvage` (mission-sea.js) looks: the breakers, what rolls in them, the stones, the rubber boats, the two of the others and the rope; its
// words, and what E does on the sand and at the helm. The wave is its state: a thing can be taken while it is up, and the ring round it closes until then.
import {T,group,box,cyl,orb,sign,dispose,bake} from './art.js'
import {thing} from './mission-art.js'
import {rival,sample} from './mission-cast.js'
import {surf,breakers,paint,meshOf,sheet,list} from './mission-bay.js'
import {B,toSea,ofSea,edgeAt,tallAt,swellOf,bend,lump,profile,crest,until,floats} from './mission-sea.js'
import {embarkLent,disembark,shove,boatModel,deckAt} from './boats.js'
import {ride,surface} from './boat-rules.js'
import {seaMaterial} from './sea.js'
import {daylightAt} from './clock.js'
import * as sound from './sound.js'
import {G,p,net,ui,town,outside,distance,floor,down,seldom,onFrame,testApi} from './game.js'
import {board} from './boards.js'
// The level of the sea at x,z, or null while the ground under oneself is not loaded: until then the game says 0, which here is fifteen metres up.
export const seaLevel=(x,z)=>{const t=town.current(p.x,p.z);if(!t?.grid&&!t?.built)return null;const y=deckAt(x,z)-ride+surface;return Number.isFinite(y)?y:null}
const FAR=420,key=k=>!ui.modal&&!ui.still&&G.keys.has(k)

// ---- Things.
const wood=0x9a7350,dark=0x5e4632
function crate(g,c=wood,lid=true){
  box(g,c,0,.55,0,1.5,1,1.1);for(const y of [.2,.55,.9])for(const s of [-1,1]){box(g,dark,0,y,s*.56,1.54,.07,.04);box(g,dark,s*.76,y,0,.04,.07,1.14)}
  for(const x of [-.7,.7])for(const z of [-.52,.52])box(g,dark,x,.55,z,.12,1.06,.12);if(lid)box(g,0xb08a5a,0,1.09,0,1.6,.08,1.2)
}
const gnome=(g,x=0,z=0,a=0,hat=0xc8372d)=>{const o=group(g,x,0,z,a);cyl(o,0x3f6ea5,0,.2,0,.34,.4,.3);orb(o,0xf0c9a8,0,.5,0,.28,.27,.26);orb(o,0xf4f1e8,0,.42,-.1,.28,.3,.16);const h=cyl(o,hat,0,.72,0,.3,.34,.3);orb(o,hat,0,.92,0,.13,.2,.13);orb(o,0xe8a080,0,.52,-.15,.08,.08,.08);for(const s of [-1,1])box(o,0x2b211a,s*.09,.03,-.05,.13,.08,.22);return o}
function coffee(g){for(const x of [-.7,.7])for(const z of [-.3,.3])box(g,dark,x,.36,z,.07,.72,.07);box(g,0xf4f1e8,0,.75,0,1.8,.07,.85);cyl(g,0xb23a2f,-.4,.96,0,.22,.36,.22);cyl(g,0x2b2f33,-.4,1.17,0,.16,.06,.16);cyl(g,0xf8f8f4,.05,.83,.1,.12,.11,.12);cyl(g,0xd9c27a,.5,.8,0,.42,.03,.42);for(let i=0;i<3;i++)orb(g,0xc98d4a,.5+Math.sin(i*2.1)*.1,.87,Math.cos(i*2.1)*.1,.17,.12,.17);sign(g,'PÄÄSTE',0,.52,.44,1.1,.26,'#e8762c','#fff9e9')}
export const seaThings={
  pootshaak(g){const q=cyl(g,wood,0,.1,0,.06,2.6,.06);q.rotation.x=Math.PI/2;const h=box(g,0x8e979f,0,.1,-1.36,.05,.05,.2);h.rotation.y=.3;const k=box(g,0x8e979f,.08,.1,-1.3,.14,.05,.05);k.rotation.y=-.5},
  merepakapikk(g){const o=gnome(g);o.rotation.x=.5;o.position.y=.12;o.scale.setScalar(1.55)},
  pakarida(g){for(let i=0;i<9;i++)gnome(g,(i-4)*.55,(i%2)*.16,.08*Math.sin(i*2.3),i%3===1?0x2f8a5a:0xc8372d).scale.setScalar(1.3)},
  merekast(g){crate(g);orb(g,0xe8762c,.62,1.28,.4,.3,.3,.3)},
  rannakast:g=>crate(g),
  lukuskast(g){crate(g,0x6f7f6a);box(g,0x8e979f,0,1.02,-.6,.24,.3,.08);box(g,0x2b2f33,0,.9,-.63,.14,.16,.08);sign(g,'K. K.',-.4,.55,-.585,.5,.3,'#6f7f6a','#f4f1e8').rotation.y=Math.PI},
  kummikast(g){crate(g,wood,false);const l=box(g,0xb08a5a,1.05,.5,.1,.08,1.2,1.1);l.rotation.z=.5;for(let i=0;i<9;i++){const b=group(g,-.5+(i%3)*.5,1+(i%2)*.06,-.32+Math.floor(i/3)*.32,i*1.9);cyl(b,0x2f6b3c,0,.14,0,.17,.34,.17);box(b,0x2f6b3c,0,0,-.08,.15,.12,.3)}},
  linakast(g){crate(g,wood,false);const l=box(g,0xb08a5a,-1.05,.5,.1,.08,1.2,1.1);l.rotation.z=-.5;for(let i=0;i<5;i++)box(g,i%2?0xf4f1e8:0xe4e0d4,-.3+(i%2)*.5,1.02+i*.07,0,.7,.07,.8);const o=group(g,1.15,0,-.5,.5);orb(o,0xf8f6ee,0,.62,0,.7,1.3,.7);for(const x of [-.12,.12])orb(o,0x20242a,x,.95,-.3,.1,.14,.08)},
  vasakkummik(g){const b=group(g,0,.1,0,0);b.rotation.x=.35;cyl(b,0x2f6b3c,0,.62,0,.42,.95,.42);cyl(b,0x24552f,0,1.06,0,.46,.09,.46);box(b,0x2f6b3c,0,.1,-.24,.4,.3,.85);box(b,0x20242a,0,-.07,-.24,.44,.07,.9)},
  kandilaud:coffee,
  kandibuss(g){box(g,0xe8762c,0,1.1,.2,2,1.5,4.4);box(g,0xfff9e9,0,.75,.2,2.04,.3,4.44);box(g,0xe8762c,0,.75,-2.3,1.9,.8,.9);box(g,0x284363,0,1.45,-1.98,1.75,.6,.1);for(const s of [-1,1]){box(g,0x284363,s*1.01,1.45,-1.1,.03,.55,1);for(const z of [-1.7,1.6]){const w=cyl(g,0x20242a,s*.95,.36,z,.72,.24,.72);w.rotation.z=Math.PI/2}}box(g,0x2c5fc0,0,1.95,-1.2,1,.16,.26);sign(g,'PÄÄSTE',1.03,1.2,.7,1.8,.4,'#e8762c','#fff9e9').rotation.y=Math.PI/2;sign(g,'PÄÄSTE',-1.03,1.2,.7,1.8,.4,'#e8762c','#fff9e9').rotation.y=-Math.PI/2}
}

// ---- The breakers: every crest between the sand and the open water, one mesh that is bent anew in each picture.
// Three of them: the water itself, as the game's sea looks; on it the dark of the face that falls over and the light that comes through its top; and the foam.
const ACROSS=[-9,-6.5,-4.4,-2.6,-1,.6,2.6,5.5,9,12],ALONG=44,ROWS=10
const SHADE=[[0,0],[.34,0],[.5,0],[.3,.1],[.1,.55],[0,.35],[0,.12],[0,0],[0,0],[0,0]] // across: how dark, how light
function breaking(d){
  const w=ACROSS.length,n=ROWS*(ALONG+1)*w,at=new Float32Array(n*3),tone=new Float32Array(n*4),ix=[],fx=[],fa=new Float32Array(ROWS*(ALONG+1)*9),fc=new Float32Array(ROWS*(ALONG+1)*12),fu=new Float32Array(ROWS*(ALONG+1)*6)
  for(let r=0;r<ROWS;r++)for(let i=0;i<ALONG;i++){for(let k=0;k<w-1;k++){const a=(r*(ALONG+1)+i)*w+k,b=a+w;ix.push(a,a+1,b,b,a+1,b+1)}for(let k=0;k<2;k++){const a=(r*(ALONG+1)+i)*3+k,b=a+3;fx.push(a,a+1,b,b,a+1,b+1)}}
  const geo=(pos,more,index)=>{const g=new T.BufferGeometry();g.setAttribute('position',pos);for(const k in more)g.setAttribute(k,more[k]);g.setIndex(index);return g},pos=new T.BufferAttribute(at,3),col=new T.BufferAttribute(tone,4),fpos=new T.BufferAttribute(fa,3),fcol=new T.BufferAttribute(fc,4),uv=new T.BufferAttribute(fu,2)
  const map=surf().clone();map.needsUpdate=true
  const add=(g,m,order)=>{const o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=order;o.name='mission surf';outside.add(o);return o},flat=o=>new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,...o})
  const own=[add(geo(pos,{},ix),seaMaterial,0),add(geo(pos,{color:col},ix),flat({polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),1),add(geo(fpos,{color:fcol,uv},fx),flat({map,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),2)]
  return {draw(now,y,light){
    const k=(now%B.period)/B.period;let n=0,f=0;map.offset.x=(now/9000)%1
    // Towards the sand it dives under the game's own water: the shore is low, and a strip of sea would lie on the grass.
    for(let r=0;r<ROWS;r++){
      const V=(r+1-k)*B.long,N=(r+1+Math.floor(now/B.period))%997
      for(let i=0;i<=ALONG;i++){
        const u=(i/ALONG-.5)*440,wob=bend(u,N),off=V-edgeAt(d,u),tall=tallAt(off,V)*lump(u,N),curl=Math.max(0,Math.min(1,(190-off)/120))*Math.min(1,tall*1.5) // it breaks where it gets shallow
        for(let j=0;j<w;j++,n++){
          const x=ACROSS[j],q=ofSea(d,u,V+x+wob),top=profile(x),[dark,lit]=SHADE[j],a=Math.min(1,tall)*(dark+lit)
          at[n*3]=q.x;at[n*3+1]=y+.02+(j===0||j===w-1?-.14:tall*top)-1.6*Math.max(0,Math.min(1,(7-off-x-wob)/5));at[n*3+2]=q.z
          const g=dark>lit;tone[n*4]=(g?.01:.25)*light;tone[n*4+1]=(g?.08:.62)*light;tone[n*4+2]=(g?.11:.6)*light;tone[n*4+3]=a
        }
        for(let j=0;j<3;j++,f++){const x=-3.9+j*2.9,q=ofSea(d,u,V+x+wob),top=profile(x);fa[f*3]=q.x;fa[f*3+1]=y+.1+tall*top;fa[f*3+2]=q.z;fc[f*4]=.9*light;fc[f*4+1]=.97*light;fc[f*4+2]=light;fc[f*4+3]=curl*(j===2?.55:1);fu[f*2]=i*.52+N*.37%1;fu[f*2+1]=j*.5}
      }
    }
    for(const q of [pos,col,fpos,fcol,uv])q.needsUpdate=true
  },clear(){for(const o of own){o.removeFromParent();o.geometry.dispose();if(o.material!==seaMaterial)o.material.dispose()}map.dispose()}}
}
function rocks(d,y){
  const g=group(outside,0,y,0);d.stones.forEach(([u,v,r],n)=>{for(let i=0;i<7;i++){const a=i*2.4+n,k=r*.62*Math.sqrt(i/7),q=ofSea(d,u+Math.sin(a)*k,v+Math.cos(a)*k),s=r*(i?.42+.2*Math.abs(Math.sin(i*3+n)):.75);const o=orb(g,i%3?0x77797a:0x5f6366,q.x,s*.12,q.z,s*1.2,s*(i?.7:1),s);o.rotation.y=i}})
  bake(g,'sea:stones'+d.stones[0]);const q=list();for(const [u,v,r] of d.stones)sheet(1,1,(i,j)=>{const o=ofSea(d,u+(i-.5)*3*r,v+(j-.5)*3*r);return [o.x,y+.16,o.z]},()=>[.8,.9,.92],(x,z,i,j)=>[i,j],q)
  const foam=[1,2].map(k=>{const m=meshOf(q,paint({transparent:true,depthWrite:false,side:T.DoubleSide,map:breakers(k)}));outside.add(m);return m})
  return {draw(time){const b=.5+.5*Math.sin(time*1.1);foam[0].material.opacity=.35+.6*b;foam[1].material.opacity=.9-.55*b},clear(){dispose(g);for(const m of foam){m.removeFromParent();m.geometry.dispose();m.material.dispose()}}}
}
const line=(c,w)=>{const m=new T.Mesh(new T.CylinderGeometry(w,w,1,5),new T.MeshStandardMaterial({color:c,roughness:.9}));m.visible=false;outside.add(m);const a=new T.Vector3(),b=new T.Vector3(),up=new T.Vector3(0,1,0);return {m,from(x,y,z,u,v,w){a.set(x,y,z);b.set(u,v,w);m.position.copy(a).add(b).multiplyScalar(.5);b.sub(a);const l=b.length()||1;m.scale.set(1,l,1);m.quaternion.setFromUnitVectors(up,b.multiplyScalar(1/l));m.visible=true},clear(){m.removeFromParent();m.geometry.dispose();m.material.dispose()}}}

let helm=null // the part whose boat this page sits in
const mineOf=(s,m)=>s.c.map((c,i)=>i).filter(i=>s.c[i][0]===m)
function nearest(s,d,now){ // {i,l: metres, v} of what can still be taken
  const [x,y]=toSea(d,p.x,p.z);let best=null
  s.c.forEach((c,i)=>{if(c[0]||c[1])return;const [u,v]=floats(c,i,now),l=Math.hypot(u-x,v-y);if(!best||l<best.l)best={i,l,u,v}});return best
}
const may=(s,d,m)=>mineOf(s,m).length<(d.tow?1:d.hold)
let poke=null
export const seaArts={
  salvage({d,def}){
    let y=null,sea=null,stones=null,ringOf=null,mark=null,base=null,rest=null,last=0,got=-1,hits=0
    const things=[],trail=[],ropes=[],crew=[],berths=[],pole=line(wood,.04)
    const put=(g,c,i,s,now,time,dt,body,m)=>{
      if(c[1]===1){const k=s.c.slice(0,i).filter(q=>q[1]===1).length,q=ofSea(d,-9+(k%6)*(d.tow?2.1:1.1),edgeAt(d,0)-10-Math.floor(k/6)*1.6);g.visible=true;g.position.set(q.x,floor(q.x,q.z)+(d.tow?0:.02),q.z);g.rotation.set(0,2.13+.2*Math.sin(i*3),0);return}
      if(c[1]===2){const k=s.c.slice(0,i).filter(q=>q[1]===2).length,q=ofSea(d,d.base[0]-5-k*1.9,d.base[1]+2);g.visible=k<2;g.position.set(q.x,y+.3+swellOf(d,d.base[0],d.base[1],now),q.z);return}
      if(c[0]>0){
        const o=body(c[0]);if(!o){g.visible=false;return}g.visible=true
        const a=o.rotation.y,fx=-Math.sin(a),fz=-Math.cos(a)
        if(!d.tow){const k=mineOf(s,c[0]).indexOf(i);g.position.set(o.position.x+fx*(1.5-k*.1)+Math.cos(a)*(k-1)*.55,o.position.y+.28,o.position.z+fz*(1.5-k*.1)-Math.sin(a)*(k-1)*.55);g.rotation.set(0,a+Math.PI+k*.3,0);return}
        const sx=o.position.x-fx*2.2,sz=o.position.z-fz*2.2;follow(g,i,sx,sz,o.position.y+.5,dt,now);return
      }
      if(c[0]<0){const f=crew[-1-c[0]]?.g;if(!f){g.visible=false;return}const a=f.rotation.y;follow(g,i,f.position.x+Math.sin(a)*2.2,f.position.z+Math.cos(a)*2.2,f.position.y+.5,dt,now);return}
      trail[i]=null;const [u,v]=floats(c,i,now),q=ofSea(d,u,v),h=swellOf(d,u,v,now);g.visible=distance(q)<FAR;g.position.set(q.x,y-.25+h,q.z);g.rotation.set(.18*Math.sin(now/700+i),i*1.7+.3*Math.sin(now/2300+i),.16*Math.sin(now/900+i*2))
    }
    const follow=(g,i,x,z,yy,dt,now)=>{ // at the end of a rope: pulled, never pushed
      const t=trail[i]??={x:g.visible?g.position.x:x,z:g.visible?g.position.z:z};const u=x-t.x,v=z-t.z,l=Math.hypot(u,v);if(l>30){t.x=x;t.z=z}else if(l>B.rope){t.x+=u/l*(l-B.rope);t.z+=v/l*(l-B.rope)}
      const [a,b]=toSea(d,t.x,t.z);g.visible=true;g.position.set(t.x,y-.25+swellOf(d,a,b,now),t.z);g.rotation.set(.1*Math.sin(now/500),Math.atan2(u,v),.08*Math.sin(now/600));(ropes[i]??=line(0xd9c27a,.045)).from(x,yy,z,t.x,g.position.y+.8,t.z);ropes[i].used=true
    }
    return {
      cast:()=>crew.map((c,i)=>({i,x:c.g.position.x,z:c.g.position.z})),
      draw(s,now,time,v,m,body){
        const dt=Math.min(.1,Math.max(.001,time-last));last=time
        if(y===null){y=seaLevel(d.home.x,d.home.z);if(y===null)return;helm=d}
        if(distance(d.home)>FAR*1.5){if(sea){sea.clear();sea=null}return}
        if(!sea){sea=breaking(d);stones=rocks(d,y)}
        sea.draw(now,y,.55+.45*daylightAt(G.minutes));stones.draw(time)
        // Everybody's boat goes up and down with the wave, its bow first.
        for(const q of v.who){const o=q.in&&body(q.m);if(!o?.boat)continue;const [a,b]=toSea(d,o.position.x,o.position.z),h=swellOf(d,a,b,now),f=ofSea(d,a,b),x=-Math.sin(o.rotation.y)*2,z=-Math.cos(o.rotation.y)*2,bow=toSea(d,f.x+x,f.z+z),aft=toSea(d,f.x-x,f.z-z);o.position.y+=h*.9;o.rotation.x+=Math.atan2(swellOf(d,bow[0],bow[1],now)-swellOf(d,aft[0],aft[1],now),4)*.8}
        // One's own: the stones hold, the waves push it in, a crate on the rope is heavy.
        const b=G.boat
        if(b?.lent){
          for(const [u,w,r] of d.stones){const [x,z]=toSea(d,b.x,b.z),l=Math.hypot(x-u,z-w),R=r+1.7;if(l<R){const q=ofSea(d,u+(x-u)/(l||1)*R,w+(z-w)/(l||1)*R);if(Math.abs(b.speed)>2.5&&time-hits>1){hits=time;G.shake=.4;sound.thud(3);sound.splash(.8)}shove(q.x,q.z,-b.speed*.35)}}
          const [u,w]=toSea(d,b.x,b.z),e=edgeAt(d,u),k=Math.max(0,crest(w,now));if(w>e+14&&w<260){const q=ofSea(d,u,w-1.5*k*dt);shove(q.x,q.z)}
          const tows=d.tow&&mineOf(s,m).length;if(tows)b.speed=Math.min(8.5,b.speed)
          b.back=(b.back||11)+((tows?17:11)-(b.back||11))*Math.min(1,dt*2) // what is on the rope is seen too
          if(!key('KeyW')&&w>330){const q=ofSea(d,u,329);shove(q.x,q.z,0)}
        }
        // The others: two men in orange and their mother ship.
        if(d.rivals){
          if(!base){const q=ofSea(d,...d.base);base=group(outside,q.x,y,q.z,2.6);boatModel(base,'kaater',0xe8762c);board(base,'KANDI KAST ON KINDEL KAST',0,2.6,0,3.6,.5,'#e8762c','#fff9e9')}
          base.position.y=y+.12+swellOf(d,d.base[0],d.base[1],now)*.7;base.rotation.z=.06*Math.sin(time)
          for(let i=0;i<s.riv;i++){
            const q=sample(i,now,dt);if(!q)continue
            const c=crew[i]??=(()=>{const c=rival('Kandi poiss '+(i+1),i,{person:null,dress:'suvi'});boatModel(c.g,'rib',0xe8762c);box(c.actor,0xe8762c,0,1.05,0,.56,.5,.36);return c})()
            const [a,b]=toSea(d,q.x,q.z),h=swellOf(d,a,b,now);c.g.visible=distance(q)<FAR;c.g.position.set(q.x,y+.12+h*.9,q.z);c.g.rotation.set(0,q.a,q.st==='look'?.35*Math.sin(time*9)*Math.exp(-((time*.5)%1)):.05*Math.sin(time*1.7+i),'YXZ')
            const j=c.actor.userData.joints;if(q.st==='work'){j.arms[0].rotation.set(1.3+.3*Math.sin(time*5),0,0);j.arms[1].rotation.set(1.3+.3*Math.sin(time*5+1),0,0)}else if(q.st==='look'){j.arms[0].rotation.set(2.6,0,-.5+.3*Math.sin(time*12));j.arms[1].rotation.set(2.6,0,.5-.3*Math.sin(time*12))}else{j.arms[0].rotation.set(.5,0,0);j.arms[1].rotation.set(.9,0,0)}
          }
        }
        for(const q of ropes)if(q)q.used=false
        s.c.forEach((c,i)=>{const g=things[i]??=thing(d.thing);put(g,c,i,s,now,time,dt,body,m)})
        for(const q of ropes)if(q&&!q.used)q.m.visible=false
        // Boats on the edge of the water for those who have none.
        d.boats.slice(0,Math.max(1,v.who.length)).forEach((q,i)=>{const o=berths[i]??=(()=>{const g=group(outside,q.x,0,q.z,q.a);boatModel(g,'rib',0xf2c94c);return g})();o.visible=!v.who[i]?.in||!(v.who[i].m===m?G.boat:body(v.who[i].m)?.boat);o.position.y=deckAt(q.x,q.z)+.08*Math.sin(time*1.3+i)})
        // The ring closes round what is nearest until the wave is there; green: now.
        const t=G.boat&&may(s,d,m)?nearest(s,d,now):null
        if(t&&t.l<60){
          if(!ringOf){ringOf=new T.Mesh(new T.RingGeometry(.93,1,40),new T.MeshBasicMaterial({transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,fog:false}));ringOf.rotation.x=-Math.PI/2;ringOf.renderOrder=8;outside.add(ringOf);mark=new T.Mesh(new T.ConeGeometry(.5,.9,4),new T.MeshBasicMaterial({color:0xffd34d,fog:false}));mark.rotation.x=Math.PI;outside.add(mark)}
          const g=things[t.i],up=crest(t.v,now)>B.up,left=until(t.v,now)/B.period;ringOf.visible=t.l<B.near;mark.visible=true
          ringOf.position.set(g.position.x,y+.35+swellOf(d,t.u,t.v,now),g.position.z);ringOf.scale.setScalar(up?1.9:1.9+4.2*Math.min(1,left));ringOf.material.color.setHex(up?0x5ef08a:t.l<B.reach?0xffd34d:0xffffff);ringOf.material.opacity=up?1:.75
          mark.position.set(g.position.x,g.position.y+(d.tow?3:2.5)+.2*Math.sin(time*4),g.position.z);mark.material.color.setHex(up&&t.l<B.reach?0x5ef08a:0xffd34d)
        }else if(ringOf)ringOf.visible=mark.visible=false
        pole.m.visible=false;if(poke&&time-poke.at<.5){const o=body(m),g=things[poke.i];if(o&&g)pole.from(o.position.x,o.position.y+1.2,o.position.z,g.position.x,g.position.y+.6,g.position.z)}
        if(got!==s.got){if(got>=0){sound.ping();if(!d.tow)sound.beep(true)}got=s.got}
      },
      clear(){
        sea?.clear();stones?.clear();pole.clear();for(const g of [...things,...berths])if(g)dispose(g);for(const q of ropes)q?.clear();for(const c of crew)if(c)dispose(c.g);if(base)dispose(base)
        for(const m of [ringOf,mark])if(m){m.removeFromParent();m.geometry.dispose();m.material.dispose()}
        if(helm===d)helm=null
      }
    }
  }
}
// The boat is lent for the work: when neither this part nor the next one is at sea, it goes back.
let idle=0
onFrame(305.5,()=>{if(!G.boat?.lent||helm||down()){idle=0;return seldom}idle||=performance.now();if(performance.now()-idle>600){const q=G.boat.home;disembark(q&&{...q,y:floor(q.x,q.z)+.1})}})

// ---- The words.
export const seaDoes=(t,ask)=>{
  let dry=0
  const take=(s,d,q)=>{
    const now=net.now(),time=performance.now()/1000;poke={i:q.i,at:time}
    if(crest(q.v,now)>=B.up-.08){t.act({do:'hook',i:q.i});sound.splash(.5)}else{dry=performance.now();sound.splash(.35);t.say(crest(q.v,now-300)>crest(q.v,now)?'Liiga hilja, laine läks alt ära':'Liiga vara, oota laineharja')}
  }
  return {salvage:{
    line(s,d){
      const n=s.got+'/'+s.need,kand=s.kand?'Kandil '+s.kand:''
      if(!G.boat)return [n,'istu kummipaati'].join(' · ')
      if(mineOf(s,t.m()).length&&(d.tow||!may(s,d,t.m())))return [n,d.tow?'vii kast randa':'paat on täis, sõida randa'].join(' · ')
      return [n,kand].filter(Boolean).join(' · ')
    },
    // On the sand.
    prompt(s,d){const q=d.boats.find(q=>distance(q)<8);return !!q&&ask('E','Istu kummipaati',()=>{if(embarkLent(q)){G.boat.home=d.foot;sound.splash(.4);t.say(document.body.classList.contains('touch')?'Ots läheb mere poole · konksu nupp tuleb, kui ese on lähedal':'W/S gaas · A/D rool')}})},
    // At the helm.
    afloat(s,d){
      if(!may(s,d,t.m()))return false
      const q=nearest(s,d,net.now());if(!q||q.l>B.reach)return false
      if(performance.now()-dry<900)return ask('E','Konks on märg',()=>{},true)
      return ask('E',crest(q.v,net.now())>B.up?'NÜÜD! Haara konksuga':'Oota laineharja',()=>take(s,d,q),true)
    },
    goal(s,d){
      if(!G.boat)return d.boats.reduce((a,b)=>distance(b)<distance(a)?b:a)
      if(!may(s,d,t.m()))return d.home
      const q=nearest(s,d,net.now());return q?ofSea(d,Math.round(q.u/4)*4,Math.round(q.v/4)*4):d.home
    }
  }}
}
testApi({sea:{get helm(){return !!helm},crest:(d,i)=>{const s=window.test.mission.view.s;const [,v]=floats(s.c[i],i,net.now());return crest(v,net.now())}}})
