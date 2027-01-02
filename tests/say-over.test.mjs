// B2444: what somebody says hangs on them as a bubble of the page: it goes where they go, is hidden with them and gone with them.
import test from 'node:test'
import assert from 'node:assert/strict'
import './page-stub.mjs'
const {T,dispose}=await import('../public/art.js')
const game=await import('../public/game.js')
const {sayOver,placeBubbles,bubbleCount,FAR}=await import('../public/chats-bubble.js')
const camera=new T.PerspectiveCamera(60,4/3,.1,500),p={x:0,y:0,z:0,ride:null,room:'hall'}
game.share({p,camera})
const plain=()=>({style:{setProperty(){}},classList:{toggle(){}},hidden:false,offsetWidth:90,offsetHeight:24,textContent:'',setAttribute(){},append(){}})
Object.defineProperty(globalThis,'document',{value:{createElement:plain,body:plain()},configurable:true})
const aim=z=>{camera.position.set(0,2,z);camera.lookAt(0,2,0);camera.updateMatrixWorld(true);camera.updateProjectionMatrix();camera.matrixWorldInverse.copy(camera.matrixWorld).invert()}
const now=()=>bubbleCount().texts

test('the words go with whoever says them and leave with them',()=>{
  const scene=new T.Scene(),man=new T.Group();scene.add(man)
  aim(6)
  const o=sayOver(man,'Tere!',0,2.3,0)
  placeBubbles(12);assert.deepEqual(now(),[{text:'Tere!',shown:true}])
  man.visible=false;placeBubbles(12);assert.equal(now()[0].shown,false)
  man.visible=true;placeBubbles(12);assert.equal(now()[0].shown,true)
  man.position.set(0,0,-FAR-5);placeBubbles(12);assert.equal(now()[0].shown,false,'too far off')
  man.position.set(0,0,0);p.ride='Golf';placeBubbles(12);assert.equal(now()[0].shown,true,'heard in a closed car');p.ride=null
  dispose(o);placeBubbles(12);assert.deepEqual(now(),[])
})
test('no draw for it, and no more than five at once',()=>{
  const scene=new T.Scene();let meshes=0
  for(let k=0;k<8;k++){const g=new T.Group();g.position.set(0,k*4-14,-k);scene.add(g);sayOver(g,'Rida '+k)}
  scene.traverse(o=>{if(o.isMesh||o.isSprite)meshes++});assert.equal(meshes,0)
  aim(26)
  placeBubbles(12);const n=now().filter(b=>b.shown).length;assert.ok(n>=3&&n<=5,n+' shown')
})
