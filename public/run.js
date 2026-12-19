import {group,box,cyl,sign} from './art.js'
import {owns} from './venues.js'
import {start,course,length,reach,gather,modes,nextStart,classOf,timeText,valid,record,ranking,table} from './run-rules.js'

// B896: the city run. The rules are in run-rules.js.
const post=2.4,heading=Math.atan2(start.x-course[0].x,start.z-course[0].z)

// The arch over the start and the finish, drawn by the tile it stands in.
export function arch(t){
  const {x,z}=start
  if(!owns(t.x,t.z,x,z))return
  const y=t.height(x,z),g=group(t.g,x,y,z,heading)
  t.keep.push([x,z,6])
  // The posts do not stop anyone: the start is crowded and the pavement narrow.
  for(const side of [-1,1]){
    box(g,0xff5fa2,side*post,1.7,0,.4,3.6,.4);box(g,0x202838,side*post,.15,0,.7,.3,.7)
  }
  box(g,0xff5fa2,0,3.75,0,post*2+.5,.9,.5)
  for(const back of [0,Math.PI])sign(g,'LINNAJOOKS',0,3.75,back?-.27:.27,4.6,.62,'#ff5fa2','#ffffff').rotation.y=back
  // A chequered line on the ground.
  for(let i=0;i<10;i++)for(let j=0;j<2;j++)box(g,(i+j)%2?0x1d2230:0xf6f7fb,-2.03+i*.45,.06,(j-.5)*.45,.45,.04,.45)
}

// host: w, net, toast, ui, sound, release() frees the mouse, vehicle() says what moves the player, score() puts a
// finish on the shared board (B966; given here, as city.js imports this file before the game's modules).
export function running({w,net,toast,ui,sound,release,vehicle,score=()=>{}}){
  const {p}=w,races=new Map()
  let mine=null,last=0,shown=0,beeps=0,best={}
  try{best=JSON.parse(localStorage.linnajooks||'{}')||{}}catch{}
  const race=at=>{if(!races.has(at)){races.set(at,new Map());for(const k of races.keys())if(races.size>4&&k!==mine?.at)races.delete(k)}return races.get(at)}
  const tell=(gates,time=0)=>{
    const e=[mine.at,gates,mine.mode,time]
    record(race(mine.at),net.id,w.name(net.id),e);net.emit({run:e})
  }
  // The next gate: two flags, a ring on the ground and its number.
  const gate=group(w.outside);gate.visible=false
  cyl(gate,0xff5fa2,0,.14,0,reach*1.6,.06,reach*1.6);cyl(gate,0xffffff,0,.16,0,reach*1.4,.06,reach*1.4)
  for(const side of [-1,1]){box(gate,0x202838,side*2.6,1.5,0,.12,3,.12);box(gate,0xff5fa2,side*2.1,2.6,0,.9,.6,.06)}
  const labels=course.map((_,i)=>{const s=sign(gate,i+1===course.length?'FINIŠ':i+1+' / '+course.length,0,3.9,0,2.4,.7,'#ff5fa2','#ffffff',true);s.visible=false;return s})
  function quit(text){if(mine.at)tell(-2);mine=null;toast(text)}
  function finish(now){
    const time=now-mine.at,{mode,at}=mine
    tell(course.length,time)
    const place=ranking(race(at),mode).findIndex(q=>q.id===net.id)+1,record=!(best[mode]<=time)
    if(record){best[mode]=time;try{localStorage.linnajooks=JSON.stringify(best)}catch{}}
    score('run-'+mode,time) // B966: the shared board
    toast('Finiš! '+modes[mode]+' '+timeText(time)+' · '+place+'. koht'+(record?' · sinu uus rekord':''))
    sound.ping();last=at;shown=now+25e3;mine=null
  }
  const results=at=>Object.keys(modes).map(m=>[modes[m],table(race(at),m)]).filter(([,t])=>t).map(([n,t])=>n+': '+t)
  return {
    races,
    get mine(){return mine},
    get pin(){return mine&&(mine.running?course[mine.next]:start)},
    prompt(){
      if(w.game||mine?.running||Math.hypot(p.x-start.x,p.z-start.z)>4)return false
      w.prompt('E','Linnajooks',()=>{
        release()
        const at=nextStart(net.now()),lines=last?results(last):[]
        ui.choose('Linnajooks','Rada on '+length+' m: Toompuiesteed pidi lõunasse ja teist teeserva tagasi. Jookse või sõida tõuksiga, tulemused on eraldi. Start on iga täisminut.'+
          (lines.length?'\n\nViimane võistlus\n'+lines.join('\n'):'')+
          (best.run||best.scooter?'\n\nSinu rekord: '+Object.keys(modes).filter(m=>best[m]).map(m=>modes[m]+' '+timeText(best[m])).join(' · '):''),
          [mine?['Loobu',()=>mine&&!mine.running&&quit('Loobusid linnajooksust')]:['Liitu · järgmine start '+Math.ceil((at-net.now())/1000)+' s pärast',()=>{
            mine={at:nextStart(net.now()),mode:'run',next:0,running:false};beeps=3;shown=0
            tell(-1);toast('Oled kirjas. Ole stardi hetkel kaare juures, jalgsi või tõuksiga')
          }]])
      })
      return true
    },
    receive(e,by){
      const now=net.now()
      if(!valid(e,now))return
      const r=race(e[0]),fresh=!r.size
      record(r,by,w.name(by),e)
      if(e[1]===-1&&fresh&&!mine&&!w.game)toast(w.name(by)+' ootab linnajooksule · start '+Math.max(0,Math.ceil((e[0]-now)/1000))+' s pärast Toompuiesteel')
      if(e[3]&&mine?.at===e[0])toast(w.name(by)+' lõpetas · '+modes[e[2]]+' '+timeText(e[3]))
    },
    cancel(){if(mine)quit(mine.running?'Katkestasid linnajooksu':'Loobusid linnajooksust')},
    update(){
      gate.visible=!!mine?.running&&!w.game
      if(!mine)return
      const now=net.now(),v=vehicle()
      if(w.game)return quit('Linnajooks jäi pooleli')
      if(!mine.running){
        const left=Math.ceil((mine.at-now)/1000)
        if(left<=beeps&&left>0){beeps=left-1;sound.blip()}
        if(now<mine.at)return
        if(Math.hypot(p.x-start.x,p.z-start.z)>gather)return quit('Start läks ilma sinuta, olid kaarest liiga kaugel')
        if(v&&v!=='Bolt')return quit('Linnajooksul saab joosta või tõuksiga sõita')
        mine.running=true;mine.mode=classOf('run',v);tell(0);sound.ping();toast('Start!')
      }
      const mode=classOf(mine.mode,v)
      if(!mode)return quit('Linnajooks katkes: lubatud on ainult jooksmine ja tõuks')
      if(mode!==mine.mode){
        // The old class no longer counts, also for what the others see.
        mine.mode=mode;tell(mine.next);toast('Võistled nüüd tõuksiklassis')
      }
      const q=course[mine.next]
      if(Math.hypot(p.x-q.x,p.z-q.z)<=reach){
        mine.next++
        if(mine.next===course.length)return finish(now)
        tell(mine.next);sound.blip()
      }
      const g=course[mine.next],from=mine.next?course[mine.next-1]:start
      gate.position.set(g.x,w.ground(g),g.z);gate.rotation.y=Math.atan2(from.x-g.x,from.z-g.z)
      labels.forEach((s,i)=>{s.visible=i===mine.next})
    },
    // The line on the screen.
    status(){
      const now=net.now()
      if(!mine)return now<shown&&!w.game?'Linnajooks · '+results(last).join(' · '):''
      const r=race(mine.at)
      if(!mine.running)return 'Linnajooks · start '+Math.max(0,Math.ceil((mine.at-now)/1000))+' s pärast · kirjas '+[...r.values()].filter(q=>q.gates!==-2).length+' · X loobu'
      const rank=ranking(r,mine.mode)
      return 'Linnajooks · '+modes[mine.mode]+' · '+mine.next+'/'+course.length+' · '+timeText(now-mine.at).slice(0,-2)+' · '+(rank.findIndex(q=>q.id===net.id)+1)+'. koht '+rank.length+'-st'
    },
  }
}
