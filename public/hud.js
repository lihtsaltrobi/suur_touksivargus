import {weapons,grenade,drone} from './weapons.js'
import {exam,invitation} from './exam.js' // B1946
import {glyph,pad} from './rumble.js'
import {forPad,layerMark} from './pad-rules.js'
import {layerNow} from './pad-extras.js'
import {forStreet} from './pad-street-rules.js'
import {hairFields,mirror} from './hair.js'
import {windowFrame,formLines} from './window-ui.js'
import {swatches,hex} from './join-tabs-rules.js'
import {dyes} from './appearance.js'
import {outfitFields,saveOutfit} from './outfit.js'
import {keepLook} from './season-wear.js'
import {paintTag} from './graffiti.js'
import {shown} from './key-scheme-rules.js'
import {toggleSettings} from './settings-window.js'
import {releaseMouse} from './pointer.js'
import {salon} from './office-rules.js'
import {boostLeft} from './boost.js'
import {colors} from './art.js'
import {clockText} from './clock.js'
import {distanceText} from './distance-rules.js'
import {pursuit} from './chase.js'
import {bind,toggle} from './sound.js'
import * as music from './music.js'
import {mapView} from './map-view.js'
import {purse} from './purse.js'
import {speak} from './voice-rules.js'
import {body,bodyOf,bodyDefaults} from './appearance.js'
import {notices,repeats,pages,goals,hints,urgent,chip,forTouch,human,bare,secondsFor,OPEN} from './hud-rules.js'
import {room,over} from './screen.js'
import './screen-state.js'
import {roomKeys} from './touch-rules.js'
import {G,w as world} from './game.js'
import {signFor,picture} from './area-signs.js' // B2225
import {ask as askThere,asking,shut as shutQuestion,key as answerKey,whoIs,placed} from './question.js' // B1967
import {label as charge} from './battery-rules.js'
const $=id=>document.getElementById(id),hinted=hints()
function label(id,value){
  const el=$(id),text=String(value)
  if(el.textContent!==text)el.textContent=text
}
// The window of whatever has no window of its own: a question with answers, a till, a list (window.css, #panel).
const tint=(name,i)=>name==='look'?color(colors[i]):name==='hairColor'?hex(dyes[i][1]):swatches(name)[i]==null?'':hex(swatches(name)[i])
const panel=windowFrame({id:'panel',title:'',small:true,key:'KeyE'}),atlas=$('atlas')
panel.win.body.append(document.createElement('section'));over(panel)
// A live list: asking whether a window is open happens many times a frame.
const dialogs=document.getElementsByTagName('dialog')
const color=c=>'#'+c.toString(16).padStart(6,'0')
let timer,knockoutTimer
export function knockout(name){
  $('opponent').textContent=name
  $('knockout').hidden=false
  clearTimeout(knockoutTimer)
  knockoutTimer=setTimeout(()=>{$('knockout').hidden=true},2400)
}
let koTimer
// B794: a big KO stamp for a knockout by fists, for the winner and the loser.
export function ko(){
  const el=$('ko')
  el.hidden=false;replay(el,'stamp')
  clearTimeout(koTimer);koTimer=setTimeout(()=>{el.hidden=true},1600)
}
let bustedTimer
export function busted(fine){
  $('bail').textContent='Trahv €'+fine+' · padrunid võeti ära · ärkasid jaoskonnas'
  $('busted').hidden=false
  clearTimeout(bustedTimer)
  bustedTimer=setTimeout(()=>{$('busted').hidden=true},3200)
}
// Map pins other modules keep up to date: {x,z,color,icon,label}.
export {mapMarks} from './map-view.js'
// B1650: one message at a time (hud-rules.js), B2272: on every device and of every kind: toasts, a new objective, the name
// of a place or a vehicle, a line of the chat, a hint for a new player. The next one waits until the screen has room.
const notes=notices(),again=repeats(),fresh=goals(),secs=()=>performance.now()/1000
const touch=()=>document.body.classList.contains('touch')
// Letters that are buttons on a phone now: a room's own chips, or the ball game's in Varbola.
const letters=()=>world?.game?roomKeys[world.p.room]||[]:G.courtKeys||[]
export const plain=text=>bare(touch()?forTouch(text,letters()):pad.on?pad.room?forPad(text,pad.room,pad.xbox):forStreet(text,pad.mode,pad):text)
let area=null,goal='',open=false
function draw(){
  clearTimeout(timer)
  const now=secs(),n=notes.tick(now,room())
  const text=n?.kind==='toast'?n.text:''
  if(text&&$('toast').textContent!==text)$('toast').textContent=text
  $('toast').hidden=!text
  for(const [kind,id] of lines){const el=$(id),on=n?.kind===kind;if(on&&el.textContent!==n.text)el.textContent=n.text;put(el,'hidden',!on)}
  if(n?.kind!=='ride')rideEl&&put(rideEl,'hidden',true)
  else rideEl.hidden=false
  if(n?.kind!=='place'){area?.cancel();area=null}
  else if(!area)area=$('area').animate([{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.78},{opacity:0}],n.seconds[0]*1000)
  $('area').hidden=!area
  drawGoal(n)
  const due=notes.due(now)
  if(due!=null)timer=setTimeout(draw,due*1000)
}
let acted=-9
for(const k of ['keydown','pointerdown'])addEventListener(k,()=>{acted=secs()},true)
export function toast(msg){
  const text=human(String(msg)),shown=plain(text)
  if(again(shown,secs(),secs()-acted<1.5||pad.on))return
  speak(text) // B1517
  notes.push({text:shown,pages:touch()?pages(shown):[shown]},secs());draw()
}
// The other lines that share the place: what somebody wrote, how the game is played.
const lines=[['chat','chatLine'],['tip','tip']]
let rideEl=null
export const line=(kind,text,seconds)=>{
  if(!text)notes.drop(kind,secs())
  else notes.push({kind,text,...(seconds?{seconds}:{})},secs())
  draw()
}
// B2224: the element with the vehicle's name (ride-name.js), or null when one is out of it again.
export function ride(el,seconds){
  if(el){rideEl=el;notes.push({kind:'ride',text:el.textContent,seconds},secs())}else notes.drop('ride',secs())
  draw()
}
// B1650: the name of the place one came into, once nothing else is said (areas.js).
// B2225: with the place's own sign when its picture is there (area-signs.js); the name stays for who hears the page.
export function announce({title,line='',city='',county=''}){
  if(!title){notes.drop('place',secs());return draw()}
  const el=$('area');area?.cancel();area=null
  const sign=signFor(title,city,county),img=picture(sign),plate=img&&sign[4],box=el.querySelector('.sign'),name=box.querySelector('strong'),drawn=box.querySelector('img')
  name.textContent=plate?plate.lines.join('\n'):sign?.[1]??title
  box.className='sign'+(plate?' plate':img?' drawn':'')
  box.style.cssText=img?'--shape:'+(sign[2]/sign[3]).toFixed(3)+(plate?';--type:'+plate.type.toFixed(4):''):''
  name.style.inset=plate?[plate.field[1],1-plate.field[2],1-plate.field[3],plate.field[0]].map(v=>(v*100).toFixed(1)+'%').join(' '):''
  drawn.hidden=!img;if(img){drawn.width=sign[2];drawn.height=sign[3];drawn.src=img.src}
  const feel=el.querySelector('.feel');feel.textContent=line;feel.hidden=!line
  el.dataset.city=city
  notes.push({kind:'place',text:title+line,seconds:line?4:3},secs());draw()
}
// The objective: said once when it is new, then a line in the corner (#goal; a tap opens it again). Something to do at once
// stays open.
// B1982: a property of an element, written only when it is another: this runs eleven times a second.
const put=(el,name,v)=>{if(el[name]!==v)el[name]=v}
function drawGoal(n=notes.shown){
  open=n?.kind==='goal'||urgent(goal)&&!n
  put($('objective'),'hidden',!goal||!open)
  const small=$('goal');put(small,'hidden',!goal||open)
  const short=chip(goal)
  if(small.textContent!==short)small.textContent=short
}
function reopen(seconds=OPEN){
  if(!goal)return
  notes.push({kind:'goal',text:goal,seconds:Math.max(seconds,secondsFor(goal))},secs());draw()
}
export function objective(text){
  const next=text?plain(String(text)):''
  if($('objective').textContent!==next)$('objective').textContent=next
  goal=next
  if(fresh(next,secs()))return reopen()
  if(!next&&notes.shown?.kind==='goal'){notes.drop('goal',secs());return draw()}
  drawGoal()
}
let hurtTimer
function replay(el,name){el.classList.remove(name);void el.offsetWidth;el.classList.add(name)}
// A red flash when hit, the health bar blinks, and an arrow points at the
// shooter when the direction is known.
export function hurt(direction,vignette=true){
  const arrow=$('hurtDir'),flash=$('hurt')
  arrow.hidden=!Number.isFinite(direction)
  if(!arrow.hidden)arrow.style.setProperty('--dir',direction+'rad')
  // B879: with hit effects off only the arrow and the health bar blink are left.
  flash.hidden=false;flash.classList.toggle('quiet',!vignette);replay(flash,'flash');replay($('life'),'blink')
  clearTimeout(hurtTimer);hurtTimer=setTimeout(()=>{flash.hidden=true},520)
}
// Who knocked out whom, as a message like any other.
export const feed=(shooter,victim,head)=>toast(shooter+(head?' lõi peatabamusega maha: ':' lõi maha: ')+victim)
// Longitudinal and lateral velocity are both in metres per second.
export function updateSpeed(p){
  const dial=$('speed')
  if(!p.ride){
    if(!dial.hidden)dial.hidden=true
    return
  }
  if(dial.hidden)dial.hidden=false
  // B1650: the scooter's battery is read here, not on the button that gets off.
  // B1800: a horse's breath stands in the same place.
  const battery=p.ride==='Horse'?'Hingamine '+Math.round((G.breath??1)*20)*5+' %':typeof p.charge==='number'?charge(p.charge):''
  if($('charge').textContent!==battery){$('charge').textContent=battery;$('charge').hidden=!battery}
  const value=String(Math.round(Math.hypot(p.speed||0,p.side||0)*3.6))
  if(dial.firstChild.textContent!==value)dial.firstChild.textContent=value
}
const showGoal=objective
const rows=['','★','★★','★★★','★★★★','★★★★★','★★★★★★']
function stars(el,n){const t=rows[Math.min(6,n)];if(el.textContent!==t){el.textContent=t;$('wanted').hidden=!n}}
let chased=0,crime=''
export function hud(w,city,plugins){
  const {p,net,stats}=w
  w.plain=plain // B2140: for the panels of the mini-games
  $('goal').onclick=e=>{e.currentTarget.blur();reopen()}
  // The other lines of the city (care.js, pets.js, busride.js) are chips beside it on a phone; a tap opens one for a while.
  $('tasks').addEventListener('click',e=>{
    const line=touch()&&e.target.closest('#tasks>div')
    if(!line)return
    const on=line.classList.toggle('open');clearTimeout(line.shut)
    if(on)line.shut=setTimeout(()=>line.classList.remove('open'),OPEN*1000)
  })
  const content=panel.querySelector('section')
  let preview
  // B987: the minimap and the M map live in map-view.js.
  const view=mapView(w,city,plugins,toast),center=view.center
  bind($('sound'));music.bind($('music'))
  for(const b of document.querySelectorAll('.close'))b.onclick=()=>b.parentElement.close()
  // Drawn anew under the focus (a till after a purchase, the next question of an exam), the focus stays on the same place.
  let place=0
  const spots=()=>[...content.querySelectorAll('button,input,select,a[href]')].filter(e=>!e.disabled&&e.getClientRects().length)
  content.addEventListener('focusin',e=>place=Math.max(0,spots().indexOf(e.target)))
  new MutationObserver(()=>{if(panel.open&&document.activeElement===document.body){const l=spots();(l[place]||l.at(-1))?.focus({preventScroll:true})}}).observe(content,{childList:true,subtree:true})
  // B1155 (M086): in a list of answers (choose) E takes the focused one, the arrows move between them.
  function choosing(k){
    if(!panel.open||!['KeyE','ArrowUp','ArrowDown'].includes(k))return false
    const list=[...content.querySelectorAll('#choose button:not(:disabled)')],i=list.indexOf(document.activeElement)
    if(!list.length)return false
    if(k==='KeyE'){if(i>=0)list[i].click();return true}
    list[(i+(k==='ArrowDown'?1:-1)+list.length)%list.length].focus();return true
  }
  function show(title,body){
    shutQuestion();atlas.close()
    if(panel.open&&panel.querySelector('h2').textContent===title)return panel.close()
    panel.win.title(title);content.innerHTML=body;panel.showModal()
    queueMicrotask(()=>{if(document.activeElement?.matches('.win-close,dialog'))panel.win.first()}) // the list is put in after this
  }
  // B2040: the settings; H again, or the entry of the menu, shuts them.
  $('keys').onclick=()=>{shutQuestion();atlas.close();releaseMouse();toggleSettings()}
  $('looks').onclick=()=>{
    if(!w.game?.canDress?.()&&!w.fitting?.())return toast('Riideid saad vahetada kodus või riidepoes · M → Riidepood')
    if(document.getElementById('robe'))return
    show('Riietus',`<form id="outfit" lang="et">
      <canvas width="496" height="480" aria-label="Riietus eest ja tagant"></canvas>
      <div class="appearance"></div>
      <div class="buttons"><button type="submit" class="go">Kinnita</button><button type="button">Loobu</button></div>
    </form>`)
    if(!panel.open)return
    const form=$('outfit'),draft=outfitFields(form,p),lines=formLines(form,form.querySelector('.appearance'),tint)
    form.onchange=()=>{
      const {look,profile}=draft()
      preview=renderer=>mirror(form.querySelector('canvas'),look,profile,renderer,true)
    }
    form.onchange();lines[0].control.focus()
    form.querySelector('[type=button]').onclick=()=>panel.close()
    form.onsubmit=e=>{
      e.preventDefault()
      if(!w.game?.canDress?.()&&!w.fitting?.())return panel.close()
      Object.assign(p,draft());saveOutfit(p);net.update();panel.close()
      toast('Uus riietus selga')
    }
  }
  // B1967: a window over the game; a question asked in the world is none: one walks and looks on.
  const still=()=>{for(let i=0;i<dialogs.length;i++)if(dialogs[i].open)return true;return false}
  let asked=[null,null],online=null // what the prompt and the light last said
  return {key(k){if(!still()&&answerKey(k))return true;if(choosing(k))return true;if(k==='KeyM')view.open();if(k==='KeyC')$('looks').click();if(k==='KeyH')$('keys').click();if(k==='KeyV')toggle();if(k==='KeyN')music.cycle()},
    get modal(){return still()||asking()},
    get still(){return still()},
    // Shuts a question without an answer, wherever it is shown.
    hush(){shutQuestion();if(panel.open&&$('choose'))panel.close()},
    school(success){
      const tasks=[
        ['Mis on Eesti pealinn?',['Tartu','Tallinn','Narva'],1],
        ['Kust väljub mängus rong Tallinnast?',['Balti jaam','Viru väljak','Raekoja plats'],0],
        ['Mis jõgi voolab läbi Tartu?',['Pirita','Pärnu','Emajõgi'],2],
        ['Mis värv on Eesti lipu keskel?',['Sinine','Must','Valge'],1],
        ['Milline neist on Eesti saar?',['Saaremaa','Rapla','Tapa'],0]
      ]
      let step=0,score=0
      show('Kool','<div id="school"></div>')
      if(!panel.open)return
      const body=$('school')
      // B1946: the quiz or the exam.
      for(const [title,text,go] of [['Viktoriin','5 küsimust Eestist · kõik õigesti annab jooksule +10%',next],['Inimkonna viimane eksam',invitation(),()=>exam(body)]]){
        const b=document.createElement('button'),name=document.createElement('b'),note=document.createElement('small')
        name.textContent=title;note.textContent=text;b.className='school-choice';b.append(name,note);b.onclick=go;body.append(b)
      }
      function next(){
        body.replaceChildren()
        if(step===tasks.length){
          if(score===step){panel.close();success();return}
          body.textContent=score+' / '+step+' · Kõik õigesti annab jooksule +10%. '
          const retry=document.createElement('button')
          retry.textContent='Proovi uuesti';retry.onclick=()=>{step=score=0;next()};body.append(retry);return
        }
        const [title,options,correct]=tasks[step]
        const question=document.createElement('p');question.textContent=(step+1)+' / 5 · '+title
        body.append(question)
        options.forEach((text,i)=>{
          const b=document.createElement('button')
          b.textContent=text;b.onclick=()=>{if(i===correct)score++;step++;next()};body.append(b)
        })
      }
    },
    // B1453: the record of an information post, which has no door. A door enters at once (prompts.js).
    place(places){
      show('Huvipunkt','<section id="venue" lang="et"></section>')
      const section=$('venue')
      for(const place of places){
        const title=document.createElement('h3'),info=document.createElement('p'),credit=document.createElement('p')
        title.textContent=place.name
        info.textContent=[place.type,place.address].filter(Boolean).join(' · ')
        credit.textContent=[place.credit||'Maa- ja Ruumiamet 2026',place.source,place.date].filter(Boolean).join(' · ')
        section.append(title,info,credit)
        for(const [label,url] of [['Koduleht',place.site],['Allikas',place.url]]){
          if(!url||!/^https?:\/\//i.test(url))continue
          const a=document.createElement('a')
          a.href=url;a.rel='noopener noreferrer';a.target='_blank';a.textContent=label+' ↗'
          section.append(a,' ')
        }
      }
    },
    purchase(price,buy){
      show('Korter 62','<p>Toompuiestee 35 · Võti jääb selles brauseris sinu mängijanimele ja avab sinu oma korteri. Seda näed ja sisustad ainult sina.</p><button id="buyFlat" class="go">Osta korter · €'+price+'</button><button id="leaveFlat">Loobu</button>')
      $('leaveFlat').onclick=()=>panel.close()
      $('buyFlat').onclick=()=>{panel.close();buy()}
    },
    // B1967: the mayor answers face to face, as everybody else does.
    mayor(o){
      const say=text=>this.choose(o.actor.name,text,[
        ['Mis siin erilist on?',()=>say(o.line)],
        ['Kus on jaam?',()=>{
          const x=o.station.x-o.x,z=o.station.z-o.z
          const dir=['põhja','kirde','ida','kagu','lõuna','edela','lääne','loode'][(Math.round(Math.atan2(x,-z)*4/Math.PI)+8)%8]
          say('Jaam jääb siit '+dir+' poole, linnulennult '+distanceText(Math.hypot(x,z))+'. Otsi kaardilt oranži rongi.')
        }],
        ['Head päeva!',()=>{}]],{who:o.actor})
      say('Tere tulemast! Mida soovid teada?')
    },
    // pay(changed) charges the salon and returns false when the style may not be saved.
    barber(pay){
      // B1078: the salon (the game's beauty salon) shapes the body too (curvy, athletic), at the same fee.
      show('Juuksur '+salon.name,`<form id="salon" lang="et">
        <canvas width="700" height="400" aria-label="Eest ja tagant"></canvas>
        <div class="appearance"><label>Soeng<select name="hair"></select></label>
        <label>Tegelane<select name="model"><option>Mees</option><option>Naine</option></select></label>
        <label>Nahatoon<select name="skin"><option>Hele</option><option>Pruun</option><option>Kuldne</option><option>Vaskne</option></select></label>
        <label>Pikkus<select name="tall"></select></label>
        <label>Kaal<select name="mass"></select></label>
        <label>Kehakuju<select name="shape"></select></label>
        <div class="dyes" role="radiogroup" aria-label="Juuksevärv"><span>Juuksevärv</span></div></div>
        <div class="buttons"><button class="go">Salvesta · €${salon.fee}</button></div></form>`)
      // B1916: and the rest of the body, which only the welcome screen could change before.
      const form=$('salon'),hair=hairFields(form,p.profile),of=()=>({model:p.profile.model??0,skin:p.profile.skin??p.look,...bodyOf(p.profile)}),was={...p.profile,...of()}
      for(const k in body)for(const name of body[k])form.elements[k].add(new Option(name))
      for(const [k,v] of Object.entries(of()))form.elements[k].selectedIndex=v
      const look=()=>({...hair(),...Object.fromEntries(Object.keys(of()).map(k=>[k,form.elements[k].selectedIndex]))})
      form.onkeydown=e=>e.stopPropagation()
      // The mirror shows the head, and the whole of you while it is the body that changes.
      form.onchange=e=>{
        const k=e?.target.name,m=form.elements.model
        if(k==='model')for(const n of ['tall','mass'])if(form.elements[n].selectedIndex===bodyDefaults[1-m.selectedIndex][n])form.elements[n].selectedIndex=bodyDefaults[m.selectedIndex][n]
        preview=renderer=>mirror(form.querySelector('canvas'),p.look,{...p.profile,...look()},renderer,k==='model'||k in body)
      }
      form.onsubmit=e=>{
        e.preventDefault()
        const style=look()
        if(pay&&!pay(Object.keys(style).some(k=>style[k]!==was[k])))return
        p.profile={...p.profile,...style} // B1982: a new object, or the figure is not made anew (sync.js textOnce)
        keepLook(p.profile) // B873: the hair goes to the everyday look, the clothes stay in their set
        panel.close()
      }
      form.onchange()
      formLines(form,form.querySelector('.appearance'),tint)[0].control.focus()
    },
    preview(renderer){
      if(preview&&panel.open)preview(renderer)
      preview=null
    },
    // buy(i) takes a weapon number, 'grenade', 'drone' or 'bomb' and tells whether it went through (or a promise of it).
    // A short question, or an element of its own, with a button for each answer:
    // [label, what it does, disabled]. Returns the buttons.
    // B1967: how.who is who asks: a figure, a place {x,y,z} or a function that gives one; without it whoever near by has the
    // name in the title (folk.js). Then it is asked in the world (question.js). how.tale: the words tell of the
    // speaker instead of being theirs; how.sudden: it came up by itself; how.here: nobody asks, it is about something at
    // hand; how.card: always the card; how.voice: where the words of a card are heard from (B2308).
    choose(title,text,answers,how={}){
      const who=!how.card&&typeof text==='string'&&(how.here||how.who&&placed(how.who)&&how.who||whoIs(title))
      if(who){
        atlas.close();if(panel.open)panel.close()
        if(!still())return askThere(title,plain(text),answers,{...how,who:how.here?null:who})
      }
      show(title,'<div id="choose" lang="et"><p></p></div>')
      const box=$('choose')
      if(typeof text==='string'){box.firstChild.textContent=plain(text);speak(text,how.voice)} // B1517
      else box.firstChild.replaceWith(text)
      const buttons=answers.map(([label,run,off])=>{
        const b=document.createElement('button');b.textContent=label;b.disabled=!!off
        b.onclick=()=>{panel.close();run()};box.append(b);return b
      })
      // B1155 (M086): the first answer has the focus, not the × (showModal's pick), so Enter or E takes it, as in the
      // ☰ Tegevused list (actions.js); Escape or × still closes without a choice.
      buttons.find(b=>!b.disabled)?.focus()
      return buttons
    },
    arms(buy,title='Relvapood'){
      show(title,'<p>Relvad töötavad linnas, minimängudes jääb püstol.</p><div id="arms"></div>')
      const list=$('arms')
      const row=(id,name,note,price,label,off)=>'<div><b>'+name+'</b><small>'+note+'</small><button data-buy="'+id+'"'+(off||stats.money<price?' disabled':'')+'>'+label+' · €'+price+'</button></div>'
      function draw(){
        list.innerHTML=weapons.map((g,i)=>{
          const own=stats.owned.includes(i),left=i?stats.rounds[i]:stats.ammo
          return row(i,(i+1)+' · '+g.name,own?left+' lasku':'koos '+g.pack+' lasuga',own?g.packPrice:g.price,own?'+'+g.pack+' lasku':'Osta')
        }).join('')+row('grenade','Q · Granaat',stats.grenades+'/'+grenade.max,grenade.price,'Osta',stats.grenades>=grenade.max)+
          row('drone','6 · Droon',stats.drone?'sul on olemas':'koos '+drone.bombs+' pommiga',drone.price,'Osta',stats.drone)+
          row('bomb','Drooni pomm',stats.bombs+'/'+drone.max,drone.bombPrice,'Osta',!stats.drone||stats.bombs>=drone.max)
      }
      list.onclick=e=>{
        const id=e.target.dataset.buy
        if(id)Promise.resolve(buy(/^\d$/.test(id)?Number(id):id)).then(ok=>{if(ok)draw()}) // B1623: the server may answer
      }
      draw()
    },
    graffiti(send){
      show('Graffiti',`<form id="paint">
        <canvas aria-label="Eelvaade"></canvas>
        <input aria-label="Tekst" maxlength="32" autocomplete="off" required>
        <div>${colors.map((c,i)=>'<label><input type="radio" name="color" value="'+i+'" aria-label="'+['Kuldne','Roosa','Roheline','Sinine'][i]+'"><i style="background:'+color(c)+'"></i></label>').join('')}
        <button class="go">Pihusta</button></div>
        <small>Kõik näevad seda 7 mängupäeva · 56 minutit</small></form>`)
      const form=$('paint'),input=form.querySelector('input')
      const chosen=()=>Number(form.elements.color.value)
      input.value=p.name+' oli siin'
      form.elements.color.value=String(p.look)
      form.onkeydown=e=>e.stopPropagation()
      form.oninput=()=>paintTag(form.querySelector('canvas'),{text:input.value,color:chosen()})
      form.onsubmit=e=>{
        e.preventDefault()
        if(!input.value.trim())return
        send(input.value,chosen())
        panel.close()
      }
      form.oninput();input.select()
    },
    update(prompt,objective,minutes,brief){
      const time=clockText(minutes)
      put($('clock'),'title',String(w.game?'Linna aeg':w.weather))
      if($('clock').textContent!==time)$('clock').textContent=time
      label('cash','€ '+(purse.ready||!w.net?.online?stats.money:'…')) // B1496: until the server's purse arrives
      label('health',Math.floor(stats.health)) // B1664: the slow heal on its own is fractional
      if($('life').value!==stats.health){
        $('life').value=stats.health
        $('life').style.setProperty('--hp',stats.health>50?'#72f6ad':stats.health>25?'#ffca28':'#ee5f69')
      }
      label('ammo',w.rounds)
      updateSpeed(p)
      if($('weapon').textContent!==w.weapon)$('weapon').textContent=w.weapon
      stars($('wanted').firstElementChild,Math.ceil(w.wanted/10))
      label('reason',pursuit(w.wanted,w.crime,w.sight,performance.now()/1000-(chased=w.wanted>0&&w.crime===crime?chased:performance.now()/1000)))
      crime=w.crime
      const boost=boostLeft(w.boostUntil,performance.now()),boostText=boost?'Energia '+boost+' s':''
      if($('boost').textContent!==boostText){$('boost').textContent=boostText;$('boost').hidden=!boost}
      label('mode',w.game?.manifest.name||(p.changing?'☮ '+Math.max(0,Math.ceil((p.changing-net.now())/1000))+' s':p.chill?'☮ Rahulik':'Vaba mäng'))
      if(online!==net.online)$('light').style.background=(online=net.online)?'#59f7ac':'#ff7166'
      label('online',net.online?(net.players.length||1)+(net.players.length>1?' mängijat':' mängija'):'Ühendan uuesti')
      const pos=center()
      label('street',city.street(pos.x,pos.z))
      // Plugin labels may contain player names, so build the prompt from text nodes.
      const layer=pad.on&&prompt&&layerNow(),own=layer?layerMark(layer.name,prompt[0],pad.xbox):null // B2076: furnishing has buttons of its own
      const g=glyph(prompt?.[0]),mark=prompt?String(g!==prompt[0]?g:shown(g)):'',said=prompt?' '+(pad.on?plain(prompt[1]):prompt[1]):'' // B1591: the pad's mark while one is connected; B1174: else the player's own key
      const cap=own||mark
      if(asked[0]!==cap||asked[1]!==said){
        asked=[cap,said]
        const kbd=document.createElement('kbd');kbd.textContent=cap
        $('prompt').replaceChildren(...prompt?[kbd,said]:[])
      }
      const gone=!!prompt&&!hinted(prompt,brief,performance.now()/1000) // B1759
      G.hint=!!prompt&&!gone;G.costs=G.hint&&prompt[1].includes('€')
      showGoal(objective)
    },
    updateMap(){
      const pos=center()
      view.update(city.current(pos.x,pos.z))
    },
    betweenMaps(){view.between()}} // B1982: a frame that does not draw the map paints some of its next ground
}
