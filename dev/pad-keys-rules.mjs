// B2140: does a game controller reach everything? Reads out of the code every key the game listens to (dev/js-words.mjs) and
// every line that names a key, and holds them against the controller's own tables. dev/pad-keys.mjs prints it,
// tests/pad-keys.test.mjs fails on anything missing. A new key in the code needs a line in `where` below: in which
// situations it works. Whether a button, a stick, the wheel or a list then has it there is worked out from the tables.
import {readFileSync,readdirSync} from 'node:fs'
import {words} from './js-words.mjs'
import {B,keyOf} from '../public/gamepad-rules.js'
import {rooms,roomKey,roomHas,layers,forPad,forLayer,padRows} from '../public/pad-rules.js'
import {forStreet,wheelIn} from '../public/pad-street-rules.js'
import {entries} from '../public/menu-rules.js'
import {choices} from '../public/actions.js'

export const street=['foot','drive','horse','ski','seat','boat','sub','plane','heli','jet','drone']
// These speak of keys as keys, or are the controller's and the finger's own tables.
const own=/^(gamepad|pad-|join-pad|contact-pads|touch|controls|controls-data|key-scheme|menu-rules|key-scheme-rules|actions|cover\.|direction-keys|rumble\.)/
const root=new URL('../public/',import.meta.url)
export function files(){
  const out=readdirSync(root).filter(f=>f.endsWith('.js'))
  for(const d of readdirSync(new URL('plugins/',root)))try{out.push(...readdirSync(new URL('plugins/'+d+'/',root)).filter(f=>f.endsWith('.js')).map(f=>'plugins/'+d+'/'+f))}catch{}
  return out.filter(f=>!own.test(f))
}
const code=/^(?:Key[A-Z]|Digit\d|Space|Shift(?:Left|Right)|Tab|Enter|Escape|Arrow(?:Up|Down|Left|Right)|Bracket(?:Left|Right)|Comma|Period|Slash|Semicolon|Quote|Minus|Equal|Backquote|CapsLock|F\d+|Backspace|Delete)$/
const digits=(a,b)=>Array.from({length:b-a+1},(_,i)=>'Digit'+(a+i))
// The codes a regular expression over e.code stands for.
export function codesOf(text){
  const out=[],n=/Digit[|)A-Za-z:]*\(?(?:\[(\d)-(\d)\]|\\d)/.exec(text)
  if(n)out.push(...n[1]?digits(+n[1],+n[2]):digits(0,9))
  for(const [,set] of text.matchAll(/Key\[([A-Z]+)\]/g))out.push(...[...set].map(c=>'Key'+c))
  if(/Arrow/.test(text)&&/Key\[/.test(text))out.push('ArrowUp','ArrowDown','ArrowLeft','ArrowRight')
  for(const w of ['Minus','Slash','Space'])if(new RegExp('\\b'+w+'\\b').test(text))out.push(w)
  return out
}
// {file, codes:Set, texts:[{text,line}]} of every file.
export function read(list=files()){
  return list.map(file=>{
    const codes=new Set(),texts=[]
    for(const w of words(readFileSync(new URL(file,root),'utf8'))){
      if(w.kind==='regex'){for(const c of codesOf(w.text))codes.add(c);continue}
      if(w.kind==='name'){if(code.test(w.text)&&!/^F\d/.test(w.text)&&w.text!=='Space'&&w.text!=='Enter')codes.add(w.text);continue}
      if(code.test(w.text))codes.add(w.text==='ShiftRight'?'ShiftLeft':w.text)
      else if(/ /.test(w.text))texts.push(w)
    }
    return {file,codes,texts}
  })
}

// In which situations the keys of a file work: one line for all, or one per key with * for the rest. 'window' is any dialog and
// the phone, where the focus and ✕ do the choosing; '-' and a reason: nothing for a controller to do there.
const walk='foot',any='foot drive horse seat'
export const where={
  'bus-take.js':{KeyE:walk,KeyL:'drive'},'cab.js':'drive','cab-radio.js':'drive', // B2114
  'tyre-song.js':'drive', // B2291: offer(), in the wheel
  'atm-rules.js':'window','boats.js':{'*':'boat',Digit8:'foot',KeyB:'boat sub'},'sub.js':'sub','sub-crew.js':'sub','yacht.js':'boat','yacht-play.js':{'*':'boat',Digit8:'foot'},'bugs.js':{F2:any,Escape:'veil'},
  'burglary.js':'lockpick','busride.js':'seat','buswalk.js':'seat','care.js':walk,'chat.js':{Enter:any+' rooms',Escape:'write'},'chores.js':walk,
  'city-fishing.js':walk,'city-run.js':walk,'coach.js':'seat','codriver.js':'drive','conductor.js':{'*':'-any of them does the same',KeyE:'seat',Space:'seat'},
  'crew.js':'write','cruise.js':'drive','cuffs.js':walk,'cutscene-rules.js':'scene','cutscene.js':'scene','farm-machines.js':'drive','plough-street.js':'drive','waste-firm-street.js':'foot','waste-story-street.js':'foot','waste-plant.js':'foot','mission-isle-art.js':'foot','mission-sea-art.js':'boat','mission-firm-art.js':walk,'mission-clean-art.js':walk,
  'favours-play.js':walk,'favours.js':walk,'island-work.js':walk,'lumi.js':walk,'night-plough.js':{'*':'drive',KeyX:walk},'haul.js':'drive foot','waste.js':'foot drive','waste-bins.js':walk,'waste-stations.js':walk,'ferry.js':'foot drive','ferry-life.js':walk,'first-person.js':'foot drive horse ski seat',
  'flight.js':{'*':'-held back so that nothing happens in the cabin',KeyK:'seat',KeyC:'seat'},'fists.js':'-which way a blow goes: the stick','fps.js':'retro','hud-rules.js':'-words','city-trip.js':'map','glider.js':walk,'heli.js':'heli',
  'horse-court.js':walk,'hud.js':{'*':any,KeyC:'hint',ArrowUp:'window',ArrowDown:'window'},'input.js':{'*':walk,KeyE:'foot drive',KeyX:any},'insure.js':walk,'jetpack.js':'jet',
  'join-booth.js':'join','join-tabs.js':'join','keys.js':{'*':walk,KeyC:'hint',Escape:'-lets the mouse go',KeyX:any+' ski',KeyL:'drive',KeyE:any,KeyP:'foot drive'},
  'lockon.js':walk,'mall-lift-rules.js':'look','map-view.js':'map','big-map.js':'map',
  'melee.js':walk,'menu.js':any+' ski boat plane heli jet drone rooms','movement.js':{'*':'foot horse',KeyT:'hint',KeyG:walk,KeyQ:'ski',KeyF:'ski',KeyZ:'horse drone',Space:'foot horse ski'},
  'office-core.js':'look','office-errand.js':walk,'pets.js':walk,'phone-view-rules.js':'phone','phone.js':{'*':'window',KeyO:any+' ski boat plane heli jet drone',KeyE:'phone'},
  'plane.js':'plane','portal.js':'window','question-rules.js':'question','rail-wait.js':walk,'sale-yard.js':'foot','shoulder-side.js':walk,'snack.js':walk,'sniper.js':walk,'start-map.js':'join',
  'station-anthem.js':walk,'mina.js':any,'stroll.js':'-the stick pushed a little walks slowly','takecover.js':walk,'talk.js':'question',
  'tank.js':'drive','taxi-phone.js':{Enter:'write',KeyK:'seat'},'trainride.js':'seat','trip.js':'write','umbrella.js':{'*':'window',Slash:'foot drive'},'window-ui.js':'window',
  'turniir.js':{'*':'-a bout holds the fists, the guns and the talk back',KeyX:walk,KeyF:'fence',KeyZ:'fence'},'uphill.js':walk,'vabaohu.js':walk,'vilks.js':'phone','voicechat-rules.js':any+' ski boat plane heli jet drone rooms',
  'weapons-play.js':{'*':'foot',KeyR:'foot drive',Digit6:'foot drone',KeyX:'drone',KeyQ:'foot drone',Space:'drone'},'work.js':walk,
  'plugins/home/index.js':{'*':'design furnish',KeyB:'r:home design furnish',KeyQ:'design',KeyE:'design',Enter:'design',ShiftRight:'design furnish',...Object.fromEntries(['KeyX','KeyH','KeyM','KeyV','KeyC'].map(c=>[c,'-left to the room']))},'plugins/home/wardrobe.js':'robe'
}
// A mini-game's own file: its room.
const roomOf=file=>{const m=/^plugins\/([a-z]+)\//.exec(file);return m?'r:'+m[1]:null}
export const situations=(file,code)=>{
  const w=where[file]??(roomOf(file))
  return w&&(typeof w==='string'?w:w[code]??w['*']??null)
}
export const roomNames=readdirSync(new URL('plugins/',root)).sort()

// ---- What the controller has in a situation: code -> what presses it. A room is 'r:band', a layer (pad-extras.js) its name.
const names=Object.fromEntries(Object.entries(B).map(([k,i])=>[i,k]))
// Rows other modules offer the wheel and the list: offer('KeyG',…), by file, read out of the code as the keys are.
const offered=[]
for(const f of files())for(const [,c] of readFileSync(new URL(f,root),'utf8').matchAll(/^offer\('(\w+)'/gm))offered.push([c,f])
const full={fists:true,drone:true,umbrella:'shut',courier:'J'}
export function reach(state){
  const got=new Map(),add=(c,how)=>c&&!got.has(c)&&got.set(c,how)
  const steer=how=>{for(const c of ['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'])add(c,how)}
  if(layers[state]){
    for(const [i,c] of Object.entries(layers[state]))add(c===''?'Enter':c,names[i])
    if(state==='retro'){steer('pulgad');add('Enter','fookus ja A')}
    if(state==='robe'||state==='design'||state==='furnish')add('Backspace','X') // the same as Delete
    if(state==='lockpick')add('Enter','A') // the same as Space
    return got
  }
  const room=state.startsWith('r:')?state.slice(2):'',mode=room?'foot':state
  // The open phone (gamepad.js): the stick walks when it is in the hand, X does the hint beside it, LB, RB and Y are for the clips.
  if(state==='phone'){steer('pulk');for(const [c,h] of [['KeyE','X'],['Enter','A'],['Escape','B'],['ArrowUp','l1'],['ArrowDown','r1'],['Space','triangle']]){got.delete(c);add(c,h)}return got}
  if(!room&&!street.includes(state))return null
  steer('pulk')
  for(const i of Object.values(B)){
    if(i===B.touchpad)continue
    const own=room&&roomKey(room,i),c=own||keyOf(i,{mode})
    if(own||!roomHas(room,c))add(c,names[i])
  }
  if(mode==='drive'){
    for(const i of [B.up,B.down])add(keyOf(i,{mode,cruise:true}),names[i]+' (püsikiirus)')
    add(keyOf(B.triangle,{mode,tank:true}),'triangle (tank)')
    add(keyOf(B.left,{mode,tool:true}),'left (sahk)') // B2106
    for(const i of [B.up,B.down,B.l3,B.r3])add(keyOf(i,{mode,lorry:true,gears:true}),names[i]+' (veoauto)') // B2114
  }
  if(mode==='foot'||mode==='drive'||mode==='horse')add('ShiftLeft','pulk ääreni')
  if(['heli','jet','drone'].includes(mode)){add('Space','r2');add('ShiftLeft','l2');add('KeyZ','l2')}
  if(mode==='plane'){add('Space','pulk taha');add('ShiftLeft','pulk ette')}
  if(mode==='horse')add('KeyZ','pulk veidi')
  if(mode==='seat')add('ShiftLeft','pulk ääreni') // standing in a bus
  if(mode==='foot'&&!room||mode==='drive')for(const c of digits(1,4))add(c,'järgmine relv')
  if(mode==='foot'&&!room)add('KeyK','l2 (jalahoop)')
  for(const e of entries)add(e.key,'☰')
  // B2436: what left the menu: its new place behind one of the four entries.
  for(const [c,at] of [['KeyV','☰ → Seaded → Heli'],['KeyN','☰ → Seaded → Heli'],['F2','☰ → Seaded → Mäng'],['KeyI','☰ → Telefon → Mina'],['KeyP','☰ → Seaded → Mäng']])add(c,at)
  const rare=wheelIn(mode,room)?'ratas':''
  const what=room?null:{foot:{parcel:null,air:true,pet:'Loom'},drive:{ride:'Car',taxi:true,action:{key:'E',label:'Välju'}},seat:{bus:{dest:null,r:{names:[],stops:[1,2,3],special:false},k:{},next:1,at:0,kind:8,body:'coach'},action:{key:'E',label:'Välju'}}}[mode]
  if(what)for(const r of choices(what))add(r.code,'X → Tegevused')
  const ride=['drive','horse','ski'].includes(mode),more=[]
  if(!room)for(const [code,file] of offered){const w=situations(file,code);if(w?.split(' ').includes(mode))more.push({code,label:file})}
  for(const cruise of [false,true])for(const r of padRows({...full,mode,room,foot:mode==='foot'&&!room,ride,cruise,more}))add(r.code,rare)
  return got
}
// The situations where the controller has other means than keys, and since when: each is played in dev/pad-play.mjs.
export const means={
  window:'fookus ja A',join:'join-pad.js',question:'▲▼ ja A',scene:'A hoides',write:'pad-write.js',hint:'X teeb, mida vihje ütleb',look:'vaata nuppu ja X',map:'parem pulk, LT RT, Y, RB',fence:'RT lööb, LT tõrjub'
}

export function missing(all=read()){
  const out=[]
  for(const {file,codes} of all)for(const c of codes){
    const w=situations(file,c)
    if(w==null){out.push({file,code:c,state:'?',why:'ei ole tabelis `where`'});continue}
    if(w.startsWith('-'))continue
    for(const s of w.split(' ')){
      if(means[s])continue
      const list=s==='rooms'?roomNames.map(r=>'r:'+r):[s]
      const gone=list.filter(q=>!reach(q)?.has(c))
      if(gone.length)out.push({file,code:c,state:gone.length===list.length?s:gone.join(' '),why:reach(gone[0])?'puldil pole nuppu':'pult ei tee siin midagi'})
    }
  }
  return out
}
// One button, one thing: the same key on two buttons, or two keys on one.
export function doubles(){
  const out=[]
  for(const s of [...street,...Object.keys(rooms).map(r=>'r:'+r),...Object.keys(layers)]){
    const by=new Map(),room=s.startsWith('r:')?s.slice(2):''
    for(const [name,i] of Object.entries(B)){
      if(i===B.touchpad)continue
      let c=layers[s]?layers[s][i]:room&&roomKey(room,i)
      if(!c&&!layers[s]){c=keyOf(i,{mode:room?'foot':s});if(room&&roomHas(room,c))c=null}
      if(!c||s==='retro'&&name==='r2')continue // fire is on the trigger and on A there
      if(by.has(c))out.push({state:s,code:c,buttons:[by.get(c),name]});else by.set(c,name)
    }
  }
  return out
}

// ---- Lines that name a key.
const letter='(?:[A-Z]|\\d–\\d)(?=[),/]| \\p{Ll}| \\(|$)'
export const keyWord=new RegExp('(?:^|[·(,] ?|(?<!\\p{L})(?:ja|või|vajuta|Vajuta|hoia|Hoia|siis|klahv) )'+letter+'|(?<![\\p{L}\\d])(?:WASD|Space|Shift|Esc|Enter|Tab|Ctrl|CapsLock|tühik|klahvi\\p{L}*|(?:vajuta|parem) klõps|klõps(?= [\\p{Ll}])|Klõpsa|klõpsa|hiirt?|Hiirt?|(?:right )?click|nooled|nooli)(?![\\p{L}])','u')
// No key at all, or not said to a player with a controller: another line stands in its place then.
export const quiet={
  'activities-rules.js':['klahvi ükshaaval'],'bourse.js':['3–5 tähte'],'fares.js':['A fare is'],'taxi.js':['A taxi does'],'link.js':['Koodis on'],'rap-lines.js':['hiir'],
  'lines.js':[' I ','I '],'bugs.js':['Vali, millest teatad'],'fps.js':['Välju · Esc','WASD liigu'],'hud-rules.js':['(?:'],'input.js':['Klõpsa vaatamiseks'],
  'waste-family-rules.js':['kostab klõps'],'big-map.js':['nooled liigutavad'],'stroll.js':['CapsLock'],'plugins/garaaz/index.js':['GARAAŽ · U'],'plugins/race/index.js':[' · P'],
  'plugins/home/items.js':['nooled darts'],'plugins/home/use-rules.js':['Viska nooli'] // darts
}
// Lines that a layer says itself, through forLayer.
const told=[[/^Ülalt · |^Käes: .*klõpsa|klõpsa kohale/,'design'],[/^Sisustad · |^Eelvaade: | · E (?:osta ja )?pane siia/,'furnish'],[/^Riidekapp · vali/,'robe'],[/^Space(?:, E)? või /,'lockpick']]
export function saidIn(file){
  const r=roomOf(file);if(r)return r
  const w=where[file];return typeof w==='string'?w.split(' ')[0]:w?.['*']?.split(' ')[0]||'foot'
}
export const shader=/gl_|vec[234]|float |uniform/
export function hints(all=read()){
  const out=[]
  for(const {file,texts} of all)for(const {text,line} of texts){
    if(shader.test(text)||!keyWord.test(text)||quiet[file]?.some(q=>text.includes(q)))continue
    const s=saidIn(file),room=s.startsWith('r:')?s.slice(2):'',x={xbox:true}
    const own=told.find(([re])=>re.test(text))?.[1]
    const now=own?forLayer(text,own,true):room?forPad(text,room,true):forStreet(text,street.includes(s)?s:'foot',x)
    const left=keyWord.exec(now.replace(/(?<![\p{L}\d])(?:LB|RB|LT|RT|LS|RS|[ABXY])(?![\p{L}\d])/gu,'▣'))
    // A, B, X and Y are buttons too: those the line had before are looked at by what they became.
    if(left||now===text&&!room&&/(?:^|[·(,] ?)[ABXY](?= \p{Ll}|\)|$)/u.test(text))out.push({file,line,state:s,text,now,left:left?.[0].trim()||'ei muutunud'})
  }
  return out
}
export function report(){const all=read();return {files:all.length,codes:all.reduce((n,f)=>n+f.codes.size,0),lines:all.reduce((n,f)=>n+f.texts.filter(t=>!shader.test(t.text)&&keyWord.test(t.text)).length,0),missing:missing(all),doubles:doubles(),hints:hints(all)}}
