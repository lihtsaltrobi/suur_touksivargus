import {colors,person,vehicle,dispose,group} from './art.js'
import {appearance,wear,jewelFor,body,bodyOf,bodyDefaults} from './appearance.js'
import {hairFields,gymLook,fitFields} from './hair.js'
import {local} from './city.js'
import {startPicker} from './start-map.js'
import {wearing,keepLook} from './season-wear.js'
import {gears} from './outfit.js' // B2082
import {joinTabs} from './join-tabs.js'
import {classic,visitor} from './join-booth-rules.js'
import {openBooth} from './join-booth.js'
import {joinPad} from './join-pad.js'
import {keepDraft,takeDraft,filled} from './join-draft.js' // B2040
import {leaving} from './settings-list.js'
import {openSettings} from './settings-window.js'
import {welcomeLight} from './view.js' // B1989
import {plain} from './plain.js' // B1707: the preview keeps its smoothed edges

// B1620: true when this browser had no look of its own and the player joined with the screen's defaults untouched:
// then the look the server kept for this identity (main.js, resume.js kept) is taken instead.
export let blank=false
// B2008: the player went on without changing the name or the look: then another device's newer ones are taken.
export let untouched=false
// The actual world and models double as the character preview. Only connect
// the WebSocket once the player confirms, so previews never occupy a slot.
export async function join({p,scene,town,renderer,camera,sun,skip}){
  const form=document.querySelector('#join'),input=form.elements.nickname
  const options=[...form.querySelectorAll('input[name=character]')]
  try{
    input.value=localStorage.getItem('name')||''
    p.look=Number(localStorage.getItem('look'))&3
  }catch{}
  options.forEach((o,i)=>o.parentElement.style.setProperty('--swatch','#'+colors[i].toString(16).padStart(6,'0')))
  options[p.look].checked=true
  const fields=[...form.querySelectorAll('.appearance select')]
  let profile,own=true
  try{own=localStorage.getItem('appearance')!==null;profile=JSON.parse(localStorage.getItem('appearance'))}catch{}
  profile=appearance(wearing(profile),p.look) // B873: in the clothes of the season's set, if it has one
  // B1074: height, weight and shape are lists of their own (body), for a man or a woman alike.
  for(const field of fields)for(const name of field.name==='gear'?gears(profile):wear[field.name]||body[field.name]||[])field.add(new Option(name))
  const hair=hairFields(form,profile)
  for(const field of fields)field.selectedIndex=profile[field.name]??bodyOf(profile)[field.name]
  const fit=fitFields(form.elements.jewel.parentElement,profile.fit)
  // A session resume (resume.js) with a saved name skips the screen and keeps the saved profile. True means skipped.
  const saved=input.value.trim().replace(/\s+/g,' ')
  // B2040: a reload from the settings of this very screen comes back to it, whatever this tab played before.
  const draft=takeDraft()
  if(skip&&saved&&!draft){
    p.name=saved;p.profile={...hair(),...Object.fromEntries(fields.map(f=>[f.name,f.selectedIndex])),fit:fit(),...gymLook(saved)}
    form.remove();document.body.classList.remove('joining');return true
  }
  // B1916: a returning player only goes on, a new one gets the photo booth (join-booth.js); the tools' ?test keeps the form.
  const kind=classic(location.search)?'form':visitor(saved)
  if(kind==='form')joinTabs(form) // B1649: the look on tabs, one group at a time
  const start=startPicker(form) // B1482: where to start
  const stage=group(scene)
  const bolt=vehicle(stage,'Bolt')
  const park=local(11.62,6.12)
  bolt.position.set(park.x,.09,park.z);bolt.rotation.y=-1.24
  let actor,frame,booth,turn=0
  const pad=joinPad(form) // B1982
  const canvas=renderer.domElement,previewEvents=new AbortController()
  canvas.addEventListener('pointerdown',e=>{
    if(e.isPrimary&&e.button===0)canvas.setPointerCapture(e.pointerId)
  },{signal:previewEvents.signal})
  canvas.addEventListener('pointermove',e=>{
    if(canvas.hasPointerCapture(e.pointerId))turn+=e.movementX*.015
  },{signal:previewEvents.signal})
  function select(){
    if(actor)dispose(actor)
    p.look=options.findIndex(o=>o.checked)
    p.profile={...hair(),...Object.fromEntries(fields.map(f=>[f.name,f.selectedIndex])),fit:fit()}
    actor=person(stage,p.look,p.profile)
    actor.position.set(p.x,p.y,p.z)
    actor.userData.outline()
  }
  select()
  const first=JSON.stringify([p.look,p.profile])
  form.onchange=e=>{
    // Switching between man and woman swaps the default jewellery too.
    const {model,jewel}=form.elements
    if(e.target===model&&jewel.selectedIndex===jewelFor(1-model.selectedIndex))jewel.selectedIndex=jewelFor(model.selectedIndex)
    // B1074: so do the height and the weight, while they are at the other model's default.
    if(e.target===model)for(const k of ['tall','mass'])if(form.elements[k].selectedIndex===bodyDefaults[1-model.selectedIndex][k])form.elements[k].selectedIndex=bodyDefaults[model.selectedIndex][k]
    select()
  }
  sun.position.set(p.x+5,35,p.z+55)
  sun.target.position.copy(actor.position)
  const preview=now=>{
    pad.frame(now)
    actor.userData.animate(now*.001,false,false,false)
    if(booth)booth.frame(now)
    else{
      const portrait=innerWidth<700&&innerHeight>innerWidth
      const d=portrait?6:2.79,a=p.a
      const dx=Math.sin(a),dz=Math.cos(a)
      camera.position.set(p.x+d*dx,1.31,p.z+d*dz)
      camera.rotation.set(-.065,a,0,'YXZ')
      camera.setViewOffset(innerWidth,innerHeight,portrait?0:-innerWidth*.177,portrait?innerHeight*.27:0,innerWidth,innerHeight)
      actor.rotation.y=a+Math.PI-.29+turn+.055*Math.sin(now*.001)
    }
    town.update(p.x,p.z,now/1000)
    const labels=town.tiles.get('0,0')?.g?.getObjectsByProperty('isSprite',true).filter(o=>o.userData.marker)||[]
    for(const label of labels)label.visible=false
    welcomeLight();plain(renderer,scene,camera)
    booth?.drawn()
    for(const label of labels)label.visible=true
    frame=requestAnimationFrame(preview)
  }
  frame=requestAnimationFrame(preview)
  form.hidden=false
  if(kind!=='form')booth=openBooth({form,p,stage,camera,renderer,kind,ride:bolt,actor:()=>actor})
  if(draft){
    if(booth)booth.resume(draft);else{filled(form,draft.fields);select()}
  }
  const settings=document.createElement('button');settings.type='button';settings.className='settings';settings.textContent='Seaded';settings.onclick=()=>openSettings()
  form.append(settings)
  const away=()=>keepDraft(form);leaving.add(away)
  input.oninput=()=>input.setCustomValidity('')
  await new Promise(resolve=>{
    form.onsubmit=e=>{
      e.preventDefault()
      const name=input.value.trim().replace(/\s+/g,' ')
      if(!name){
        input.setCustomValidity('Sisesta mängijanimi')
        input.reportValidity()
        return
      }
      p.name=name;untouched=name===saved&&JSON.stringify([p.look,p.profile])===first
      blank=!own&&JSON.stringify([p.look,p.profile])===first // B1620: before keepLook stores this look
      try{
        localStorage.setItem('name',name)
        localStorage.setItem('look',String(p.look))
      }catch{}
      keepLook(p.profile) // B873: into the set worn now
      p.profile={...p.profile,...gymLook(name)}
      resolve()
    }
  })
  leaving.delete(away);previewEvents.abort();booth?.close();pad.close()
  cancelAnimationFrame(frame)
  dispose(stage);camera.clearViewOffset()
  start.apply(p)
  form.remove();document.body.classList.remove('joining')
}