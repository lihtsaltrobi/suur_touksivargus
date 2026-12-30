// B2105: the pictures of the book of fish (public/fish/<pic>.webp), drawn from the models a catch is shown with (catchFish of animals.js).
//   node dev/fish-photos.mjs --url http://127.0.0.1:8594 [--sheet .debug/fish.jpg]     --sheet: all kinds with their names, to look at
import {parseArgs} from 'node:util'
import {writeFileSync,mkdirSync} from 'node:fs'
import {launch} from './shots.mjs'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8594'},sheet:{type:'string'}}})
const dir=new URL('../public/fish/',import.meta.url)
const {browser}=await launch(),page=await browser.newPage()
page.on('pageerror',e=>console.log('leht: '+e.message))
await page.route('**/pilt-kalast',q=>q.fulfill({contentType:'text/html',body:'<!doctype html><title>pilt</title>'}));await page.goto(o.url+'/pilt-kalast')
const out=await page.evaluate(async sheet=>{
  const T=await import('/vendor/three.module.min.js'),A=await import('/animals.js'),W=await import('/wildlife-model.js'),{kinds,names}=await import('/fish-book-rules.js')
  if(!W.wildlife())throw Error('no models')
  const S=224,r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setSize(S*2,S*2,false);r.outputColorSpace=T.SRGBColorSpace
  const draw=k=>{
    const s=new T.Scene();s.add(new T.HemisphereLight(0xffffff,0xb8a890,.95));const sun=new T.DirectionalLight(0xfff4e0,1.0);sun.position.set(-3,4,-2);s.add(sun)
    const f=A.catchFish(s,k,1);f.scale.setScalar(1);s.updateMatrixWorld(true)
    const mid=new T.Box3().setFromObject(f).getCenter(new T.Vector3()),cam=new T.OrthographicCamera(-1,1,1,-1,.1,50);cam.position.copy(mid).addScaledVector(new T.Vector3(...k==='lest'?[-.62,1,-.3]:[-1,.24,-.36]).normalize(),20);cam.lookAt(mid);cam.updateMatrixWorld()
    let half=0;const v=new T.Vector3();f.traverse(m=>{const q=m.geometry?.attributes.position;if(q)for(let i=0;i<q.count;i++){v.fromBufferAttribute(q,i).applyMatrix4(m.matrixWorld).applyMatrix4(cam.matrixWorldInverse);half=Math.max(half,Math.abs(v.x),Math.abs(v.y))}})
    half*=1.06;cam.left=cam.bottom=-half;cam.right=cam.top=half;cam.updateProjectionMatrix();r.render(s,cam)
  }
  const c=document.createElement('canvas'),x=c.getContext('2d'),out={}
  if(sheet){
    c.width=S*6;c.height=(S+4)*Math.ceil(names.length/6);x.fillStyle='#a9c0b4';x.fillRect(0,0,c.width,c.height);x.fillStyle='#17303a';x.font='600 19px sans-serif';x.textAlign='center'
    names.forEach((k,i)=>{draw(k);const X=i%6*S,Y=Math.floor(i/6)*(S+4);x.drawImage(r.domElement,X,Y-14,S,S);x.fillText(k,X+S/2,Y+S-14)})
    return {sheet:c.toDataURL('image/jpeg',.9).split(',')[1]}
  }
  c.width=c.height=S;x.imageSmoothingQuality='high'
  for(const k of names){draw(k);x.clearRect(0,0,S,S);x.drawImage(r.domElement,0,0,S,S);out[kinds[k].pic]=c.toDataURL('image/webp',.86).split(',')[1]}
  return out
},!!o.sheet)
await browser.close()
if(o.sheet)writeFileSync(o.sheet,Buffer.from(out.sheet,'base64'))
else{mkdirSync(dir,{recursive:true});let n=0;for(const [k,b] of Object.entries(out)){const f=Buffer.from(b,'base64');n+=f.length;writeFileSync(new URL(k+'.webp',dir),f)}console.log('KORRAS · '+Object.keys(out).length+' pilti · '+(n/1000).toFixed(0)+' kB')}
