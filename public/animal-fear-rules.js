// B1187 (M120): street animals (road-art.js, animals.js kinds) react to people, cars and loud sounds. Pure rules for
// animal-fear.js and road-art.js, so node tests can check them.
// For each kind, the metres within which it runs from: one walking by (walk), one running or riding (fast), a moving
// car (car), and a loud sound at full strength (loud; louds scales it per sound). run: its speed on its trail while
// it runs off, in times its own; for: seconds it runs. A dog runs from none of the first three: it barks within bark.
export const kinds={
  hare:{walk:7,fast:14,car:12,loud:45,run:3.4,for:4},
  squirrel:{walk:4,fast:9,car:8,loud:30,run:3,for:3},
  cat:{walk:0,fast:5,car:6,loud:25,run:2.6,for:3},
  dog:{walk:0,fast:0,car:0,loud:20,run:2.2,for:2.5,bark:7}
}
export const louds={shot:1,blast:1.5,horn:.5,fight:.3}
// m/s above which a player counts as fast (a sprint, a bike), and a car as moving; above warp a player was moved
// (a teleport, a respawn), not running.
export const fastSpeed=5.5,carSpeed=2,barkAgain=4,warp=60
export const pace=v=>v>fastSpeed&&v<warp?'fast':'walk'
// What an animal of kind does about what, d metres off: 'run', 'bark' or null.
export function react(kind,what,d){
  const k=kinds[kind]
  if(!k||!Number.isFinite(d))return null
  if(what in louds){
    if(d<k.loud*louds[what])return kind==='dog'&&what!=='shot'&&what!=='blast'?'bark':'run'
    return null
  }
  if(k.bark&&(what==='fast'||what==='car'))return d<k.bark?'bark':null
  return d<(k[what]??0)?'run':null
}
// How a running animal's clock on its trail moves for each second: ahead at run times its pace, or back as fast.
export const scamper=(back,run)=>back?-(run+1):run-1
// A player's or car's speed from where it was a moment ago.
export const speedOf=(a,b,dt)=>dt>0?Math.hypot(b.x-a.x,b.z-a.z)/dt:0
