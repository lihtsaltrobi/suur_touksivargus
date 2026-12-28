// B2068: the pictures of the furniture in the catalogue (public/items/<key>.webp), drawn from the models themselves.
//   node dev/item-photos.mjs [--url http://127.0.0.1:8700] [--all | --only key,key]     the missing and the changed ones
//        --check                                                                         lists them and ends with 1, no browser
import {parseArgs} from 'node:util'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {catalog,pictureKey} from '../public/plugins/home/items.js'
import {launch} from './shots.mjs'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8700'},only:{type:'string'},all:{type:'boolean'},check:{type:'boolean'}}})
const dir=new URL('../public/items/',import.meta.url),indexFile=new URL('./item-photos.json',import.meta.url),file=t=>new URL(t+'.webp',dir)
const index=existsSync(indexFile)?JSON.parse(readFileSync(indexFile,'utf8')):{}
const todo=Object.keys(catalog).filter(t=>o.only?o.only.split(',').includes(t):o.all||index[t]!==pictureKey(t)||!existsSync(file(t)))
if(o.check||!todo.length){console.log(todo.length?'Pildid puudu või vanad: '+todo.join(', '):'KORRAS · '+Object.keys(catalog).length+' eset piltidega');process.exit(todo.length?1:0)}
mkdirSync(dir,{recursive:true})
const {browser}=await launch(),page=await browser.newPage();let bytes=0
await page.route('**/pilt-esemest',q=>q.fulfill({contentType:'text/html',body:'<!doctype html><title>pilt</title>'}));await page.goto(o.url+'/pilt-esemest') // an empty page of the same address
const out=await page.evaluate(async list=>{
  const T=await import('/vendor/three.module.min.js'),{furniture,modelOf}=await import('/plugins/home/piece.js'),{wantFor}=await import('/furniture-model.js'),{group,batch}=await import('/art.js')
  if((await wantFor(['sofa',...list.map(modelOf).filter(Boolean)])).includes(false))throw Error('no models')
  const S=192,r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setSize(S*2,S*2,false);r.outputColorSpace=T.SRGBColorSpace
  const c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');x.imageSmoothingQuality='high'
  const out={}
  for(const t of list){
    const s=new T.Scene();s.add(new T.HemisphereLight(0xffffff,0xb8a890,2.1));const sun=new T.DirectionalLight(0xfff4e0,2.4);sun.position.set(2,4,3);s.add(sun)
    const g=group(s);furniture(g,t);batch(g);s.updateMatrixWorld(true)
    const box=new T.Box3().setFromObject(g),mid=box.getCenter(new T.Vector3()),cam=new T.OrthographicCamera(-1,1,1,-1,.1,50),way=new T.Vector3(.62,.5,1).normalize()
    cam.position.copy(mid).addScaledVector(way,20);cam.lookAt(mid);cam.updateMatrixWorld()
    let half=0;const v=new T.Vector3();for(let i=0;i<8;i++){v.set(i&1?box.min.x:box.max.x,i&2?box.min.y:box.max.y,i&4?box.min.z:box.max.z).applyMatrix4(cam.matrixWorldInverse);half=Math.max(half,Math.abs(v.x),Math.abs(v.y))}
    half*=1.04;cam.left=cam.bottom=-half;cam.right=cam.top=half;cam.updateProjectionMatrix()
    r.render(s,cam);x.clearRect(0,0,S,S);x.drawImage(r.domElement,0,0,S,S)
    out[t]=c.toDataURL('image/webp',.82).split(',')[1]
  }
  return out
},todo)
await browser.close()
for(const [t,b] of Object.entries(out)){const f=Buffer.from(b,'base64');bytes+=f.length;writeFileSync(file(t),f);index[t]=pictureKey(t)}
writeFileSync(indexFile,JSON.stringify(Object.fromEntries(Object.keys(catalog).filter(t=>index[t]).map(t=>[t,index[t]])))+'\n')
console.log('KORRAS · '+todo.length+' pilti · '+(bytes/1000).toFixed(0)+' kB')
