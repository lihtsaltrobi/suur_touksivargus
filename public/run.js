import {board} from './boards.js'
import {T,group,box,cyl,sign,figure,dispose} from './art.js'
import {flag} from './cloth-flags.js' // B2386
import {owns} from './venues.js'
import {stand} from './bystanders.js'
import {SPRINT,BOOSTED} from './boost.js'
import {headingOf,headingTo} from './facing.js'
import * as R from './run-rules.js'
import {show} from './screen.js'

// B896, B1942: the city run on the page: signing up, what stands on the track (only for who runs: hurdles, drinks, arrows,
// the ghost), breath and falls. The server keeps the starts, the way and the time (server/city-run.mjs).
const post=2.4,first=R.course[0].ways[0][0],heading=headingTo(R.start,first)
const touch=()=>document.body.classList.contains('touch')
const pink=0xff5fa2,dark=0x202838

// The arch over the start and the finish, drawn by the tile it stands in.
export function arch(t){
  const {x,z}=R.start
  if(!owns(t.x,t.z,x,z))return
  const y=t.height(x,z),g=group(t.g,x,y,z,heading)
  t.keep.push([x,z,6])
  // The posts do not stop anyone: the start is crowded.
  for(const side of [-1,1]){box(g,pink,side*post,1.7,0,.4,3.6,.4);box(g,dark,side*post,.15,0,.7,.3,.7)}
  box(g,pink,0,3.75,0,post*2+.5,.9,.5)
  for(const back of [0,Math.PI])sign(g,'LINNAJOOKS',0,3.75,back?-.27:.27,4.6,.62,'#ff5fa2','#ffffff').rotation.y=back
  // A chequered line on the ground.
  for(let i=0;i<10;i++)for(let j=0;j<2;j++)box(g,(i+j)%2?0x1d2230:0xf6f7fb,-2.03+i*.45,.06,(j-.5)*.45,.45,.04,.45)
}

// A see-through runner with a name over the head. Its materials are its own copies, so nobody else pales with it.
function spectre(parent,name){
  const g=group(parent),actor=stand(figure(group(g),1,{model:0,hair:3,hairColor:9,skin:0,top:0xffffff,bottom:0xbfd0ff,bag:3,jewel:0}),true),mine=[]
  const pale=m=>{const c=m.clone();c.transparent=true;c.opacity=.38;c.depthWrite=false;c.color?.lerp(new T.Color(0x9fc4ff),.65);mine.push(c);return c}
  g.traverse(o=>{if(o.isMesh){o.material=Array.isArray(o.material)?o.material.map(pale):pale(o.material);o.castShadow=o.receiveShadow=false}})
  sign(g,name,0,2.3,0,Math.min(2.4,.085*name.length+.25),.24,'#38508a','#ffffff',true)
  let phase=0
  return {
    g,
    // Runs at v m/s; in the air the legs hold.
    move(x,y,z,a,v,dt,air){
      g.position.set(x,y,z);g.rotation.y=a
      const {legs,arms}=actor.userData.joints||{};phase+=air?0:dt*Math.min(11,v*1.35)
      const amp=v<.5?0:.8;legs?.forEach((l,i)=>{l.rotation.x=air?(i?-.9:.7):Math.sin(phase+i*Math.PI)*amp});arms?.forEach((l,i)=>{l.rotation.x=air?(i?.8:-.8):Math.sin(phase+(i+1)*Math.PI)*amp})
    },
    gone(){dispose(g);for(const m of mine)m.dispose()}
  }
}

// host: w, net, toast, ui, sound, release() frees the mouse, sprinting() and lying() say how the player goes.
export function running({w,net,toast,ui,sound,release,sprinting,lying=()=>false,trained=()=>false}){
  const {p}=w
  let mine=null,asked=0,card=null,bar=null,shown=0,conn=null
  const send=o=>{if(!net.online){toast('Levi pole');return false}net.send({cityrun:o});return true}
  const card_=()=>card||=Object.assign(show(document.createElement('div'),'card'),{id:'runCard',hidden:true})
  const bar_=()=>{
    if(!bar){bar=document.createElement('div');bar.id='wind';bar.hidden=true;bar.title='Hing: sprint kulutab, sörk ja jook annavad tagasi';bar.innerHTML='<span>Hing</span><i><b></b></i>';show(bar,'breath',{home:'state'})}
    return bar
  }

  // ---- What stands on the track, for this runner only.
  function build(){
    const g=group(w.outside),at=q=>w.ground(q),list=[]
    for(const h of R.hurdles){
      const o=group(g,h.x,at(h),h.z,headingOf(h.dx,h.dz)),top=group(o)
      for(const s of [-1,1]){box(o,dark,s*R.hurdle.half,.2,0,.09,.4,.5);box(top,0xf6f7fb,s*R.hurdle.half,.38,0,.08,.76,.08)}
      for(let i=0;i<8;i++)box(top,i%2?0xffffff:pink,-1.75+i*.5,R.hurdle.high-.09,0,.5,.18,.06)
      list.push(top)
    }
    const cups=R.drinks.map(d=>{
      const o=group(g,d.x,at(d),d.z);cyl(o,0x4fc3f7,0,.95,0,.2,.42,.15);cyl(o,0xffffff,0,1.17,0,.21,.04,.21);cyl(o,0x4fc3f7,0,.12,0,R.drink.reach*1.5,.04,R.drink.reach*1.5)
      return o
    })
    // Arrows on the ground every nine metres, both ways of a fork; a board where it splits.
    const seen=new Set()
    for(const way of [0,1]){
      const l=R.pathOf(way)
      for(let i=1,left=6;i<l.length;i++){
        const n=R.gap(l[i-1],l[i]);let d=left
        for(;d<n;d+=9){
          const q={x:l[i-1].x+(l[i].x-l[i-1].x)*d/n,z:l[i-1].z+(l[i].z-l[i-1].z)*d/n},key=Math.round(q.x/3)+','+Math.round(q.z/3)
          if(seen.has(key))continue
          seen.add(key);const o=group(g,q.x,at(q)+.13,q.z,headingTo(l[i-1],l[i]))
          for(const s of [-1,1]){const b=box(o,pink,s*.22,0,0,.16,.03,.72);b.rotation.y=s*.65}
        }
        left=d-n
      }
    }
    const boards=R.course.flatMap((c,i)=>!c.fork?[]:c.ways.map((way,k)=>{
      const from=R.spotsOf(i-1)[0],to=way[0],n=R.gap(from,to),q={x:from.x+(to.x-from.x)*Math.min(1,7/n),z:from.z+(to.z-from.z)*Math.min(1,7/n)}
      const o=group(g,q.x,at(q),q.z,headingTo(from,q));board(o,c.fork[k],0,2.3,0,3,.5,k?'#1f86c9':'#ff5fa2','#ffffff');return o
    }))
    // The gates ahead: two flags at each place.
    const flags=group(g);let flagged=-1
    return {g,list,cups,boards,
      gate(next){
        if(next===flagged||next>=R.gates)return
        flagged=next;while(flags.children.length)dispose(flags.children[0])
        for(const q of R.spotsOf(next)){
          const from=next?R.spotsOf(next-1)[0]:R.start,o=group(flags,q.x,at(q),q.z,headingTo(from,q))
          for(const s of [-1,1]){box(o,dark,s*2.4,1.4,0,.1,2.8,.1);flag({on:o,at:[s*2.4,2.74,0],size:[.8,.55],mast:.05,look:pink,high:2.8})}
          board(o,next+1===R.gates?'FINIŠ':next+1+' / '+R.gates,0,2.45,0,4.6,.5,'#ff5fa2','#ffffff',{post:'',wood:dark})
        }
      },
      gone(){dispose(g)}}
  }
  function clear(){
    if(!mine)return
    mine.track?.gone();mine.ghost?.fig.gone();mine=null;if(bar)bar.hidden=true
  }
  function ghost(g){
    const list=g?R.unpack(g.trace):R.pacerTrace(),name=g?(g.own?'Sinu rekord':g.name):R.pacer.name
    return {...R.ghostOf(list),name,ground:!g,fig:spectre(w.outside,name+' · '+R.timeText(g?g.time:list.at(-1)[0]))}
  }
  // ---- What the server says.
  function receive(m){
    if(m.say&&!mine&&!w.game)toast(m.say)
    if(m.error){asked=0;toast(m.error)}
    if('ghost' in m){
      clear();asked=0;shown=0;card_().hidden=true
      mine={heat:null,run:R.fresh(),breath:R.freshBreath(),was:null,drunk:0,beeps:3,on:false,done:false,gap:null,best:m.best??null,ghost:ghost(m.ghost),track:build()}
      mine.record=m.ghost;toast('Oled kirjas. Seisa kaare taga · sprint väsitab, tõketest hüppa üle')
    }
    if(m.heat&&mine&&(!mine.heat||mine.heat.id===m.heat.id))mine.heat=m.heat
    if(m.out&&mine){clear();toast(m.out)}
    if(m.done)finish(m.done)
  }
  function finish(d){
    const diff=(label,old)=>old==null?'':'<p class="'+(d.time<old?'good':'')+'"><span>'+label+'</span><b>'+R.gapText(d.time-old)+'</b></p>',el=card_()
    el.innerHTML='<h3>FINIŠ</h3><strong>'+R.timeText(d.time)+'</strong>'+(d.round?'<p><span>Tõkkest mööda ×'+d.round+'</span><b>+'+d.round*2+' s</b></p>':'')+
      (d.best==null?'<p class="good"><span>Sinu esimene aeg</span><b>kirjas</b></p>':diff('Sinu parim '+R.timeText(d.best),d.best))
    if(d.record){const q=document.createElement('p');q.className=d.time<d.record.time?'good':'';const a=document.createElement('span'),b=document.createElement('b');a.textContent='Rekord '+R.timeText(d.record.time)+' · '+d.record.name;b.textContent=R.gapText(d.time-d.record.time);q.append(a,b);el.append(q)}
    const foot=document.createElement('p');foot.innerHTML='<span></span><b></b>';foot.firstChild.textContent=d.of>1?'Selles stardis '+d.place+'. koht '+d.of+'-st':'Edetabelis';foot.lastChild.textContent=d.rank?d.rank+'. koht':'';el.append(foot)
    if(d.first){const q=document.createElement('p');q.className='top';q.textContent='Uus rajarekord! Nüüd jooksevad kõik sinu vastu.';el.append(q)}
    el.hidden=false;shown=performance.now()+14000;sound.ping();setTimeout(()=>sound.ping(),180)
    clear()
  }
  net.onCityRun=receive
  function quit(text){if(!mine&&!asked)return;clear();asked=0;send({leave:true});if(text)toast(text)}

  return {
    get mine(){return mine},get card(){return card&&!card.hidden?card.textContent:''},
    get pin(){return mine&&(mine.on?R.spotsOf(mine.run.next)[0]:R.start)},
    prompt(){
      if(w.game||mine||performance.now()<asked||R.gap(p,R.start)>4.5)return false
      w.prompt('E','Linnajooks',()=>{
        release()
        ui.choose('Linnajooks',R.lengths[0]+'–'+R.lengths[1]+' m mööda Hirvepargi teid, jalgsi. Start on '+R.waits.first/1000+' s pärast liitumist; kui keegi tuleb juurde, ootate veidi kauem koos.\n\n'+
          '· Sprint'+(touch()?'':' (Shift)')+' võtab hinge: vahepeal sörgi.\n· Hüppa tõketest üle'+(touch()?'':' (Space)')+': puhas hüpe annab hoogu. Mööda minek maksab 2 s.\n· Hargnemisel vali: lühem ja tõketega või pikem ja joogiga.\n· Vari jookseb rekordit.',
          [['Liitu',()=>{if(send({join:true}))asked=performance.now()+3000}]],{here:true})
      })
      return true
    },
    receive,
    cancel(){if(mine)quit(mine.on?'Katkestasid linnajooksu':'Loobusid linnajooksust')},
    // How fast the legs go now. A drink from the shop, Välkjooks or the school's sprint gives nothing here: the same for all.
    pace(now){
      if(!mine)return 1
      const sprint=sprinting(),even=mine.on&&sprint?(performance.now()<w.boostUntil?SPRINT/BOOSTED:1)/(trained()?1.1:1):1
      return mine.on?even*R.paceOf(mine.breath,sprint,now):1
    },
    get fair(){return !!mine?.on},
    update(dt){
      if(shown&&performance.now()>shown){shown=0;card.hidden=true}
      if(conn!==net.id){if(mine&&conn!==null){clear();toast('Ühendus katkes · linnajooks jäi pooleli')}conn=net.id}
      if(!mine)return
      if(w.game)return quit('Linnajooks jäi pooleli')
      const now=net.now(),h=mine.heat
      if(!h)return
      const t=now-h.at,here={x:p.x,y:p.y,z:p.z},{ghost:g,track,run,breath}=mine
      const u=g.at(Math.max(0,t)),floor=w.ground(u),y=g.ground?floor+u.y:Math.max(floor,u.y-.09),v=t>0&&t<g.time?Math.hypot(u.dx,u.dz)/.15:0
      g.face=v>.5?headingOf(u.dx,u.dz):g.face??heading
      // Before the signal the ghost waits beside the line.
      const wait=t<0?1.5:0;g.fig.move(u.x+Math.cos(heading)*wait,y,u.z-Math.sin(heading)*wait,g.face,v,dt,y-floor>.3)
      g.fig.g.visible=t<g.time+4000
      track.gate(run.next)
      if(t<0){
        const left=Math.ceil(-t/1000)
        if(left<=mine.beeps&&left>0){mine.beeps=left-1;sound.blip()}
        mine.was=here;return
      }
      if(!mine.signal){mine.signal=true;sound.ping();toast(R.behind(here)?'Start!':'Start! Tule kõigepealt kaare taha')}
      if(!mine.on){if(!R.behind(here)){mine.was=here;return}mine.on=true}
      const moving=!!p.moving&&!lying(),was=mine.was||here;mine.was=here
      R.breathe(breath,dt,{sprint:sprinting(),moving})
      const step=R.gap(was,here)<20?R.advance(run,was,here):{}
      if(step.hurdle){
        const {i,round}=step.hurdle,clean=p.y-w.ground(p)>R.hurdle.clear
        if(round)toast('Tõkkest mööda · +2 s')
        else if(clean){breath.wind=Math.min(R.wind.full,breath.wind+R.wind.clean);breath.tail=now+R.tail.time;mine.clean=(mine.clean||0)+1;sound.blip()}
        else{track.list[i].rotation.x=-1.45;track.list[i].position.y=.08;mine.falls=(mine.falls||0)+1;mine.trip=true;sound.thud(3)}
      }
      R.drinks.forEach((d,i)=>{
        if(mine.drunk>>i&1||R.gap(d,here)>R.drink.reach)return
        mine.drunk|=1<<i;track.cups[i].visible=false;breath.wind=Math.min(R.wind.full,breath.wind+R.drink.wind);if(breath.wind>=R.wind.again)breath.out=false;sound.blip();toast('Lonks vett · hing tagasi')
      })
      if(step.gate){
        sound.blip()
        if(run.next===R.gates){mine.over=now;return}
      }
      if(mine.over&&now-mine.over>4000)return quit('Server ei näinud kõiki väravaid · aeg ei lähe kirja')
      if(!mine.over){const d=t-g.when(R.progress(run,here));mine.gap=mine.gap==null?d:mine.gap+(d-mine.gap)*Math.min(1,dt*3)}
    },
    // A knocked hurdle: the caller lays the player down (city-run.js).
    get tripped(){if(!mine?.trip)return false;mine.trip=false;return true},
    // The bar under the health and the line at the top.
    draw(){
      const on=!!mine?.on&&!w.game,b=on||bar?bar_():null
      if(!b)return
      if(b.hidden===on)b.hidden=!on
      if(on){b.lastChild.firstChild.style.width=Math.round(mine.breath.wind)+'%';b.classList.toggle('weary',mine.breath.out||mine.breath.wind<25);b.classList.toggle('tail',net.now()<mine.breath.tail)}
    },
    status(){
      if(!mine?.heat)return ''
      const t=net.now()-mine.heat.at,on=mine.heat.runners.filter(q=>!q.out)
      if(t<0)return 'Oota kaare taga starti · '+Math.ceil(-t/1000)+' s · '+(on.length>1?on.length+' jooksjat':'vastas '+mine.ghost.name)
      const place=on.length>1?' · '+(R.ranking(on).findIndex(q=>q.id===net.id)+1)+'. koht '+on.length+'-st':''
      return (mine.breath.out?'⚠ Sörgi, hing on otsas':'Jookse järgmisse väravasse')+' · '+mine.run.next+'/'+R.gates+' · '+R.timeText(t).slice(0,-2)+(place||(mine.gap==null?'':' · '+mine.ghost.name+' '+R.gapText(mine.gap)))
    }
  }
}
