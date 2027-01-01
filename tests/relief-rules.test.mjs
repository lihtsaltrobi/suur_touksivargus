// B1229, B1230, B1227: the walls' relief (relief-rules.js): which way an edge leans, that it cancels out far off, and its map.
import test from 'node:test'
import assert from 'node:assert/strict'
import {FACADE,OLD_TOWN,NONE,PX,GRAIN,height,slope,fade,tables,bake,fragmentHead,fragment} from '../public/relief-rules.js'
import {STRIPS} from '../public/facades.js'
import {STRIP} from '../public/housing-rules.js'
import {row} from '../public/oldtown-rules.js'

const mean=a=>a.reduce((s,v)=>s+v,0)/a.length
test('a joint lies deeper than the brick, its two edges lean apart',()=>{
  const r=FACADE[0],[step,at]=r.y
  assert.equal(height(at,r.y,r.half),0);assert.equal(height(at+step/2,r.y,r.half),1)
  for(let k=0;k<4;k++){const c=at+k*step
    assert.ok(slope(r,c-r.half/2,.2)<-.2);assert.ok(slope(r,c+r.half/2,.2)>.2);assert.ok(Math.abs(slope(r,c+step/2,.2))<1e-9,'a flat face')}
  // A batten stands out: the other way round.
  const b=FACADE[STRIP.battens],m=b.x[1];assert.ok(slope(b,m-b.half/2,.2,'x')>.1);assert.ok(slope(b,m+b.half/2,.2,'x')<-.1)
})
test('boards lean a little out to their foot and drop there',()=>{
  const r=FACADE[STRIP.boards],[step,at]=r.y
  assert.ok(slope(r,at+step/2,.2)>0);assert.ok(slope(r,at,.2)<-.3)
  const all=[];for(let p=0;p<step*10;p+=.01)all.push(slope(r,p,.2));assert.ok(Math.abs(mean(all))<.01,'the wall as a whole stands upright')
})
test('far off nothing of it is left, and it goes without a jump',()=>{
  for(const r of Object.values(FACADE))for(const axis of ['x','y'])if(r[axis]){
    const [step]=r[axis],most=a=>{let m=0;for(let p=0;p<step*2;p+=step/97)m=Math.max(m,Math.abs(slope(r,p,a,axis)));return m}
    assert.equal(most(step*.7),0);let was=most(.18)
    for(let a=.2;a<step*.8;a*=1.04){const now=most(a);assert.ok(now<=was+.02&&was-now<.16*Math.max(1,r.lap||0),`${axis} ${a} ${was} ${now}`);was=now}
  }
  assert.equal(fade(0,8),1);assert.equal(fade(8,8),0)
})
test('every strip of the atlases has a relief the shader can read back',()=>{
  for(const [list,rows] of [[FACADE,STRIPS],[OLD_TOWN,Object.keys(row).length]]){
    const {a,b}=tables(list,rows);assert.equal(a.length,rows)
    for(let k=0;k<rows;k++){
      const r=list[k]||NONE,w=b[k][3],grain=Math.floor(w/4+.5)*.05
      assert.ok(Math.abs(grain-(r.grain||0))<.026,`grain ${k}`);assert.ok(Math.abs(w-80*grain-(r.smooth||0))<1e-9,`smooth ${k}`)
      if(!r.x)assert.equal(height(100,[a[k][0],a[k][1]],1),1,'no joint anywhere on the wall')
      if(r.lap)assert.ok(b[k][0]<0)
    }
    assert.ok(fragmentHead(list,rows).includes(`reliefA[${rows}]`));assert.ok(!/NaN|undefined/.test(fragmentHead(list,rows)+fragment(rows)))
  }
})
test('the grain is fine, level on the whole and tiles',()=>{
  const n=GRAIN.size,map=bake(n),at=(x,y,c)=>map[(((y+n)%n)*n+(x+n)%n)*4+c]
  assert.ok(n*PX.metre>0);for(const c of [2,3]){const all=[];for(let k=c;k<map.length;k+=4)all.push(map[k]);assert.ok(Math.abs(mean(all)-127.5)<2);assert.ok(Math.max(...all)>150&&Math.min(...all)<105)}
  const pores=[];for(let k=0;k<map.length;k+=4)pores.push(map[k]/255);assert.ok(mean(pores)>.005&&mean(pores)<.12,'a pore here and there: '+mean(pores))
  let seam=0,inner=0;for(let y=0;y<n;y++){seam+=Math.abs(at(0,y,1)-at(-1,y,1));inner+=Math.abs(at(60,y,1)-at(59,y,1))}
  assert.ok(seam<inner*2+n)
})
test('the wall with its relief is WGSL too, and the relief goes on last',async()=>{
  const [{T},{glowing},{grimy},{wetted},{varied},{worn},{relieved,reliefOn},{patchText,wgslOf,definesOf},{facadeRows},{roomRows}]=await Promise.all(
    ['art','lit-windows','grime','wet','material-variety','wear','relief','own/patches','night-rules','room-rules'].map(f=>import(`../public/${f}.js`)))
  const m=relieved(worn(varied(wetted(grimy(glowing(new T.MeshStandardMaterial({map:new T.Texture(),vertexColors:true,side:T.DoubleSide}),new T.Texture(),facadeRows(STRIPS),roomRows(STRIPS))),'building'),'building'),'wall',STRIPS),FACADE,STRIPS)
  assert.match(m.customProgramCacheKey(),/^b1229b1234wall/)
  const g=new T.PlaneGeometry();g.setAttribute('color',new T.BufferAttribute(new Float32Array(12),3))
  const t=patchText(m),w=wgslOf(t,definesOf(m,new T.Mesh(g,m),{fog:{}}))
  assert.equal(t.uniforms.uRelief,reliefOn);assert.ok(w.fragment.uniforms.uGrain);assert.ok(!/undefined|NaN/.test(w.fragment.code+w.fragment.parts))
})
test('B2423: no wall, thing or road takes its slope from its place on the map (known to 8 mm only, 68 km from the middle)',async()=>{
  const {readFileSync}=await import('node:fs')
  for(const f of ['relief-rules','wear-rules','wet','material-variety-rules'])
    assert.doesNotMatch(readFileSync(new URL(`../public/${f}.js`,import.meta.url),'utf8').replace(/\/\/.*$/gm,''),/dFd[xy]\((vVarAt|vWetAt)/,f)
})
