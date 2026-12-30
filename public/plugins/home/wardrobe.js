import {outfitFields,saveOutfit} from '../../outfit.js'
import {room} from './layout.js'
import {sets,wornKey,dropSet,all} from '../../season-wear.js'
import {keys,names,clothesOf} from '../../season-wear-rules.js'
import {now} from '../../season.js'
import {dressed,gymFields} from '../../appearance.js'
import {show as onScreen,over as overGame} from '../../screen.js'

// B858: the wardrobe in the flat. The player steps out facing the room, the camera
// turns to their front, and each choice dresses the real model at once. Kinnita saves
// it like the join screen and the salon do, Loobu puts back the very same look.
// B873: Aastaaeg picks the set to change: the everyday clothes or a season's own set (season-wear.js), which the
// game puts on in its season; a season's set can be taken away again.
// Only this player is ever in this flat, so nobody else sees the trying on.
const CSS=`
#robe{position:fixed;z-index:3;right:var(--pad);top:clamp(150px,21vh,190px);width:min(270px,44vw);background:#152032ed;border-radius:18px;padding:12px;box-shadow:0 3px 9px #10253632;display:grid;gap:8px;font-size:13px}
#robe h3{margin:0 2px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#9fb3c8}
#robe{max-height:calc(100vh - 170px);overflow:auto}#robe .appearance{grid-template-columns:1fr 1fr;gap:6px;margin:0}#robe .appearance label:first-child{grid-column:1/-1}
#robe .row{display:flex;gap:6px}#robe .row button{flex:1;margin:0;padding:9px 10px}
#robe .ok{background:var(--gold);color:var(--ink)}#robe .no{background:#ffffff1f}
#robe small{color:#9fb3c8}
#robe h3{order:-2}#robe .seasons{order:-1;grid-template-columns:1fr}#robe .seasons .drop{margin:0;padding:6px 10px;background:#ffffff1f;font-size:12px}
.robe-pad{position:fixed;inset:0;z-index:2;touch-action:none;cursor:grab}
.robe-on #prompt,.robe-on #cross,.robe-on #mapButton,.robe-on #apt .open{display:none!important}
`

export function wardrobe(w,rm=room){
  let root,pad,style,before,stand,draft,spin=0,distance=2.7,chosen=all,own={}
  const p=w.p
  function close(keep){
    if(!root)return
    if(keep){
      p.profile=saveOutfit(p,chosen)
      w.toast(chosen===wornKey()?'Uus riietus selga':chosen===all?'Igapäevased riided salvestatud':kits4[chosen]+' salvestatud')
    }else{p.look=before.look;p.profile=before.profile}
    w.net.update()
    removeEventListener('keydown',key,true)
    root.remove();pad.remove();style.remove();document.body.classList.remove('robe-on')
    root=pad=style=before=draft=null
  }
  function key(e){
    if(document.querySelector('dialog[open]'))return
    e.stopPropagation()
    if(e.code==='Escape'){e.preventDefault();close(false)}
    else if(e.code==='Enter'){e.preventDefault();close(true)}
  }
  const kits4={winter:'Talvekomplekt',spring:'Kevadkomplekt',summer:'Suvekomplekt',autumn:'Sügiskomplekt'}
  // The everyday clothes as saved (the look worn when the season has no set of its own).
  const everyday=()=>{try{return clothesOf(JSON.parse(localStorage.getItem('appearance'))||before.profile)}catch{return clothesOf(before.profile)}}
  // Shows set k on the model and in the fields.
  function show(k){
    chosen=k;own=sets()
    p.profile=dressed(p.profile,k!==all&&own[k]?own[k]:everyday());w.net.update()
    root.querySelector('.appearance').textContent='';draft=outfitFields(root,p)
    const pick=root.elements.season
    pick.textContent=''
    for(const s of [all,...keys])pick.add(new Option(names[s]+(s===now.season?' (praegu)':'')+(own[s]?' ✓':''),s,false,s===k))
    root.querySelector('.drop').hidden=!(k!==all&&own[k])
  }
  function open(item){
    if(root)return
    before={look:p.look,profile:p.profile}
    // Face away from the wardrobe (a model faces -sin a, -cos a), so the camera in front looks into the room.
    p.a=Math.atan2(item.x-p.x,item.z-p.z);spin=0;distance=2.7
    stand={x:p.x,y:p.y,z:p.z,a:p.a}
    if(document.pointerLockElement)document.exitPointerLock()
    w.keys.clear();addEventListener('keydown',key,true)
    style=document.createElement('style');style.textContent=CSS
    pad=document.createElement('div');pad.className='robe-pad'
    root=document.createElement('form');root.id='robe';root.lang='et'
    root.innerHTML='<h3>Riidekapp</h3><div class=appearance></div><div class="appearance seasons"><label>Aastaaeg<select name=season></select></label><button type=button class=drop hidden>Eemalda selle aastaaja komplekt</button></div><small>Lohista pööramiseks · ratas suumib</small><div class=row><button type=submit class=ok>Kinnita</button><button type=button class=no>Loobu</button></div>'
    show(wornKey())
    root.onchange=e=>{if(e.target.name==='season')show(e.target.value);else{Object.assign(p,draft());w.net.update()}}
    root.querySelector('.drop').onclick=()=>{
      const k=chosen,{gym,kit}=p.profile
      before.profile={...dropSet(k),...gymFields({gym,kit})};w.toast(kits4[k]+' eemaldatud')
      show(k)
    }
    root.onsubmit=e=>{e.preventDefault();close(true)}
    root.querySelector('.no').onclick=()=>close(false)
    pad.onpointerdown=e=>{if(e.isPrimary)pad.setPointerCapture(e.pointerId)}
    pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))spin-=e.movementX*.012}
    pad.onwheel=e=>{e.preventDefault();distance=Math.max(1.6,Math.min(4.5,distance+e.deltaY*.004))}
    document.body.classList.add('robe-on')
    document.body.append(style);overGame(pad);onScreen(root,'window')
  }
  return {open,close,turn(x,y){spin-=x;distance=Math.max(1.6,Math.min(4.5,distance+y))},
    get on(){return !!root},
    // Freezes the player while the panel is open.
    tick(){if(root){Object.assign(p,stand);p.moving=false}},
    // In front of the player, a little to the side, kept inside the walls.
    view(camera){
      if(!root)return false
      const a=p.a+Math.PI+.35+spin,W=rm.width/2-.3,D=rm.depth/2-.3
      const x=Math.max(-W,Math.min(W,p.x+Math.sin(a)*distance)),z=Math.max(-D,Math.min(D,p.z+Math.cos(a)*distance))
      camera.position.set(x,p.y+1.45,z)
      camera.lookAt(p.x,p.y+1.05,p.z)
      return true
    }}
}
