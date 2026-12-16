// Triinu baar (B846): pure parts of the 24/7 party, shared by the room and the tests.
// The bar is fictional. Its door is on the east facade of an OSM footprint on Rüütli tn in
// Tartu, between Raekoja plats and Küütri (© OpenStreetMap contributors, ODbL 1.0, 2026-12-16).
export const facade=[[117511.4,114761.6],[117519.2,114780.2]]
const [[x0,z0],[x1,z1]]=facade,len=Math.hypot(x1-x0,z1-z0)
// Outward normal points east onto the pedestrian street; a turns a group's +z onto it.
export const normal={x:(z1-z0)/len,z:-(x1-x0)/len}
export const door={x:(x0+x1)/2,z:(z0+z1)/2,a:Math.atan2(normal.x,normal.z)}
// The marker stands 2.4 m out from the door, on the street's paving.
export const marker={x:+(door.x+normal.x*2.4).toFixed(2),z:+(door.z+normal.z*2.4).toFixed(2)}

export const bpm=124,price=4
export const beatAt=seconds=>seconds*bpm/60
// Soft drinks and mocktails only: the fun is a short wobble of the camera.
export const drinks=['Rabarberilimonaad','Kali','Kama-kokteil','Mustsõstra spritz','Astelpaju mocktail','Piparmündi jäätee']
export const wobbleSeconds=6
// Sway of the camera, fading out over the wobble: a roll in radians and a sideways drift in metres.
export function wobble(age){
  if(!(age>=0&&age<wobbleSeconds))return {roll:0,drift:0}
  const k=(1-age/wobbleSeconds)**1.5
  return {roll:.07*k*Math.sin(age*2.1),drift:.18*k*Math.sin(age*1.3+.6)}
}

// Dance moves on the character joints from art.js person(): 1 bounce, 2 twist, 3 disco point.
export const moves=['','Hüppa','Twist','Disko']
const W=Math.PI
export function dance({body,legs,shins,arms},move,beat){
  const b=beat*W,up=Math.abs(Math.sin(b))
  body.rotation.x=0;body.rotation.z=0
  legs.forEach((l,i)=>{l.rotation.set(0,0,(i?1:-1)*.067);shins[i].rotation.x=-.055})
  arms.forEach(a=>a.rotation.set(0,0,0))
  if(move===1){
    // Bounce on every beat, knees giving, fist pumped on alternate beats.
    body.position.y=.06*up-.03;body.rotation.y=.12*Math.sin(b/2)
    legs.forEach((l,i)=>{l.rotation.x=.25*(1-up);shins[i].rotation.x=-.5*(1-up)})
    const k=Math.floor(beat)%2
    arms[k].rotation.x=2.5+.5*up;arms[k].rotation.z=(k?-1:1)*.25
    arms[1-k].rotation.x=.9;arms[1-k].rotation.z=(k?1:-1)*.2
  }else if(move===2){
    // Twist: hips turn against the shoulders on each beat, knees low.
    const s=Math.sin(b)
    body.position.y=-.05+.02*up;body.rotation.y=.45*s
    legs.forEach((l,i)=>{l.rotation.x=.3;l.rotation.y=-.4*s;shins[i].rotation.x=-.55})
    arms.forEach((a,i)=>{a.rotation.x=1+.35*s*(i?1:-1);a.rotation.z=(i?1:-1)*.5})
  }else if(move===3){
    // Disco: the right hand points up across, then down to the hip, two beats each.
    const high=Math.floor(beat/2)%2===0,s=Math.sin(b)
    body.position.y=.03*up;body.rotation.y=.2*s;body.rotation.z=.06*s
    arms[1].rotation.x=high?2.9:.5;arms[1].rotation.z=high?-.55:.35
    arms[0].rotation.x=.4;arms[0].rotation.z=-.3
    legs.forEach((l,i)=>{l.rotation.x=(i?1:-1)*.18*s;l.rotation.z=(i?1:-1)*(.1+.08*up)})
  }else body.position.y=.03*up
}

// Party music: four bars in A minor at 124 bpm, sixteenth steps, the lead on every other loop.
const chords=[[57,60,64],[57,60,64],[53,57,60],[55,59,62]],roots=[33,33,29,31]
const arp=[0,1,2,1,2,0,1,2]
export function beat(bar,step){
  const out=[],i=bar%4,lead=bar%8>=4
  if(step%4===0)out.push({v:'kick',g:.9})
  if(step%4===2)out.push({v:'hat',g:.28,open:true})
  else out.push({v:'hat',g:step%2?.09:.13})
  if(step===4||step===12)out.push({v:'clap',g:.4})
  if(step%4===2||step===15)out.push({v:'bass',n:roots[i]+(step===15?12:0),g:.32})
  if(step===0||step===3||step===10)out.push({v:'stab',n:chords[i],g:.1})
  if(lead&&step%2===0)out.push({v:'lead',n:chords[i][arp[(step/2)%8]]+12,g:.07})
  return out
}
