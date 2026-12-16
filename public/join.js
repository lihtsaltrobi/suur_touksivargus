import {colors,person,vehicle,dispose,group} from './art.js'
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
  const stage=group(scene)
  const bolt=vehicle(stage,'Bolt')
  const park=local(11.62,6.12)
  bolt.position.set(park.x,.09,park.z);bolt.rotation.y=-1.24
  let actor,frame
  function select(){
    if(actor)dispose(actor)
    p.look=options.findIndex(o=>o.checked)
    actor=person(stage,p.look)
    actor.position.set(p.x,p.y,p.z)
    actor.userData.outline()
  }
  select()
  for(const o of options)o.onchange=select
  sun.position.set(p.x+5,35,p.z+55)
  sun.target.position.copy(actor.position)
  const preview=now=>{
    const portrait=innerWidth<700&&innerHeight>innerWidth
    const d=portrait?4.38:2.79,a=p.a
    const dx=Math.sin(a),dz=Math.cos(a)
    camera.position.set(p.x+d*dx,1.31,p.z+d*dz)
    camera.rotation.set(-.065,a,0,'YXZ')
    camera.setViewOffset(innerWidth,innerHeight,portrait?0:-innerWidth*.177,portrait?innerHeight*.23:0,innerWidth,innerHeight)
    actor.rotation.y=a+Math.PI-.29+.055*Math.sin(now*.001)
    actor.userData.animate(now*.001,false,false,false)
    town.update(p.x,p.z,now/1000)
    const labels=town.tiles.get('0,0')?.g.getObjectsByProperty('isSprite',true).filter(o=>o.userData.marker)||[]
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
      resolve()
    }
  })
  cancelAnimationFrame(frame)
  dispose(stage);camera.clearViewOffset()
  form.remove();document.body.classList.remove('joining')
}