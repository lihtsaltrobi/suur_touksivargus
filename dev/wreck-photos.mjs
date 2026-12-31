// B2212: the pictures of the book of wrecks (public/wrecks/<id>.webp), drawn from the models that lie in the bay (public/wreck-art.js).
//   node dev/wreck-photos.mjs --url http://127.0.0.1:8690
import {parseArgs} from 'node:util'
import {writeFileSync,mkdirSync} from 'node:fs'
import {launch} from './shots.mjs'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8690'}}})
const dir=new URL('../public/wrecks/',import.meta.url),{browser}=await launch()
try{
  const page=await browser.newPage();page.on('pageerror',e=>console.log('leht: '+e.message))
  await page.route('**/pilt-vrakist',q=>q.fulfill({contentType:'text/html',body:'<!doctype html><title>pilt</title>'}));await page.goto(o.url+'/pilt-vrakist')
  const out=await page.evaluate(async()=>{
    const T=await import('/vendor/three.module.min.js'),{plan}=await import('/wreck-art.js'),{wrecks,ids}=await import('/wreck-rules.js')
    const S=224,r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setSize(S*2,S*2,false);r.outputColorSpace=T.SRGBColorSpace
    const c=document.createElement('canvas'),x=c.getContext('2d'),out={};c.width=c.height=S;x.imageSmoothingQuality='high'
    for(const id of ids){
      const p=plan(id);while(p.step());const own=p.mesh(null).geometry,g=new T.BufferGeometry(),a=own.attributes
      g.setAttribute('position',new T.BufferAttribute(a.position.array,3));g.setAttribute('color',new T.BufferAttribute(a.color.array,a.color.itemSize,a.color.normalized));if(own.index)g.setIndex(new T.BufferAttribute(own.index.array,1))
      const s=new T.Scene(),m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide,roughness:.9}));s.add(m,new T.HemisphereLight(0xe8fff8,0x7a8a80,2.2));const sun=new T.DirectionalLight(0xfff4e0,2.4);sun.position.set(-3,5,-3);s.add(sun);s.updateMatrixWorld(true)
      const cam=new T.OrthographicCamera(-1,1,1,-1,.1,400),mid=new T.Vector3(0,wrecks[id].wide*.3,0);cam.position.copy(mid).add(new T.Vector3(-1,.55,-1.15).normalize().multiplyScalar(120));cam.lookAt(mid);cam.updateMatrixWorld()
      const v=new T.Vector3();let u0=9e9,u1=-9e9,v0=9e9,v1=-9e9;for(let i=0;i<a.position.count;i++){v.fromBufferAttribute(g.attributes.position,i).applyMatrix4(cam.matrixWorldInverse);u0=Math.min(u0,v.x);u1=Math.max(u1,v.x);v0=Math.min(v0,v.y);v1=Math.max(v1,v.y)}
      const half=Math.max(u1-u0,v1-v0)/2*1.04;cam.left=(u0+u1)/2-half;cam.right=(u0+u1)/2+half;cam.bottom=(v0+v1)/2-half;cam.top=(v0+v1)/2+half;cam.updateProjectionMatrix();r.render(s,cam)
      x.clearRect(0,0,S,S);x.drawImage(r.domElement,0,0,S,S);out[id]=c.toDataURL('image/webp',.86).split(',')[1]
    }
    return out
  })
  mkdirSync(dir,{recursive:true});let n=0;for(const [k,b] of Object.entries(out)){const f=Buffer.from(b,'base64');n+=f.length;writeFileSync(new URL(k+'.webp',dir),f)}console.log('KORRAS · '+Object.keys(out).length+' pilti · '+(n/1000).toFixed(0)+' kB')
}finally{await browser.close()}
