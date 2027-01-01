// B2410: one system for every light of the game. rob (1.01.2027): the lights do not seem to come from their source; there should be
// a glass and in it the source, another kind on other cars. So a light is a fixture, one plain record, and everything that is seen of it
// follows from that record: what is drawn in the glass (lit and dark), the glow round it, its beam in the haze, its patch on the
// ground, its light on walls and people. No light begins where there is no fixture. Pure: light-kit.js and the tests read it;
// the cars' fixtures are in car-lamps-rules.js.
//
// A fixture: {role, at:[x,y,z], lens:{shape,w,h,glass}, source, beam}
// role    what it is for (ROLES): it says when it is lit
// at      the middle of its glass on its body, metres; the body faces -z, +x is its right
// lens    shape 'round' | 'rect' | 'strip' | 'outline' (a ring that shines round the lamp in its middle); w, h metres; glass 'clear' | 'ribbed' | 'frosted' | 'red' | 'amber'
// source  what shines in it (SOURCES)
// beam    what comes out of it (BEAMS)
// wink    it is its side's indicator too (WINKS)
const clamp=v=>Math.max(0,Math.min(1,v)),smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}

// colour: linear, its brightest part 1. size: metres across, of what shines itself. rise, fall: seconds until it is lit and dark. flare: a lit gas
// flashes, sinks to this share and comes up again within `settle` seconds. level: of its beam beside a halogen lamp's.
export const SOURCES={
  bulb:{colour:[1,.68,.36],size:.02,rise:.16,fall:.22,level:.72},
  halogen:{colour:[1,.84,.6],size:.014,rise:.09,fall:.14,level:1},
  xenon:{colour:[.82,.92,1],size:.012,rise:.03,fall:.05,flare:.45,settle:3.2,level:1.18},
  projector:{colour:[1,.98,.93],size:.05,rise:.03,fall:.05,flare:.5,settle:2.4,level:1.15}, // a small bright lens with the lamp behind it
  led:{colour:[.95,.98,1],size:.018,rise:0,fall:0,level:1.15},
  ledstrip:{colour:[.93,.98,1],size:.03,rise:0,fall:0,level:.3},
  sodium:{colour:[1,.55,.2],size:.12,rise:4,fall:.3,level:1},
  neon:{colour:[1,.2,.12],size:.02,rise:.05,fall:.05,level:.3},
  flame:{colour:[1,.42,.1],size:.03,rise:.3,fall:.1,level:.25},
}
// How far a source has come up, seconds after it was switched on.
export function warm(source,seconds){
  const s=SOURCES[source],up=s.rise?clamp(seconds/s.rise):1
  return s.flare?up*(1-(1-s.flare)*smooth(0,.35,seconds-s.rise)*(1-smooth(.4,s.settle,seconds))):up
}

// What comes out. half: the cosine of its cone's edge in the haze; cut: the light ends above this (the sine of the way up from the lamp), sharply;
// droop: how much it looks down; long, wide: metres of its patch on the ground; level: of that patch. down: a lamp on a post or under a roof.
export const BEAMS={
  none:null,
  low:{half:.9,cut:.012,droop:.1,long:20,wide:7,level:1},
  high:{half:.93,cut:.3,droop:.02,long:34,wide:8,level:1.35},
  red:{half:null,cut:9,droop:0,long:3,wide:2.4,level:1}, // a tail lamp, an indicator: a soft patch right at the glass
  round:{half:null,cut:9,droop:0,long:3,wide:3,level:1},
  down:{half:-.25,cut:9,droop:1,long:15,wide:15,level:1},
  all:{half:-1,cut:9,droop:0,long:6,wide:6,level:1},
}

// When a fixture is lit. main: a low beam in front, the tail lamp behind (which is the brake lamp too); none: a reflector, never lit by itself.
export const ROLES=['main','high','day','fog','turn','back','none','stop']
// The state of a vehicle's lamps as one number (car-shine.js lampRow carries it with the thing's place): its first two bits are
// OFF, RUNNING, BRAKING or BACKING, then the indicators and the high beams.
export const LEFT=4,RIGHT=8,HIGH=16,BACKING=3
// The drawing in the glass (glassGlsl below), by number. Those from 8 are of coloured glass.
export const LOOKS={plain:0,sealed:1,ribbed:2,clear:3,projector:4,halo:5,cells:6,strip:7,bulb:8,bowl:9,dots:10,tube:11,prism:12}
export function lookOf(f){
  const {glass,shape}=f.lens,s=f.source
  if(f.role==='none')return LOOKS.prism
  if(glass==='red'||glass==='amber')return s==='led'?LOOKS.dots:s==='ledstrip'?LOOKS.tube:s==='halogen'?LOOKS.bowl:LOOKS.bulb
  if(s==='ledstrip')return LOOKS.strip
  if(s==='led')return LOOKS.cells
  if(s==='projector'||s==='xenon')return shape==='outline'?LOOKS.halo:LOOKS.projector
  if(glass==='ribbed')return s==='bulb'&&shape==='round'?LOOKS.sealed:LOOKS.ribbed
  return LOOKS.clear
}
// Sizes go in steps of a seventh, from 3 cm to 2.2 m.
export const WINKS=16 // on top of the look: this lamp is the indicator too
const sizeStep=v=>Math.max(0,Math.min(31,Math.round(Math.log2(Math.max(v,.03)/.03)*5)))
export const sizeOf=n=>.03*2**(n/5)
// A fixture as the two whole numbers a baked corner carries beside its place in the lens (car-shine-rules.js lensCorners).
export function codeOf(f){
  const {w,h,shape}=f.lens
  return [sizeStep(w)+32*ROLES.indexOf(f.role)+256*(shape==='round'||shape==='outline'?1:0),sizeStep(h)+32*(lookOf(f)+(f.wink?WINKS:0))]
}
// And back, for the tests: what the shader reads.
export const readCode=([a,b])=>({w:sizeOf(a%32),role:ROLES[Math.floor(a/32)%8],round:Math.floor(a/256)%2===1,h:sizeOf(b%32),look:Math.floor(b/32)%WINKS,wink:b>=32*WINKS})
// How strongly a fixture of a car shines in a state by the share of night, as the shader has it: 0 dark.
// levels: lensGlow's {core, head, tail, brake}. side: -1 left, 1 right. tail: it is a tail lamp.
export function litAt(role,state,levels,{side=1,tail=false}={}){
  const base=state%4,run=base>0
  if(role==='main')return tail?(base===2?levels.brake:run?levels.tail:0):run?levels.core:0
  if(role==='high')return run&&state&HIGH?levels.core:0
  if(role==='day')return run?1-.6*levels.head:0
  if(role==='turn')return state&(side>0?RIGHT:LEFT)?1.4:0
  if(role==='back')return base===BACKING?.9:0
  if(role==='stop')return base===2?levels.brake:0
  return 0
}

// ---- the places of its light in the world ----
// The middle of a pair of lamps, half the way from one to the other, and the way they shine: lampA and lampB are the places of the two
// (the same where there is one). Whatever draws their light begins at mid + side or mid - side, never between.
export const placesOf=b=>b.sx||b.sy||b.sz?[[b.x+b.sx,b.y+b.sy,b.z+b.sz],[b.x-b.sx,b.y-b.sy,b.z-b.sz]]:[[b.x,b.y,b.z]]

// What share of a lamp's light a vehicle in its way keeps back: gap: metres to its near end, aside from the middle of it to the lamp's
// line, half: half its width there, above: how much higher it stands. A lamp half hidden gives the one part up to what hides it and the
// other freely (lamps.js draws both), so nothing jumps and no edge sweeps over the road as they move. OPEN: further than a headlight is drawn.
export const OPEN=36
export const hides=(gap,aside,half,above=0)=>(1-smooth(half-.25,half+1.3,Math.abs(aside)))*(1-smooth(0,2,-gap))*(1-smooth(2,3.5,Math.abs(above)))*(1-smooth(OPEN-10,OPEN,gap))
// Of several in the way: free: the share that goes on past them all, far: how far the rest goes.
export function past(way){way.free=1;way.far=0;way.sum=0;return way}
export function hide(way,share,gap){way.free*=1-share;way.sum+=share;way.far+=share*Math.max(.5,gap)}
export const stopsAt=way=>way.sum?way.far/way.sum:OPEN
// The reach of a light of `reach` metres that is stopped so far away: full on what stops it, gone a little behind.
export const stopped=(reach,far)=>Math.min(reach,far*1.15+1.5)

// Shares that go to nothing over some metres, so nothing that a limit leaves out was still seen there (B2410: no light may come or go
// in one picture). fadeTo: 1 up to band metres short of the limit, 0 at it. turnOver: from 0 to 1 across a change of one way of drawing to another.
export const fadeTo=(d,limit,band)=>1-smooth(limit-band,limit,d)
export const turnOver=(d,[a,b])=>smooth(a,b,d)
// The limit for the nearest `most` of a list sorted by d: the first left out is where the others have faded, or `far` where there are fewer.
export const limitOf=(list,most,far)=>Math.min(far,list[most]?.d??far)

// The patch of one low beam on the road, across -1..1 over BEAMS.low.wide, along 0..1 from the glass outwards: as narrow as the lens at
// first, faint under the bumper, brightest a few metres on, and cut off at the far end, a little further out on the right.
export function beamPatch(across,along){
  const w=.045+.6*along,far=along*(1.1-.2*smooth(-.1,.35,across)),start=clamp(along/.012)
  const rise=.3+.7*smooth(0,.2,along),end=clamp((1-far)/.8)
  return clamp(1.18*Math.exp(-((across/w)**2)*1.5)*start*rise*(1-.42*along)*end**2.2*clamp((1-along)*12)*clamp((1-Math.abs(across))*4))
}

// ---- what is seen in the glass ----
// GLSL for the shared car material (car-shine.js), both renderers. The glass is a flat piece of the body; the view ray goes on behind it,
// so the reflector and the source lie deeper than the glass and move in it as one walks by. Before it: vec2 at (place in the lens, -1..1),
// float code (codeOf: the first + 512 x the second), vec3 ray (the view ray in the body's axes), float px (metres a pixel covers), vec3 tint (its glass's own colour).
// It sets: seen (the colour by day, unlit), src and body (how much of the source and of the reflector's light is there, 0..1), ring, rim (the dark edge).
const F=v=>{const s=String(+(+v).toFixed(4));return /[.e]/.test(s)?s:s+'.'},V=c=>`vec3(${c.map(F).join(',')})`
const light=Object.entries({1:'bulb',2:'halogen',3:'halogen',4:'projector',5:'projector',6:'led',7:'ledstrip'})
export const glassGlsl=`
vec3 kitTint(float look){return ${light.map(([n,s])=>`look<${n}.5?${V(SOURCES[s].colour)}:`).join('')}vec3(1.);}
float kitBand(float v,float half_,float px){return clamp((half_-abs(v))/px+.5,0.,1.);}
// fine: 1 near by, 0 where a pixel covers the small things.
void kitGlass(vec2 at,float code,vec3 ray,float px,vec3 tint,out vec3 seen,out float src,out float body,out float ring,out float rim){
  vec2 size=.015*exp2(vec2(mod(code,32.),mod(floor(code/512.),32.))*.2);
  float round_=mod(floor(code/256.),2.),look=mod(floor(code/16384.),16.),R=min(size.x,size.y),fine=1.-smoothstep(.0025,.009,px),mid=1.-smoothstep(.008,.03,px);
  vec2 m=at*size,in_=ray.xy/max(abs(ray.z),.45);
  float e=round_>.5?length(at):max(abs(at.x),abs(at.y));
  rim=smoothstep(.84,1.,e)*mid;ring=0.;
  // The bowl behind the glass: what it mirrors of the sky lies below, of the ground above.
  vec2 q=m+in_*min(.06,R);vec2 b=q/size;float bowl=clamp(length(b),0.,1.3);
  vec3 mirror=mix(vec3(.1,.11,.125),vec3(.66,.71,.77),smoothstep(.55,-.65,b.y+.25*b.x));
  float flute=.5+.5*cos(m.x*${F(2*Math.PI/.011)});
  seen=mirror;src=0.;body=0.;
  if(look<.5){ // plain: a lamp that says no more of itself
    src=exp(-5.*dot(b,b));body=.5;seen=mix(mirror,tint*.5,.5);
  }else if(look<1.5){ // a sealed round lamp: thick fluted glass over a bowl, a bare bulb
    float bars=.5+.5*cos(m.y*${F(2*Math.PI/.042)}),wave=mix(.55,.35+.65*flute*(.55+.45*bars),fine);
    vec2 s=m+in_*.045+vec2((flute-.5)*.006*fine,0.);
    src=exp(-dot(s*vec2(1.,1.5),s*vec2(1.,1.5))/${F(.017**2)});
    body=wave*(1.-.62*bowl)+.22*exp(-abs(s.y)/.012)*(1.-bowl*.6);
    seen=mirror*(.55+.5*wave)+.25*kitBand(length(m)-R*.9,.004,px);
  }else if(look<2.5){ // a square halogen lamp: upright flutes that draw the bulb out sideways, a step across the glass
    float pane=.5+.5*cos(m.x*${F(2*Math.PI/.0085)}),step_=kitBand(at.y-.38,.05,px/size.y),wave=mix(.55,.3+.7*pane,fine);
    vec2 s=m+in_*.05;
    src=exp(-(s.x*s.x/(size.x*size.x*.07)+s.y*s.y/${F(.015**2)}))*(.55+.45*mix(.5,pane,fine));
    body=wave*(1.-.55*smoothstep(.1,1.,abs(b.y)))*(1.-.35*abs(b.x))*(1.-.35*step_);
    seen=mirror*(.5+.55*wave)*(1.-.3*step_);
  }else if(look<3.5){ // clear glass: one sees the faceted reflector and the bulb with its dark cap
    vec2 cell=vec2(.021,.03),f=fract(q/cell),n=floor(q/cell);
    float seam=mix(1.,smoothstep(0.,.14,min(min(f.x,1.-f.x)*cell.x/cell.y,min(f.y,1.-f.y))),fine),facet=.5+.5*sin(n.x*2.1+n.y*3.7);
    vec2 s=m+in_*.035;float r=length(s);
    float cap=1.-smoothstep(.0065,.0085,r);
    src=exp(-pow(max(r-.011,0.)/.0085,2.))*(1.-cap*mid*.92);
    body=(.35+.65*mix(.5,facet,mid))*seam*(1.-.55*bowl)+.35*exp(-r/.022);
    seen=mirror*(.5+.6*mix(.5,facet,mid))*(.45+.55*seam);seen=mix(seen,vec3(.1,.1,.11),cap*fine);
  }else if(look<5.5){ // a projector: a dark bezel, a bright ring and a glass ball with the lamp's light in it; halo: and a ring that shines round it
    float rb=min(R*.66,.04);vec2 s=m+in_*.012;float r=length(s);
    float ball=clamp((rb-r)/px+.5,0.,1.),collar=kitBand(r-rb*1.14,rb*.12,px);
    vec2 c=m-in_*.02; // what is in the ball is seen upside down and turns the other way
    float flat_=smoothstep(.006,-.004,c.y-rb*.12);
    src=ball*(.3+.7*flat_)*(.45+.55*exp(-dot(c,c)/(rb*rb*.35)));
    body=ball*.5+.16*collar+.05*(1.-bowl);
    seen=vec3(.022,.023,.027)+.03*(1.-bowl);
    seen=mix(seen,vec3(.58,.62,.67)*(.55+.45*smoothstep(-1.,1.,-s.y/rb)),collar);
    seen=mix(seen,mix(vec3(.05,.07,.1),vec3(.5,.6,.72),smoothstep(.25,.95,dot(s/rb,vec2(-.45,.7)))+.25*smoothstep(.7,1.,r/rb)),ball);
    if(look>4.5){ring=kitBand(e-.86,.085,px/R);seen=mix(seen,vec3(.6,.63,.66),ring);rim*=1.-ring;}
  }else if(look<6.5){ // cells of light diodes, each with a small square lens
    vec2 k=max(floor(size*2./vec2(.036,.04)+.5),vec2(1.)),p=fract((at*.5+.5)*k)-.5;
    float cell_=clamp((.36-max(abs(p.x),abs(p.y)))*min(size.x/k.x,size.y/k.y)*2./px+.5,0.,1.);
    vec2 in2=p+in_*.12;
    src=mix(.45,cell_*exp(-dot(in2,in2)*9.),mid);body=mix(.4,cell_*.8,mid);
    seen=mix(vec3(.035,.037,.043),mix(vec3(.16,.18,.21),vec3(.62,.68,.75),smoothstep(-.3,.35,p.y-p.x*.4)),cell_);
  }else if(look<7.5){ // a bar of even light
    float bar=1.-smoothstep(.45,1.,abs(at.y)),dot_=.5+.5*cos(m.x*${F(2*Math.PI/.016)});
    src=bar*(.55+.2*mix(.5,dot_,fine));body=.55+.4*bar;seen=vec3(.5,.53,.57)*(.6+.4*bar);rim*=.4;
  }else if(look<8.5){ // coloured glass with flutes, a bulb behind
    vec2 s=m+in_*.04;float wave=mix(.6,.35+.65*flute,fine);
    src=exp(-dot(s,s)/${F(.03**2)});body=wave*(.3+.7*exp(-dot(s,s)/${F(.085**2)}));seen=tint*(.22+.4*wave*(.6+.4*mirror.g));
  }else if(look<9.5){ // clear coloured glass: a reflector with steps across and the bulb in it
    float step_=fract(q.y/.018),wave=mix(.55,.35+.65*smoothstep(0.,.9,step_),fine);vec2 s=m+in_*.035;
    src=exp(-dot(s,s)/${F(.018**2)});body=wave*(.28+.72*exp(-dot(s,s)/${F(.07**2)}));seen=tint*(.16+.75*mirror.g*wave);
  }else if(look<10.5){ // dots of light diodes in rows
    vec2 p=fract(m/.02+.5)-.5;float dot_=exp(-dot(p,p)*22.);
    src=mix(.35,dot_,fine);body=mix(.5,.22+.55*dot_,mid);seen=tint*(.14+.3*mirror.g+.2*dot_*fine);
  }else if(look<11.5){ // a light guide: a bright line round the lamp, or lines across a tall one
    float line=size.y>size.x*.8?1.-smoothstep(.16,.3,abs(fract(m.y/.052+.5)-.5)):kitBand(e-.7,.1,px/R);
    src=mix(.4,line*.8,mid);body=.16+.75*mix(.5,line,mid);seen=tint*(.1+.26*mirror.g+.22*line*mid);
  }else{ // a reflector: small prisms, lit only from without
    vec2 p=fract(vec2(m.x+m.y*.577,m.y*1.155)/.009)-.5;seen=tint*(.3+.45*mix(.5,smoothstep(-.5,.5,p.x+p.y),fine));
  }
  // Far off it is one point of even light.
  float away=smoothstep(.012,.05,px);src=mix(src,.5,away);body=mix(body,.5,away);
}
`

// The glass of a lamp that is no vehicle's (light-kit.js glassLamp, the lit boxes, the street lamps): at: the place in it, -1..1; size: half its size in
// metres; px: metres a pixel covers; look: GLASSES. src: how much of the source is seen there, body: how much the glass round it shines, rim: its dark frame.
export const GLASSES={frosted:0,dots:1,lantern:2,street:3}
export const lampGlsl=`
void kitLamp(vec2 at,vec2 size,float px,float look,out float src,out float body,out float rim){
  vec2 m=at*size;float R=max(min(size.x,size.y),1e-4),L=max(size.x,size.y)/R,e=max(abs(at.x),abs(at.y));
  rim=smoothstep(1.-min(.3,.012/R),1.,e)*.8;
  if(look<.5){ // milky glass over a tube as long as it, or over a bulb
    vec2 s=size.x>size.y?m.xy:m.yx;
    src=L>2.2?exp(-s.y*s.y/(R*R*.11))*(1.-smoothstep(.93,.99,abs(s.x)/(R*L))):exp(-dot(m,m)/(R*R*.2));body=.62-.2*clamp(dot(m,m)/(R*R*max(1.,L*L*.6)),0.,1.);
  }else if(look<1.5){ // rows of light diodes behind a round lens
    float r=length(at);vec2 c=fract(m/.026+.5)-.5;float fine=1.-smoothstep(.005,.014,px);
    src=mix(.55,exp(-dot(c,c)*15.),fine)*(1.-smoothstep(.84,.9,r));body=.5-.16*r;rim=smoothstep(.86,.98,r);
  }else if(look<2.5){ // a path's lantern: a bulb that stands in clear panes
    src=exp(-(at.x*at.x*5.+at.y*at.y*7.));body=.18+.2*exp(-dot(at,at)*1.5);rim=smoothstep(.88,1.,abs(at.y))*.7;
  }else{ // a street lamp seen from below: the lamp along its bowl, which mirrors it
    src=exp(-at.x*at.x*14.)*(1.-smoothstep(.45,.72,abs(at.y)));body=.34+.3*exp(-dot(at,at)*1.4)+.1*cos(at.x*19.)*exp(-at.x*at.x*3.);rim=smoothstep(.8,1.,e)*.75;
  }
  float away=smoothstep(.15,.6,px/R);src=mix(src,.45,away);rim*=1.-away;
}
`
