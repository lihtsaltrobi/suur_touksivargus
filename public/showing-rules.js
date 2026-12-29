// B2071: seeing a home before one buys it. Pure rules for the server (server/msg/showing.mjs), the page (showing.js) and the
// tests: when the broker waits at the door, how long a look round lasts, and what the broker says in each room. The lines are
// whole sentences without numbers or names, so that each can have a voice (voice-rules.js).
import {headingOf} from './facing.js'
import {plan} from './plugins/maakler/rules.js'
import {homes} from './luxury-rules.js' // B2074
import {floorAt,solidsAt} from './luxury-kit.js'

export const minute=60e3
// Agreed for: at once, or later, so that one has time to get there. The broker then waits at the door for half an hour.
export const waits=[{id:0,text:'Kohe',after:0},{id:10,text:'10 minuti pärast',after:10*minute},{id:30,text:'Poole tunni pärast',after:30*minute}]
export const patience=30*minute,stay=6*minute,warn=minute
export const book=(id,wait,now)=>{const w=waits.find(q=>q.id===wait);return w?{id,from:now+w.after,until:now+w.after+patience}:null}
export const stateOf=(b,now)=>!b?'':now<b.from?'early':now<=b.until?'now':'late'
export const minutes=ms=>Math.max(1,Math.ceil(ms/minute))
export const broker={name:'Maakler Mõnus',look:3,profile:{model:0,gear:4,hair:0,hairColor:4,skin:2,fit:[5,3,1,3,1,2]}}

export const hello=['Tere tulemast! Tulge aga sisse, jalad võite jalga jätta.','Tere! Jõudsite õigel ajal, teised huvilised alles otsivad parkimiskohta.','Tere, tere! Võtmed on mul juba peos, palun sisse.']
const rooms={
  tuba:['See on kogu kodu. Kõik on käeulatuses, isegi naaber.','Tapeet on ajalooline. Seda enam ei toodeta, ja põhjusega.'],
  elutuba:['Elutuba ja köök koos: keedate suppi ja vaatate samal ajal telekat.','Siia mahub terve suguvõsa, aga kutsuma ei pea.'],
  magamistuba:['Magamistuba on vaikne. Eelmine omanik magas kolm äratuskella maha.','Voodi jääb sisse. Hea madrats, ma proovisin.'],
  lastetuba:['Väiksem tuba: laps, külaline või tõuks, kõik mahuvad.','Selles toas saab ukse kinni panna. Seda hindate hiljem.'],
  terrass:['Terrass! Hommikukohv, õhtupäike ja kajakas, kes tahab teie saia.','Siit on näha pool linna. Teine pool näeb teid.'],
  köök:['Köök on nii pikk, et kokk ja külaline peavad kokku leppima.','Siin kokkab see, kes kaotab. Laud on igaks juhuks pikk.'],
  garaaž:['Garaaž on kodu sees. Autole võib õhtul head ööd öelda.','Siia sõidate otse sisse. Naaber näeb ainult tulesid.'],
  saun:['Oma saun. Pärast esimest leili te hinnast enam ei räägi.','Kerisekivid on uued, ämber on pärandus.']
}
const flaws={
  worn:'Ausalt öeldes vajab siin üht-teist värvi. Võib-olla kahte.',
  low:'Esimene korrus: mööduja näeb sisse, aga teie näete teda ka.',
  stairs:'Lifti ei ole. Jõusaali kuumaksu hoiate see-eest kokku.',
  top:'Viimane korrus: vihma on kuulda, naabreid pea kohal mitte.',
  small:'Ruumi on täpselt nii palju, et asju ei kogune.',
  grand:'Üks viga on: siit ei taha külalised ära minna. Ülemise korruse vaadake ise üle, mina ootan all.',
  fine:'Vigu ma otsisin, aga leidsin ainult ühe kriuksuva põrandalaua.'
}
export const flawOf=l=>l.house?'grand':plan(l).worn?'worn':l.m2<20?'small':l.floor===1?'low':l.floor>=3&&l.floors<=5?'stairs':l.floor===l.floors&&l.floors>1?'top':'fine'
export const last=['Nii, see on kogu ilu. Kui tahate, vormistame ostu kohe siinsamas.','Mõelge rahulikult. Aga järgmine huviline on kell kukil.']
export const waiting=['Siin ma olen! Lähme vaatame.','Tere! Ma juba vaatasin, kas uks ikka käib lahti.'],hurry='Aeg hakkab otsa saama, järgmine huviline on teel.',bye='Aitäh vaatamast! Mõelge järele ja andke teada.'
export const lines=()=>[...hello,...Object.values(rooms).flat(),...Object.values(flaws),...last,...waiting,hurry,bye]

const pick=(list,seed)=>list[Math.abs(seed)%list.length]
const seedOf=id=>{let h=7;for(const c of id)h=(h*31+c.charCodeAt(0))|0;return h}
// B2074: in a luxury home the broker shows the lower floor; its two halls of one kind are told about once.
export const zones=l=>plan(l).zones.filter(z=>rooms[z.kind]&&!z.f)
// The room of the home a point lies in: the small ones first, for the sauna stands inside the living room's rectangle.
export const zoneAt=(list,x,z)=>{let best=null;for(const q of list)if(Math.abs(x-q.x)<=q.w/2&&Math.abs(z-q.z)<=q.d/2&&(!best||q.w*q.d<best.w*best.d))best=q;return best}
// The tour: what the broker says next. said: the kinds of rooms told about; the caller keeps {said:Set, step, at}.
// A home of one room tells both of its lines. Returns a line, or '' when there is nothing to say now.
export function guide(l){
  const list=zones(l),kinds=new Set(list.map(z=>z.kind)).size,seed=seedOf(l.id),queue=[pick(hello,seed)],seen=new Set(),about=new Map();let done=false,pause=0
  return {
    get done(){return done},get left(){return [...new Set(list.filter(z=>!seen.has(z.kind)).map(z=>z.kind))]},
    tick(x,z,now){
      const here=zoneAt(list,x,z)
      if(here&&!seen.has(here.kind)){
        seen.add(here.kind);for(const s of list.length===1?rooms[here.kind]:[pick(rooms[here.kind],seed+here.kind.length)]){queue.push(s);about.set(s,here.kind)}
        if(seen.size===Math.ceil(kinds/2))queue.push(flaws[flawOf(l)])
        if(seen.size===kinds)queue.push(pick(last,seed))
      }
      if(now<pause)return ''
      // Nobody hears about a room they have left already.
      while(queue.length&&here&&about.has(queue[0])&&about.get(queue[0])!==here.kind)queue.shift()
      if(!queue.length){done=seen.size===kinds;return ''}
      const line=queue.shift();pause=now+1800+line.length*62;done=!queue.length&&seen.size===kinds
      return line
    }
  }
}
// The broker goes ahead: into the room the visitor steps into, to a free spot some steps before them, and stays there until
// they go on or come too close. Ways lead round the furniture on squares of 25 cm. boxes: {x,z,w,d} of the furniture.
const cell=.25
export function leader(l,boxes,x,z){
  const nx=Math.round(l.w/cell)+1,nz=Math.round(l.d/cell)+1,free=new Uint8Array(nx*nz),from=new Int32Array(nx*nz),queue=new Int32Array(nx*nz),p=plan(l),rooms=zones(l),H=l.house&&homes[l.house],firm=H?[...solidsAt(H,0),...H.pools.filter(q=>q.y<1),...H.stairs.filter(q=>!q.f)]:[]
  const X=i=>i*cell-l.w/2,Z=j=>j*cell-l.d/2,at={x,z,a:0,moving:false},way=[]
  const hit=(b,u,v,by)=>Math.abs(u-b.x)<b.w/2+by&&Math.abs(v-b.z)<b.d/2+by
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const u=X(i),v=Z(j);free[j*nx+i]=Math.abs(u)<l.w/2-.3&&Math.abs(v)<l.d/2-.3&&!p.walls.some(b=>hit(b,u,v,.2))&&!boxes.some(b=>hit(b,u,v,.13))&&(!H||Math.abs(floorAt(H,u,v,.1))<.1&&!firm.some(b=>hit(b,u,v,.2)))?1:0
  }
  const nearest=(u,v)=>{let best=-1,bd=1e9;for(let k=0;k<free.length;k++)if(free[k]){const d=(X(k%nx)-u)**2+(Z(k/nx|0)-v)**2;if(d<bd){bd=d;best=k}}return best}
  // Every square one can walk to from here, with the square before it: a wave over the floor.
  function wave(k0){
    from.fill(-1);let head=0,tail=0;queue[tail++]=k0;from[k0]=k0
    while(head<tail){
      const k=queue[head++],i=k%nx
      if(i>0&&free[k-1]&&from[k-1]<0){from[k-1]=k;queue[tail++]=k-1}
      if(i<nx-1&&free[k+1]&&from[k+1]<0){from[k+1]=k;queue[tail++]=k+1}
      if(k>=nx&&free[k-nx]&&from[k-nx]<0){from[k-nx]=k;queue[tail++]=k-nx}
      if(k+nx<free.length&&free[k+nx]&&from[k+nx]<0){from[k+nx]=k;queue[tail++]=k+nx}
    }
  }
  let room=null,wait=0
  // (px,pz) and which way the visitor looks.
  function go(px,pz,a,here){
    const k0=nearest(at.x,at.z);if(k0<0)return
    wave(k0);let best=-1,bs=-1e9
    for(let k=0;k<free.length;k++){
      if(from[k]<0)continue
      const u=X(k%nx),v=Z(k/nx|0),dx=u-px,dz=v-pz,d=Math.hypot(dx,dz);if(d<1.1||zoneAt(rooms,u,v)!==here&&here)continue
      // Ahead and to the right: the camera looks over that shoulder, straight ahead is behind the visitor's head.
      const b=a-.55,ahead=(-dx*Math.sin(b)-dz*Math.cos(b))/d,score=ahead*2.4-Math.abs(d-2.5)
      if(score>bs){bs=score;best=k}
    }
    if(best<0)return
    way.length=0;for(let k=best;k!==k0;k=from[k])way.push(k)
  }
  return {at,step(px,pz,a,dt){
    const here=zoneAt(rooms,px,pz),d=Math.hypot(px-at.x,pz-at.z);wait-=dt
    if(wait<=0&&(here!==room||!way.length&&(d<.95||d>4.4))){room=here;wait=1.2;go(px,pz,a,here)}
    let left=3.1*dt;at.moving=way.length>0
    while(left>0&&way.length){
      const k=way[way.length-1],tx=X(k%nx),tz=Z(k/nx|0),q=Math.hypot(tx-at.x,tz-at.z)
      if(q>1e-4)at.a=headingOf(tx-at.x,tz-at.z)
      if(q<=left){at.x=tx;at.z=tz;left-=q;way.pop()}else{at.x+=(tx-at.x)/q*left;at.z+=(tz-at.z)/q*left;left=0}
    }
    if(!way.length)at.a=headingOf(px-at.x,pz-at.z)
    return at
  }}
}
