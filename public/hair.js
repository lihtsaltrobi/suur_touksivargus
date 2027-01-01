import {T,person,dispose} from './art.js'
import {cuts,dyes,gymFields,wear,slots,presetOf,presets} from './appearance.js'
import * as named from './name-store.js'
import {plain} from './plain.js'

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
// B857: a preset row and three slot rows (garment, colour), after the given element.
// Shared by the join screen and the wardrobe; returns a reader for the fit array.
const fitNames=[['top','Ülaosa'],['topColor','Värv'],['bottom','Alaosa'],['bottomColor','Värv'],['shoes','Jalanõud'],['shoeColor','Värv']]
export function fitFields(after,fit){
  const field=(name,text,list,at)=>{
    const label=document.createElement('label'),select=document.createElement('select')
    select.name=name;list.forEach((o,i)=>select.add(new Option(Array.isArray(o)?o[0]:o,i,false,i===at)))
    label.append(text,select);return label
  }
  const preset=field('preset','Komplekt',['Oma valik',...wear.outfit],presetOf(fit)+1)
  preset.className='wide'
  const rows=fitNames.map(([name,text],i)=>field(name,text,slots[i],fit[i]))
  const picks=rows.map(r=>r.lastChild),read=()=>picks.map(s=>Number(s.value))
  preset.lastChild.onchange=()=>{const v=presets[preset.lastChild.value-1];if(v)picks.forEach((s,i)=>s.value=v[i])}
  for(const s of picks)s.addEventListener('change',()=>preset.lastChild.value=presetOf(read())+1)
  after.after(preset,...rows)
  return read
}
export function saveProfile(profile){
  try{localStorage.setItem('appearance',JSON.stringify(profile))}catch{}
}
// B863: workouts and gym clothes, {n,kit,keep}; B1622: kept per identity on the server, this browser's copy per name
// (localStorage 'gym', {[name]:record}) until then and offline (name-store.js).
const noGym=()=>({n:0,kit:0,keep:false})
export function gymRecord(name){return named.load('gym',name,v=>v&&typeof v==='object'?v:noGym(),noGym)}
export function saveGym(name,rec){named.save('gym',name,rec)}
// The look the city sees: the workout count always, the clothes only if the player kept them on.
export const gymLook=name=>{const r=gymRecord(name);return gymFields({gym:r.n,kit:r.keep?r.kit:0})}

// Draw the two views only when the selection changes. The world renders
// immediately afterwards using the same WebGL context.
// alone (B2087): one face, half turned, as on a card; with full the whole figure by itself (B2412).
export function mirror(canvas,look,profile,renderer,full=false,alone=false){
  const x=full?(alone?1.08:1.2)*canvas.width/canvas.height:alone?.42:1.12,y=full?alone?1.08:1.2:alone?.42:.64
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-x,x,y,-y,.1,10)
  camera.position.set(0,full?alone?.94:1.02:alone?1.6:1.63,3)
  scene.background=new T.Color(full&&alone?0x273245:0x82c4c7)
  const key=new T.DirectionalLight(0xffefd6,2.1)
  key.position.set(3,5,4)
  scene.add(key,new T.HemisphereLight(0xffffff,0xb6bfe6,2))
  for(const side of alone?[-1]:[-1,1]){
    const actor=person(scene,look,profile)
    actor.rotation.y=(side<0?Math.PI:0)+.33
    actor.position.set(alone?0:(full ? .61 : .5)*side,!full&&profile.model ? .08 : 0,0)
    actor.userData.outline()
  }
  const src=renderer.domElement,scale=Math.min(src.width/canvas.width,src.height/canvas.height,1)
  const w=Math.floor(canvas.width*scale),h=Math.floor(canvas.height*scale)
  // B1707: in the bottom left corner of the game's canvas, 4× multisampled as the canvas itself no longer is (plain.js).
  plain(renderer,scene,camera,[0,0,w,h])
  renderer.oneSubmit?.send() // B2002: WebGPU: drawn now, not at the end of the frame
  canvas.getContext('2d').drawImage(src,0,src.height-h,w,h,0,0,canvas.width,canvas.height)
  dispose(scene)
}
