// B2114: how the cab of a lorry looks from the inside: everything one sees from the driver's seat, in one mesh of plain coloured faces.
// What moves (the wheel, the hands, the needles, the pennant, the wipers) hangs on a joint of it, so all of it is one draw. The frame is
// cab-rules.js's: x right, y up from the floor, z back from the front. cab.js draws it and turns the joints.
import {shape,light,add} from './cab-shape.js'
import {MIRRORS} from './cab-rules.js'

export const JOINTS=['cab','wheel','handL','handR','armL','armR','speed','revs','fuel','air','pennant','tail','wipeL','wipeR','gear','winker','retard','moose']
export const J=Object.fromEntries(JOINTS.map((n,i)=>[n,i]))
// The windscreen: its corners, below and above; the driver's side window, the other one is its mirror image.
export const SCREEN={x:1.12,x1:1.06,y0:1.0,y1:1.92,z0:.13,z1:.31}
export const SIDE={x:1.17,y0:1.0,y1:1.78,z0:.42,z1:1.42}
export const WHEEL={p:[-.42,.915,.72],tilt:.62,R:.232}
// The wiper arms: where each turns, how long it is and which way it lies at rest. They sweep 1.5 rad (parts-rules.js sweep).
export const WIPERS=[{x:-.98,r:.86,from:.06},{x:.02,r:.86,from:.06}]
// The dash's own panes, in one picture of 1024 × 256: dials and the small screen between them.
export const PANEL={p:[-.42,1.03,.4],w:.52,h:.17,tilt:.42}
const T={dark:0x23262b,mid:0x3a3e45,soft:0x565b63,sand:0xa79c88,cream:0xcfc5b0,wood:0x7a4f2c,cloth:0x3d4654,stripe:0xc2492f,steel:0x9aa0a6,black:0x101114,red:0xa3352c}

// Points of the wheel's own frame (its plane is x, z; y along the column towards the driver) in the cab's.
export const onWheel=([x,y,z])=>{const c=Math.cos(WHEEL.tilt),s=Math.sin(WHEEL.tilt);return add(WHEEL.p,[x,c*y-s*z,s*y+c*z])}
export const HANDS=[2.62,.52] // where they hold the rim, as angles in its plane, x right and forwards
export const ELBOWS=[[-.78,.86,1.32],[-.06,.86,1.32]]

// kit: what the driver has bought for it (haul-career-rules.js kits, B2115).
export function cabShape(kit=[]){
  const S=shape(),{x:X,x1:X1,y0,y1,z0,z1}=SCREEN,B=2.42,C=2.1 // B: the back wall, C: the ceiling
  const both=f=>{f(-1);f(1)}
  // One face for either side: turned over for the left one, so that it looks inwards on both.
  const wall=(m,a,b,c,d,nu,nv,k,tone)=>{const q=([z,y],x=SIDE.x)=>[m*x,y,z];m<0?S.sheet(q(b),q(a),q(d),q(c),nu,nv,k,null,tone):S.sheet(q(a),q(b),q(c),q(d),nu,nv,k,null,tone)}

  // ---- The box itself: floor, walls, ceiling, back.
  S.sheet([-1.17,.02,B],[1.17,.02,B],[1.17,.02,.3],[-1.17,.02,.3],8,8,T.dark)
  S.box([.08,.17,1.35],[.62,.3,2.1],T.mid,.05)                                              // the engine under the floor
  S.sheet([-1.17,.02,B],[-1.17,C,B],[1.17,C,B],[1.17,.02,B],5,10,T.sand)
  S.sheet([-1.17,C,z1+.05],[1.17,C,z1+.05],[1.17,C,B],[-1.17,C,B],10,10,T.cream)
  both(m=>{
    const {y0:a,y1:b,z0:f,z1:g}=SIDE
    wall(m,[B,.02],[g,.02],[g,C],[B,C],5,8,T.sand)                                          // behind the door
    wall(m,[g,.02],[.1,.02],[.1,a],[g,a],7,5,T.mid,(u,v)=>v>.62&&v<.82?T.cloth:v>=.82?T.soft:null) // the door under the window
    wall(m,[g,b],[f-.1,b],[f-.1,C],[g,C],5,2,T.cream)                                       // over it
    // The frame round the window, the pillar in front in the lorry's own paint outside and dark within.
    S.box([m*1.155,a-.012,(f+g)/2],[.05,.045,g-f+.1],T.dark,.012)
    S.box([m*1.155,b+.01,(f+g)/2],[.05,.04,g-f+.1],T.dark,.01)
    S.box([m*1.15,(a+b)/2,g+.02],[.06,b-a,.07],T.dark,.015)
    S.tube([[m*(X+.035),y0-.06,z0+.05],[m*(X1+.045),y1+.05,z1+.05]],.044,7,T.mid)
    S.of(1,()=>S.tube([[m*(X+.06),y0-.1,z0],[m*(X1+.07),y1+.08,z1]],.04,6,0xffffff))
    S.quad(...(q=>m<0?q:q.reverse())([[m*1.17,a,f-.1],[m*1.17,b,f-.02],[m*(X1+.05),b+.1,z1+.02],[m*(X+.04),y0-.02,z0+.04]].reverse()),T.dark)
    S.tube([[m*1.1,1.12,.36],[m*1.07,1.2,.4],[m*1.055,1.5,.44],[m*1.08,1.6,.42]],.016,6,T.black) // the grip to climb in by
    // The door: arm rest, handle, pocket with a map in it, the window's switches.
    S.box([m*1.11,.86,.98],[.13,.06,.62],T.dark,.02);S.box([m*1.105,.905,.72],[.05,.02,.13],T.soft)
    S.rod([m*1.12,.93,1.22],[m*1.12,.93,1.34],.012,.012,6,T.steel)
    S.box([m*1.1,.36,.95],[.12,.22,.72],T.dark,.02);S.box([m*1.09,.5,.8],[.02,.14,.2],0xd9d2bd);S.box([m*1.075,.49,1.02],[.03,.13,.16],T.red)
    // The curtain, drawn back behind the window: folds, a band round its waist.
    const folds=9,r=v=>.05*(1-.5*Math.exp(-((v-.42)**2)*40)),at=(i,v)=>{const u=i/folds;return [m*(1.13-(i%2?.055:0)),b+.1-v*(b+.1-.72),g-.03+u*.26*(.5+r(v)*10)]}
    for(let i=0;i<folds;i++)for(let j=0;j<6;j++){const v=j/6,w=(j+1)/6,q=[at(i,v),at(i+1,v),at(i+1,w),at(i,w)];S.quad(...(m<0?q:q.reverse()),i%2?0x7d2c2a:0x95383a)}
    S.box([m*1.1,1.38,g+.09],[.09,.035,.2],T.cream,.01)
  })
  // Over the windscreen: the header, a shelf with lockers, two visors, one of them half down, the rod and a pelmet with bobbles.
  S.sheet([-1.12,y1-.01,z1-.01],[1.12,y1-.01,z1-.01],[1.12,C,z1+.08],[-1.12,C,z1+.08],8,2,T.cream)
  S.box([0,2.05,.56],[2.2,.15,.42],T.soft,.03)
  for(const x of [-.72,0,.72]){S.box([x,2.05,.775],[.62,.1,.012],T.mid,.004);S.box([x,2.02,.785],[.13,.014,.012],T.steel)}
  S.at([-.5,1.93,.4],[0,.95,0],()=>{S.box([0,-.085,0],[.86,.17,.018],T.sand,.006);S.box([.2,-.09,.011],[.17,.1,.003],0x3a3f45);S.box([-.27,-.08,.012],[.1,.12,.003],0xe6dcc0)})
  S.at([.5,1.93,.4],[0,1.35,0],()=>S.box([0,-.085,0],[.86,.17,.018],T.sand,.006))
  for(let i=0;i<22;i++){const x=-1.05+i*.1;S.box([x+.0,1.945,.335],[.088,.075,.012],i%2?0x95383a:0x7d2c2a);S.ball([x,1.895,.338],[.013,.013,.013],6,4,0xe6c65a)}

  // ---- The dash: a long rounded body that comes nearer in the middle and turns to the driver.
  const near=x=>x<-.12?0:x<.5?Math.sin((x+.12)/.62*Math.PI)*.11:0
  S.along([[z0-.02,.99],[.24,1.0],[.4,.99],[.56,.965],[.62,.92],[.6,.82],[.5,.66],[.42,.4],[.38,.1]],-1.16,1.16,22,[T.dark,T.dark,T.dark,0x2b2f35,T.mid,T.sand,T.sand,T.soft],x=>[near(x),0])
  S.box([-.42,1.14,.36],[.6,.035,.24],T.dark,.014)                                          // the hood over the dials
  both(m=>S.box([-.42+m*.285,1.06,.38],[.03,.17,.2],T.dark,.01))
  S.at([-.42,1.03,.386],[0,-PANEL.tilt,0],()=>S.box([0,0,-.012],[.56,.19,.02],T.black,.004))
  for(const x of [-1.0,-.86,.72,1.0]){S.box([x,1.0,.33],[.12,.02,.09],T.black,.006);for(let i=0;i<4;i++)S.box([x,1.011,.3+i*.02],[.1,.006,.005],T.soft)} // the vents
  // The middle of it: the radio with its strip of light, the knobs, two rows of switches, each with a small lamp.
  S.at([.19,.9,.735],[-.24,.2,0],()=>{
    S.box([0,.005,-.02],[.46,.2,.04],T.black,.01)
    S.box([-.02,.06,.004],[.27,.055,.006],0x15191c);S.lit(1,()=>S.box([-.02,.06,.008],[.24,.036,.004],0x6fd0c0))
    for(const x of [-.19,.16])S.rod([x,.06,0],[x,.06,.03],.021,.019,10,T.soft)
    for(let i=0;i<6;i++)S.box([-.125+i*.042,.018,.005],[.032,.016,.01],T.mid)
    for(let r=0;r<2;r++)for(let i=0;i<8;i++){
      const x=-.185+i*.053,y=-.028-r*.045;S.box([x,y,.004],[.042,.034,.014],T.mid,.004)
      S.lit(.9,()=>S.box([x,y+.009,.012],[.014,.005,.003],[0x7fc7a4,0xd9a648,0x7fc7a4,0xb8c4cc][(i+r)%4]))
    }
  })
  S.at([.19,.72,.67],[-.2,-.12,0],()=>{S.box([0,0,0],[.4,.11,.03],T.dark,.01);for(const x of [-.13,0,.13]){S.rod([x,0,.01],[x,0,.045],.03,.026,12,T.soft);S.box([x,.02,.046],[.006,.02,.003],0xe8e4d6)}}) // heat and air
  // The hand set of the radio telephone on its hook, with a curly cord.
  S.at([.53,.99,.55],[-.3,-.9,.1],()=>{S.box([0,.03,0],[.075,.11,.04],T.black,.012);S.box([0,.045,.022],[.05,.045,.004],T.soft);S.box([-.042,.045,0],[.01,.05,.022],T.red)})
  S.tube(Array.from({length:40},(_,i)=>{const t=i/39,a=i*1.55;return [.54+.05*Math.sin(t*3)+Math.cos(a)*.013,.95-.36*Math.sin(t*Math.PI)*.9+Math.sin(a)*.013,.62+t*.12]}),.0035,4,T.black)
  // On top of the dash: the papers of the haul on a clip, gloves, a cup in its ring with something hot in it, a tin of sweets.
  S.at([.05,1.002,.34],[.35,0,0],()=>{S.box([0,.004,0],[.24,.008,.31],T.wood);S.box([.004,.011,.006],[.21,.005,.28],0xf0ece0);S.box([0,.02,-.135],[.1,.02,.03],T.steel,.004);for(let i=0;i<6;i++)S.box([-.02+(i%3)*.012,.0142,-.08+i*.035],[.13+(i%2)*.03,.001,.006],0x9aa2ac);S.box([.05,.0143,.11],[.05,.001,.03],0x3c62a8)})
  S.at([-.02,.96,.665],[.2,0,0],()=>S.hoop(.046,.006,14,5,T.black))
  const cup=[-.02,.915,.665];S.rod(cup,add(cup,[0,.115,0]),.032,.042,14,0xe9e4d8,false);S.rod(add(cup,[0,.03,0]),add(cup,[0,.075,0]),.0362,.0394,14,0xb5492f,false)
  S.rod(add(cup,[0,.1,0]),add(cup,[0,.1005,0]),.039,.039,14,0x3a2113);S.at(add(cup,[0,.115,0]),[0,0,0],()=>S.hoop(.0425,.0035,14,5,0xf6f2e8))
  S.at([.83,1.012,.42],[.5,0,0],()=>{S.box([0,.012,0],[.1,.026,.17],0x8a6a3c,.01);S.box([.07,.02,.03],[.09,.026,.16],0x7c5c33,.01);for(let i=0;i<4;i++)S.box([-.036+i*.024,.012,-.12],[.02,.022,.09],0x8a6a3c,.008)})
  S.rod([-.93,.99,.48],[-.93,1.02,.48],.04,.04,14,0x2f6f4e)
  // The picture tucked beside the dials: somebody at a lake.
  S.at([-.8,1.07,.43],[.35,-.25,.06],()=>{S.box([0,0,0],[.11,.14,.004],0xf2eee4);S.quad([-.044,.0,.003],[.044,.0,.003],[.044,.056,.003],[-.044,.056,.003],0x8fc1dd);S.quad([-.044,-.05,.003],[.044,-.05,.003],[.044,0,.003],[-.044,0,.003],0x3f7a93);S.ball([0,.0,.004],[.011,.013,.002],7,4,0xd9a27f);S.box([0,-.026,.004],[.03,.034,.002],0xc8452f)})

  // ---- The wheel (joint) with the hands (joints) and the arms, the column and its two stalks, the gear lever.
  S.tube([onWheel([0,-.02,0]),[-.42,.62,.5]],.045,9,T.dark);S.at(onWheel([0,-.05,0]),[0,WHEEL.tilt,0],()=>S.box([0,0,0],[.13,.09,.15],T.dark,.02))
  S.on(J.wheel,()=>{
    S.hoop(WHEEL.R,.0165,30,8,T.black);S.ball([0,-.012,0],[.082,.026,.07],14,6,T.dark);S.ball([0,.006,0],[.034,.012,.026],10,4,T.steel)
    for(const a of [.12,Math.PI-.12,-1.15,Math.PI+1.15]){const c=Math.cos(a),s=-Math.sin(a);S.tube([[c*.06,-.012,s*.06],[c*.15,-.013,s*.15],[c*WHEEL.R,0,s*WHEEL.R]],[.017,.012,.011],6,T.mid)}
    for(const x of [-.12,.12])S.box([x,-.002,-.018],[.035,.008,.022],T.soft,.003)
  })
  // A hand in a fist round the rim: made round the point it holds, x out of the wheel, z along the rim.
  const hand=m=>{
    S.of(2,()=>{
      const w=0xffffff
      S.ball([.045,.018,0],[.046,.024,.047],9,6,w)                                          // the back of it
      for(let i=0;i<4;i++){const z=-.034+i*.0225,l=[.052,.056,.054,.046][i];S.tube([[.05,.03,z],[.012,.036,z*.96],[-.018,.02,z*.94],[-.022,-.008,z*.92]],[.0125,.0122,.011,.0095],6,w);if(l)S.ball([-.0215,-.0095,z*.92],[.0095,.0095,.0095],6,4,w)}
      S.tube([[.05,.008,.036*m],[.012,.02,.054*m],[-.016,.022,.046*m]],[.015,.0128,.0105],6,w);S.ball([-.017,.022,.0455*m],[.0108,.0108,.0108],6,4,w) // the thumb
      S.tube([[.075,.012,0],[.12,-.002,0]],[.03,.027],9,w)
    })
  }
  S.on(J.handL,()=>hand(1));S.on(J.handR,()=>hand(-1))
  // The arm lies along z from the wrist to the elbow, one metre long: cab.js puts it between the two.
  for(const j of [J.armL,J.armR])S.on(j,()=>{S.of(3,()=>{S.tube([[0,0,.0],[0,0,.1],[0,0,.55],[0,0,1]],[.037,.043,.056,.066],10,0xffffff);S.at([0,0,.004],[0,Math.PI/2,0],()=>S.hoop(.037,.008,10,5,0xdadada))});if(j===J.armL)S.at([0,.036,.05],[0,.05,0],()=>{S.box([0,.004,0],[.034,.012,.036],T.black,.004);S.lit(.6,()=>S.box([0,.0112,0],[.022,.001,.022],0x9fd8c8))})})
  S.on(J.winker,()=>{S.rod([0,0,0],[-.17,.035,-.01],.007,.006,6,T.dark);S.rod([-.13,.027,-.008],[-.178,.037,-.0105],.0105,.0105,7,T.soft)})
  S.on(J.retard,()=>{S.rod([0,0,0],[.17,.035,-.01],.007,.006,6,T.dark);S.rod([.13,.027,-.008],[.178,.037,-.0105],.0105,.0105,7,T.red)})
  S.on(J.gear,()=>{S.rod([0,0,0],[0,.27,0],.011,.009,7,T.steel);S.ball([0,.29,0],[.027,.034,.03],10,6,T.black);S.rod([0,0,0],[0,.06,0],.05,.018,9,T.dark)})

  // ---- The needles: thin and lit, each round its own middle; the dials behind them are the panel's.
  for(const [j,l] of [[J.speed,.056],[J.revs,.056],[J.fuel,.024],[J.air,.024]])S.on(j,()=>S.lit(1,()=>{S.tri([-.003,-.01,.0005],[.003,-.01,.0005],[0,l,.0005],0xff6a33);S.rod([0,0,-.001],[0,0,.003],.0065,.0065,10,T.black)}))

  // ---- Hanging in the middle, over the dash: a pennant in blue, black and white, in two pieces, so that it curls.
  S.rod([.18,1.95,.42],[.18,1.955,.42],.012,.012,8,T.steel)
  const flags=[0x2f6fb7,0x15171a,0xf2f2ee]
  S.on(J.pennant,()=>{S.rod([0,0,0],[0,-.07,0],.0016,.0016,4,T.cream);S.rod([-.056,-.07,0],[.056,-.07,0],.004,.004,6,0xd9b75a);const w=y=>.05*(1-y*.25);flags.forEach((c,i)=>{if(i<2)for(const s of [1,-1]){const a=i*.05,b=a+.05,q=[[-w(a*8),-.072-a,s*.001],[-w(b*8),-.072-b,s*.001],[w(b*8),-.072-b,s*.001],[w(a*8),-.072-a,s*.001]];S.quad(...(s>0?q:q.reverse()),c)}})})
  S.on(J.tail,()=>{for(const s of [1,-1]){const q=[[-.04,0,s*.001],[-.031,-.05,s*.001],[.031,-.05,s*.001],[.04,0,s*.001]];S.quad(...(s>0?q:q.reverse()),flags[2]);const t=[[-.031,-.05,s*.001],[0,-.085,s*.001],[.031,-.05,s*.001]];S.tri(...(s>0?t:t.reverse()),flags[2])}S.ball([0,-.09,0],[.008,.011,.008],6,4,0xd9b75a)})

  // ---- The moose on the dash, in plush, with a scarf. It nods.
  const fur=0x7d5636,pale=0xb48a5c;S.at([.62,1.0,.33],[-.5,0,0],()=>{
    S.ball([0,.062,0],[.056,.066,.05],10,7,fur);S.ball([0,.055,.026],[.036,.044,.03],8,5,pale);both(m=>{S.ball([m*.04,.022,.045],[.021,.02,.036],8,5,fur);S.ball([m*.04,.022,.078],[.017,.018,.008],8,4,pale);S.ball([m*.056,.075,.02],[.015,.034,.017],7,5,fur)})
    S.at([0,.12,.004],[0,0,0],()=>S.hoop(.03,.0115,12,6,0xc8452f));S.at([.02,.095,.048],[0,0,-.2],()=>S.box([0,-.012,0],[.018,.05,.008],0xc8452f,.003))
  })
  S.on(J.moose,()=>{
    S.ball([0,.042,0],[.04,.041,.038],10,7,fur);S.ball([0,.026,.042],[.029,.026,.036],9,6,pale);both(m=>{S.ball([m*.012,.032,.077],[.005,.006,.003],5,4,0x2b1a10);S.ball([m*.019,.057,.032],[.0062,.007,.005],6,4,0x101010);S.at([m*.045,.06,-.004],[0,0,-m*.9],()=>S.ball([0,.012,0],[.011,.022,.007],6,4,fur))
      S.tube([[m*.02,.076,0],[m*.045,.105,0],[m*.085,.112,.002]],[.007,.0075,.006],6,0xd8bd8c);for(const [x,y] of [[.052,.137],[.075,.14],[.1,.13]])S.tube([[m*x*.86,.108,.001],[m*x,y,.002]],[.0065,.0045],5,0xd8bd8c)})
  })

  // B2115: a brown bear beside the moose: it sits still and nods with it: ears, a pale snout, a red scarf.
  if(kit.includes('karu')){
    const hide=0x7a4d2b,light=0xd9b98c,x=-.2
    S.at([.62,1.0,.33],[-.5,0,0],()=>S.at([x,0,.02],[.2,0,0],()=>{
      S.ball([0,.045,0],[.045,.05,.04],10,7,hide);S.ball([0,.04,.03],[.026,.03,.016],8,6,light)
      both(m=>{S.ball([m*.046,.058,.016],[.013,.027,.013],7,5,hide);S.ball([m*.03,.01,.03],[.017,.014,.026],7,5,hide)})
      S.at([0,.085,0],[0,0,0],()=>S.hoop(.031,.009,12,5,0xb3262b));S.box([.018,.063,.037],[.014,.04,.008],0xb3262b)
    }))
    S.on(J.moose,()=>S.at([x,-.145,.012],[.2,0,0],()=>{
      S.ball([0,.118,.004],[.037,.034,.034],10,7,hide);S.ball([0,.11,.036],[.017,.014,.013],7,5,light);S.ball([0,.116,.049],[.006,.005,.004],5,4,0x101010)
      both(m=>{S.ball([m*.028,.148,0],[.013,.013,.007],7,5,hide);S.ball([m*.013,.127,.033],[.0048,.0055,.004],5,4,0x101010)})
    }))
  }
  // And a string of small pennants under the top of the windscreen, one for each town.
  if(kit.includes('vimplid')){
    const y=y1-.02,z=z1+.03,cloth=[0x2257a8,0xe8e6df,0xb3262b,0xf2a900,0x2d6a4c];S.rod([-1.02,y,z],[1.02,y,z],.003,.003,5,T.cream)
    for(let i=0;i<13;i++){const x=-.96+i*.16,c=cloth[i%5],low=.075+.01*(i%3);if(Math.abs(x-.18)<.05)continue;S.tri([x+.05,y,z],[x-.05,y,z],[x,y-low,z+.012],c);S.tri([x-.05,y,z],[x+.05,y,z],[x,y-low,z+.012],c)}
  }

  // ---- The seats. The driver's is under and behind the eye; the other one is seen whole.
  const seat=(x,f)=>S.at([x,0,1.42],[0,0,0],()=>{
    S.box([0,.22,0],[.34,.36,.34],T.dark,.03);S.box([0,.475,-.04],[.52,.15,.54],T.cloth,.05);S.box([0,.555,-.05],[.28,.02,.44],0x6b7688,.008)
    S.at([0,.54,.24],[0,-.16,0],()=>{S.box([0,.34,.03],[.5,.72,.13],T.cloth,.045);S.box([0,.36,-.042],[.27,.6,.02],0x6b7688,.008);both(m=>S.box([m*.21,.33,-.03],[.08,.6,.1],0x323a47,.03));S.box([0,.83,.035],[.3,.17,.1],T.cloth,.035);S.box([0,.83,-.02],[.2,.1,.012],0xd8d2c2,.004)})
    if(f)both(m=>S.box([m*.3,.73,-.02],[.06,.055,.36],T.dark,.02))
  })
  seat(.68,true);seat(-.42,true)
  // His jacket over the back of the other seat.
  S.at([.68,1.12,1.6],[0,-.16,0],()=>{S.sheet([-.24,-.36,-.085],[.24,-.36,-.085],[.21,.12,-.075],[-.21,.12,-.075],6,5,0x2f4a63,(q,u,v)=>add(q,[0,0,-.02*Math.sin(u*19)*(1-v)]));S.box([0,.12,.0],[.44,.05,.17],0x2f4a63,.022);S.box([0,-.05,-.092],[.44,.035,.012],0xd9d36a)})

  // ---- The bunk across the back: a mattress, a pillow, a blanket in stripes that somebody has slept under, a lamp, a shelf with a radio and socks.
  S.box([0,.5,2.08],[2.3,.34,.66],T.mid,.03);S.box([0,.74,2.08],[2.28,.16,.64],0xd8cfbd,.05)
  S.box([-.86,.87,2.12],[.42,.12,.42],0xf0ece2,.055)
  const wool=[0x9c3b32,0xe0d2b2,0x2f5d62,0xe0d2b2,0x9c3b32,0xcf9a3f],bump=(u,v)=>.028*Math.sin(u*9+v*4)+.02*Math.sin(u*23-v*7)+.015*Math.cos(v*13+u*5)
  S.sheet([-.62,.86,2.4],[-.62,.86,1.76],[1.1,.86,1.76],[1.1,.86,2.4],9,26,0xffffff,(q,u,v)=>add(q,[0,bump(v,u)*(.5+.5*Math.sin(u*Math.PI))-.03*(u<.02||u>.98?1:0),0]),(u,v)=>wool[Math.floor(v*26)%6])
  S.sheet([-.62,.56,1.735],[1.1,.56,1.735],[1.1,.855,1.755],[-.62,.855,1.755],26,4,0xffffff,(q,u,v)=>add(q,[0,.02*Math.sin(u*17)*(1-v),-.022*Math.abs(Math.sin(u*31))*(1-v)]),u=>wool[Math.floor(u*26)%6])
  S.box([0,1.66,2.28],[2.3,.04,.28],T.wood,.008);S.box([0,1.71,2.15],[2.3,.06,.015],T.wood)
  S.box([-.5,1.76,2.28],[.28,.15,.12],0x6b3f2a,.015);S.box([-.55,1.76,2.215],[.13,.1,.006],0x2a2018);S.lit(.35,()=>S.box([-.42,1.785,2.216],[.09,.03,.004],0xe8c66a))
  S.box([.1,1.74,2.28],[.2,.11,.16],0x3b6a8c,.02);S.box([.33,1.73,2.27],[.16,.09,.14],0xb84a33,.03);both(m=>S.at([.72+m*.05,1.7,2.26],[0,0,m*.2],()=>S.box([0,.03,0],[.06,.05,.18],m<0?0x8a8f98:0xc8a43c,.02)))
  S.at([-1.05,1.45,2.36],[0,0,0],()=>{S.rod([0,0,0],[0,-.02,-.1],.008,.008,6,T.steel);S.lit(.55,()=>S.ball([0,-.03,-.13],[.04,.028,.04],9,5,0xf3d9a0))})
  S.at([.35,1.3,2.405],[0,0,0],()=>{S.box([0,0,0],[.36,.26,.008],0xf2efe6);S.sheet([.16,-.11,-.006],[-.16,-.11,-.006],[-.16,.11,-.006],[.16,.11,-.006],4,2,0x6fa3c4,null,(u,v)=>v<.5?0x4f7f4a:0x9cc4dc);S.tri([.1,-.01,-.007],[-.02,-.01,-.007],[.04,.08,-.007],0x37603a)}) // a picture of home
  // A guitar-shaped shadow would be too much: a towel on its hook will do.
  S.sheet([.98,.98,2.4],[.8,.98,2.4],[.8,1.42,2.4],[.98,1.42,2.4],4,5,0xd9e3e0,(q,u)=>add(q,[0,0,-.012-.012*Math.sin(u*14)]),(u,v)=>v<.2?0x4a86a0:null)

  // ---- Outside: the arms of the wipers, the ledge under the windscreen, the mirrors' housings on their arms.
  S.along([[z0-.2,.9],[z0-.05,.955],[z0-.01,.985]],-1.16,1.16,8,T.black)
  for(const j of [J.wipeL,J.wipeR])S.on(j,()=>{S.rod([0,0,.0],[0,0,-.03],.014,.014,8,T.black);S.tube([[0,0,-.03],[.4,0,-.032],[.62,0,-.012]],[.008,.006,.005],5,T.black);S.box([.6,0,-.006],[.52,.016,.01],T.black)})
  for(const q of MIRRORS)S.at([q.x,q.y,q.z],[q.turn,0,0],()=>{S.box([0,0,-.055],[q.w+.05,q.h+.05,.1],T.black,.03);both(m=>S.box([m*(q.w/2+.012),0,.003],[.02,q.h+.04,.02],T.black,.004));both(m=>S.box([0,m*(q.h/2+.012),.003],[q.w+.04,.02,.02],T.black,.004))})
  for(const {side:m,x,y,z,h} of MIRRORS)for(const k of [-1,1])S.tube([[x,y+k*(h/2+.012),z-.05],[m*1.18,y+k*(h/2+.05),z0-.01]],.013,6,T.black) // over and under the glass, not across it

  const panes=[[[-X,y0,z0],[2*X,0,0],[0,y1-y0,z1-z0]],...[-1,1].map(m=>[[m*SIDE.x,SIDE.y0,SIDE.z0],[0,0,SIDE.z1-SIDE.z0],[0,SIDE.y1-SIDE.y0,0]])]
  // light(): how bright each corner is, in pieces; what stands outside has the whole sky.
  S.light=function*(){
  yield* light(S,panes)
  for(let i=0;i<S.pos.length/3;i++){const j=S.how[i*4];if(j===J.wipeL||j===J.wipeR)S.how[i*4+1]=.6;else if(S.pos[i*3+2]<z0+.02&&j===0&&(Math.abs(S.pos[i*3])>1.2||S.pos[i*3+2]<z0))S.how[i*4+1]=.75;else if(Math.abs(S.pos[i*3])>1.2)S.how[i*4+1]=.75;else if(j>0)S.how[i*4+1]=j===J.moose?.8:j>=J.speed&&j<=J.air?.5:.55}
  }
  return S
}
// The three panes that show a picture: the panel of the dash and the two mirrors. which: 0, 1 (left), 2 (right). uv: from below left.
export function paneShape(){
  const pos=[],uv=[],index=[],quad=(p,[w,h],[a,b],which)=>{
    const n=pos.length/3
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      let x=(u-.5)*w,y=(v-.5)*h,z=0;[y,z]=[Math.cos(b)*y-Math.sin(b)*z,Math.sin(b)*y+Math.cos(b)*z];[x,z]=[Math.cos(a)*x+Math.sin(a)*z,-Math.sin(a)*x+Math.cos(a)*z]
      pos.push(p[0]+x,p[1]+y,p[2]+z);uv.push(u,v,which)
    }
    index.push(n,n+1,n+2,n,n+2,n+3)
  }
  quad(PANEL.p,[PANEL.w,PANEL.h],[0,-PANEL.tilt],0)
  MIRRORS.forEach((q,i)=>quad([q.x,q.y,q.z],[q.w,q.h],[q.turn,0],i+1))
  return {pos,uv,index}
}
// The middles of the needles on the panel, in metres from its middle: speed, revs, fuel, air.
export const MIDS=[[-.182,-.002],[.182,-.002],[-.083,-.045],[.083,-.045]]
