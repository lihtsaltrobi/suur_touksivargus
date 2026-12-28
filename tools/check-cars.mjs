// B2127: does every car of public/car-types.js fit its model? Says what is wrong with which car and what the model has
// instead; ends with 1 when anything is. After a new row or a new .glb:
//   node tools/check-cars.mjs [Pemm …] [--measure] [--pictures DIR]
// --measure prints the numbers of the model as a row wants them, to be pasted. --pictures renders each car from four sides
// in Blender (BLENDER: its program) and puts them side by side in DIR/<type>.jpg. tests/check-cars.test.mjs runs the checks.
import {existsSync,mkdirSync,statSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {T,vehicle} from '../public/art.js'
import {blender,looks} from '../public/sport-model.js'
import {body as solid,top} from '../public/car-bodies.js'
import {cars,rows} from '../public/car-types.js'

const root=fileURLToPath(new URL('..',import.meta.url))
export const fileOf=c=>join(root,'public','models',c.file)
// The most a car may weigh: docs/blender-models.md "Budget", tests/car-model.test.mjs.
export const most={bytes:125e3,whole:7000,lod1:520,lod2:170}
const needed=['paint','glass','head','tail','black','well','wheel_tyre','wheel_rim',...['lod1_','lod2_'].flatMap(l=>['paint','glass','head','tail'].map(p=>l+p))]
const tris=g=>(g.index?g.index.count:g.attributes.position.count)/3
const boxOf=g=>{g.computeBoundingBox();return g.boundingBox}
const r3=v=>+v.toFixed(3)
const joined=(parts,pick)=>{const b=new T.Box3();for(const [n,g] of parts)if(pick(n))b.union(boxOf(g));return b}
const near=n=>!/_/.test(n)
// The middle of a wheel arch along the car and its radius, from the dark walls of the arch above the axle.
function arch(well,z,radius){
  const p=well.attributes.position;let a=Infinity,b=-Infinity,high=0
  for(let i=0;i<p.count;i++)if(Math.abs(p.getZ(i)-z)<radius+.35&&Math.abs(p.getX(i))>.5){const y=p.getY(i);high=Math.max(high,y);if(y>radius&&y<radius+.12){a=Math.min(a,p.getZ(i));b=Math.max(b,p.getZ(i))}}
  return {middle:(a+b)/2,high}
}
// What the model has, in the terms of a row.
export function measure(c){
  const parts=blender[c.type],all=joined(parts,near),paint=boxOf(parts.get('paint')),wells=boxOf(parts.get('well')),tyre=boxOf(parts.get('wheel_tyre')),head=boxOf(parts.get('head')),tail=boxOf(parts.get('tail'))
  // The corners of the tyre lie on its round, none of them need be at its very top.
  const p=parts.get('wheel_tyre').attributes.position;let round=0;for(let i=0;i<p.count;i++)round=Math.max(round,Math.hypot(p.getY(i),p.getZ(i)))
  const [,front,rear]=c.wheels,arches=[front,rear].map(z=>arch(parts.get('well'),z,tyre.max.y))
  // A lamp's point: on the lens a little inside its outer end, a hand's breadth off the ends of the car.
  const spot=(b,z)=>[r3(b.max.x-Math.min(.12,b.max.x*.15)),r3((b.min.y+b.max.y)/2),r3(z)]
  return {all,paint,flank:wells.max.x*2,tyre,head,tail,glass:boxOf(parts.get('glass')),arches,
    row:{hull:{size:[r3(wells.max.x*2+.06),r3(all.max.z-all.min.z+.06)],high:r3(paint.max.y)},wheels:[c.wheels[0],r3(arches[0].middle),r3(arches[1].middle),r3(round*2)],
      lamps:{front:spot(head,head.min.z),rear:spot(tail,tail.max.z)}}}
}
// The faults of one car, each a sentence; none when it is right.
export function check(c){
  const faults=[],say=(ok,text)=>{if(!ok)faults.push(text)},file='models/'+c.file,parts=blender[c.type]
  if(!existsSync(fileOf(c)))return [file+' is missing']
  if(!parts)return [file+' cannot be read, or it has no "paint" or no "wheel_tyre"']
  const bytes=statSync(fileOf(c)).size;say(bytes<most.bytes,`${file} has ${bytes} bytes, at most ${most.bytes}`)
  const gone=needed.filter(n=>!parts.has(n));if(gone.length)return [...faults,file+' has no part '+gone.join(', ')]
  for(const n of parts.keys())say(n.replace(/^(wheel|lod1|lod2)_/,'') in looks,`${file}: no colour is known for the part "${n}", so it is not drawn (sport-model.js looks)`)
  const {all,flank,tyre,head,tail,glass,arches,row}=measure(c),[w,l]=c.hull.size,high=c.hull.high,[track,front,rear,size,roof]=c.wheels
  if(head.max.z>0||tail.min.z<0)return [...faults,'the car stands the wrong way round: its front has to look towards -z (+y in Blender)']
  // The size: collisions use the row's, only the mirrors may stand out.
  say(all.max.z<=l/2+.04&&all.min.z>=-l/2-.04,`the model reaches from ${r3(all.min.z)} to ${r3(all.max.z)} m, the row's length ${l} only ±${r3(l/2)}`)
  say(l-(all.max.z-all.min.z)<.36,`the model is ${r3(all.max.z-all.min.z)} m long, the row says ${l}`)
  say(flank<=w+.005&&flank>w-.2,`the model is ${r3(flank)} m wide without its mirrors, the row says ${w}`);say(all.max.x<w/2+.17,`something stands ${r3(all.max.x)} m out to the side, more than a mirror may`)
  say(Math.abs(boxOf(parts.get('paint')).max.y-high)<.04||Math.abs(all.max.y-high)<.04,`the model is ${r3(all.max.y)} m high, the row says ${high}`);say(roof>=high-.03&&roof<high+.12,`wheels: the roof ${roof} does not fit the height ${high}`)
  say(all.min.y>.1,`the body hangs ${r3(all.min.y)} m over the road`)
  // The wheels: on the ground, in the arches, where the car turns about.
  say(Math.abs(tyre.max.y-size/2)<.008&&Math.abs(tyre.min.y+size/2)<.02,`the tyre of the model is ${r3(tyre.max.y*2)} m across, the row says ${size}: it would float or sink`)
  say(track+tyre.max.x<flank/2+.012,`the wheels stand ${r3(track+tyre.max.x-flank/2)} m out of the arches`);say(track+tyre.max.x>flank/2-.13,`the wheels lie ${r3(flank/2-track-tyre.max.x)} m inside the arches`)
  for(const [i,z] of [front,rear].entries()){const a=arches[i],name=i?'rear':'front';say(Math.abs(a.middle-z)<.04,`the ${name} arch is at ${r3(a.middle)}, the row puts the wheel at ${z}`);say(a.high>size+.01,`the ${name} wheel is higher than its arch (${r3(a.high)} m)`)}
  say(Math.abs(rear-front-c.drive.wheelbase)<.125,`the axles are ${r3(rear-front)} m apart, drive.wheelbase says ${c.drive.wheelbase}`)
  // The lamps: each point on its lens.
  for(const [name,b,[x,y,z],end] of [['front',head,c.lamps.front,head.min.z],['rear',tail,c.lamps.rear,tail.max.z]])
    say(x<b.max.x&&x>=(b.min.x<0?0:b.min.x)&&y>b.min.y&&y<b.max.y&&(name==='front'?z>=end-.04&&z<end+.15:Math.abs(z-end)<.08),`lamps.${name} [${[x,y,z]}] is not on the lens, which ends at x ${r3(b.max.x)}, y ${r3(b.min.y)}…${r3(b.max.y)}, z ${r3(end)}; [${row.lamps[name]}] would be`)
  // The people: in the cabin, their heads (some 1.9 m over y at full size, less the deep ones') under the roof.
  const g=glass,{seats,y,scale}=c.seats
  for(const [x,z] of [[-(seats[0]?.[0]??.4),seats[0]?.[1]??0],...seats])say(Math.abs(x)<flank/2-.25&&z>g.min.z&&z<g.max.z,`a seat [${[x,z]}] is outside the cabin (the glass runs from ${r3(g.min.z)} to ${r3(g.max.z)})`)
  const crown=y+1.9*scale;say(crown<high+.01&&crown>high-.3,`the driver's head is at ${r3(crown)} m, the roof at ${high}: seats.y or seats.scale`)
  const d=c.door;say(Math.abs(d.half-flank/2)<.06,`door.half ${d.half} is off the flank (${r3(flank/2)})`);say(d.top<high&&d.waist<d.top&&d.sill<d.waist&&d.sill>all.min.y-.05,'the heights of the door do not follow one another: sill, waist, top')
  say(d.hinge>front&&d.hinge+d.length<rear+.1,`the door (${d.hinge}…${r3(d.hinge+d.length)}) runs into a wheel`)
  // The weight, and the plainer bodies in the same outline.
  const count=l=>[...parts].reduce((n,[k,q])=>n+(k.startsWith(l)?tris(q):0),0);let whole=0;const drawn=vehicle(new T.Group(),c.type,0x1f5fd6);drawn.traverse(m=>{if(m.isMesh)whole+=tris(m.geometry)})
  say(whole<most.whole,`${whole} triangles, at most ${most.whole}`)
  for(const lod of ['lod1','lod2']){
    const n=count(lod+'_'),b=joined(parts,k=>k.startsWith(lod+'_'));say(n<=most[lod],`${lod}: ${n} triangles, at most ${most[lod]}`)
    say(Math.abs(b.max.y-all.max.y)<.1&&Math.abs(b.max.z-all.max.z)<.13&&Math.abs(b.min.z-all.min.z)<.13,`${lod} has another outline than the car: up to ${r3(b.max.y)} m, from ${r3(b.min.z)} to ${r3(b.max.z)}; the car ${r3(all.max.y)}, ${r3(all.min.z)}…${r3(all.max.z)}`)
  }
  // The top one stands on (top): the bonnet, the glass, the roof and the boot.
  const shown=new T.Group();drawn.traverse(m=>{if(m.isMesh)shown.add(new T.Mesh(m.geometry,new T.MeshBasicMaterial({side:T.DoubleSide})))})
  const b=solid(0,0,0,c.type,0);let worst=0,at=0
  for(let z=all.min.z+.42;z<all.max.z-.25;z+=.1){const h=new T.Raycaster(new T.Vector3(.2,3,z),new T.Vector3(0,-1,0)).intersectObject(shown)[0];if(!h)continue;const off=top(b,.2,z)-h.point.y;if(Math.abs(off)>Math.abs(worst)&&!(c.top[5]&&Math.abs(z-c.top[5].from)<.15)){worst=off;at=z}}
  say(Math.abs(worst)<.2,`one would stand ${r3(Math.abs(worst))} m ${worst>0?'over':'in'} the car at z ${r3(at)}: top`)
  return faults
}
// What is wrong with the rows themselves.
export function checkRows(list=rows){
  const faults=[],seen=new Set()
  for(const r of list){
    if(!/^[A-Z][A-Za-z]+$/.test(r.type||''))faults.push(`"${r.type}": type is one word of letters, the first a capital`);if(seen.has(r.type))faults.push(r.type+' is there twice');seen.add(r.type)
    if(!r.make)faults.push(r.type+' has no make, the name one reads');if(r.price&&!r.line)faults.push(r.type+' has a price and no line for the shop')
    for(const k of ['mass','power'])if(!(r.drive?.[k]>0))faults.push(`${r.type}: drive.${k} is missing`);if(!['front','rear','all'].includes(r.drive?.drive))faults.push(r.type+": drive.drive is 'front', 'rear' or 'all'")
    if(r.paints&&(r.paints.length<4||new Set(r.paints).size<r.paints.length))faults.push(r.type+': paints wants four different ones or more, or none at all for the usual ones')
    for(const p of r.paints||[])if(!Number.isInteger(p)||p<0||p>0xffffff)faults.push(r.type+': '+p+' is no colour')
  }
  return faults
}
async function pictures(list,dir){
  const {spawnSync}=await import('node:child_process'),blend=process.env.BLENDER||'C:/Program Files/Blender Foundation/Blender 4.3/blender.exe',run=(...a)=>{const r=spawnSync(a[0],a.slice(1),{cwd:root,encoding:'utf8',windowsHide:true});if(r.status)throw Error((r.stderr||r.stdout||r.error?.message||'').slice(-800))}
  mkdirSync(dir,{recursive:true})
  for(const c of list){
    const out=resolve(dir,c.type)
    run(blend,'-b','--factory-startup','--python-exit-code','1','--python','tools/blender/show_car.py','--',fileOf(c),out,...c.wheels.slice(0,4).map(String))
    run(process.execPath,'tools/blender/sheet.mjs',out,resolve(dir,c.type+'.jpg'),'--cols','car','--views','front34,side,front,rear','--title',c.type+' · '+c.make);console.log(join(dir,c.type+'.jpg'))
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const a=process.argv.slice(2),at=a.indexOf('--pictures'),dir=at>=0&&a[at+1],names=a.filter((n,i)=>!n.startsWith('--')&&(at<0||i!==at+1)),list=names.length?cars.filter(c=>names.includes(c.type)):cars
  let bad=0;const tell=(who,faults)=>{for(const f of faults){bad++;console.log(who+': '+f)}}
  tell('car-types.js',[...checkRows(),...names.filter(n=>!cars.some(c=>c.type===n)).map(n=>n+' has no row')])
  for(const c of list){
    tell(c.type,check(c))
    if(a.includes('--measure')&&blender[c.type]?.has('well'))console.log(c.type,'as the model has it:',JSON.stringify(measure(c).row).replace(/"/g,''))
  }
  if(dir)await pictures(list.filter(c=>blender[c.type]),dir)
  console.log(bad?`${bad} faults in ${list.length} cars`:`${list.length} cars, no faults`);process.exit(bad?1:0)
}
