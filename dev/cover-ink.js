// B1987: the drawn look of the game's cover (dev/cover.mjs, docs/cover.md), in the page.
// passes(): what a picture of the running game is made of: its colours, the plain paints of whoever the shot brought, which
// way each surface looks, how far it is and whom it belongs to. ink() draws a panel from those, on its own light and with
// its own few colours; sheet() lays the panels, their black edges and the title out as one picture.
import {scene,camera,renderer} from '/game.js'
import {T} from '/art.js'
import {MeshNormalMaterial} from '/vendor/three.core.min.js' // the game itself has no use for it
import {known} from '/__trailer/__V__-page.js'
import {logo} from '/__trailer/__V__-cards.js'

const {min,max,abs,round,sqrt,floor,hypot,PI}=Math,clamp=(x,a=0,b=1)=>max(a,min(b,x))
const step=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)}
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c}

// ---- What a picture is made of.
const kept=new Map()
const cached=(key,make)=>{if(!kept.has(key))kept.set(key,make());return kept.get(key)}
// Which way it looks (rgb) and how far off it is, metres (alpha).
// The far skyline moves its corners in its own shader, which is kept, and only what it draws in the end is changed.
const farOff=m=>!!m.defines&&Object.keys(m.defines).some(k=>k.startsWith('SKY_'))
const shapeOf=m=>farOff(m)?cached('s'+m.uuid,()=>{
  const q=m.clone();q.blending=T.NoBlending;q.toneMapped=false;q.customProgramCacheKey=()=>'cover'+m.customProgramCacheKey()
  q.onBeforeCompile=s=>{
    m.onBeforeCompile(s,renderer)
    s.vertexShader=s.vertexShader.replace('void main() {','varying float vFar;\nvoid main() {').replace(/\}\s*$/,'vFar=-mvPosition.z;\n}')
    s.fragmentShader=s.fragmentShader.replace('void main() {','varying float vFar;\nvoid main() {').replace(/\}\s*$/,'gl_FragColor=vec4(normal*.5+.5,vFar);\n}')
  }
  return q
}):cached('n'+[!!m.flatShading,m.side,m.alphaTest?m.uuid:''],()=>{
  const q=new MeshNormalMaterial({flatShading:!!m.flatShading,side:m.side,blending:T.NoBlending});q.alphaTest=0
  q.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('void main() {','varying float vFar;\nvoid main() {').replace(/\}\s*$/,'vFar=-mvPosition.z;\n}')
    s.fragmentShader=s.fragmentShader.replace('void main() {','varying float vFar;\nvoid main() {').replace(/\}\s*$/,'gl_FragColor.a=vFar;\n}')
  }
  return q
})
// The paint alone. The cars' kinds (car-shine.js: red + 2 x kind) are read back: windows get two streaks, lamps are on.
const plainOf=m=>cached('p'+m.uuid,()=>{
  const q=new T.MeshBasicMaterial({color:m.color||0xffffff,map:m.map||null,vertexColors:!!m.vertexColors,side:m.side,alphaTest:m.alphaTest||0,fog:false,toneMapped:false,blending:T.NoBlending})
  if(m.vertexColors&&!m.map)q.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vAt;varying float vKind;')
      .replace('#include <color_vertex>','#include <color_vertex>\nvAt=position;vKind=floor(color.r*.5);vColor.r-=2.*vKind;if(vKind>1.5&&vKind<3.5)vColor.gb-=2.*floor(color.gb*.5);')
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vAt;varying float vKind;')
      .replace('#include <color_fragment>',`#include <color_fragment>
        if(abs(vKind-1.)<.5||abs(vKind-6.)<.5){float s=fract(vAt.x*.35+vAt.y*.9+vAt.z*.5);diffuseColor.rgb=mix(vec3(.03,.07,.16),vec3(.35,.62,.78),step(.42,s)*step(s,.6)+step(.68,s)*step(s,.74));}
        if(abs(vKind-2.)<.5)diffuseColor.rgb=vec3(1.,.93,.62);`)
  }
  return q
})
const flatOf=i=>cached('i'+i,()=>new T.MeshBasicMaterial({color:new T.Color().setRGB(i/255,0,0),side:T.DoubleSide,fog:false,toneMapped:false,blending:T.NoBlending}))
const solid=m=>m&&m.visible!==false&&m.depthWrite!==false&&m.colorWrite!==false&&m.side!==T.BackSide&&!(m.transparent&&m.opacity<.7)
export function passes(pen,W,H){
  camera.clearViewOffset();camera.updateProjectionMatrix();camera.updateMatrixWorld()
  const who=new Map(),names=['']
  const own=(o,name)=>{if(!o)return;let i=names.indexOf(name);if(i<0){i=names.length;names.push(name)}o.traverse(q=>who.set(q,i))}
  for(const [name,o] of known())own(o,name)
  for(const o of scene.children)if(o.name==='umbrella')own(o,'vihmavari')
  const list=[],hidden=[]
  scene.traverseVisible(o=>{
    if(!(o.isMesh||o.isSprite||o.isPoints||o.isLine))return
    const m=Array.isArray(o.material)?o.material.find(solid):o.material,line=o.isLine&&who.get(o)
    if(line||o.isMesh&&solid(m))list.push([o,o.material,m]);else hidden.push(o)
  })
  for(const o of hidden)o.visible=false
  const back=scene.background,rt=new T.WebGLRenderTarget(W,H,{type:T.FloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter}),was=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha()
  scene.background=null;renderer.shadowMap.autoUpdate=false
  const black=cached('line',()=>new T.LineBasicMaterial({color:0,fog:false,toneMapped:false}))
  const shoot=(pick,all)=>{
    for(const q of list){if(farOff(q[2])){q[0].visible=all;if(!all)continue}q[0].material=q[0].isLine?black:Array.isArray(q[1])?q[1].map(m=>pick(q[0],m)):pick(q[0],q[2]);if(q[0].isLine)q[0].visible=false}
    renderer.setRenderTarget(rt);renderer.setClearColor(0,0);renderer.clear();renderer.render(scene,camera)
    const d=new Float32Array(W*H*4);renderer.readRenderTargetPixels(rt,0,0,W,H,d);return d
  }
  const shape=shoot((o,m)=>shapeOf(m),true),ids=shoot(o=>flatOf(who.get(o)||0),false),paint=shoot((o,m)=>plainOf(m),false)
  for(const [o,m] of list){o.material=m;o.visible=true}
  for(const o of hidden)o.visible=true
  scene.background=back;renderer.shadowMap.autoUpdate=true;renderer.setRenderTarget(null);renderer.setClearColor(was,alpha);rt.dispose()
  // As pictures without loss: colour; paint; the direction; how far (two bytes) and whose.
  const made=fill=>{const c=canvas(W,H),g=c.getContext('2d'),q=g.createImageData(W,H),d=q.data;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4,j=((H-1-y)*W+x)*4;d[i+3]=255;fill(d,i,j)}g.putImageData(q,0,0);return c.toDataURL('image/png').split(',')[1]}
  const srgb=x=>255*(x<=.0031308?12.92*x:1.055*max(0,x)**(1/2.4)-.055)
  return {names,W,H,
    colour:pen.canvas.toDataURL('image/png').split(',')[1],
    paint:made((d,i,j)=>{for(let k=0;k<3;k++)d[i+k]=srgb(paint[j+k])}),
    shape:made((d,i,j)=>{for(let k=0;k<3;k++)d[i+k]=shape[j+k]*255}),
    far:made((d,i,j)=>{const z=shape[j+3],v=z>0?min(65535,round(Math.log2(1+z)/16*65535)):65535;d[i]=v>>8;d[i+1]=v&255;d[i+2]=round(ids[j]*255)})}
}

// ---- Drawing.
const load=async(name,part)=>{const i=new Image();i.src=`/__trailer/pass/${name}.${part}.png?${Date.now()}`;await i.decode();const c=canvas(i.width,i.height),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0);return g.getImageData(0,0,i.width,i.height)}
// A soft average within the same id only: turns the facets of a low model into one rounded shade.
function soften(v,id,W,H,r,times=2){
  let a=v,b=new Float32Array(v.length)
  const pass=(n,m,at)=>{for(let j=0;j<m;j++){
    let lo=0
    while(lo<n){ // each stretch of one id by itself
      const k=id[at(lo,j)];let hi=lo;while(hi<n&&id[at(hi,j)]===k)hi++
      let s=0,c=0;for(let i=lo;i<min(hi,lo+r);i++){s+=a[at(i,j)];c++}
      for(let i=lo;i<hi;i++){if(i+r<hi){s+=a[at(i+r,j)];c++}if(i-r-1>=lo){s-=a[at(i-r-1,j)];c--}b[at(i,j)]=s/c}
      lo=hi
    }}
    [a,b]=[b,a===v?new Float32Array(v.length):a]}
  for(let t=0;t<times;t++){pass(W,H,(i,j)=>j*W+i);pass(H,W,(i,j)=>i*W+j)}
  return a
}
// Specks of fewer than so many pixels are no lines.
function clean(mark,W,H,least){
  const seen=new Uint8Array(mark.length),stack=[]
  for(let i=0;i<mark.length;i++)if(mark[i]&&!seen[i]){
    const all=[i];seen[i]=1;stack.push(i)
    while(stack.length){const c=stack.pop();for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){const q=c+v*W+u;if(mark[q]&&!seen[q]){seen[q]=1;stack.push(q);all.push(q)}}}
    if(all.length<least(i))for(const q of all)mark[q]=0
  }
}
// How far each pixel is from the nearest marked one (Felzenszwalb).
function distance(mark,W,H){
  const far=1e9,f=new Float32Array(W*H),n=max(W,H),v=new Int32Array(n),z=new Float64Array(n+1),d=new Float64Array(n)
  for(let i=0;i<f.length;i++)f[i]=mark[i]?0:far
  const line=(n,at)=>{
    let k=0;v[0]=0;z[0]=-1e20;z[1]=1e20;for(let q=0;q<n;q++)d[q]=f[at(q)]
    for(let q=1;q<n;q++){let s;for(;;){s=(d[q]+q*q-d[v[k]]-v[k]*v[k])/(2*q-2*v[k]);if(s<=z[k]&&k>0)k--;else break}k++;v[k]=q;z[k]=s;z[k+1]=1e20}
    k=0;for(let q=0;q<n;q++){while(z[k+1]<q)k++;f[at(q)]=min(far,(q-v[k])**2+d[v[k]])}
  }
  for(let x=0;x<W;x++)line(H,q=>q*W+x)
  for(let y=0;y<H;y++)line(W,q=>y*W+q)
  for(let i=0;i<f.length;i++)f[i]=sqrt(f[i]);return f
}
const rgb=c=>typeof c==='number'?[c>>16,c>>8&255,c&255]:c
const blend=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]
const defaults={ground:[0x1b1440,0x5a2a6b,0xc8485f,0xff9a4d,0xffe0a0],sky:[0x6a2f8f,0xe0457b,0xff8a4a,0xffd27a],keep:.3,light:[-.5,.55,.65],shade:0x6a4a9c,deep:0x2a1c5e,low:-.02,high:.34,
  heavy:5.5,thin:1.7,town:1.5,ink:0x0d0b18,lift:1,vivid:1.15,sun:null,rays:0}
// One panel: {full, cut}: the whole picture, and only whom the shot brought with the line round them (for breaking out of
// the frame). k: how many pixels of the passes make one of the sheet.
export async function ink(name,look,k){
  const o={...defaults,...look},[C,P,N,F]=await Promise.all(['colour','paint','shape','far'].map(q=>load(name,q))),{width:W,height:H}=C,n=W*H
  const id=new Uint8Array(n),z=new Float32Array(n),sky=new Uint8Array(n)
  for(let i=0,j=0;i<n;i++,j+=4){const v=F.data[j]<<8|F.data[j+1];id[i]=F.data[j+2];z[i]=v===65535?1e5:2**(v/65535*16)-1;sky[i]=v===65535?1:0}
  const c=C.data,p=P.data,m=N.data,L=(()=>{const l=hypot(...o.light);return o.light.map(q=>q/l)})()
  // The shade: the light of this panel on each surface, softened, half with its facets.
  let nl=new Float32Array(n),lum=new Float32Array(n)
  for(let i=0,j=0;i<n;i++,j+=4){nl[i]=(m[j]/127.5-1)*L[0]+(m[j+1]/127.5-1)*L[1]+(m[j+2]/127.5-1)*L[2];lum[i]=(.3*c[j]+.59*c[j+1]+.11*c[j+2])/255}
  const soft=soften(nl,id,W,H,max(2,round((o.round??7)*k))),plain=soften(lum,id,W,H,max(1,round(k*.8)),1)
  // The lines.
  const outer=new Uint8Array(n),inner=new Uint8Array(n),town=new Uint8Array(n),busy=new Float32Array(n)
  const cos=(a,b)=>((m[a]-127.5)*(m[b]-127.5)+(m[a+1]-127.5)*(m[b+1]-127.5)+(m[a+2]-127.5)*(m[b+2]-127.5))/16256
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    const i=y*W+x,a=id[i]
    for(const [d,e] of [[1,-1],[W,-W]]){
      const r=i+d,l=i+e
      if(a!==id[r]){if((a?z[i]:1e9)<(id[r]?z[r]:1e9))outer[i]=1;else outer[r]=1;continue}
      if(sky[i]&&sky[r])continue
      const jump=abs(2*z[i]-z[l]-z[r])>.035*z[i]*(a?.6:1)+(a?.035:.12)&&abs(z[r]-z[i])>(a?.03:.1)
      if(a){
        const dc=abs(p[i*4]-p[r*4])+abs(p[i*4+1]-p[r*4+1])+abs(p[i*4+2]-p[r*4+2])
        if(jump||cos(i*4,r*4)<(o.crease??.3)||dc>(o.seam??90))inner[i]=1
      }else if(y>H*(o.calm??1))continue
      else if(jump||sky[i]!==sky[r]||z[i]<(o.creases??70)&&cos(i*4,r*4)<.55){town[i]=1;busy[i]=1}
    }
  }
  // Lines as heavy as who they are drawn round is large.
  const tops=[],feet=[];for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){const a=id[i];if(a){tops[a]??=y;feet[a]=y}}
  const size=tops.map((t,i)=>clamp(.3+(feet[i]-t)/k/750,.4,1.1)),near=(i,x,y)=>{if(id[i])return size[id[i]];const r=round(o.heavy*k*.8);for(const [u,v] of [[-r,0],[r,0],[0,-r],[0,r],[-r,-r],[r,r],[-r,r],[r,-r]]){const q=id[clamp(y+v,0,H-1)*W+clamp(x+u,0,W-1)];if(q)return size[q]}return .5}
  const crowd=soften(busy,new Uint8Array(n),W,H,round(9*k),1)
  clean(inner,W,H,i=>(o.speck??14)*k*(size[id[i]]||1));clean(town,W,H,()=>10*k)
  // Each line a little rounded, as a pen has no corners.
  const zero=new Uint8Array(n),round1=q=>soften(q,zero,W,H,max(1,round(k*.7)),1),d1=round1(distance(outer,W,H)),d2=round1(distance(inner,W,H)),d3=distance(town,W,H)
  const ramp=o.ground.map(rgb),skies=o.sky.map(rgb),shade=rgb(o.shade),deep=rgb(o.deep),black=rgb(o.ink)
  const full=canvas(W,H),gf=full.getContext('2d'),F1=gf.createImageData(W,H),cut=canvas(W,H),gc=cut.getContext('2d'),F2=gc.createImageData(W,H),out=F1.data,only=F2.data
  const period=(o.period||7)*k,ang=(o.angle??-52)*PI/180,ca=Math.cos(ang),sa=Math.sin(ang)
  // 0..1 across a line of the hatching, or from the middle of a dot.
  const screen=(x,y,dots)=>{const u=(x*ca+y*sa)/period,v=(-x*sa+y*ca)/period;if(dots){const a=u-floor(u)-.5,b=v-floor(v)-.5;return min(1,hypot(a,b)*1.55)}return abs(u-floor(u)-.5)*2}
  const [sx,sy,sr]=o.sun?[o.sun[0]*W,o.sun[1]*H,o.sun[2]*W]:[0,0,0],sunny=rgb(o.sun?.[3]??0xffe9a0)
  let top=0,foot=H;for(let y=0,seen=false;y<H;y++){let any=false;for(let x=0;x<W;x+=8)if(sky[y*W+x]&&!id[y*W+x]){any=true;break}if(any){if(!seen){top=y;seen=true}foot=y}}
  for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
    const j=i*4,a=id[i];let q
    if(a){
      const base=[p[j],p[j+1],p[j+2]],g=(base[0]+base[1]+base[2])/3
      for(let t=0;t<3;t++)base[t]=clamp((g+(base[t]-g)*o.vivid)*o.lift,8,255)
      const l=soft[i]*.72+nl[i]*.28,s=screen(x,y,false)
      const at=o.low+(o.high-o.low)*(1-s),lit=step(at-.03,at+.03,l),dark=1-step(o.low-.3,o.low-.26,l)
      const mul=q=>[base[0]*q[0]/255,base[1]*q[1]/255,base[2]*q[2]/255]
      q=blend(blend(mul(shade),mul(deep),dark),base,lit)
      const w1=(o.heavy*(.75+.5*(1-clamp(l+.3))))*k*size[a],w2=o.thin*k*(.45+.55*size[a])
      const e=max(1-step(w1-.8,w1+.8,d1[i]),1-step(w2-.7,w2+.7,d2[i]))
      q=blend(q,black,e);only[j]=q[0];only[j+1]=q[1];only[j+2]=q[2];only[j+3]=255
    }else{
      if(sky[i]){
        // Bands of the panel's own sky with dots between them, and a sun with rays.
        const t=clamp((y-top)/max(1,foot-top))*(skies.length-1),s=screen(x,y,true),f=t-floor(t)
        q=blend(skies[floor(t)],skies[min(skies.length-1,floor(t)+1)],step(-.02,.02,(f-.5)*2.6+.5-s))
        if(o.sun){
          const r=hypot(x-sx,y-sy);if(o.rays){const w=Math.atan2(y-sy,x-sx)/(2*PI)*o.rays;if(w-floor(w)<.5)q=blend(q,sunny,.28*(1-step(sr,W*1.1,r)))}
          q=blend(q,sunny,1-step(sr-1,sr+1,r))
        }
      }else{
        const l=clamp((plain[i]-(o.black??.06))/((o.white??.8)-(o.black??.06)))
        q=ramp[round(l*(ramp.length-1))]
        const own=[c[j],c[j+1],c[j+2]],g=(own[0]+own[1]+own[2])/3||1,b=(q[0]+q[1]+q[2])/3
        q=blend(q,own.map(t=>clamp((g+(t-g)*1.5)*b/g,0,255)),o.keep)
      }
      const w3=o.town*k*(1-.6*clamp(crowd[i]*3.2)),e3=1-step(w3-.7,w3+.7,d3[i])
      if(e3>0)q=blend(q,black,sky[i]?e3*.8:e3)
      const w1=d1[i]<o.heavy*k*1.1?o.heavy*k*.9*near(i,x,y):-9,e1=1-step(w1-.8,w1+.8,d1[i])
      q=blend(q,black,e1);only[j]=black[0];only[j+1]=black[1];only[j+2]=black[2];only[j+3]=255*e1
    }
    out[j]=q[0];out[j+1]=q[1];out[j+2]=q[2];out[j+3]=255
  }
  gf.putImageData(F1,0,0);gc.putImageData(F2,0,0);return {full,cut}
}

// ---- The sheet.
const black='#0d0b18'
const small=(c,w)=>{while(c.width>w*2){const d=canvas(ceil2(c.width),ceil2(c.height)),g=d.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,0,0,d.width,d.height);c=d}return c},ceil2=x=>Math.ceil(x/2)
const frame=(g,q)=>{g.beginPath();g.rect(...q.rect)}
export async function sheet(cover,about,{only=null,quality=.92,width=0,type='image/jpeg'}={}){
  await document.fonts.load('1000 100px DM','SUURTÕKIVAGÄ');await document.fonts.load('800 40px DM')
  const [W,H]=cover.size,c=canvas(W,H),g=c.getContext('2d');g.fillStyle=black;g.fillRect(0,0,W,H)
  const drawn=[]
  for(const q of cover.panels){
    if(only&&!only.includes(q.name))continue
    const [x,y,w,h]=q.rect,[l,t,r,b]=q.bleed||[0,0,0,0],a=about[q.name];if(!a)continue
    const made=await ink(q.name,{...q.ink},a.W/(w+l+r))
    g.save();frame(g,q);g.clip();g.imageSmoothingQuality='high';g.drawImage(small(made.full,w+l+r),x-l,y-t,w+l+r,h+t+b);g.restore()
    drawn.push([q,made.cut])
    g.save();frame(g,q);g.lineWidth=cover.edge;g.strokeStyle=black;g.stroke();g.restore()
  }
  const stand=late=>{for(const [q,cut] of drawn)if(!!q.late===late&&q.bleed){const [x,y,w,h]=q.rect,[l,t,r,b]=q.bleed;g.imageSmoothingQuality='high';
    const e=cover.edge/2,[L,T0,R,B]=[l,t,r,b].map(q=>q||-e) // whoever stays within the frame does not touch it
    g.save();g.beginPath();g.rect(x-L,y-T0,w+L+R,h+T0+B);g.clip()
    g.drawImage(small(cut,w+l+r),x-l,y-t,w+l+r,h+t+b);g.restore()}}
  stand(false);if(!only)cover.title(g,logo);stand(true)
  let s=c;if(width){s=canvas(width,round(H*width/W));const d=s.getContext('2d');d.imageSmoothingQuality='high';d.drawImage(small(c,width),0,0,s.width,s.height)}
  await new Promise(done=>s.toBlob(async b=>{const a=new Uint8Array(await b.arrayBuffer());let t='';for(let i=0;i<a.length;i+=32768)t+=String.fromCharCode.apply(null,a.subarray(i,i+32768));await window.__frame(btoa(t));done()},type,quality))
}
