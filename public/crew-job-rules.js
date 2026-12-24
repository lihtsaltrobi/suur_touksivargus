// B1740: the crew's own job "Kast tagasi": rivals took the crew's crate, somebody brings it back to the hideout. Pure rules
// shared by the server (server/crew-job.mjs), the page (crew-job.js) and the tests. One to four of the crew: the ones who
// stand at the hideout when it starts set how many guards wait.
// The definition the server's engine runs is job, at the end (crew-job-common.js says what it has).
import {headingOf} from './facing.js'
import {common,rivals,clampPlayers,pickNear} from './crew-job-common.js'
export {rivals}
export const J={...common,
  len:12*60e3,             // the whole job
  hp:60,extra:1,           // each guard; one more of them than there are players
  far:700,farthest:4500,   // metres from the hideout to the crate
  lift:3,                  // metres to the crate
  // What a hit does by its kind, judged on the server (as mob-rules.js): gap ms for one player, range in metres.
  kinds:{blow:{dmg:20,gap:350,range:3.5},shot:{dmg:20,gap:150,range:70},car:{dmg:60,gap:1500,range:9},blast:{dmg:60,gap:900,range:12}},
  fire:{gap:2600,range:16,dmg:5,max:2}
}
export const names=['Kapsas','Kaalikas','Peet','Redis','Porgand']
// Open ground in front of real houses (level, reached on foot), a district each.
export const spots=[
  {x:-3997.6,z:-2571.6,d:'pohja',name:'Kopli liinid'},
  {x:5631.5,z:2004.7,d:'lasnamae',name:'Suur-Sõjamäe laod'},
  {x:-3712.7,z:3092,d:'mustamae',name:'Laki tänava hoov'},
  {x:-2127.8,z:1556.7,d:'kristiine',name:'Mureli tänava hoov'},
  {x:1611,z:1214.5,d:'kesklinn',name:'Staadioni tänava hoov'},
  {x:-972.4,z:8264,d:'nomme',name:'Männiku laoplats'},
  {x:4964.8,z:-3013.3,d:'pirita',name:'Topi tänava hoov'},
  {x:-3831.6,z:6911.9,d:'nomme',name:'Kivimäe tagahoov'},
  {x:-3654,z:-2194.8,d:'pohja',name:'Kopli tagahoov'},
  {x:-3994.6,z:-2092.4,d:'pohja',name:'Kopli ranna hoov'},
  {x:4869.5,z:2444.3,d:'lasnamae',name:'Väike-Sõjamäe hoov'},
  // B913
  {x:-5104,z:2698,d:'haabersti',name:'Õismäe tee hoov'},
  {x:-5793,z:3402,d:'haabersti',name:'Järveotsa tee hoov'},
  {x:5512,z:-3803,d:'pirita',name:'Supluse puiestee hoov'},
  {x:5896,z:-1792,d:'pirita',name:'Pähkli tänava hoov'},
  {x:5560,z:-2688,d:'pirita',name:'Rummu tee hoov'},
  {x:6648,z:2104,d:'lasnamae',name:'Nuia tänava hoov'},
  {x:4832,z:1888,d:'lasnamae',name:'Kesk-Sõjamäe hoov'},
  {x:5236,z:2900,d:'lasnamae',name:'Kanali põigu hoov'}
]
// Which spot this time: one within reach, by r in [0,1), not the last one when there is another.
export const pickSpot=(home,r,last=-1)=>pickNear(spots,home,r,last,J)
export const guards=players=>clampPlayers(players)+J.extra
export const begin=(id,players,spot,now)=>({id,spot,start:now,end:now+J.len,players,hp:Array(guards(players)).fill(J.hp),by:0,
  crate:{x:spots[spot].x,z:spots[spot].z},last:{},who:[],fires:now+J.fire.gap,result:'',over:0})
export const standing=s=>s.hp.filter(h=>h>0).length
export const phase=s=>s.result?'over':standing(s)?'guards':s.by?'carry':'crate'
// Where guard i is: they pace round the place where the crate was.
export function at(s,i,now){
  const o=spots[s.spot],n=s.hp.length,t=Math.max(0,now-s.start)/1000,u=i*2*Math.PI/n+.6*Math.sin(t*.22+i*1.3),r=3.4+.8*Math.sin(t*.35+i)
  const du=.132*Math.cos(t*.22+i*1.3),dr=.28*Math.cos(t*.35+i)
  return {x:o.x+Math.cos(u)*r,z:o.z+Math.sin(u)*r,a:headingOf(dr*Math.cos(u)-r*du*Math.sin(u),dr*Math.sin(u)+r*du*Math.cos(u))}
}
// A hit judged here: the damage is by the kind, never the page's word. The damage, or why not.
export function hit(s,q,i,kind,now){
  if(!s||s.result)return 'over'
  const k=Object.hasOwn(J.kinds,kind)?J.kinds[kind]:null
  if(!k||!Number.isInteger(i)||!(s.hp[i]>0))return 'none'
  if(q.room!=='city'||q.chill||q.dead>0)return 'calm'
  const o=at(s,i,now)
  if(Math.hypot(q.x-o.x,q.z-o.z)>k.range+(kind==='shot'?15:4))return 'far'
  const tag=kind+'#'+q.id
  if(now-(s.last[tag]??-Infinity)<k.gap*.85)return 'soon'
  s.last[tag]=now
  const d=Math.min(s.hp[i],k.dmg)
  s.hp[i]-=d
  return d
}
// Whom they shoot at: the nearest of the crew for each guard, one shot a player; nobody calm, protected or down.
export function targets(s,players,now){
  if(!s||s.result)return []
  const out=[],taken=new Set()
  s.hp.forEach((h,i)=>{
    if(!(h>0)||out.length>=J.fire.max)return
    const o=at(s,i,now),far=q=>Math.hypot(q.x-o.x,q.z-o.z)
    const q=players.filter(q=>q.room==='city'&&!q.chill&&!(q.safe>now)&&!q.away&&!(q.dead>0)&&!taken.has(q.id)&&far(q)<J.fire.range).sort((a,b)=>far(a)-far(b))[0]
    if(q){taken.add(q.id);out.push({to:q.id,i,dmg:J.fire.dmg})}
  })
  return out
}
// May q lift the crate? In peaceful mode too: nobody shoots at them, but somebody has to get the guards down.
export function mayLift(s,q){
  if(phase(s)!=='crate')return 'none'
  if(q.room!=='city'||q.dead>0||q.ride||q.seat||q.bus||q.heli||q.boat||q.swimming||q.carry)return 'foot'
  return Math.hypot(q.x-s.crate.x,q.z-s.crate.z)<=J.lift+J.slack?'ok':'far'
}
// The carrier loses it when down, gone, in the air or in another place's room (not the hideout's own).
export const holds=(q,room)=>!!q&&!(q.dead>0)&&!q.heli&&!q.glide&&(q.room==='city'||q.room===room)
export const job={
  id:'kast',name:'Kast tagasi',line:'löö valvurid pikali',len:J.len,
  pick:(home,r,last)=>pickSpot(home,r,last),
  begin:({players,spot,now})=>({hp:Array(guards(players)).fill(J.hp),by:0,crate:{x:spots[spot].x,z:spots[spot].z},last:{},fires:now+J.fire.gap}),
  act(s,q,o,now){
    if(o.hit){const d=hit(s,q,o.hit.i,o.hit.k,now);return typeof d==='number'?'ok':d}
    if(o.do==='lift'){const why=mayLift(s,q);if(why==='ok')s.by=q.id;return why}
    if(o.do==='drop')return job.left(s,q)?'ok':'none'
    return 'none'
  },
  tick(s,mine,now,{home,room,took}){
    if(s.by){
      const q=mine.find(q=>q.id===s.by)
      if(!holds(q,room)){s.by=0;return [{dropped:true}]}
      if(q.room==='city')s.crate={x:q.x,z:q.z}
      if(q.room===room||Math.hypot(q.x-home.x,q.z-home.z)<=J.home){
        took(q)
        for(const m of mine)if(m.room===q.room&&Math.hypot(m.x-q.x,m.z-q.z)<=J.help)took(m)
        s.by=0;return [{share:1}]
      }
    }else if(phase(s)==='guards'&&now>=s.fires){s.fires=now+J.fire.gap;return targets(s,mine,now).map(shot=>({shot}))}
    return []
  },
  late:()=>0,
  left(s,q){if(s.by!==q.id)return false;s.by=0;s.crate={x:q.x,z:q.z};return true},
  view:s=>({hp:[...s.hp],by:s.by,crate:{...s.crate}}),
  places:s=>[standing(s)?spots[s.spot]:s.crate],
  district:s=>spots[s.spot].d
}
export const words={
  start:n=>rivals+' viis teie kasti minema. '+n+' valvurit ootab, koht on kaardil.',guards:'Lööge valvurid pikali',crate:'Võta kast',lift:'Tõsta kast üles',
  carry:'Vii kast peidikusse',drop:'Kast kukkus maha',mine:'Kast on sinu käes. Vii see peidikusse.',other:name=>name+' kannab kasti. Hoia teda.',
  won:'Kast on kodus!',late:'Aeg sai otsa, kast jäi neile',gone:'Kedagi ei jäänud, kast jäi neile',
  foot:'Kasti saab tõsta jalgsi',far:'Mine kasti juurde',calm:'Rahulikus režiimis ei saa valvureid lüüa. Vajuta P.'
}
