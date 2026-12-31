// B2213: the street side of a place that players own (café, bar): the owner's name over the front (one's own, else that of the owner the server names;
// nobody's: the place's own), built while one is near, and what the place adds: K.look(S, b) when the state may be new, K.tick(S, d) every frame while
// one is near. S: {g: the group at the spot before the door, y}. K: {at, F: the page (firm-page.js), fascia: {y,z,w,h, x: how far to the right, both: read from behind too}, back, trim, ink, blank, order}.
import {T,group,dispose} from './art.js'
import {picture,letters} from './business-hall.js'
import {drawSign,colourOf} from './crew-art.js'
import {onFrame,p,town,scene} from './game.js'

export function firmStreet(K){
  const {at,F,fascia}=K,metres=()=>p.room==='city'?Math.hypot(p.x-at.x,p.z-at.z):1e9
  let S=null,next=0,asked=0
  const firm=()=>F.view||F.front
  function paint(b){
    const {c,map,W,H}=S.pic;c.fillStyle=K.back;c.fillRect(0,0,W,H);c.fillStyle=b?colourOf(b.colour):K.trim;c.fillRect(0,H-9,W,9)
    if(b){drawSign(c,b.sign,b.colour,60,48,38);letters(c,b.name,118,50,W-150,74,K.ink)}else letters(c,K.blank,W/2,50,W-60,72,K.ink,'center')
    map.needsUpdate=true
  }
  function look(){if(!S)return;const b=firm(),k=b?b.name+b.colour+b.sign:'-';if(k!==S.key){S.key=k;paint(b)}K.look(S,b)}
  function build(){
    const y=town.height(at.x,at.z),g=group(scene,at.x,y,at.z,at.a),pic=picture(1024,108)
    const m=new T.Mesh(new T.PlaneGeometry(fascia.w,fascia.h),new T.MeshStandardMaterial({map:pic.map,roughness:.8,emissive:0xffffff,emissiveMap:pic.map,emissiveIntensity:.4}));m.userData.own=true;m.position.set(fascia.x||0,fascia.y,fascia.z+.05);g.add(m);if(fascia.both){const n=new T.Mesh(m.geometry,m.material);n.position.z=-.1;n.rotation.y=Math.PI;m.add(n)}
    S={g,y,pic,m,key:''};look()
  }
  function drop(){K.drop?.(S);S.m.material.dispose();S.pic.map.dispose();dispose(S.g);S=null}
  onFrame(K.order,dt=>{
    const ms=performance.now(),d=metres()
    if(ms>next){
      next=ms+600
      if(d<170&&!S&&town.current?.(at.x,at.z)?.built)build();else if(d>210&&S)drop()
      if(S){const y=town.height(at.x,at.z);if(y!==S.y){S.y=y;S.g.position.y=y}look();if(!F.view&&ms>asked){asked=ms+30000;F.load(true)}}
    }
    K.tick(S,d,dt)
  })
  F.changed.push(look)
  return {metres,firm,get set(){return S}}
}
