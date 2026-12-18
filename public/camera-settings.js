// B1132, B1133: the view settings (camera-settings-rules.js), kept in this browser and set with sliders at the top
// of the Controls panel (H). input.js turns the view by lookSpeed and invertY, view.js and ride-camera.js shake it
// by shakeAmount. B1131: levelHorizon keeps the horizon straight in every view, the plane's cockpit and the shaking
// chase camera too.
import {percent,range} from './camera-settings-rules.js'
import {onSetup,testApi} from './game.js'

const saved=k=>{try{return localStorage.getItem(k)}catch{return null}}
const flags=['invertY','levelHorizon']
const state={lookSpeed:percent('lookSpeed',saved('lookSpeed')),shake:percent('shake',saved('shake')),deadZone:percent('deadZone',saved('deadZone')),invertY:saved('invertY')==='1',levelHorizon:saved('levelHorizon')==='1'}
export const lookSpeed=()=>state.lookSpeed
export const invertY=()=>state.invertY
export const shakeAmount=()=>state.shake/100
export const levelHorizon=()=>state.levelHorizon
export const deadZone=()=>state.deadZone/100 // B1175
export function set(name,v){
  const flag=flags.includes(name)
  state[name]=flag?!!v:percent(name,v)
  try{localStorage.setItem(name,flag?(state[name]?'1':'0'):String(state[name]))}catch{}
}
const slider=(name,label)=>{const [lo,hi]=range[name];return '<p class="volume"><label>'+label+' <input type="range" data-view="'+name+'" min="'+lo+'" max="'+hi+'" step="5" value="'+state[name]+'"> <output>'+state[name]+' %</output></label></p>'}
const row=()=>'<div class=viewSettings>'+slider('lookSpeed','Vaate tundlikkus')+'<p><label><input type="checkbox" data-view="invertY"'+(state.invertY?' checked':'')+'> Vaade üles-alla vastupidi</label></p>'+slider('shake','Kaamera raputus')+'<p><label><input type="checkbox" data-view="levelHorizon"'+(state.levelHorizon?' checked':'')+'> Horisont alati otse</label></p>'+slider('deadZone','Puldi surnud tsoon')+'</div>'
onSetup(()=>{
  document.addEventListener('input',e=>{
    const name=e.target.dataset?.view
    if(!name)return
    set(name,e.target.type==='checkbox'?e.target.checked:e.target.value)
    const out=e.target.nextElementSibling;if(out?.tagName==='OUTPUT')out.textContent=state[name]+' %'
  })
  document.getElementById('keys')?.addEventListener('click',()=>queueMicrotask(()=>{
    const box=document.querySelector('#panel[open] #controlsSettings')
    if(box&&!box.querySelector('.viewSettings'))box.insertAdjacentHTML('beforeend',row())
  }))
})
testApi({viewSettings:{get state(){return {...state}},set}})
