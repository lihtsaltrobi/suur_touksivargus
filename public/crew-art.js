// B1740: the signs of the players' gangs, drawn on a canvas: a disc in the gang's colour with a dark figure on it. The same
// picture on the phone, the hideout's door and back wall, the big map and the walls of a held district.
import {colours,validColour} from './crew-rules.js'

const ink='#17202f'
// In a 24 px grid: [path, width of the line, or 0 to fill, eye: in the disc's colour].
const shapes={
  viiner:[['M5 9.5c1.2 7 10.6 8 14 1.2',5.2],['M8.4 14.6l1.2-2.6M12.4 16l.3-2.8M16 14.2l-1.2-2.4',1.1,1]],
  kilu:[['M2.6 12.2c4-6.4 10.4-6.2 14-1.2l4.8-3.4v9.2l-4.8-3.4c-3.6 5-10 5.2-14-1.2z',0],['M6.8 11.3v.02',1.9,1],['M10.4 9.2c1.2 1.8 1.2 4 0 5.8',.9,1]],
  kummik:[['M7.5 3h7.5v10.2l4.6 2.3c1 .5 1.4 1.2 1.4 2.3v2.2H7.5z',0],['M7.5 6.4h7.5M7.5 17.6h13.3',1.1,1]],
  kartul:[['M5 9.5c2-5.5 9.5-6.5 12.8-1.5 3.2 5 1 11.5-5.3 12C6 20.5 3 15 5 9.5z',0],['M9 10v.02M14.5 9.5v.02M12 14.5v.02M8.5 15.5v.02M16 14v.02',1.7,1]],
  kruvi:[['M6.5 3h11v4.2h-11zM10 8.2h4v9.6l-2 3.4-2-3.4z',0],['M8.2 11.2l7.6-1.5M8.2 14l7.6-1.5M8.2 16.8l7.6-1.5',1.5],['M12 3.6v2.9',1.1,1]],
  tass:[['M4.5 9h11.5v5.5a5 5 0 0 1-5 5H9.5a5 5 0 0 1-5-5z',0],['M16 11h1.8a2.3 2.3 0 0 1 0 4.6H16',1.7],['M8 6.5c-1.3-1.3 1-1.9 0-3.5M12.5 6.5c-1.3-1.3 1-1.9 0-3.5',1.3]],
  kass:[['M4.5 3.5l4 4h7l4-4v10.2c0 4-3.3 6.8-7.5 6.8s-7.5-2.8-7.5-6.8z',0],['M9 12.3v1.2M15 12.3v1.2',1.9,1],['M10.8 16.3l1.2 1 1.2-1',1,1]],
  kroon:[['M3.5 7.5l4.3 4L12 4l4.2 7.5 4.3-4L19 18.5H5z',0],['M6 16h12',1.1,1]]
}
export const colourOf=c=>colours[validColour(c)?c:0]
export function drawSign(c,sign,colour,x,y,r,{rough=false}={}){
  const back=typeof colour==='string'?colour:colourOf(colour)
  c.save();c.translate(x,y)
  c.fillStyle=back;c.strokeStyle=ink;c.lineWidth=r*.12
  c.beginPath();c.arc(0,0,r*.92,0,Math.PI*2);c.fill();if(!rough)c.stroke()
  const k=r*1.28/24;c.scale(k,k);c.translate(-12,-12);c.lineCap=c.lineJoin='round'
  for(const [d,wide,eye] of shapes[sign]||shapes.kilu){
    const path=new Path2D(d);c.fillStyle=c.strokeStyle=eye?back:ink
    if(wide){c.lineWidth=wide;c.stroke(path)}else c.fill(path)
  }
  c.restore()
}
export function signIcon(sign,colour,size=36){
  const o=document.createElement('canvas');o.width=o.height=size*2;o.style.cssText='width:'+size+'px;height:'+size+'px;flex:none';o.setAttribute('aria-hidden','true')
  drawSign(o.getContext('2d'),sign,colour,size,size,size);return o
}
// The districts on a canvas: outlines {key: [flat rings]}, X and Y from metres to pixels, colour(key): the holder's or ''.
export function drawDistricts(c,outlines,X,Y,colour,{line=2,free='',alpha='55'}={}){
  for(const k in outlines){
    const fill=colour(k)
    if(!fill&&!free)continue
    c.beginPath()
    for(const r of outlines[k]){for(let i=0;i<r.length;i+=2)i?c.lineTo(X(r[i],r[i+1]),Y(r[i],r[i+1])):c.moveTo(X(r[0],r[1]),Y(r[0],r[1]));c.closePath()}
    c.fillStyle=fill?fill+alpha:free;c.fill('evenodd');c.strokeStyle=fill||'#ffffff70';c.lineWidth=line;c.stroke()
  }
}
