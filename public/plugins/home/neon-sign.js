// B2077: a neon sign with the player's own words on a dark board; the sign without any has its TERE in the model.
import {T,box} from '../../art.js'
export function neonSign(g,text){
  const e=document.createElement('canvas');e.width=704;e.height=346;const c=e.getContext('2d')
  c.textAlign='center';c.textBaseline='middle';let px=210;do c.font='700 '+px+'px "DM Phone",DM,Arial';while(c.measureText(text).width>620&&(px-=6)>30)
  c.lineJoin='round'
  for(const [col,w,blur] of [['#ff5fb0',9,34],['#ff8fc8',7,14],['#fff2fa',3,0]]){c.shadowColor='#ff3f9e';c.shadowBlur=blur;c.strokeStyle=col;c.lineWidth=w;c.strokeText(text,352,176)}
  const map=new T.CanvasTexture(e);map.colorSpace=T.SRGBColorSpace
  box(g,0x1c2029,0,.27,-.02,1.1,.54,.02)
  const m=new T.Mesh(new T.PlaneGeometry(1.1,.54),new T.MeshBasicMaterial({map,transparent:true,fog:false,depthWrite:false}))
  m.position.set(0,.27,0);m.userData.own=true;g.add(m)
}
