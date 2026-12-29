// B1132, B1133: the view settings (camera-settings-rules.js), kept in this browser and set in the
// settings (H). input.js turns the view by lookSpeed and invertY, view.js and ride-camera.js shake it
// by shakeAmount. B1131: levelHorizon keeps the horizon straight in every view, the plane's cockpit and the shaking
// chase camera too.
import {percent,range} from './camera-settings-rules.js'
import {setting} from './settings-list.js' // B2040
import {testApi} from './game.js'

const saved=k=>{try{return localStorage.getItem(k)}catch{return null}}
const flags=['invertY','levelHorizon']
const state={lookSpeed:percent('lookSpeed',saved('lookSpeed')),shake:percent('shake',saved('shake')),deadZone:percent('deadZone',saved('deadZone')),rumble:percent('rumble',saved('rumble')),invertY:saved('invertY')==='1',levelHorizon:saved('levelHorizon')==='1'}
export const lookSpeed=()=>state.lookSpeed
export const invertY=()=>state.invertY
export const shakeAmount=()=>state.shake/100
export const levelHorizon=()=>state.levelHorizon
export const deadZone=()=>state.deadZone/100 // B1175
export const rumbleAmount=()=>state.rumble/100 // B2141
export function set(name,v){
  const flag=flags.includes(name)
  state[name]=flag?!!v:percent(name,v)
  try{localStorage.setItem(name,flag?(state[name]?'1':'0'):String(state[name]))}catch{}
}
const slider=(name,o)=>{const [least,most]=range[name];setting({id:name,range:[least,most,5],now:()=>state[name],pick:v=>set(name,v),reset:()=>set(name,range[name][2]),...o})}
const flag=(name,o)=>setting({id:name,now:()=>state[name],pick:v=>set(name,v),reset:()=>set(name,false),...o})
slider('lookSpeed',{tab:'kaamera',order:10,name:'Vaate tundlikkus',help:'Kui kiiresti vaade hiire, pulga või näpuga pöörab.'})
flag('invertY',{tab:'kaamera',order:20,name:'Üles-alla vastupidi',help:'Üles lükates vaatad alla, nagu lennukis.'})
slider('shake',{tab:'kaamera',order:30,name:'Kaamera raputus',help:'Null jätab pildi löögi ja avarii ajal paigale.'})
flag('levelHorizon',{tab:'kaamera',order:40,name:'Horisont alati otse',help:'Kaamera ei kaldu kurvis ega lennukis. Aitab, kui pea käib ringi.'})
slider('deadZone',{tab:'pult',order:10,name:'Puldi surnud tsoon',help:'Suurenda, kui tegelane kõnnib ise, ilma et pulka puudutad.'})
slider('rumble',{tab:'pult',order:15,name:'Puldi värin',help:'Tee, mootor, lasud ja löögid käes tunda. Null lülitab värina välja.'})
testApi({viewSettings:{get state(){return {...state}},set}})
