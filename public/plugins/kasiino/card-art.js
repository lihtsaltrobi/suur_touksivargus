// B2070, B2081: the playing cards of the casino's tables: how a card is painted, and all cards of the blackjack tables as one mesh, one draw, however
// many lie, fly or turn over. The mesh is written only when a card has moved.
import {T} from '../../art.js'
import {paper} from '../../paper.js'

const SUIT={s:'♠',h:'♥',d:'♦',c:'♣'}
// Card faces are drawn on canvas: rank and suit in the corner, a large suit in the middle. No card is a back.
export function card(ctx,c,x,y,width,height){
  ctx.fillStyle=c?'#fffdf6':'#b8323c';ctx.strokeStyle='#1b2230';ctx.lineWidth=height*.03
  ctx.beginPath();ctx.roundRect(x,y,width,height,height*.08);ctx.fill();ctx.stroke()
  if(!c){
    ctx.strokeStyle='#f1d38a';ctx.lineWidth=height*.025
    ctx.beginPath();ctx.roundRect(x+width*.12,y+height*.09,width*.76,height*.82,height*.05);ctx.stroke()
    return
  }
  ctx.fillStyle='hd'.includes(c[1])?'#d0243a':'#111a28';ctx.textBaseline='top';ctx.textAlign='left'
  ctx.font='900 '+height*(c[0]==='T'?.33:.4)+'px DM, Arial';ctx.fillText(c[0]==='T'?'10':c[0],x+width*.09,y+height*.06)
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=height*.48+'px Arial'
  ctx.fillText(SUIT[c[1]],x+width*.6,y+height*.66)
}
// The sheet: thirteen ranks by four suits, the back in the last column.
const RANKS='23456789TJQKA',SUITS='shdc',W=2048,H=1024,CW=146,CH=204,IN=2,w0=140,h0=199
export const TALL=h0/w0
// A card with its corners cut, seen from above: [across, along], the player's side is +.
const q=.09,e=q/TALL,outline=[[-.5+q,.5],[.5-q,.5],[.5,.5-e],[.5,-.5+e],[.5-q,-.5],[-.5+q,-.5],[-.5,-.5+e],[-.5,.5-e]],N=outline.length
// max: cards at most. begin(), put(…) for each card, end(). step(): some of the pictures are painted; true when all are.
export function cardMesh(root,max=240){
  const c=paper(W,H),g=c.getContext('2d'),map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;g.fillStyle='#1b2230';g.fillRect(0,0,W,H)
  const pos=new Float32Array(max*N*3),uv=new Float32Array(max*N*2),index=new Uint16Array(max*(N-2)*3),shape=new T.BufferGeometry()
  for(let i=0,k=0;i<max;i++)for(let j=1;j<N-1;j++){index[k++]=i*N;index[k++]=i*N+j;index[k++]=i*N+j+1}
  const P=new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage),U=new T.BufferAttribute(uv,2).setUsage(T.DynamicDrawUsage);shape.setAttribute('position',P);shape.setAttribute('uv',U);shape.setAttribute('normal',new T.BufferAttribute(Float32Array.from({length:max*N*3},(_,i)=>i%3===1?1:0),3));shape.setIndex(new T.BufferAttribute(index,1));shape.setDrawRange(0,0)
  const mesh=new T.Mesh(shape,new T.MeshBasicMaterial({map,fog:false,color:0xd8cdb8}));mesh.name='Kaardid';mesh.frustumCulled=false;mesh.visible=false;mesh.userData.own=true;root.add(mesh)
  const job=(function*(){for(let i=0;i<53;i++){const back=i===52;card(g,back?null:RANKS[i%13]+SUITS[i/13|0],(back?13:i%13)*CW+IN,(back?0:i/13|0)*CH+IN,w0,h0);if(i%4===3)yield}map.needsUpdate=true})() // it may have gone to the card half painted
  let n=0,ready=false
  return {mesh,get count(){return n},
    step(){return ready||=!!job.next().done},
    begin(){n=0},
    // The card c at x,y,z, w wide, turned by a (0: its foot towards +z). open: 1 its face up, 0 its back, between them it is turning over.
    put(x,y,z,a,w,c,open=1){
      if(n>=max)return
      const t=(1-open)*Math.PI,cos=Math.cos(t),up=Math.sin(t)*w,k=Math.max(.03,Math.abs(cos)),face=cos>=0&&c?.length===2&&RANKS.includes(c[0]),column=face?RANKS.indexOf(c[0]):13,row=face?SUITS.indexOf(c[1]):0,ca=Math.cos(a),sa=Math.sin(a)
      for(let j=0,i=n*N;j<N;j++,i++){
        const [u,v]=outline[j],X=u*w*k,Z=v*w*TALL
        pos[i*3]=x+X*ca+Z*sa;pos[i*3+1]=y+(u+.5)*up;pos[i*3+2]=z-X*sa+Z*ca;uv[i*2]=(column*CW+IN+(u+.5)*w0)/W;uv[i*2+1]=1-(row*CH+IN+(v+.5)*h0)/H
      }
      n++
    },
    end(){shape.setDrawRange(0,n*(N-2)*3);mesh.visible=ready&&n>0;P.needsUpdate=U.needsUpdate=true},
    free(){mesh.removeFromParent();shape.dispose();map.dispose();mesh.material.dispose()}
  }
}
