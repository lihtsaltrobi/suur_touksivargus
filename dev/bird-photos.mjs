// B2100: the pictures of the bird book (public/birds/<kind>.webp), drawn from the models themselves; B2103: --book beast, public/beasts/.
//   node dev/bird-photos.mjs --url http://127.0.0.1:8570 [--book beast] [--sheet .debug/birds.jpg]     --sheet: three poses of each, to look at
import {parseArgs} from 'node:util'
import {writeFileSync,mkdirSync} from 'node:fs'
import {launch} from './shots.mjs'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8570'},sheet:{type:'string'},book:{type:'string',default:'bird'},only:{type:'string'}}})
const beasts=o.book==='beast',dir=new URL('../public/'+(beasts?'beasts':'birds')+'/',import.meta.url)
const {browser}=await launch(),page=await browser.newPage()
await page.route('**/pilt-linnust',q=>q.fulfill({contentType:'text/html',body:'<!doctype html><title>pilt</title>'}));await page.goto(o.url+'/pilt-linnust')
const out=await page.evaluate(async ({sheet,beasts,only})=>{
  const T=await import('/vendor/three.module.min.js'),A=await import(beasts?'/beasts-art.js':'/birds-art.js')
  await A.load();if(!A.loaded())throw Error('no models')
  const kinds=(beasts?A.kinds:Object.keys(A.looks)).filter(k=>!only||only.split(',').includes(k)),S=sheet?230:224,r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setSize(S*2,S*2,false);r.outputColorSpace=T.SRGBColorSpace
  const still={hallhuljes:'rest',viiger:'rest',orav:'sit',lendlane:'fly',kobras:'stand'},pose=(n,i)=>u=>u(n,i,true)
  const draw=(kind,pose,way)=>{
    const s=new T.Scene();s.add(new T.HemisphereLight(0xffffff,0xb8a890,1.5));const sun=new T.DirectionalLight(0xfff4e0,1.7);sun.position.set(2,4,-3);s.add(sun)
    const b=beasts?A.beast(s,kind,{buck:true}):A.bird(s,kind);pose(b.userData.pose);s.updateMatrixWorld(true)
    const box=new T.Box3().setFromObject(b),mid=box.getCenter(new T.Vector3()),cam=new T.OrthographicCamera(-1,1,1,-1,.1,50);cam.position.copy(mid).addScaledVector(new T.Vector3(...way).normalize(),20);cam.lookAt(mid);cam.updateMatrixWorld()
    let half=0;const v=new T.Vector3(),q=b.geometry.attributes.position;for(let i=0;i<q.count;i++){v.fromBufferAttribute(q,i).applyMatrix4(cam.matrixWorldInverse);half=Math.max(half,Math.abs(v.x),Math.abs(v.y))}
    half*=1.06;cam.left=cam.bottom=-half;cam.right=cam.top=half;cam.updateProjectionMatrix();r.render(s,cam)
  }
  if(sheet){
    const c=document.createElement('canvas');c.width=S*10;c.height=S*3*Math.ceil(kinds.length/10);const x=c.getContext('2d');x.fillStyle='#a9c0b4';x.fillRect(0,0,c.width,c.height)
    const poses=beasts?k=>[[pose(still[k]||'stand',1),[-1,.22,-.45]],[pose(k==='lendorav'?'glide':k==='lendlane'?'hang':k==='siil'?'ball':['kobras','saarmas','hallhuljes','viiger'].includes(k)?'swim':'run',1),[-1,.25,-.3]],[pose(k==='lendorav'?'cling':k==='kobras'?'rest':'eat',4),[-1,.15,-.12]]]
      :()=>[[u=>u('stand'),[-1,.25,-.45]],[u=>u('soar'),[-.7,.6,-.7]],[u=>u('fly',.2,1),[-1,.15,-.2]]]
    kinds.forEach((k,i)=>poses(k).forEach(([p,w],n)=>{draw(k,p,w);x.drawImage(r.domElement,(i%10)*S,(n+Math.floor(i/10)*3)*S,S,S)}))
    return {sheet:c.toDataURL('image/jpeg',.9).split(',')[1]}
  }
  const c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),out={};x.imageSmoothingQuality='high'
  for(const k of kinds){draw(k,beasts?pose(still[k]||'stand',1):u=>u('stand'),[-1,.22,-.45]);x.clearRect(0,0,S,S);x.drawImage(r.domElement,0,0,S,S);out[k]=c.toDataURL('image/webp',.86).split(',')[1]}
  return out
},{sheet:!!o.sheet,beasts,only:o.only})
await browser.close()
if(o.sheet)writeFileSync(o.sheet,Buffer.from(out.sheet,'base64'))
else{mkdirSync(dir,{recursive:true});let n=0;for(const [k,b] of Object.entries(out)){const f=Buffer.from(b,'base64');n+=f.length;writeFileSync(new URL(k+'.webp',dir),f)}console.log('KORRAS · '+Object.keys(out).length+' pilti · '+(n/1000).toFixed(0)+' kB')}
