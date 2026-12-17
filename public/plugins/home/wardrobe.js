import {wear,kits,clothes,dressed,fitOf} from '../../appearance.js'
import {saveProfile,gymRecord,saveGym,fitFields} from '../../hair.js'
import {room} from './layout.js'

// B858: the wardrobe in the flat. The player steps out facing the room, the camera
// turns to their front, and each choice dresses the real model at once. Kinnita saves
// it like the join screen and the salon do, Loobu puts back the very same look.
// Only this player is ever in this flat, so nobody else sees the trying on.
const CSS=`
#robe{position:fixed;z-index:3;right:var(--pad);top:clamp(150px,21vh,190px);width:min(270px,44vw);background:#152032ed;border-radius:18px;padding:12px;box-shadow:0 3px 9px #10253632;display:grid;gap:8px;font-size:13px}
#robe h3{margin:0 2px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#9fb3c8}
#robe{max-height:calc(100vh - 170px);overflow:auto}#robe .appearance{grid-template-columns:1fr 1fr;gap:6px;margin:0}#robe .appearance label:first-child{grid-column:1/-1}
#robe .row{display:flex;gap:6px}#robe .row button{flex:1;margin:0;padding:9px 10px}
#robe .ok{background:var(--gold);color:var(--ink)}#robe .no{background:#ffffff1f}
#robe small{color:#9fb3c8}
.robe-pad{position:fixed;inset:0;z-index:2;touch-action:none;cursor:grab}
.robe-on #prompt,.robe-on #cross,.robe-on #mapButton,.robe-on #apt .open{display:none!important}
`
const jackets=['Päike','Roos','Münt','Meri']
const select=(name,label,list,at)=>'<label>'+label+'<select name='+name+'>'+list.map((o,i)=>'<option value='+i+(i===at?' selected':'')+'>'+o+'</option>').join('')+'</select></label>'

export function wardrobe(w,rm=room){
  let root,pad,style,before,stand,rec,fit,spin=0,distance=2.7
  const p=w.p
  function tryOn(form){
    const n=k=>Number(form.elements[k]?.value??-1)
    const pick=Object.fromEntries(clothes.map(k=>[k,k==='fit'?fit():n(k)]))
    if(form.elements.kit)pick.kit=n('kit')
    p.look=n('look');p.profile=dressed(before.profile,pick);w.net.update()
  }
  function close(keep){
    if(!root)return
    if(keep){
      // Same storage as the join screen: the look, the clothes, and the gym kit per name.
      const {gym,kit,...plain}=p.profile
      saveProfile(plain)
      try{localStorage.setItem('look',String(p.look))}catch{}
      if(root.querySelector('[name=kit]'))saveGym(p.name,{...rec,kit:kit||rec.kit,keep:!!kit})
      w.toast('Uus riietus selga')
    }else{p.look=before.look;p.profile=before.profile}
    w.net.update()
    removeEventListener('keydown',key,true)
    root.remove();pad.remove();style.remove();document.body.classList.remove('robe-on')
    root=pad=style=before=fit=null
  }
  function key(e){
    if(document.querySelector('dialog[open]'))return
    e.stopPropagation()
    if(e.code==='Escape'){e.preventDefault();close(false)}
    else if(e.code==='Enter'){e.preventDefault();close(true)}
  }
  function open(item){
    if(root)return
    before={look:p.look,profile:p.profile};rec=gymRecord(p.name)
    // Face away from the wardrobe (a model faces -sin a, -cos a), so the camera in front looks into the room.
    p.a=Math.atan2(item.x-p.x,item.z-p.z);spin=0;distance=2.7
    stand={x:p.x,y:p.y,z:p.z,a:p.a}
    if(document.pointerLockElement)document.exitPointerLock()
    w.keys.clear();addEventListener('keydown',key,true)
    const prof=p.profile||{}
    style=document.createElement('style');style.textContent=CSS
    pad=document.createElement('div');pad.className='robe-pad'
    root=document.createElement('form');root.id='robe';root.lang='et'
    // Gym clothes once the player has trained or picked one in the gym.
    const gym=rec.n>0||rec.kit>0
    root.innerHTML='<h3>Riidekapp</h3><div class=appearance>'+
      select('look','Jaki värv',jackets,p.look)+select('gear','Peas',wear.gear,prof.gear)+
      select('bag','Kott',wear.bag,prof.bag)+select('jewel','Ehted',wear.jewel,prof.jewel)+
      (gym?select('kit','Trenniriided',kits.map(k=>k[0]),prof.kit||0):'')+
      '</div><small>Lohista pööramiseks · ratas suumib</small><div class=row><button type=submit class=ok>Kinnita</button><button type=button class=no>Loobu</button></div>'
    fit=fitFields(root.querySelector('[name=look]').parentElement,fitOf(prof))
    root.onchange=()=>tryOn(root)
    root.onsubmit=e=>{e.preventDefault();close(true)}
    root.querySelector('.no').onclick=()=>close(false)
    pad.onpointerdown=e=>{if(e.isPrimary)pad.setPointerCapture(e.pointerId)}
    pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))spin-=e.movementX*.012}
    pad.onwheel=e=>{e.preventDefault();distance=Math.max(1.6,Math.min(4.5,distance+e.deltaY*.004))}
    document.body.classList.add('robe-on')
    document.body.append(style,pad,root)
  }
  return {open,close,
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
