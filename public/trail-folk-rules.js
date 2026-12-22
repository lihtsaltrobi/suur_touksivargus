// B1812: who is out on a fitness trail (trails.js) near the player: skiers in winter, joggers otherwise, and always one
// lad dressed for the other season (andres #22331). Pure, so node tests can ask.
export const folk=4,seen=220,speed={ski:4.2,jog:2.8}
// Outfits as appearance.js fit slots [top, colour, bottoms, colour, shoes, colour].
export const kit={
  ski:k=>({fit:[6,[3,6,8,11,4][k%5],1,2,2,2],gear:1}), // jacket, trousers, boots, a bobble hat
  jog:k=>({fit:[1,[4,6,8,9,11][k%5],2,2,0,4],gear:k%3===0?3:0}), // T-shirt, shorts, trainers
  // The one dressed for the other season: a vest, shorts and sandals in the snow; a long coat, boots and a bobble hat in summer.
  wrong:winter=>winter?{fit:[3,4,2,6,4,10],gear:2}:{fit:[9,10,1,2,2,2],gear:1}
}
export const boasts={
  winter:['Mul pole külm, see on mentaliteet!','Lühikesed püksid on aastaringne valik.','Külm on lihtsalt arvamus.'],
  summer:['Kasukas hoiab ka sooja eemal, eks.','Ilmateade valetab alati.','Higi on nõrkus, mis lahkub kehast.']
}
// Where along its piece a walker is after t seconds: back and forth over the piece's length (metres), starting at `from`.
export function pace(len,from,v,t){
  if(!(len>0))return {d:0,dir:1}
  const run=(from+v*t)%(2*len)
  return run<len?{d:run,dir:1}:{d:2*len-run,dir:-1}
}
// The point d metres along a line [[x,z]…] and its heading (unit dx,dz).
export function pointAt(line,d){
  let run=0
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],[c,e]=line[i],len=Math.hypot(c-a,e-b)
    if(len<1e-6)continue
    if(run+len>=d||i===line.length-1){const f=Math.max(0,Math.min(1,(d-run)/len));return {x:a+(c-a)*f,z:b+(e-b)*f,dx:(c-a)/len,dz:(e-b)/len}}
    run+=len
  }
  const [x,z]=line[0];return {x,z,dx:0,dz:1}
}
export const length=line=>{let s=0;for(let i=1;i<line.length;i++)s+=Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]);return s}
// A figure's face is at its −z (person-art.js): the rotation that turns it to head along (dx,dz).
export const facing=(dx,dz)=>Math.atan2(-dx,-dz)
