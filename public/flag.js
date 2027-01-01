import {group,box,orb,cyl,sign} from './art.js'
import {owns} from './venues.js'
import {audio} from './sound.js'
import {tower,flag as size,state,due,loudness,audible} from './flag-rules.js'
import {estonia} from './flags-rules.js'
import {flag} from './cloth-flags.js'

// B895: Pikk Hermann with its flag. The rules are in flag-rules.js.

// The tower itself, drawn by the tile it stands in.
export function hermann(t){
  const {x,z,h,r,pole}=tower
  if(!owns(t.x,t.z,x,z))return
  const y=t.height(x,z),g=group(t.g,x,y,z),stone=0xd8ccb2,dark=0xb9ab8e
  t.keep.push([x,z,r+3])
  // It stands on the edge of the hill, so the foot goes deep enough to meet the slope.
  cyl(g,dark,0,-3,0,r*2+1.9,8,r*2+1.9)
  // The thicker foot hides the castle's facade, whose outline runs around the tower.
  cyl(g,stone,0,9.2,0,r*2+1.4,18.4,r*2+1.4);cyl(g,dark,0,18.5,0,r*2+1.6,.4,r*2+1.6)
  cyl(g,stone,0,h/2,0,r*2,h,r*2)
  cyl(g,dark,0,h-3.2,0,r*2+.5,.5,r*2+.5)
  cyl(g,stone,0,h-1.4,0,r*2+1,3.2,r*2+1)
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,m=box(g,stone,Math.sin(a)*(r+.2),h+.7,Math.cos(a)*(r+.2),1.5,1.4,.6)
    m.rotation.y=a
  }
  for(let i=0;i<9;i++){
    const a=i*2.4,w=box(g,0x2b3140,Math.sin(a)*(r-.12),21+i*2.4,Math.cos(a)*(r-.12),.5,1.5,.4)
    w.rotation.y=a
  }
  cyl(g,0xf2f2ee,0,h+pole/2,0,.26,pole,.26);orb(g,0xffcb53,0,h+pole+.15,0,.5,.5,.5)
  sign(g,'Pikk Hermann',0,h+pole+4,0,17,3.3,'#202838','#ffffff',true)
  const line=Array.from({length:13},(_,i)=>[x+Math.sin(i*Math.PI/6)*(r+.2),z+Math.cos(i*Math.PI/6)*(r+.2)])
  // B1511: its top is the crown's (sniper.js puts the player up there); hermann marks it for the shot from the top.
  t.solids.push({line,x,z,h:y+h+.2,hermann:true,minX:x-r-.2,maxX:x+r+.2,minZ:z-r-.2,maxZ:z+r+.2})
}

// One brass note: two slightly detuned saws behind a filter that opens with the attack.
function brass({ctx,master},when,note,length,level){
  const t=ctx.currentTime+when,f=440*2**((note-69)/12),gain=ctx.createGain(),filter=ctx.createBiquadFilter()
  filter.type='lowpass';filter.frequency.setValueAtTime(f*1.5,t);filter.frequency.linearRampToValueAtTime(f*4,t+.07)
  gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(level,t+.04)
  gain.gain.setValueAtTime(level*.85,t+Math.max(.05,length*.8));gain.gain.linearRampToValueAtTime(0,t+length*1.02)
  filter.connect(gain);gain.connect(master)
  for(const [ratio,cents] of [[1,-4],[1,4],[.5,0]]){
    const o=ctx.createOscillator()
    o.type='sawtooth';o.frequency.value=f*ratio;o.detune.value=cents
    o.connect(filter);o.start(t);o.stop(t+length*1.05)
  }
}

// host: w, town, toast and world, where the flag hangs.
export function hoisting({w,town,toast,world}){
  const {x,z,h,pole}=tower,{p}=w
  // B2386: a cloth in the wind (cloth-flags.js), hoisted on its rope.
  const cloth=flag({on:world,at:[x,0,z],size:[size.w,size.h],mast:.13,look:estonia,moves:true,high:h+pole,shown:false})
  let next=0,told=''
  const status={phase:'',up:0,played:0}
  return {
    status,cloth,
    update(minutes){
      const s=state(minutes),d=Math.hypot(p.x-x,p.z-z),tile=town.current(x,z)
      status.phase=s.phase;status.up=s.up
      cloth.shown=s.phase!=='night'&&!!tile?.built&&d<900
      if(cloth.shown){
        const low=h+1.6+size.h,high=h+pole-.2
        cloth.at[1]=town.height(x,z)+low+(high-low)*s.up
      }
      const near=!w.game&&d<audible
      if(near&&told!==s.phase&&(s.phase==='raising'||s.phase==='lowering'))
        toast(s.phase==='raising'?'Päikesetõus · Pika Hermanni tornis heisatakse lipp':'Päikeseloojang · lipp langetatakse')
      told=s.phase
      if(s.phase!=='raising'){next=0;return}
      // Notes pass by unheard while the sound is off and go on from there once it is on.
      const ready=due(next,s.age),out=near&&audio()
      next=ready.next
      if(out)for(const n of ready.list){brass(out,Math.max(0,n.at-s.age),n.note,n.length,.1*loudness(d));status.played++}
    },
  }
}
