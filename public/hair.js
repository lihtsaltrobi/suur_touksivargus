import {T,person,dispose} from './art.js'
import {cuts,dyes} from './appearance.js'

export function hairFields(form,profile){
  const {hair}=form.elements
  for(const name of cuts)hair.add(new Option(name))
  hair.selectedIndex=profile.hair
  const palette=form.querySelector('.dyes')
  for(const [i,[name,color]] of dyes.entries()){
    const input=document.createElement('input')
    input.type='radio';input.name='hairColor';input.value=i
    input.setAttribute('aria-label',name);input.title=name
    input.style.backgroundColor='#'+color.toString(16).padStart(6,'0')
    input.checked=i===profile.hairColor
    palette.append(input)
  }
  return ()=>({hair:hair.selectedIndex,hairColor:Number(form.elements.hairColor.value)})
}
export function saveProfile(profile){
  try{localStorage.setItem('appearance',JSON.stringify(profile))}catch{}
}

// Draw the two views only when the selection changes. The world renders
// immediately afterwards using the same WebGL context.
export function mirror(canvas,look,profile,renderer){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1.12,1.12,.64,-.64,.1,10)
  camera.position.set(0,1.63,3)
  scene.background=new T.Color(0x82c4c7)
  const key=new T.DirectionalLight(0xffefd6,2.1)
  key.position.set(3,5,4)
  scene.add(key,new T.HemisphereLight(0xffffff,0xb6bfe6,2))
  for(const side of [-1,1]){
    const actor=person(scene,look,profile)
    actor.rotation.y=(side<0?Math.PI:0)+.33
    actor.position.set(.5*side,profile.model?.08:0,0)
    actor.userData.outline()
  }
  const src=renderer.domElement,scale=Math.min(src.width/canvas.width,src.height/canvas.height,1)
  const w=Math.floor(canvas.width*scale),h=Math.floor(canvas.height*scale)
  const ratio=renderer.getPixelRatio()
  renderer.setViewport(0,0,w/ratio,h/ratio)
  renderer.render(scene,camera)
  canvas.getContext('2d').drawImage(src,0,src.height-h,w,h,0,0,canvas.width,canvas.height)
  renderer.setViewport(0,0,src.width/ratio,src.height/ratio)
  dispose(scene)
}