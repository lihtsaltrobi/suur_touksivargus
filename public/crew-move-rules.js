// B913: the gang's job "Kolimine": the rivals went to the sauna and left their furniture in the yard. It goes on the roof of
// any car (four things), or one at a time in the arms, and home to the hideout. A hard brake, a sharp bend or a knock and the
// topmost thing falls on the road, where any member may pick it up. Paid by what arrives; nobody is hurt, so a peaceful
// player does all of it. Pure rules shared by the server, the page (crew-job-art.js) and the tests.
import {common,rivals,clampPlayers,gap,pickNear} from './crew-job-common.js'
import {spots} from './crew-job-rules.js'
import {vehicles} from './motion.js'
export const M={...common,len:12*60e3,far:700,farthest:4500,
  car:4,one:1,             // things on a car; in the arms or on anything lighter
  reach:13,lift:3,         // metres to a thing from a car, on foot
  still:1.5,               // m/s: a car stands
  jerk:6.5,bend:6,         // m/s² of braking (or pulling off) and of a bend, over half a second, that a thing on the roof bears
  sore:1500,knock:.1       // ms between two falls; dents (pos.wear) that throw two off
}
export const goods=[
  {k:'sofa',name:'Diivan'},{k:'wardrobe',name:'Riidekapp'},{k:'fridge',name:'Külmik'},{k:'tv',name:'Telekas'},{k:'armchair',name:'Tugitool'},
  {k:'bigplant',name:'Palm'},{k:'table',name:'Laud'},{k:'stove',name:'Pliit'},{k:'lamp',name:'Lamp'},{k:'chair',name:'Tool'}
]
export const amount=players=>2+2*clampPlayers(players)
export const isCar=ride=>typeof ride==='string'&&Object.hasOwn(vehicles,ride)&&!!vehicles[ride].mass
export const room=q=>isCar(q.ride)?M.car:M.one
export const onOf=(s,id)=>s.items.filter(t=>t.on===id)
export const left=s=>s.items.filter(t=>!t.home).length
const down=(t,q,i=0)=>{t.on=0;t.x=q.x+Math.cos(i*2.4)*(1+i*.3);t.z=q.z+Math.sin(i*2.4)*(1+i*.3)}
// The thing q may take now: its number, or why not.
export function mayLoad(s,q,i,speed=q.speed||0){
  const t=Number.isInteger(i)?s.items[i]:null
  if(!t||t.home||t.on)return 'none'
  if(q.room!=='city'||q.dead>0||q.seat||q.bus||q.heli||q.boat||q.swimming||q.carry)return 'foot'
  if(Math.abs(speed)>M.still+1)return 'still'
  if(onOf(s,q.id).length>=room(q))return 'full'
  return gap(q,t)<=(isCar(q.ride)?M.reach:M.lift)+M.slack?'ok':'far'
}
// What a carrier's drive did to the load since the last look: how many fall. was, now: {t,x,z,speed,ride,wear,dir}.
export function shaken(was,o){
  const dt=(o.t-was.t)/1000
  if(!(dt>.05)||dt>2||was.ride!==o.ride)return 0
  if(o.wear-was.wear>=M.knock)return 2
  if(Math.abs(o.speed-was.speed)/dt>M.jerk)return 1
  if(was.dir===null||o.dir===null)return 0
  let turn=Math.abs(o.dir-was.dir)%(2*Math.PI);if(turn>Math.PI)turn=2*Math.PI-turn
  return turn<2.6&&o.speed*turn/dt>M.bend?1:0
}
// The speed is the page's word, but never far less than what its places say. Only a third of that: after a stall of the
// line the places come in a burst, and that is not a jerk.
export function look(q,was,now){
  const d=was?gap(q,was):0,dt=was?Math.max(.05,(now-was.t)/1000):1
  return {t:now,x:q.x,z:q.z,ride:q.ride,wear:q.wear||0,speed:Math.max(Math.abs(q.speed||0),d<60?.35*d/dt:0),dir:was&&d>1.2&&d<60?Math.atan2(q.x-was.x,q.z-was.z):null}
}
export const job={
  id:'kolimine',name:'Kolimine',line:'vii kapsaste mööbel ära',len:M.len,
  pick:(home,r,last)=>pickNear(spots,home,r,last,M),
  begin:({players,spot})=>({items:goods.slice(0,amount(players)).map((g,i,l)=>{const a=i*2*Math.PI/l.length,r=2.2+.5*(i%2);return {x:spots[spot].x+Math.cos(a)*r,z:spots[spot].z+Math.sin(a)*r,on:0,home:false}}),looks:{},sore:{}}),
  act(s,q,o,now){
    if(o.do==='load'){const why=mayLoad(s,q,o.i);if(why==='ok')s.items[o.i].on=q.id;return why}
    if(o.do==='drop'){const l=onOf(s,q.id);if(!l.length)return 'none';down(l.at(-1),q);return 'ok'}
    if(o.do==='finish')return s.items.some(t=>t.home)&&!s.items.some(t=>t.on)?(s.stop=true,'ok'):'none'
    return 'none'
  },
  tick(s,mine,now,{home,room:inside,took}){
    const out=[]
    for(const id of new Set(s.items.map(t=>t.on).filter(Boolean))){
      const q=mine.find(q=>q.id===id),load=onOf(s,id)
      // Gone, down, in the water, in another place's room: all of it lies where it was last.
      if(!q||q.dead>0||q.swimming||q.heli||q.glide||q.room!=='city'&&q.room!==inside){load.forEach((t,i)=>down(t,t,i));delete s.looks[id];out.push({dropped:id});continue}
      const now_=q.room==='city'
      if(!now_||gap(q,home)<=M.home){for(const t of load){t.home=true;t.on=0;t.x=home.x;t.z=home.z}took(q);out.push({changed:true});continue}
      for(const t of load){t.x=q.x;t.z=q.z}
      const was=s.looks[id],o=s.looks[id]=look(q,was,now);let fall=Math.max(0,load.length-room(q))
      if(q.ride&&was&&now-(s.sore[id]||0)>M.sore)fall=Math.max(fall,shaken(was,o))
      if(!q.ride&&q.fall&&q.fall!==s.sore['f'+id]){s.sore['f'+id]=q.fall;fall=load.length}
      if(fall){s.sore[id]=now;load.slice(-fall).forEach((t,i)=>down(t,was||q,i));out.push({dropped:id})}
    }
    if(s.stop||!left(s))out.push({share:job.late(s)})
    return out
  },
  late:s=>s.items.filter(t=>t.home).length/s.items.length,
  left(s,q){const l=onOf(s,q.id);l.forEach((t,i)=>down(t,q,i));return l.length>0},
  view:s=>({items:s.items.map(t=>[Math.round(t.x*10)/10,Math.round(t.z*10)/10,t.on,t.home?1:0])}),
  places:s=>s.items.filter(t=>!t.home),
  district:s=>spots[s.spot].d
}
export const words={
  start:n=>rivals+' on saunas ja nende mööbel seisab õues. '+n+' asja. Pane auto katusele ja vii peidikusse, enne kui leil otsa saab.',
  load:(i,car)=>'Tõsta '+goods[i].name.toLowerCase()+(car?' katusele':' sülle'),
  fell:i=>goods[i].name+' kukkus maha! Sõida sujuvamalt ja korja üles',other:(name,i)=>name+' pillas: '+goods[i].name.toLowerCase(),
  home:(n,all)=>'Kohal '+n+'/'+all,bar:(here,on,all)=>(on?'Vii mööbel kohale, sõida sujuvalt · peal '+on:'Tõsta mööbel auto katusele')+' · kohal '+here+'/'+all,
  won:'Kõik mööbel on peidikus. Kapsad istuvad täna põrandal.',part:(n,all)=>'Kolimine läbi. Kohale jõudis '+n+' asja '+all+'-st.',late:'Leil sai otsa ja kapsad tulid koju. Midagi ei jõudnud kohale.',gone:'Kedagi ei jäänud, mööbel jäi neile',
  full_:'Koorem on peal',out:'Astu välja · koorem jääb siia maha',foot:'Nii ei saa mööblit tõsta',still:'Pea auto enne kinni',full:'Rohkem ei mahu',far:'Mine lähemale',finish:'Lõpeta kolimine'
}
