// B1135 (M053): the cinematic camera: shots that cut every few seconds, as a film would. Pure rules for cinema.js.
export const shots={ride:['roadside','high','low','side'],foot:['orbit','front','wide']}
// How long a shot lasts, and how far a vehicle may get from a camera standing by the road before it cuts.
export const life={min:4,max:7,far:48}
// The lens of each shot (vertical field of view in degrees): long from the roadside, wide down low.
export const lens={roadside:30,high:45,low:64,side:48,orbit:50,front:55,wide:36}
export const pick=(list,last,r)=>{const choices=list.filter(s=>s!==last);return choices[Math.min(choices.length-1,Math.floor(r*choices.length))]}
// Where a shot puts the camera for a target t {x,y,z,a,speed} (forward is (-sin a, -cos a)) on side +1 (right) or
// -1. A fixed shot stands still at x,y,z; the others ride along at dx,dy,dz from the target.
export function place(type,t,side,r=.5){
  const fx=-Math.sin(t.a),fz=-Math.cos(t.a),rx=Math.cos(t.a)*side,rz=-Math.sin(t.a)*side
  const at=(f,s,y,fixed)=>fixed?{x:t.x+fx*f+rx*s,y:t.y+y,z:t.z+fz*f+rz*s,fixed:true}:{dx:fx*f+rx*s,dy:y,dz:fz*f+rz*s,fixed:false}
  switch(type){
    case 'roadside':return at(Math.min(40,14+Math.abs(t.speed||0)*1.6),5+4*r,1.1,true)
    case 'high':return at(-14,6,16,false)
    case 'low':return at(3.4,1.5,.45,false)
    case 'side':return at(0,7,1.4,false)
    case 'front':return at(3.4,.9,1.2,false)
    case 'wide':return at(-6,14,3,true)
    default:return {orbit:true,radius:5,y:1.6,turn:.15,from:t.a+side*Math.PI/2+r}
  }
}
export const over=(shot,age,dist)=>age>shot.life||shot.fixed&&dist>life.far
export const length=r=>life.min+(life.max-life.min)*r
