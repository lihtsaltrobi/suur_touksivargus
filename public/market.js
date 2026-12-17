import {T,group,box,orb,cyl,spire,sign,pedestrian,dispose} from './art.js'
import {owns} from './venues.js'
import {open,square,goods,stalls,nearest,buy,take,settle} from './market-rules.js'

// B887: the Christmas market on Raekoja plats: the tree, the stalls with their
// sellers, and buying from them. The rules are in market-rules.js.
const roofs=[0xb3262e,0x1f6b43,0xb3262e,0x1f6b43,0xb3262e,0x1f6b43]
const bulbGeo=new T.SphereGeometry(.5,6,4),colors=[0xffd36b,0xff5a4d,0x69e08a,0x6bb8ff]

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

// Small lamps that shine in the dark too. list: [x,y,z,size].
function bulbs(parent,list){
  const mesh=new T.InstancedMesh(bulbGeo,new T.MeshBasicMaterial(),list.length),at=new T.Matrix4(),c=new T.Color()
  list.forEach(([x,y,z,d],i)=>{mesh.setMatrixAt(i,at.makeScale(d,d,d).setPosition(x,y,z));mesh.setColorAt(i,c.set(colors[i%colors.length]))})
  mesh.name='Jõulutuled';parent.add(mesh)
}

function tree(g,lamps){
  cyl(g,0x5d3d22,0,.6,0,.5,1.2,.5)
  cyl(g,0x8d8b84,0,.12,0,2.6,.24,2.6)
  const tiers=[[5,3,2.3],[4.1,2.8,4],[3.1,2.5,5.6],[2,2.1,7.1]]
  for(const [w,h,y] of tiers)spire(g,0x1d5a35,0,y,0,w,h,w)
  for(const [w,h,y] of tiers)for(let i=0;i<9;i++){
    // Lamps wind around each tier from its lower edge upwards.
    const u=i/9,t=i*.7+y,r=w/2*(1-u*.62)*.98,up=y-h/2+h*u*.62
    lamps.push([Math.sin(t*2)*r,up+.06,Math.cos(t*2)*r,.17])
    if(i%3===0)orb(g,[0xd5262b,0xffc83d,0xe8e8f0][(i/3+Math.round(y))%3],Math.sin(t*2+1)*r,up+.02,Math.cos(t*2+1)*r,.26,.26,.26)
  }
  for(const turn of [0,Math.PI/4])box(g,0xffd23d,0,8.45,0,.5,.5,.12).rotation.z=turn
}

function stall(t,s,solid){
  const good=goods[s.i],y=t.height(s.x,s.z),g=group(t.g,s.x,y,s.z,s.a)
  // The open side with the counter is towards -z, like the front of a figure.
  box(g,0x7a4d2a,0,.05,0,3.2,.1,2.2)
  box(g,0x8a5a33,0,1.25,1.05,3.2,2.4,.1)
  for(const x of [-1.55,1.55]){box(g,0x8a5a33,x,1.25,.3,.1,2.4,1.5);box(g,0x5f3b1f,x,1.25,-1,.12,2.5,.12)}
  box(g,0x9b683c,0,.55,-.9,3.1,.95,.1);box(g,0xc08a54,0,1.05,-.95,3.3,.08,.5)
  for(const side of [-1,1]){
    const half=group(g,0,2.95,side*.62);half.rotation.x=side*.5
    box(half,roofs[s.i],0,0,0,3.7,.1,1.55);box(half,0xf7fbff,0,.07,0,3.72,.06,1.5)
  }
  sign(g,good.sign,0,2.32,-1.1,2.7,.42,'#5a1a1f','#ffe9b0').rotation.y=Math.PI
  // Samples on the counter: five of what is sold here.
  for(let i=0;i<5;i++)hold(g,s.i).position.set(-1.1+i*.55,1.17,-.95)
  const seller=pedestrian(g,s.i%4,{model:s.i%2,skin:s.i%4,hair:(s.i*3)%8,hairColor:s.i%7})
  seller.position.set(0,.1,-.05)
  const cap=group(seller.userData.joints.body,0,1.8,.02);cap.rotation.x=.1
  cyl(cap,0xfdfdfd,0,0,0,.6,.12,.6);spire(cap,0xcf2730,0,.26,0,.56,.46,.56);orb(cap,0xfdfdfd,0,.5,0,.14,.14,.14)
  t.solids.push(solid(s.x,s.z,3.3,2.3,y+3,s.a))
}

// Drawn by the tile the square stands in, while the market is open.
export function* market(t,solid,now=Date.now()){
  if(!open(now)||!owns(t.x,t.z,square.x,square.z))return
  t.keep.push([square.x,square.z,square.r+3])
  const base=t.height(square.x,square.z),g=group(t.g,square.x,base,square.z),lamps=[]
  g.name='Jõuluturg'
  tree(g,lamps)
  t.solids.push(solid(square.x,square.z,2.2,2.2,base+8,0))
  for(const s of stalls){
    // Each seller needs a separate model. Keep the whole square on the hidden tile until ready.
    yield
    stall(t,s,solid)
    // A sagging string of lamps from the tree to the front of every roof.
    const dx=s.front.x-square.x,dz=s.front.z-square.z,end=t.height(s.x,s.z)-base+2.75
    for(let i=1;i<12;i++){const u=i/12;lamps.push([dx*u*1.06,5.6+(end-5.6)*u-Math.sin(Math.PI*u)*.75,dz*u*1.06,.13])}
  }
  bulbs(g,lamps)
}

// host: w, net, toast, stats, ui, world (where bubbles are drawn), height(x,z),
// release() frees the mouse, offend() reports the theft, give(i) puts the goods into the hand.
export function shopping({w,net,toast,stats,ui,world,height,release,offend,give}){
  const shouts=[]
  function shout(i){
    const s=stalls[i],g=group(world,s.x,height(s.x,s.z),s.z)
    sign(g,'Varas!',0,3.9,0,2,.62,'#d5262b','#ffffff',true)
    shouts.push({g,until:net.now()+4000})
  }
  function finish(r,i,stolen){
    if(r.ok){
      give(i);net.emit({market:[i,stolen?1:0]})
      // Reported first, so that the line about the debt is the one that stays on screen.
      if(stolen){shout(i);offend()}
    }
    toast(r.text)
  }
  return {
    prompt(){
      const s=!w.game&&!w.p.ride&&!w.p.carry&&open(net.now())&&nearest(w.p)
      if(!s)return false
      const good=goods[s.i]
      w.prompt('E','Jõuluturg · '+good.name,()=>{
        release()
        const here=run=>()=>{if(nearest(w.p)===s&&!w.p.fall)run()}
        ui.choose('Jõuluturg',stats.debt?'„Sina võtsid meilt kauba maksmata. Enne maksa ära!“':'„Tere! '+good.name+', €'+good.price+'. '+good.line+'“',stats.debt?
          [['Maksa võlg · €'+stats.debt,here(()=>toast(settle(stats).text)),stats.money<stats.debt]]:
          [['Osta · €'+good.price,here(()=>finish(buy(stats,good),s.i)),stats.money<good.price],['Võta maksmata',here(()=>finish(take(stats,good),s.i,true))]])
      })
      return true
    },
    // Another player bought or took something.
    receive(e,by){
      if(!Array.isArray(e)||!goods[e[0]])return
      if(e[1]===1&&shouts.length<6)shout(e[0])
    },
    update(){while(shouts.length&&shouts[0].until<net.now())dispose(shouts.shift().g)},
  }
}
