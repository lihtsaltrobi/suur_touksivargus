// B913: what the gangs' jobs look like in the street, one entry for each kind (crew-jobs.js). crew-job.js makes a scene for
// the own gang's run and one for each run of others near by, and asks it for a picture each frame. o: {mine, crew: whose
// job it is, hit(i,k)}. The rivals of the own job take blows (local-npcs.js); those of another gang's are only looked at.
//   draw(j, now, time)   j: the run as the server told it; built when the player is near, let go when not
//   clear()
import {T,group,box,cyl,orb,sign,figure,vehicle,batch,dispose} from './art.js'
import {place as stand} from './furniture-model.js'
import {holdGun} from './guns.js'
import {stepNpc} from './npc-motion.js'
import {rider,pillion} from './scooter-pose.js'
import {locals} from './local-npcs.js'
import {crate} from './vehicles-art.js'
import {fall as goDown} from './falls.js'
import {J,spots,at,names} from './crew-job-rules.js'
import {goods,isCar} from './crew-move-rules.js'
import {rounds,placeOf} from './crew-signs-rules.js'
import {drawSign,colourOf} from './crew-art.js'
import {book} from './crew.js'
import {G,p,w,net,outside,distance,floor} from './game.js'

const FAR=220
const actorOf=id=>G.actors.get(id===net.id?'me':id)
const whoIs=id=>id===net.id?p:w.others.find(q=>q.id===id)
// A cabbage leaf hat: the Kapsaste kamp takes its name seriously.
function cabbage(actor){
  const head=actor.userData.joints.body
  orb(head,0x7fb24a,0,2.02,0,.62,.4,.62);orb(head,0x9ccc62,0,2.14,0,.42,.3,.42)
  for(let k=0;k<5;k++){const a=k*Math.PI*.4,l=box(head,0x6a9c3b,Math.sin(a)*.3,1.93,Math.cos(a)*.3,.26,.05,.2);l.rotation.y=a}
}
const rival=(g,i,ankles)=>{const a=figure(g,i%4,{model:i%2,hair:0,hairColor:1,skin:i%4,gear:0,fit:[2,5,1,2,2,2],bag:3,jewel:0},ankles);cabbage(a);return a}
const label=(g,text,y)=>sign(g,text,0,y,0,1.1,.26,'#2f4a1e','#eef6dc',true)
// Things on somebody: their place on a roof, in the arms or on the back.
function carry(o,a,up,back=0,side=0,turn=0){
  const s=Math.sin(a.rotation.y),c=Math.cos(a.rotation.y)
  o.position.set(a.position.x+s*back+c*side,a.position.y+up,a.position.z+c*back-s*side);o.rotation.y=a.rotation.y+turn;o.visible=a.visible!==false
}

export const arts={
  kast(o){
    let cast=[],crate_=null
    function guard(j,i){
      const q=at(j,i,net.now()),g=group(outside,q.x,0,q.z);g.name=names[i%names.length]
      const actor=rival(g,i);holdGun(actor,0)
      const c={i,g,actor,tag:label(g,g.name,2.55),down:false,seen:false}
      if(o.mine){c.local={actor:g,name:g.name,lawful:true,hit:kind=>o.hit(c.i,kind)};locals.add(c.local)}
      return c
    }
    const people=()=>{for(const c of cast){if(c.local)locals.delete(c.local);dispose(c.g)}cast=[]}
    return {
      cast:()=>cast.map(c=>({i:c.i,x:c.g.position.x,z:c.g.position.z,down:c.down})),
      from:i=>cast[i]?.g.position,
      box:()=>crate_&&{x:crate_.position.x,y:crate_.position.y,z:crate_.position.z,visible:crate_.visible},
      clear(){people();if(crate_){dispose(crate_);crate_=null}},
      draw(j,now,time){
        const near=distance(spots[j.spot])<FAR
        if(near&&!cast.length)cast=j.hp.map((_,i)=>guard(j,i))
        for(const c of cast){
          c.g.visible=near
          if(!near)continue
          const up=j.hp[c.i]>0
          if(up||!c.seen){const q=at(j,c.i,now);c.g.position.set(q.x,floor(q.x,q.z),q.z);c.g.rotation.y=q.a}
          if(up){c.seen=true;stepNpc({position:c.g.position,userData:c.actor.userData},time,c.i)}
          else if(!c.down){c.down=true;if(c.local)c.local.down=true;c.tag.visible=false;goDown(c.g,c.actor,{how:'shot',since:c.seen?net.now():0,seed:j.start+c.i*7919});c.seen=true}
        }
        const a=j.by?actorOf(j.by):null
        if(!a&&distance(j.crate)>=FAR){if(crate_)crate_.visible=false;return}
        if(!crate_){crate_=group(outside);crate(crate_).scale.setScalar(.45)}
        // On the back, on the roof of a car or behind the rider.
        if(a){const ride=whoIs(j.by)?.ride;carry(crate_,a,ride?1.45:.72,ride?0:.5)}
        else{crate_.visible=true;crate_.position.set(j.crate.x,floor(j.crate.x,j.crate.z),j.crate.z)}
      }
    }
  },
  kolimine(){
    const list=[]
    return {
      boxes:()=>list.map(m=>m&&{x:m.position.x,y:m.position.y,z:m.position.z,visible:m.visible}),
      clear(){for(const m of list)if(m)dispose(m);list.length=0},
      draw(j){
        const on=new Map()
        j.items.forEach(([x,z,by,home],i)=>{
          const a=by?actorOf(by):null
          if(home||(a?distance(a.position):Math.hypot(x-p.x,z-p.z))>=FAR){if(list[i]){dispose(list[i]);list[i]=null}return}
          if(!list[i]){const g=list[i]=group(outside);stand(g,goods[i].k,{scale:.86});batch(g)}
          const m=list[i]
          if(!a){m.visible=true;m.rotation.set(0,i*1.9,0);m.position.set(x,floor(x,z),z);return}
          // Four on a roof: two low, two on top of them, a little askew, as men who carry other people's furniture do it.
          const ride=whoIs(by)?.ride,n=on.get(by)||0;on.set(by,n+1)
          if(isCar(ride))carry(m,a,1.5+(n>1?.78:0),n%2?.72:-.62,0,(n%2?-1:1)*.14+Math.PI/2*(n===3))
          else carry(m,a,ride?1.1:.75,ride?.1:-.55,0,Math.PI)
        })
      }
    }
  },
  sildid(o){
    let posts=[],duos=[],map=null,level=0
    const board=(spot,i)=>{
      const g=group(outside,spot.x,floor(spot.x,spot.z),spot.z,spot.a);g.name='Silt'+i
      box(g,0x7a5a3c,0,.75,-.03,.09,1.5,.06);box(g,0xe9dfc4,0,1.42,0,1.12,.76,.04);batch(g)
      const theirs=group(g,0,0,.03),ours=group(g,0,0,.03)
      sign(theirs,'KAPSASTE',0,1.58,0,1.04,.26,'#dcebc2','#2f4a1e');sign(theirs,'KOLIKAMBER',0,1.29,0,1.04,.26,'#2f4a1e','#dcebc2')
      map??=emblem(o.crew)
      const m=new T.Mesh(new T.PlaneGeometry(1.06,.7),new T.MeshStandardMaterial({map,roughness:.9}));m.position.y=1.42;ours.add(m)
      return {g,theirs,ours}
    }
    function duo(i){
      const g=group(outside);g.rotation.order='YXZ'
      const ride=vehicle(g,'Kick',0x5d8f36),a=rival(g,i*2,true),b=rival(g,i*2+1,true)
      a.position.y=b.position.y=.155;a.position.z=-.05;b.position.z=.32
      label(g,'Kapsad',2.75)
      const d={g,ride,a,b,down:false}
      if(o.mine){d.local={actor:g,name:'Kapsad',lawful:true,hit:kind=>o.hit(i,kind)};locals.add(d.local)}
      return d
    }
    const drop=d=>{if(!d)return;if(d.local)locals.delete(d.local);for(const o of [d.a,d.b,d.g])dispose(o)} // the fallen lie beside their scooter, not in it
    return {
      cast:()=>duos.map(d=>d&&{x:d.g.position.x,z:d.g.position.z,down:d.down}),
      clear(){for(const b of posts)if(b)dispose(b.g);for(const d of duos)drop(d);posts=[];duos=[];map?.dispose();map=null},
      draw(j,now){
        // Somebody set down here (a respawn) sees the signs before the ground has come: twice a second they find it again.
        const again=now>level;if(again)level=now+500
        rounds[j.spot].signs.forEach((s,i)=>{
          if(Math.hypot(s.x-p.x,s.z-p.z)>=FAR){if(posts[i]){dispose(posts[i].g);posts[i]=null}return}
          const b=posts[i]??=board(s,i);b.ours.visible=!!j.signs[i];b.theirs.visible=!j.signs[i]
          if(again)b.g.position.y=floor(s.x,s.z)
        })
        j.riders.forEach((r,i)=>{
          const q=placeOf(j,r,now)
          if(Math.hypot(q.x-p.x,q.z-p.z)>=FAR){drop(duos[i]);duos[i]=null;return}
          let d=duos[i]
          if(d?.down&&!r.down){drop(d);d=null} // on their feet again: fresh figures
          d??=duos[i]=duo(i)
          d.g.position.set(q.x,floor(q.x,q.z,d.g.position.y||undefined)+.04,q.z)
          if(r.down){if(!d.down){d.down=true;if(d.local)d.local.down=true;d.ride.rotation.z=1.35;for(const [k,m] of [d.a,d.b].entries()){outside.attach(m);m.rotation.set(0,q.a,0);goDown(m,m,{how:'blow',way:q.a+(k?1.9:-1.9),since:net.now(),seed:r.down+k*31})}}return}
          d.g.rotation.y=q.a
          const dt=G.elapsed-(d.drawn??G.elapsed);d.drawn=G.elapsed
          d.g.rotation.z=rider(d.a,d.g,d.ride,'Kick',0,dt,{off:.04,two:true});pillion(d.b,d.a,'Kick',[0,0])
        })
      }
    }
  }
}
// One picture for all five signs of a gang: its colour, its sign and its name.
function emblem(crew){
  const c=document.createElement('canvas'),o=book.get(crew)||{colour:0,sign:'kilu',name:''};c.width=384;c.height=256
  const x=c.getContext('2d');x.fillStyle='#fffbe8';x.fillRect(0,0,384,256);x.fillStyle=colourOf(o.colour);x.fillRect(0,0,384,18);x.fillRect(0,238,384,18)
  drawSign(x,o.sign,o.colour,192,98,66);x.fillStyle='#17202f';x.font='900 50px DM, Arial';x.textAlign='center';x.textBaseline='middle';x.fillText(o.name,192,204,360)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
}
