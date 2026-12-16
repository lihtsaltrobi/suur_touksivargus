import {colors,person,vehicle,dispose,group} from './art.js'
import {appearance} from './appearance.js'
import {hairFields,saveProfile} from './hair.js'
import {local} from './city.js'

// The actual world and models double as the character preview. Only connect
// the WebSocket once the player confirms, so previews never occupy a slot.
export async function join({p,scene,town,renderer,camera,sun}){
  const form=document.querySelector('#join'),input=form.elements.nickname
  const options=[...form.querySelectorAll('input[name=character]')]
  try{
    input.value=localStorage.getItem('name')||''
    p.look=Number(localStorage.getItem('look'))&3
  }catch{}
  options.forEach((o,i)=>o.parentElement.style.setProperty('--swatch','#'+colors[i].toString(16).padStart(6,'0')))
  options[p.look].checked=true
  const fields=[...form.querySelectorAll('select')]
  let profile
  try{profile=JSON.parse(localStorage.getItem('appearance'))}catch{}
  profile=appearance(profile,p.look)
  const hair=hairFields(form,profile)
  for(const field of fields)field.selectedIndex=profile[field.name]
  const stage=group(scene)
  const bolt=vehicle(stage,'Bolt')
  const park=local(11.62,6.12)
  bolt.position.set(park.x,.09,park.z);bolt.rotation.y=-1.24
  let actor,frame,turn=0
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
    p.profile={...hair(),...Object.fromEntries(fields.map(f=>[f.name,f.selectedIndex]))}
    actor=person(stage,p.look,p.profile)
    actor.position.set(p.x,p.y,p.z)
    actor.userData.outline()
  }
  select()
  form.onchange=select
  sun.position.set(p.x+5,35,p.z+55)
  sun.target.position.copy(actor.position)
  const preview=now=>{
    const portrait=innerWidth<700&&innerHeight>innerWidth
    const d=portrait?4.38:2.79,a=p.a
    const dx=Math.sin(a),dz=Math.cos(a)
    camera.position.set(p.x+d*dx,1.31,p.z+d*dz)
    camera.rotation.set(-.065,a,0,'YXZ')
    camera.setViewOffset(innerWidth,innerHeight,portrait?0:-innerWidth*.177,portrait?innerHeight*.23:0,innerWidth,innerHeight)
    actor.rotation.y=a+Math.PI-.29+turn+.055*Math.sin(now*.001)
    actor.userData.animate(now*.001,false,false,false)
    town.update(p.x,p.z,now/1000)
    const labels=town.tiles.get('0,0')?.g?.getObjectsByProperty('isSprite',true).filter(o=>o.userData.marker)||[]
    for(const label of labels)label.visible=false
    renderer.render(scene,camera)
    for(const label of labels)label.visible=true
    frame=requestAnimationFrame(preview)
  }
  frame=requestAnimationFrame(preview)
  form.hidden=false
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
      p.name=name
      try{
        localStorage.setItem('name',name)
        localStorage.setItem('look',String(p.look))
      }catch{}
      saveProfile(p.profile)
      resolve()
    }
  })
  previewEvents.abort()
  cancelAnimationFrame(frame)
  dispose(stage);camera.clearViewOffset()
  form.remove();document.body.classList.remove('joining')
}