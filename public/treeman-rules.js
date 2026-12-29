// B1025: beside the Police and Border Guard Board on Pärnu maantee a made-up driver has
// crashed into a tree and climbed it, and he will not come down. Pure placement and lines.
export const STATION='Politsei- ja Piirivalveamet'
export const NAME='Saare Tõnn'
export const LINES=[
  'Ma ei tule alla! Puu jooksis ise ette, kirjutage see protokolli.',
  'Saaremaal puud seisavad paigal. Siin linnas on kõik puud kuidagi närvilised.',
  'Siit on hea vaade. Näen juba Kuressaarde… või vähemalt Viru keskusesse.',
  'Kuni politsei siin kõrval kohvi joob, olen mina parem siin üleval.',
  'Kas te mu autot nägite? Ütle talle, et ma ei ole pahane.',
  'Ma tulen alla siis, kui praam tuleb. Mis mõttes siin praami ei ole?',
  'Ära muretse, ma olen siin varemgi istunud. No mitte selles puus, aga ikkagi.',
]
// The next thing he says, by how many times the player has asked.
export const line=n=>LINES[((n%LINES.length)+LINES.length)%LINES.length]
// A verge spot by the street nearest the station that is called Pärnu (any street if none
// is loaded), on the station's side, clear of every carriageway and of the blocked test.
// B1982: whether a spot is clear is asked last, only where it would be the best so far, and only of the streets near by: every spot
// against every way of nine tiles held a picture up for 27 ms on the Xbox.
export function crashSite(ways,station,blocked=()=>false){
  if(!station)return null
  const reach=200,near=ways.filter(({line,width})=>{
    let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity
    for(const [x,z] of line){if(x<a)a=x;if(x>b)b=x;if(z<c)c=z;if(z>d)d=z}
    const r=reach+width;return a<station.x+r&&b>station.x-r&&c<station.z+r&&d>station.z-r
  })
  const pärnu=ways.filter(w=>w.width>=4&&/Pärnu/.test(w.name||''))
  const pool=pärnu.length?pärnu:ways.filter(w=>w.width>=4)
  let best=null,score=Infinity
  for(const w of pool)for(let i=1;i<w.line.length;i++){
    const [x,z]=w.line[i-1],[u,v]=w.line[i],len=Math.hypot(u-x,v-z)
    if(len<1)continue
    const dx=(u-x)/len,dz=(v-z)/len
    for(let d=0;d<=len;d+=3){
      const X=x+dx*d,Z=z+dz*d,far=Math.hypot(X-station.x,Z-station.z)
      if(far>160)continue
      // Not right at the door: 25–60 m from the station reads as "beside it".
      const s=Math.abs(far-40)
      if(s>=score)continue
      // The side of the street the station is on.
      const side=Math.sign((station.x-X)*dz-(station.z-Z)*dx)||1
      const off=w.width/2+4.5,tx=X+dz*off*side,tz=Z-dx*off*side
      if(onRoad(near,tx,tz,2.5)||blocked(tx,tz))continue
      score=s;best={x:tx,z:tz,a:Math.atan2(dx,dz),road:[X,Z]}
    }
  }
  return best
}
function onRoad(ways,x,z,margin){
  for(const {line,width} of ways)for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],[c,d]=line[i],dx=c-a,dz=d-b,l2=dx*dx+dz*dz
    const t=l2?Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/l2)):0
    if(Math.hypot(x-a-dx*t,z-b-dz*t)<width/2+margin)return true
  }
  return false
}
