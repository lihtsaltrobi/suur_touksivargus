// B2103: the prints of the watched mammals in the snow: which feet each kind sets where, and the way a trail goes from some way off to where
// the animal is. Pure: beasts.js lays them on the ground.
const TAU=Math.PI*2
// A print is a list of ellipses [across, along, half its width, half its length, turned, corners] in shares of its own length.
const hoof=[[-.15,0,.13,.5,.10,6],[.15,0,.13,.5,-.10,6]],paw=[[0,-.20,.30,.26,0,7],[-.32,.10,.10,.15,.2,5],[.32,.10,.10,.15,-.2,5],[-.12,.32,.10,.16,.1,5],[.12,.32,.10,.16,-.1,5]]
const claws=[[-.36,.32,.03,.07,0,3],[.36,.32,.03,.07,0,3],[-.13,.56,.03,.08,0,3],[.13,.56,.03,.08,0,3]],foot=[[0,0,.20,.5,0,6]]
export const marks={hoof,boar:[...hoof,[-.36,-.62,.09,.14,.5,4],[.36,-.62,.09,.14,-.5,4]],dog:[...paw,...claws],cat:paw,foot,slide:[[0,0,.5,.5,0,4]]}
// gait: walk (left, right, left…) or leap (groups). step: metres from one print (or group) to the next, wide: the feet from the middle line, long:
// a print's length: half as big again as the real one, so that one sees it from where one stands.
export const trails={
  poder:{mark:'hoof',step:.85,wide:.13,long:.24},metskits:{mark:'hoof',step:.48,wide:.08,long:.10},punahirv:{mark:'hoof',step:.68,wide:.10,long:.14},metssiga:{mark:'boar',step:.44,wide:.11,long:.12},
  hunt:{mark:'dog',step:.72,wide:.05,long:.17},rebane:{mark:'dog',step:.36,wide:.03,long:.10},ilves:{mark:'cat',step:.55,wide:.07,long:.16},
  nugis:{leap:[['cat',-.07,0,.10],['cat',.07,.09,.10]],step:.72},saarmas:{leap:[['cat',-.09,0,.12],['cat',.09,.12,.12]],step:.62,slide:[5,1.6,.24]},
  orav:{leap:[['foot',-.09,.10,.09],['foot',.09,.10,.09],['foot',-.04,0,.05],['foot',.04,0,.05]],step:.62},
  halljanes:{leap:[['foot',-.10,.36,.22],['foot',.10,.36,.22],['foot',0,.06,.10],['foot',.02,-.16,.10]],step:1.25},
  valgejanes:{leap:[['cat',-.12,.34,.21],['cat',.12,.34,.21],['cat',0,.06,.11],['cat',.02,-.16,.11]],step:1.1}
}
export const long=80 // metres of trail
// The middle line at s metres from its start: {x, z, ux, uz (forwards)}. q: the place, with from: the bearing it comes from.
const wave=(q,s)=>Math.sin(s*.085+q.i)*3.6+Math.sin(s*.21+q.i*2.3)*1.2
const point=(q,s)=>{const left=long-s,c=Math.sin(q.from),d=-Math.cos(q.from),w=wave(q,s)*Math.min(1,left/18),r=left+q.r*.25;return [q.x+c*r-d*w,q.z+d*r+c*w]}
export function along(q,s){const [x,z]=point(q,s),[a,b]=point(q,s+.2),l=Math.hypot(a-x,b-z)||1;return {x,z,ux:(a-x)/l,uz:(b-z)/l}}
// How many steps a trail has, and the prints of the n-th: [{mark, x, z, ux, uz, long, wide?}].
export const stepsOf=kind=>Math.floor(long/trails[kind].step)
export function printsAt(q,n){
  const k=trails[q.kind],m=along(q,n*k.step),put=(mark,u,v,l,w)=>({mark,x:m.x-m.uz*u+m.ux*v,z:m.z+m.ux*u+m.uz*v,ux:m.ux,uz:m.uz,long:l,wide:w||l})
  if(!k.leap)return [put(k.mark,n%2?k.wide:-k.wide,0,k.long)]
  if(k.slide&&n%k.slide[0]===k.slide[0]-1)return [put('slide',0,.1,k.slide[1],k.slide[2])]
  return k.leap.map(([mark,u,v,l])=>put(mark,u,v,l))
}
// A print's triangles as points of the ground: [x, z] three by three, each turned so that its face looks up.
export function flat(p,out=[]){
  for(const [u,v,ru,rv,turn,n] of marks[p.mark]){
    const c=Math.cos(turn),s=Math.sin(turn),at=i=>{const a=i/n*TAU+(n===4?Math.PI/4:0),k=n===4?1.414:1,e=Math.cos(a)*ru*k,f=Math.sin(a)*rv*k,x=(u+e*c+f*s)*p.wide,y=(v-e*s+f*c)*p.long;return [p.x-p.uz*x+p.ux*y,p.z+p.ux*x+p.uz*y]}
    const first=at(0);for(let i=1;i<n-1;i++)out.push(first,at(i),at(i+1))
  }
  return out
}
// Which way it leads, as one says it: "Viib kagusse." a: radians from north, clockwise.
export const wayTo=a=>['põhja','kirdesse','itta','kagusse','lõunasse','edelasse','läände','loodesse'][Math.round((a%TAU+TAU)%TAU/(TAU/8))%8]
