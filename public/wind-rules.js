// B1258 (M198): the city's one wind. Its way turns slowly and its gusts run over the city as waves; both are pure
// functions of the shared clock, its strength of the shared weather and the hour, so every player has the same wind at
// the same place, and everything that moves in it asks here: trees and grass (gust), smoke, dust and leaves
// (blaze-rules.js breeze), the mist (volfog-rules.js), the rain's slant (weather.js), the water (sea.js), the flags, the
// sail, the glider and the ears (whoosh.js). wind.js keeps `air`, the wind now.
//
// The way it mostly blows (x east, z south): from the west-north-west.
const long=Math.hypot(.94,.34),ax=.94/long,az=.34/long,TAU=2*Math.PI
export const MOSTLY={x:ax,z:az}
// The air's road: SPEED metres a second along that way, and swinging across it, [period in s, metres across a metre along].
// The way of the wind is the way of that road, so what drifts with it (the gusts) and what points along it agree.
export const SPEED=8,TURNS=[[2640,.95],[977,.4]]
// How far the air has moved since second 0 of the clock, metres [x, z].
export function travel(t,out=[0,0]){
  let c=0
  for(const [period,k] of TURNS)c+=k*period/TAU*Math.sin(t%period*TAU/period)
  out[0]=SPEED*(ax*t-az*c);out[1]=SPEED*(az*t+ax*c)
  return out
}
// The way it blows to at t, a unit {x, z}.
export function wayAt(t,out={x:0,z:0}){
  let c=0
  for(const [period,k] of TURNS)c+=k*Math.cos(t%period*TAU/period)
  const l=Math.hypot(1,c)
  out.x=(ax-az*c)/l;out.z=(az+ax*c)/l
  return out
}
// The gusts: three waves lying across the wind, [metres from one to the next, turned out of its usual way by so much].
// They are fixed to the air and drift with it, so no place far from the map's middle sees them slide when the wind turns.
export const GUSTS=[[170,.25],[71,-.35],[260,1.1]]
const K=GUSTS.map(([l,a])=>[TAU/l*(ax*Math.cos(a)-az*Math.sin(a)),TAU/l*(az*Math.cos(a)+ax*Math.sin(a))]),RATE=K.map(([x,z])=>SPEED*(x*ax+z*az))
const way0=[0,0]
export function phases(t,out=[0,0,0]){
  travel(t,way0)
  for(let i=0;i<3;i++)out[i]=((K[i][0]*way0[0]+K[i][1]*way0[1])%TAU+TAU)%TAU
  return out
}
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
// How much of a gust blows at a place, 0 a lull to 1, `late` seconds ago (a heavy crown answers late). Smooth in time.
export function gustAt(x,z,ph,late=0){
  const a=K[0][0]*x+K[0][1]*z-ph[0]+RATE[0]*late,b=K[1][0]*x+K[1][1]*z-ph[1]+RATE[1]*late,c=K[2][0]*x+K[2][1]*z-ph[2]+RATE[2]*late
  const s=Math.sin(c),g=clamp(.5+.62*(.5*Math.sin(a)+.3*Math.sin(b+1.1*s)+.2*s))
  return g*g*(3-2*g)
}
// The wind now, for everyone (wind.js sets it each frame from the shared clock).
export const air={x:ax,z:az,phases:phases(0)}
export function setAir(t){wayAt(t,air);phases(t,air.phases)}
// The breath of the wind at a place, LULL to 1 of its strength.
export const LULL=.24
export const blow=(x,z,ph=air.phases,late=0)=>LULL+(1-LULL)*gustAt(x,z,ph,late)

// B1259: how hard the wind blows, 0 to about 2, from the shared weather (weather.js forecast). B1258: minutes: the city's
// clock; in fair weather it freshens to the afternoon and dies down in the evening; a storm asks no hour.
export const hourly=minutes=>minutes==null?1:.5+.7*(.5-.5*Math.cos((minutes-120)/1440*TAU))**1.5
export const strength=({cloud=0,rain=0,flash=0,name=''}={},minutes=null)=>.45*(1-(1-hourly(minutes))*(1-clamp(1.6*rain)))+.45*cloud+.8*rain+(/Äike|Tuisk/.test(name)?.35:0)+.1*flash
// Its speed in metres a second on the ground at strength 1.
export const METRES=4.5
// How far to the side rain or snow falling `fall` metres a second is blown, metres per metre down.
export const slant=(power,fall)=>Math.min(1.1,.55*METRES*Math.max(0,power)/fall)

// GLSL. windWay: xy the way it blows to; windGusts: the three phases (air), one object for every material (wind.js puts
// it into three.js's own shaders). windGust as gustAt above.
const F=v=>{const s=String(+(+v).toFixed(6));return /[.e]/.test(s)?s:s+'.'}
// The shaders' uniforms, written once a frame by wind.js. Plain objects: three.js hands them on as they are when it
// copies a material's uniforms, so one write reaches every shader that reads them.
export const windUniforms={windWay:{value:{x:air.x,y:air.z,z:0,w:0}},windGusts:{value:{x:0,y:0,z:0,w:0}}}
export const gustGlsl=`uniform vec4 windWay,windGusts;
float windGust(vec2 at,float late){
  float s=sin(dot(at,vec2(${F(K[2][0])},${F(K[2][1])}))-windGusts.z+${F(RATE[2])}*late);
  float a=sin(dot(at,vec2(${F(K[0][0])},${F(K[0][1])}))-windGusts.x+${F(RATE[0])}*late),b=sin(dot(at,vec2(${F(K[1][0])},${F(K[1][1])}))-windGusts.y+${F(RATE[1])}*late+1.1*s);
  return smoothstep(0.,1.,.5+.62*(.5*a+.3*b+.2*s));
}`
// How far the wind moves a point of a tree, in metres. at: where the tree stands, h: the point's height above its root,
// leaf: 0 at the trunk's foot and 1 in the crown. A crown leans LATE seconds behind the gust, its leaves flutter with it.
// t turns whole times in its hour (wind.js), so nothing jumps when it starts anew. Keep bend() below in step with it.
export const LATE=.8
const turns=n=>TAU*n/3600,SLOW=turns(716),QUICK=turns(1490),LEAF=turns(3037)
export const gust=`${gustGlsl}
vec2 gust(vec2 at,float h,vec3 leaf,float t,float power){
  float phase=dot(at,vec2(.061,.043)),high=clamp((h-1.1)/5.,0.,1.6);
  if(high<=0.)return vec2(0.);
  float slow=${F(LULL)}+${F(1-LULL)}*windGust(at,${F(LATE)});
  float lean=high*high*(.085*slow+(.4+slow)*(.05*sin(t*${F(SLOW)}+phase)+.022*sin(t*${F(QUICK)}+phase*2.3)));
  float flutter=high*.016*(.4+slow)*sin(t*${F(LEAF)}+phase*4.+leaf.x*2.7+leaf.z*3.1+leaf.y*1.9);
  return power*(windWay.xy*lean+vec2(flutter,-flutter*.7));
}`
// The same lean, metres along the wind; ph: the gusts' phases at t.
export function bend(x,z,h,t,power,ph=phases(t)){
  const phase=x*.061+z*.043,slow=blow(x,z,ph,LATE),high=clamp((h-1.1)/5,0,1.6)
  return power*high*high*(.085*slow+(.4+slow)*(.05*Math.sin(t*SLOW+phase)+.022*Math.sin(t*QUICK+phase*2.3)))
}
