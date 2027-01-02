import {T,group,box,cyl,spire,orb,sign,personSteps,bakedGeometry,dispose} from './art.js'
import {owns} from './venues.js'
import {now as today} from './season.js'
import {wardrobe} from './crowd.js'
import {steps} from './tile-guard.js'
import {finish as whole} from './build-steps.js'
import {open,square,goods,shops,nearest,looking,buy,take,settle} from './market-rules.js'
import {huts,shows,foodGoods,stage,carousel,train,poles,strings,tables,local,facing,taken} from './market-layout.js'
import {fetchModels,loaded,shared,mesh,sparks,sheetMesh} from './market-art.js'
import {order,add,addFigure,marketJob,layMarket} from './market-mesh-rules.js'
import {market as marketWork} from './tile-pool.js'
import {sayOver} from './chats-bubble.js'

// B887: the Christmas market on Raekoja plats, and buying from its stalls. The rules are in market-rules.js. B1688: where
// all of it stands is in market-layout.js, how it is drawn in market-art.js; the hour's light and the people who can be
// hit in market-live.js.

// What a customer holds in the hand, hanging from the wrist.
export function hold(parent,i){
  const g=group(parent,0,-.74,-.1)
  if(i===0){cyl(g,0xc22d35,0,.02,0,.15,.17,.15);cyl(g,0x4a1020,0,.11,0,.125,.01,.125);box(g,0xc22d35,.1,.02,0,.05,.09,.03)}
  else if(i===1){cyl(g,0xa8642c,0,.04,0,.2,.03,.2);for(const [x,z] of [[-.04,.03],[.05,.02],[0,-.05]])cyl(g,0xfff6e6,x,.06,z,.03,.01,.03)}
  else if(i===2){cyl(g,0xf4efe2,0,0,0,.28,.02,.28);const s=cyl(g,0x3a1a1c,0,.05,0,.08,.2,.08);s.rotation.z=Math.PI/2;orb(g,0xd8cc8c,-.05,.03,.07,.12,.05,.08)}
  else if(i===3){spire(g,0xf3e3bd,0,-.04,0,.15,.24,.15).rotation.x=Math.PI;for(const [x,z] of [[-.03,0],[.03,.02],[0,-.03]])orb(g,0x8c4f22,x,.09,z,.06,.05,.05)}
  else{orb(g,i===4?0xff8a1f:0xb8392c,0,.04,0,.15,.14,.15);cyl(g,i===4?0x3d8a3a:0x5a3a1e,0,.12,0,.02,.05,.02)}
  return g
}

// ---- B1688: the people. Those at the counters stand still but for a slow sway (market-art.js), so all of them are one
// mesh. crew(): the sellers, in red hats and aprons; crowd(): the shoppers, {x, z, a, seed, cup}, the same for every player.
const dice=(k,n)=>{const v=Math.sin(k*91.7+n*47.3)*43758.5453;return v-Math.floor(v)}
export function crowd(){
  const out=[]
  // Nobody in a hut or a pole, in each other, on the start or in the way of those who run round the tree.
  const add=(x,z,a,cup)=>{if(!taken(x,z,.25)&&!out.some(q=>Math.hypot(q.x-x,q.z-z)<.62)&&Math.hypot(x-637.7,z-117.8)>2.2&&Math.hypot(x-square.x,z-square.z)>7.5)out.push({x,z,a,cup,seed:out.length*7+3})}
  for(const h of huts){
    // Beside the middle of the counter, which stays free for the player; half of them in pairs.
    const n=h.kind==='Booth'?1:1+Math.floor(dice(h.k,1)*2.9),wide=h.w/2-.45,sides=[-1,1,-1]
    for(let j=0;j<n;j++){
      const u=sides[(j+h.k)%3]*(j===2?wide+.35:Math.max(.95,wide-.25*dice(h.k,j+3))),v=-h.d/2-.85-(j===2?.75:.25*dice(h.k,j+5)),q=local(h,u,v),to=local(h,u*.5,-h.d/2)
      add(q.x,q.z,facing(q.x,q.z,to.x,to.z)+(dice(h.k,j+7)-.5)*.5,h.good===0||dice(h.k,j+9)<.25)
    }
  }
  tables.forEach(([x,z],k)=>{for(let j=0;j<2+k%2;j++){const a=k*1.3+j*2.2,u=x+Math.sin(a)*.72,v=z+Math.cos(a)*.72;add(u,v,facing(u,v,x,z),true)}})
  // A few before the stage and by the fence of the carousel.
  for(const [u,v] of [[-1.5,-5.2],[-.7,-5.4],[1.3,-4.9],[2.1,-5.3]]){const q=local(stage,u,v);add(q.x,q.z,facing(q.x,q.z,stage.x,stage.z),dice(v,u)<.5)}
  for(const a of [.75,1.05,2.2]){const r=carousel.fence+.55,x=carousel.x+Math.sin(a)*r,z=carousel.z+Math.cos(a)*r;add(x,z,facing(x,z,carousel.x,carousel.z),false)}
  return out
}
const warmTops=[0,5,7,9],darkLegs=[1,2,3,10],scarves=[0xc3272f,0x2f7a4a,0xf0b83c,0x2f6fd8,0xf4efe2]
// The clothes of shopper k: a winter jacket, and never bare legs.
export function dressed(seed){
  const p=wardrobe(seed),fit=[...p.fit];fit[0]=p.model?[0,9,7][seed%3]:warmTops[seed%4];fit[2]=seed%2;fit[3]=darkLegs[seed%4];fit[4]=2;fit[5]=[2,10,1][seed%3]
  return {...p,fit,gear:seed%3?1:3,bag:seed%5?3:1,jewel:0}
}
export function cupIn(o){
  const {arms,forearms}=o.userData.joints
  arms[1].rotation.set(.62,0,.12);forearms[1].rotation.set(1.35,0,0);return group(forearms[1],0,-.38,-.1)
}
const box3=new T.Vector3()
// A person baked in the pose the joints have now: {geo, cup: where the cup is, in the person's frame}. B1982: in steps; the
// hundred of them were 6 to 8 ms each in one picture on a console.
function* posed(look,profile,pose){
  const root=new T.Group(),o=yield* personSteps(root,look,profile);yield
  o.userData.eyes.lids.removeFromParent()
  const cup=pose(o);root.updateMatrixWorld(true)
  const at=cup?cup.getWorldPosition(box3).toArray():null;yield
  const geo=bakedGeometry([root])
  return {geo,at}
}
function* seller(h){
  const {k}=h
  return yield* posed(k%4,{model:k%2,skin:k%4,hair:(k*3)%8,hairColor:k%7,gear:2+k%2*2,bag:3,jewel:0,fit:[7,[6,8,10][k%3],0,1,2,2]},o=>{
    const {body,arms,forearms}=o.userData.joints
    const cap=group(body,0,1.8,.02);cap.rotation.x=.1
    cyl(cap,0xfdfdfd,0,0,0,.6,.12,.6);spire(cap,0xcf2730,0,.26,0,.56,.46,.56);orb(cap,0xfdfdfd,0,.5,0,.14,.14,.14)
    box(body,h.good===undefined?0x2f6b45:0xf4efe2,0,1.08,-.2,.42,.62,.03);box(body,0xc3272f,0,1.555,0,.3,.07,.3)
    const way=k%3-1
    for(const s of [0,1]){arms[s].rotation.set(.5+.25*(way===(s?1:-1)?1:0),0,(s?-1:1)*.12);forearms[s].rotation.set(.95,0,0)}
  })
}
export const shopper=q=>whole(shopperSteps(q))
function* shopperSteps(q){
  return yield* posed(q.seed%4,dressed(q.seed),o=>{
    const {body,arms,forearms}=o.userData.joints,c=scarves[q.seed%5]
    cyl(body,c,0,1.57,0,.34,.1,.32);box(body,c,.07,1.43,-.21,.09,.22,.03)
    for(const s of [0,1])arms[s].rotation.set((q.seed%3-1)*.12,0,(s?1:-1)*.07)
    if(!q.cup){if(q.seed%4===1){arms[1].rotation.x=1.05;forearms[1].rotation.x=.45}return null}
    const g=cupIn(o);cyl(g,0xc22d35,0,.02,0,.12,.13,.12);cyl(g,0x4a1020,0,.09,0,.1,.01,.1)
    return g
  })
}

// ---- The market of a built tile, for market-live.js: {g, folk: the mesh of the shoppers, people: [{..., from, count}]}.
export const built=new Set()
// What stands in the way: every hut with its counter, the tree, the stage, the carousel's fence, the train, poles, tables.
export function solids(solid,height){
  // free: it stands alone and one walks round it, so it never shuts a player in (escape-rules.js).
  const at=(x,z,w,d,h,a=0)=>Object.assign(solid(x,z,w,d,height(x,z)+h,a),{free:true})
  return [
    ...huts.map(h=>{const q=local(h,0,-.18);return at(q.x,q.z,h.w,h.d+.36,3,h.a)}),
    at(square.x,square.z,2.5,2.5,12),at(stage.x,stage.z,stage.w+.1,stage.d,5.6,stage.a),
    ...[0,1,2,3].map(k=>at(carousel.x,carousel.z,carousel.fence*1.86,carousel.fence*.77,3.4,k*Math.PI/4)), // an eight-sided one
    ...train.map(v=>at(v.x,v.z,v.w,v.d,2.5,v.a)),...poles.map(([x,z])=>at(x,z,.55,.55,1.6)),...tables.map(([x,z])=>at(x,z,.7,.7,1.1)),
  ]
}
const eaves={Long:{y:2.36,z:-1.72,w:2.7},Gable:{y:2.82,z:-2.2,w:2.3},Booth:{y:2.12,z:-1.36,w:1.7}}
// The lamps that light a hut: inside, and under the eave before the counter.
// The strings on the roof light it from close by, those of the square the walls.
const hutLamps=h=>[...[-1,0,1].flatMap(u=>[-1,1].map(v=>[u*h.w*.42,3.15,v*(h.d/2+.1),.3])),[0,3.1,-h.d/2-1.4,.5],[-h.w/2-1.6,2.6,.4,.42],[h.w/2+1.6,2.6,.4,.42],[0,2.6,h.d/2+1.5,.5],[-h.w*.22,2,.1,.75],[h.w*.22,2,.1,.75],[-h.w*.25,2.05,-h.d/2-.55,.6],[h.w*.25,2.05,-h.d/2-.55,.6]]
// Without the models: every hut a plain box under two boards of roof, so that nobody walks into nothing.
function plain(t,y){
  for(const h of huts){
    const g=group(t.g,h.x,y(h.x,h.z),h.z,h.a);box(g,0xa56a33,0,1.2,0,h.w,2.4,h.d)
    for(const s of [-1,1]){const r=group(g,0,2.75,s*h.d*.3);r.rotation.x=s*.5;box(r,0x6e382c,0,0,0,h.w+.6,.1,h.d*.8)}
  }
  const g=group(t.g,square.x,y(square.x,square.z),square.z);for(const [w,q,v] of [[6,5,3.5],[4.6,4.4,6.5],[3,4,9.5]])spire(g,0x1d5a35,0,v,0,w,q,w)
}
// B1984: whether tile t's build would stand waiting for the market's file (city.js), which is asked for here.
export const lacks=(t,now=Date.now())=>open(now)&&owns(t.x,t.z,square.x,square.z)&&(fetchModels(),loaded()===undefined)
// Drawn by the tile the square stands in, while the market is open. Everything is in the frame of the square's middle.
export function* market(t,solid,now=Date.now()){
  if(!open(now)||!owns(t.x,t.z,square.x,square.z))return
  t.keep.push([square.x,square.z,31])
  const height=(x,z)=>t.height(x,z),base=height(square.x,square.z)
  t.solids.push(...solids(solid,height))
  // The file comes once; until then the build waits as it does for the graphics card.
  fetchModels()
  while(loaded()===undefined)yield 'wait'
  const M=loaded()
  if(!M){plain(t,height);return}
  const g=group(t.g,square.x,base,square.z);g.name='Jõuluturg'
  const winter=today.season==='winter',big=order(),fine=order(),folk=order(),lamps=[],steam=[]
  const place=(x,z,a=0)=>({x:x-square.x,y:height(x,z)-base,z:z-square.z,a})
  const spread=(list,to,p,size=1,spin=0,back=0,reach=9)=>{const s=Math.sin(p.a),c=Math.cos(p.a);for(const [x,y,z0] of list){if(Math.abs(Math.round(x/.55))*.55>reach)continue;const z=z0+back;to.push([p.x+x*c+z*s,p.y+y,p.z-x*s+z*c,size,spin])}}
  const bare=!winter
  shared.hub.value.set(square.x,0,square.z)
  // The huts with their goods and signs. One a step: the build shares the frame with the game.
  for(const h of huts){
    const p=place(h.x,h.z,h.a),light=hutLamps(h),own='Goods_'+(h.good===undefined?shows[h.show].goods:foodGoods[h.good]),wares=M[own]?own:'Goods_'+foodGoods[h.good],what=M[wares],e=eaves[h.kind]
    add(big,h.kind,p,{light,wood:h.wood,bare});spread(M[h.kind].bulbs,lamps,p)
    const fit={reach:h.kind==='Booth'?.55:h.kind==='Gable'?1.1:1.65,back:1.25-h.d/2}
    add(fine,wares,p,{light,...fit});spread(what.bulbs,lamps,p,.8,0,fit.back,fit.reach);spread(what.steam,steam,p,1,0,fit.back,fit.reach)
    const s=group(g,p.x,p.y,p.z,p.a),text=h.good===undefined?shows[h.show].sign:goods[h.good].sign
    box(s,0x4a2a1a,0,e.y,e.z+.03,e.w+.1,.42,.04)
    sign(s,text,0,e.y,e.z,e.w,.34,'#5a1a1f','#ffe9b0').rotation.y=Math.PI
    yield
    const o=yield* steps(t,'jõuluturu müüja',seller(h),{where:h}),u=(h.k%3-1)*.35,q=local(h,u,h.kind==='Booth'?.1:0);if(o)addFigure(fine,o.geo,{...place(q.x,q.z,h.a),y:p.y+.1},.5+h.k*.137%1,.36)
    yield
  }
  const c=place(square.x,square.z)
  add(big,'Tree',c,{light:[[2.6,3,2.6,1.4],[-2.6,3,2.6,1.4],[2.6,3,-2.6,1.4],[-2.6,3,-2.6,1.4],[2.4,6,0,.9],[-2.4,6,0,.9],[0,6,2.4,.9],[0,6,-2.4,.9],[1.6,9,1,.7],[-1.6,9,-1,.7]],bare})
  add(fine,'Star',c);spread(M.Tree.bulbs,lamps,c,1.5);spread(M.Star.bulbs,lamps,c,2)
  const r=place(carousel.x,carousel.z);shared.hub.value.set(r.x,0,r.z)
  add(big,'Carousel',r,{light:[[0,2.6,0,2],[3.4,1.6,0,.5],[-3.4,1.6,0,.5],[0,1.6,3.4,.5],[0,1.6,-3.4,.5]]})
  add(fine,'Spin',r,{spin:true,bob:true,light:[[0,2.7,0,1.3],[2.9,2.6,0,.9],[-2.9,2.6,0,.9],[0,2.6,2.9,.9],[0,2.6,-2.9,.9],...[0,1,2,3,4,5].map(k=>[Math.cos(k)*2.2,4.6,Math.sin(k)*2.2,.42])]});spread(M.Spin.bulbs,lamps,r,1,1);spread(M.Carousel.bulbs,lamps,r)
  yield
  const st=place(stage.x,stage.z,stage.a)
  add(big,'Stage',st,{light:[[-1.8,4,-1.4,1.8],[1.8,4,-1.4,1.8],[0,3.6,.8,1.6],[0,2,-3.6,.8],...[-1,0,1].flatMap(u=>[-1.6,1.6].map(v=>[u*2.8,6.4,v,.5])),[-4.8,3,-1,.6],[4.8,3,-1,.6]],bare});spread(M.Stage.bulbs,lamps,st,.9)
  // The children's choir in white with candles.
  for(let k=0;k<5;k++){
    const q=local(stage,(k-2)*.75,.1+Math.abs(k-2)*.22),o=yield* steps(t,'jõuluturu laululaps',posed(k%4,{model:1,skin:[0,2,0,3,2][k],hair:(k*3)%8,hairColor:k*2%7,gear:2,bag:3,jewel:0,fit:[8,4,3,4,2,2]},o=>{const {arms,forearms,body}=o.userData.joints;for(const s of [0,1]){arms[s].rotation.set(.75,0,(s?-1:1)*.28);forearms[s].rotation.set(1,0,0)}cyl(body,0xf4efe2,0,1.02,-.34,.05,.2,.05);cyl(body,0xf0b83c,0,1.93,0,.42,.05,.42);return null}),q)
    if(!o)continue
    const at={...place(q.x,q.z,stage.a),y:st.y+1};addFigure(fine,o.geo,at,k*.21,.35);const w=local(stage,(k-2)*.75,.1+Math.abs(k-2)*.22-.34);lamps.push([w.x-square.x,at.y+1.18,w.z-square.z,1,0])
    yield
  }
  for(const v of train){const p=place(v.x,v.z,v.a);add(big,v.kind,p,{light:[[0,2.1,0,.8],[1.15,1.7,.9,.28],[1.15,1.7,-.9,.28],[-1.15,1.7,.9,.28],[-1.15,1.7,-.9,.28],[0,1.4,-2.3,.3]],bare});spread(M[v.kind].bulbs,lamps,p)}
  yield
  const tops=[];for(const [x,z] of poles){const p=place(x,z,(x*7+z)%6);add(big,'Pole',p,{bare,light:[[.5,1.2,.5,.25],[-.5,1.2,-.5,.25]]});spread(M.Pole.bulbs,lamps,p,.8);tops.push([p.x,p.y+5.15,p.z])}
  for(const [k,[x,z]] of tables.entries()){const p=place(x,z,k);add(fine,'Table',p,{bare,light:[[0,1.6,0,.3]]});spread(M.Table.bulbs,lamps,p);spread(M.Table.steam,steam,p)}
  // The garlands: a wire that sags, a lamp every 45 cm. To the tree they rise to two thirds of its height.
  const wire=[]
  for(const [a,b] of strings){
    const p=tops[a],end=b==='T'?[c.x+(p[0]-c.x)*.17,c.y+7.4,c.z+(p[2]-c.z)*.17]:tops[b],long=Math.hypot(end[0]-p[0],end[1]-p[1],end[2]-p[2]),n=Math.max(4,Math.round(long/.45)),sag=long*.055
    const at=u=>[p[0]+(end[0]-p[0])*u,p[1]+(end[1]-p[1])*u-Math.sin(Math.PI*u)*sag,p[2]+(end[2]-p[2])*u],e=.012
    for(let i=1;i<n;i++){const q=at(i/n);lamps.push([q[0],q[1]-.06,q[2],1.05,0])}
    const bits=Math.max(6,Math.round(n/3))
    for(let i=0;i<bits;i++){const [x,y,z]=at(i/bits),[u,v,w]=at((i+1)/bits);for(const s of [1,-1])wire.push(...(s>0?[x,y-e,z,u,v-e,w,u,v+e,w, x,y-e,z,u,v+e,w,x,y+e,z]:[u,v-e,w,x,y-e,z,x,y+e,z, u,v-e,w,x,y+e,z,u,v+e,w]))}
  }
  add(fine,[['iron',new Float32Array(wire)]],{x:0,y:0,z:0,a:0})
  yield
  const people=[]
  for(const q of crowd()){
    const one=yield* steps(t,'jõuluturu külaline',shopperSteps(q),{where:q});if(!one)continue
    const {geo,at}=one,p=place(q.x,q.z,q.a),from=folk.n,count=addFigure(folk,geo,p,q.seed*.137%1,.24)
    people.push({...q,y:p.y+base,from,count})
    if(at){const s=Math.sin(q.a),c=Math.cos(q.a);steam.push([p.x+at[0]*c+at[2]*s,p.y+at[1]+.12,p.z-at[0]*s+at[2]*c,1,0])}
    yield
  }
  // B1982: joined in a tile worker, or here in steps where there is none.
  const {job,parts}=marketJob(M,{big,fine,folk},lamps,steam),work=yield* marketWork(job,parts)
  while(!work.done&&performance.now()<work.late)yield 'wait'
  const made=work.data||(yield* layMarket(job));work.job=null
  yield
  const one=mesh(made.folk,'Jõuluturu rahvas',true)
  g.add(mesh(made.big,'Jõuluturu majad',true),mesh(made.fine,'Jõuluturu kaup',false),one,sparks(made.sparks,'Jõulutuled'),yield* sheetMesh(made.ground,height,base,winter))
  const old=[...built].find(o=>!o.g.parent);if(old)built.delete(old)
  built.add({g,folk:one,people})
}

// host: w, net, toast, stats, ui, world (where bubbles are drawn), height(x,z),
// release() frees the mouse, offend() reports the theft, give(i) puts the goods into the hand.
export function shopping({w,net,toast,stats,ui,world,height,release,offend,give}){
  const shouts=[]
  function shout(i){
    const s=shops[i],g=group(world,s.x,height(s.x,s.z),s.z)
    sayOver(g,'Varas!',0,3.9,0)
    shouts.push({g,until:net.now()+4000})
  }
  function finish(r,s,stolen){
    if(r.ok){
      const i=s.i;give(i);net.emit({market:[i,stolen?1:0,shops.indexOf(s)]})
      // Reported first, so that the line about the debt is the one that stays on screen.
      if(stolen){shout(shops.indexOf(s));offend()}
    }
    toast(r.text)
  }
  return {
    prompt(){
      const free=!w.game&&!w.p.ride&&!w.p.carry&&open(net.now()),s=free&&nearest(w.p)
      if(!s){
        // B1688: a hut that only shows its wares: its seller has a word to say.
        const h=free&&looking(w.p)
        if(!h)return false
        const {sign:name,line}=shows[h.show]
        w.prompt('E','Jõuluturg · '+name[0]+name.slice(1).toLowerCase(),()=>toast(line))
        return true
      }
      const good=goods[s.i]
      w.prompt('E','Jõuluturg · '+good.name,()=>{
        release()
        const here=run=>()=>{if(nearest(w.p)===s&&!w.p.fall)run()}
        ui.choose('Jõuluturg',stats.debt?'„Sina võtsid meilt kauba maksmata. Enne maksa ära!“':'„Tere! '+good.name+', €'+good.price+'. '+good.line+'“',stats.debt?
          [['Maksa võlg · €'+stats.debt,here(()=>toast(settle(stats).text)),stats.money<stats.debt]]:
          [['Osta · €'+good.price,here(()=>finish(buy(stats,good),s)),stats.money<good.price],['Võta maksmata',here(()=>finish(take(stats,good),s,true))]],{who:{x:s.x,y:height(s.x,s.z),z:s.z}})
      })
      return true
    },
    // Another player bought or took something.
    receive(e,by){
      if(!Array.isArray(e)||!goods[e[0]])return
      // The third is which hut (B1688); a page from before sends none: the stall in the ring.
      if(e[1]===1&&shouts.length<6)shout(shops[e[2]]?.i===e[0]?e[2]:e[0])
    },
    update(){while(shouts.length&&shouts[0].until<net.now())dispose(shouts.shift().g)},
  }
}
