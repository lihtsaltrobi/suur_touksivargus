// B2386: every flag of the game is a cloth in the wind (docs/cloth.md). Whoever makes a thing with a flag says here where its mast stands and what the
// flag looks like: flag({...}). The cloth is reckoned in the core (cloth-loom.js, tuum/src/cloth.rs) and drawn with all the others in one mesh
// (cloth-show.js). Nothing here needs a page, so that the art and the tests can load it.

// size [out along the wind, down the mast] in metres. What a cloth of that size weighs, kg/m²: a large one is of stronger stuff.
export const weightOf=long=>.085+.011*Math.min(8,long)
// Fixed at the hoist's two corners, or below this length sewn round its staff.
export const SLEEVE=.9
// The grids: across and down, steps a picture, and from how many pixels of its length on.
export const LEVELS=[{nu:24,nv:16,steps:5,from:260,cost:10},{nu:12,nv:8,steps:5,from:56,cost:3},{nu:6,nv:4,steps:4,from:2.5,cost:1}]
// At most so many of the finest two at once (the nearest), so many in all, and what may be stepped in one picture (in the smallest's cost).
export const MOST=[1,12,64],BUDGET=20
export const pointsOf=({nu,nv})=>(nu+1)*(nv+1)
export const ROOM=LEVELS.reduce((n,l,i)=>n+pointsOf(l)*MOST[i],0)
// The grid for a flag `px` pixels long that has grid `was` (-1: none, out of sight): a grid is left a sixth later than it was taken, or one at the
// border would change to and fro.
export function levelOf(px,was=-1){
  for(let i=0;i<LEVELS.length;i++)if(px>=LEVELS[i].from*(was>=0&&was<=i?.84:1))return i
  return -1
}
// How much harder the wind blows h metres up than on the ground (wind-rules.js METRES is that of a man's height).
export const aloft=h=>Math.min(3,Math.max(1,h/1.5)**.28)

// What hangs in the game now. on: a WeakRef, so a tile, a bus or a room that is thrown away takes its flags with it.
export const flags=[]
let count=0
// A place and two directions of `from` in the measure of `on`, one of those it stands in (null: all the way up). Reads position, quaternion and
// scale, for the matrices are made only when the picture is drawn. into: nine numbers. Answers the last one passed.
export function carry(into,from,on=null){
  let o=from,last=from
  for(;o&&o!==on;last=o,o=o.parent){
    if(!o.matrixAutoUpdate&&o.matrix){
      const m=o.matrix.elements,[x,y,z]=into
      into[0]=m[0]*x+m[4]*y+m[8]*z+m[12];into[1]=m[1]*x+m[5]*y+m[9]*z+m[13];into[2]=m[2]*x+m[6]*y+m[10]*z+m[14]
      for(let k=3;k<9;k+=3){
        const a=into[k],b=into[k+1],c=into[k+2],u=m[0]*a+m[4]*b+m[8]*c,v=m[1]*a+m[5]*b+m[9]*c,w=m[2]*a+m[6]*b+m[10]*c,l=1/(Math.hypot(u,v,w)||1)
        into[k]=u*l;into[k+1]=v*l;into[k+2]=w*l
      }
      continue
    }
    const {position:p,quaternion:q,scale:s}=o,{x:X,y:Y,z:Z,w:W}=q
    into[0]*=s.x;into[1]*=s.y;into[2]*=s.z
    for(let k=0;k<9;k+=3){
      const x=into[k],y=into[k+1],z=into[k+2],a=2*(Y*z-Z*y),b=2*(Z*x-X*z),c=2*(X*y-Y*x)
      into[k]=x+W*a+Y*c-Z*b;into[k+1]=y+W*b+Z*a-X*c;into[k+2]=z+W*c+X*b-Y*a
    }
    into[0]+=p.x;into[1]+=p.y;into[2]+=p.z
  }
  return last
}
// A flag.
//   on     what it lives on: gone with it, hidden with it, moving with it. It must last: batch() and bake() empty the groups they join.
//   from   the group `at` is measured in, when that is another one below `on` (it may be emptied afterwards)
//   at     the upper corner on the mast's middle, [x, y, z]; up: the mast's way there
//   size   [length, height]; mast: its radius; look: a colour, a list of stripes from the top, a country of flags-rules.js, or {key, paint(ctx, w, h)}
//   moves  whether `on` moves (a car, a ship, somebody's hand): its way through the air is taken off the wind
//   still  indoors: no wind but a breath
//   high   metres above the ground (the height of the mast's top), for the wind; told anew for none
// What comes back may be changed: at, look, shown; drop() takes it down.
export function flag({on,from=on,at=[0,0,0],up=[0,1,0],size=[1.6,1],mast=.04,look=0xffffff,moves=false,still=false,high=8,weight=weightOf(size[0]),shown=true}){
  const p=[...at,...up,1,0,0]
  if(from!==on)carry(p,from,on)
  const f={ref:new WeakRef(on),at:p.slice(0,3),up:p.slice(3,6),size,mast,look,moves,still,high,weight,shown,seed:(count++*.618034)%1,own:null,drop(){f.gone=true}}
  flags.push(f)
  return f
}
