// The pure parts of dev/shots.mjs (before/after pictures) for node tests: the arguments, the named spots of
// dev/spots.json, a spot's camera pose and the grid sheet's layout. See docs/screenshots.md.
import {orbit,parseAt} from './debug-rules.js'

export const seasons=['winter','spring','summer','autumn']
export const weathers=['clear','rain','snow']
export const renderers=['webgl','webgpu','own','own-gl']
const flags={spots:1,out:1,after:1,before:1,time:1,season:1,weather:1,size:1,name:1,crop:1,add:1,at:1,cam:1,link:1,notes:1,shows:1,town:1,rows:1,max:1,renderer:1}
const switches={list:1,hud:1,'no-freeze':1,swiftshader:1,check:1,help:1,keep:1}
const num=s=>{const n=Number(s);if(!Number.isFinite(n))throw Error('not a number: '+s);return n}
const nums=(s,n,what)=>{const v=String(s).split(',').map(x=>x.trim()).filter(x=>x!=='').map(num);if(n&&!n.includes(v.length))throw Error(what+': '+n.join(' or ')+' numbers, comma-separated');return v}

// argv (without node and the script) to options. Unknown flags and bad values throw, so a typo is not ignored.
export function parseArgs(argv){
  const o={spots:[],out:'.debug/shots',time:'13:00',season:'summer',weather:'clear',size:[960,600],name:'',crop:null,rows:6,max:1800,renderer:'webgl'}
  for(let i=0;i<argv.length;i++){
    const a=argv[i]
    if(!a.startsWith('--'))throw Error('unexpected argument '+a+' (flags start with --)')
    let k=a.slice(2),v=null
    if(k.includes('=')){v=k.slice(k.indexOf('=')+1);k=k.slice(0,k.indexOf('='))}
    if(switches[k]){o[k]=true;continue}
    if(!flags[k])throw Error('unknown flag --'+k)
    if(v===null){v=argv[++i];if(v===undefined||v.startsWith('--')&&!/^--?\d/.test(v))throw Error('--'+k+' needs a value')}
    o[k]=v
  }
  if(typeof o.spots==='string')o.spots=o.spots.split(',').map(s=>s.trim()).filter(Boolean)
  if(!/^\d{1,2}:\d{2}$/.test(o.time)||+o.time.split(':')[0]>23||+o.time.split(':')[1]>59)throw Error('--time HH:MM')
  if(!seasons.includes(o.season))throw Error('--season '+seasons.join('|'))
  if(!weathers.includes(o.weather))throw Error('--weather '+weathers.join('|'))
  // One for both sides, or before's and after's: webgl,webgpu.
  const [first,second=first,...more]=o.renderer.split(',');o.renderer=second;o.rendererBefore=first
  if(more.length||!renderers.includes(first)||!renderers.includes(second))throw Error('--renderer '+renderers.join('|')+', or two of them for before,after')
  if([first,second].includes('webgpu')&&o.swiftshader)throw Error('--renderer webgpu needs the graphics card, not --swiftshader')
  if(o.weather==='snow'&&o.season!=='winter')throw Error('snow falls only in winter (--season winter)')
  if(typeof o.size==='string'){const m=/^(\d{3,4})x(\d{3,4})$/.exec(o.size);if(!m)throw Error('--size WxH, e.g. 960x600');o.size=[+m[1],+m[2]]}
  if(typeof o.crop==='string')o.crop=cropOf(o.crop)
  o.rows=Math.max(1,Math.min(20,Math.round(num(o.rows))))
  o.max=Math.max(400,Math.min(1800,Math.round(num(o.max))))
  if(o.name&&!/^[\w.-]{1,40}$/.test(o.name))throw Error('--name: letters, digits, . _ - only')
  if(o.add!=null){
    if(!validName(o.add))throw Error('--add name: lower-case words joined by -')
    const given=['at','cam','link'].filter(k=>o[k]!=null)
    if(given.length!==1)throw Error('--add needs one of --at x,z[,dist,heading,pitch], --cam x,y,z,yaw,pitch or --link URL-with-?at=')
  }
  if(o.at!=null)o.at=nums(o.at,[2,3,4,5],'--at x,z[,dist,heading,pitch]')
  if(o.cam!=null)o.cam=nums(o.cam,[5],'--cam x,y,z,yaw,pitch')
  if(o.link!=null){const at=parseAt(new URL(o.link,'http://x').search);if(!at?.cam)throw Error('--link: a debug link whose ?at= has the free camera (8 numbers; F9 on, then "Kopeeri link")');o.cam=[at.cam.x,at.cam.y,at.cam.z,at.cam.yaw,at.cam.pitch]}
  return o
}
// x,y,w,h as fractions of the picture (all ≤ 1) or pixels.
export function cropOf(text){
  const v=nums(text,[4],'--crop x,y,w,h')
  if(v.some(n=>n<0)||v[2]<=0||v[3]<=0)throw Error('--crop: non-negative x,y and positive w,h')
  return v
}
export function cropPixels(crop,[w,h]){
  if(!crop)return null
  const frac=crop.every(n=>n<=1)
  const [x,y,cw,ch]=frac?[crop[0]*w,crop[1]*h,crop[2]*w,crop[3]*h]:crop
  const X=Math.max(0,Math.min(w-1,Math.round(x))),Y=Math.max(0,Math.min(h-1,Math.round(y)))
  return {x:X,y:Y,width:Math.max(1,Math.min(w-X,Math.round(cw))),height:Math.max(1,Math.min(h-Y,Math.round(ch)))}
}

export const validName=n=>typeof n==='string'&&/^[a-z0-9]+(-[a-z0-9]+)*$/.test(n)&&n.length<=40
const finite=v=>typeof v==='number'&&Number.isFinite(v)
// Problems with the spot file, as lines of text; none means it is fine.
export function checkSpots(file){
  const out=[],seen=new Set()
  if(!file||!Array.isArray(file.spots))return ['no "spots" list']
  file.spots.forEach((s,i)=>{
    const at=`spot ${i+1} (${s?.name??'?'})`
    if(!validName(s?.name))out.push(at+': name must be lower-case words joined by -')
    else if(seen.has(s.name))out.push(at+': name used twice')
    seen.add(s?.name)
    const look=Array.isArray(s?.look),cam=Array.isArray(s?.cam)
    if(look===cam)out.push(at+': give exactly one of look [x,z,dist,heading,pitch] or cam [x,y,z,yaw,pitch]')
    if(look&&(s.look.length!==5||!s.look.every(finite)))out.push(at+': look is [x,z,dist,heading,pitch]')
    if(look&&(s.look[2]<=0||s.look[2]>2000||s.look[4]<-89||s.look[4]>89))out.push(at+': look dist 0…2000 m, pitch -89…89°')
    if(cam&&(s.cam.length!==5||!s.cam.every(finite)))out.push(at+': cam is [x,y,z,yaw,pitch]')
    if(s?.lift!==undefined&&!finite(s.lift))out.push(at+': lift is metres above the ground')
    if(s?.ground!==undefined&&(!finite(s.ground)||!look))out.push(at+': ground (the target\'s ground height, so the pose is final before the tiles load) goes with look')
    if(s?.run!==undefined&&!(finite(s.run)&&s.run>0&&s.run<=300))out.push(at+': run is 1…300 game seconds of traffic before the freeze')
    if(s?.player!==undefined&&!(Array.isArray(s.player)&&s.player.length===2&&s.player.every(finite)))out.push(at+': player is [x,z], where the player stands (out of the picture)')
    if(s?.time!==undefined&&!/^([01]?\d|2[0-3]):[0-5]\d$/.test(s.time))out.push(at+': time is HH:MM')
    if(typeof s?.shows!=='string'||!s.shows.trim())out.push(at+': shows says what is in the picture')
    if(s?.crop!==undefined)try{cropOf(s.crop.join(','))}catch(e){out.push(at+': '+e.message)}
    for(const k of Object.keys(s||{}))if(!['name','town','look','cam','lift','ground','time','run','player','shows','notes','crop'].includes(k))out.push(at+': unknown field '+k)
  })
  return out
}
// The free camera for a spot: cam as given, or orbit() round the look target standing on ground height y
// (lift metres higher, e.g. 1 for a car's windows). spot.ground, when known, wins: then the pose is final before
// the tiles load, and traffic that waits out of the camera's sight (city.js watched) is the same in every run.
export function poseOf(spot,ground=0){
  if(Number.isFinite(spot.ground))ground=spot.ground
  if(spot.cam){const [x,y,z,yaw,pitch]=spot.cam;return {x,y,z,yaw,pitch}}
  const [x,z,dist,heading,pitch]=spot.look
  return orbit({x,y:ground+(spot.lift||0),z},dist,heading,pitch)
}
// The spot's target on the map (where its tiles must be built).
export const targetOf=spot=>spot.look?{x:spot.look[0],z:spot.look[1]}:{x:spot.cam[0],z:spot.cam[2]}
// A new spot from --add's options.
export function spotFrom(o){
  const s={name:o.add}
  if(o.town)s.town=o.town
  if(o.cam)s.cam=o.cam.map(v=>Math.round(v*1000)/1000)
  else{const [x,z,dist=60,heading=0,pitch=30]=o.at;s.look=[x,z,dist,heading,pitch]}
  s.shows=o.shows||o.notes||o.add.replace(/-/g,' ')
  if(o.notes&&o.shows)s.notes=o.notes
  return s
}
// One spot a line, so a diff shows which spot changed.
export const formatSpots=file=>'{\n'+Object.entries(file).filter(([k])=>k!=='spots').map(([k,v])=>`  ${JSON.stringify(k)}: ${JSON.stringify(v)},\n`).join('')+
  '  "spots": [\n'+file.spots.map(s=>'    '+JSON.stringify(s)).join(',\n')+'\n  ]\n}\n'

// The before|after sheet: one row per picture, a label band above each, columns before and after (or one).
// Scaled so the sheet is at most max pixels wide; rows go onto several sheets of at most perSheet rows.
export function gridLayout({rows,cols,w,h,max=1800,label=26,gap=6,head=30,perSheet=6}){
  const scale=Math.min(1,(max-gap*(cols+1))/(cols*w))
  const cw=Math.floor(w*scale),ch=Math.floor(h*scale),width=cols*cw+gap*(cols+1)
  const sheets=[]
  for(let first=0;first<rows;first+=perSheet){
    const n=Math.min(perSheet,rows-first),cells=[]
    for(let r=0;r<n;r++)for(let c=0;c<cols;c++)cells.push({row:first+r,col:c,x:gap+c*(cw+gap),y:head+r*(ch+label+gap)+label,w:cw,h:ch,labelY:head+r*(ch+label+gap)})
    sheets.push({width,height:head+n*(ch+label+gap),cells})
  }
  return {scale,cw,ch,width,sheets}
}
// A picture's name on disk: tag-spot-side.png.
export const fileName=(tag,spot,side,suffix='')=>[tag,spot,side].filter(Boolean).join('-')+suffix+'.png'
