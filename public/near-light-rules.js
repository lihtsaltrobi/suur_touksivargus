// B1222 + B1203: the light of the rooms that stand inside the houses (interiors.js) and of the places' separate rooms
// (places.js visit). Pure, for near-light.js and the tests: every sum the shader does is here in JavaScript too.
//
// A room used to be lit by the city's own sky and sun turned up to noon. The sky's fill was blue-grey, and the sun
// shone through the slit where the roofs of two houses meet (a room casts no shadow of its own), a bright strip on the
// back wall. Now each point inside a room's walls takes no sun and no sky: it is lit by the room's own lamps, two rows
// under the ceiling, darker towards the corners, and near the open door by what daylight comes in through it. It goes
// by the place of the point and not by the player's, so the street seen through the door keeps its own light, and the
// light changes on a person step by step on the threshold. Out in front of the door the room's light falls on the
// pavement as far as the door is open. No light of three.js, no draw call, no further program: a few numbers a room.
import {frame} from './venues.js'
import {room as plain,facade,door} from './interior-rules.js'
const clamp=v=>Math.max(0,Math.min(1,v)),smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
const F=v=>{const s=String(+(+v).toFixed(5));return /[.e]/.test(s)?s:s+'.'}

// How many rooms are lit at once (interior-rules.js budget.most) and what one takes in the shader's list of vec4.
// The lamps of a hall so wide that its picture goes along with the player (Viru keskus): every so many metres both ways,
// from the point at, under a ceiling h over the floor; as mall-art.js hangs them.
export const GRID={every:4,at:[2,0],h:4.6}
export const EYE=1.3 // the height a room's picture is seen from (m), room-mirror-rules.js
export const ROOMS=3,PER_ROOM=4

export const LIGHT={
  // The light on the floor in the middle of a room at level 1 (irradiance as three.js counts it, π × what a white
  // surface sends back): a white wall stays short of the tone mapping's roll-off (light-rules.js), so nothing burns out.
  floor:2.15,
  // What of it comes from all round, off the walls, and how much less of that reaches a face looking down.
  round:.42,down:.2,
  // The rows of lamps: how fast their light falls off (m²), and how far round a body it reaches (0 only facing them).
  row:40,wrap:.35,along:.35, // along: what a face looking down the rows gets besides
  // Corners: this much darker at a wall, gone in so many metres; the ends of the rows likewise.
  corner:.28,near:.7,end:.32,out:1.2,
  // A lamp itself and the ceiling round it: metres between two lamps of a row (as shop-room-art.js hangs them), the
  // half size of one, how bright it is and how tight its glow.
  gap:3,wide:.8,deep:.15,lamp:5,tight:14,
  // Daylight through the open door: how much of it right at the door, how fast it is lost (1/m²).
  day:.8,lost:.3,
  // The room's light on the pavement before the door: strength, how fast it is lost, and the metres it ends between.
  spill:9,thin:.28,reach:[4.5,7],
  // A shut door lets this much through its glass.
  shut:.3,
  // What smooth things mirror of the room: the light ceiling above, the darker floor below (share of the floor's light).
  mirror:[.3,.75],
}
// The mood by the kind of place: the lamps' colour (linear, only its hue counts) and how bright they are. Daylight-white
// where goods and medicines have to be read, warm white in other shops, a cosy yellow where one sits down.
const warm=[1,.9,.77],cosy=[1,.8,.56],cool=[.95,1,1.03],neutral=[1,.95,.88]
export const MOODS={shop:[warm,1],cool:[cool,1.05],cosy:[cosy,.84],home:[[1,.88,.72],1.4],hall:[neutral,.95],candle:[cosy,.62],stage:[cosy,.5],club:[[.86,.62,1],.42]}
const shops={toit:'cool',apteek:'cool',elektroonika:'cool',raud:'cool',keskus:'hall',raamat:'cosy',pagar:'cosy'}
const kinds={kodu:'home',toitlustus:'cosy',majutus:'cosy',ooklubi:'club',kino:'stage',teater:'stage',kontserdimaja:'stage',kirik:'candle',apteek:'cool',haigla:'cool',
  pood:'shop',muuseum:'hall',raamatukogu:'hall'}
export const moodOf=place=>shops[place?.shop]||kinds[place?.kind]||'hall'
const lum=([r,g,b])=>.2126*r+.7152*g+.0722*b
export function lampsOf(place){
  const [c,level]=MOODS[moodOf(place)],k=level/lum(c)
  return c.map(v=>+(v*k).toFixed(4))
}

// A room for the shader: f its frame (interior-rules.js frameOf), y0 its floor, h its height, colour lampsOf(place).
// A separate room (closed) has no street before it: all of it is inside. gain makes the floor's middle LIGHT.floor.
export function lightRoom({f=frame(0,0,0),y0=0,h=plain.tall,place=null,size=null,closed=false}={}){
  const half=size?.half??f.r?.half??plain.half,back=size?.back??f.r?.back??plain.back,X=half-.4
  const q={f,y0,h,half,back,X,row:X>4?X/2:0,colour:lampsOf(place),closed,place,open:0,gain:1,mirror:0} // mirror: how much its own picture shows (B1248)
  q.gain=LIGHT.floor/lampsAt(q,{x:0,y:0,z:(back+plain.front)/2},{x:0,y:1,z:0})
  return q
}
// The light of the lamps at l (room-local metres) on a face looking along n (room-local): times the room's colour.
export function lampsAt(q,l,n){
  const L=LIGHT,top=q.h-.21
  let rows=0
  for(const s of [-1,1]){
    const x=s*q.row-l.x,y=top-l.y,r=x*x+y*y
    rows+=Math.max(0,(n.x*x+n.y*y)/Math.sqrt(r+.25)*(1-L.wrap)+L.wrap+L.along*n.z*n.z)/(1+r/L.row)
  }
  const back=l.z-(q.back+.4),front=plain.front-.4-l.z,fall=d=>Math.exp(-Math.max(0,d)/L.out)
  rows*=1-L.end*(fall(back)+fall(front))
  const dark=d=>1-L.corner*Math.exp(-Math.max(0,d)/L.near)
  const round=(1-L.down*(.5-.5*n.y))*dark(q.X-Math.abs(l.x))*dark(Math.min(back,front))*dark(Math.min(l.y,top-l.y))
  return q.gain*(rows*(1-L.round)+round*L.round)+q.gain*lampAt(q,l)
}
// A lamp and its glow on the ceiling: lamps of 1.6 × .3 m every 3 m of a row.
export function lampAt(q,l){
  const L=LIGHT,d=v=>Math.max(0,v),from=l.z-(q.back+1.9),k=Math.max(0,Math.round(from/L.gap))
  const x=d(Math.abs(Math.abs(l.x)-q.row)-L.wide),y=q.h-.21-l.y,z=d(Math.abs(from-k*L.gap)-L.deep)
  return L.lamp*Math.exp(-L.tight*(x*x+y*y+z*z))
}
// How far a point is inside, 0 out on the street to 1: the street's sun and sky count for the rest. Right at the wall,
// but over a metre and more in the doorway, so the light turns on a person walking through and not at once.
export function insideAt(q,l){
  if(q.closed)return 1
  const doorway=l.y<door.top?1-smooth(door.half,door.half+.25,Math.abs(l.x)):0
  return 1-smooth(plain.front-.35-.8*doorway,facade-.01,l.z)
}
// The share of the street's own light (sky by day, next to nothing at night) that comes in through the door.
export function dayAt(q,l,n){
  if(q.closed)return 0
  const x=-l.x,y=1.25-l.y,z=facade-l.z,r=x*x+y*y+z*z
  return LIGHT.day*q.open*(.35+.65*Math.max(0,(n.x*x+n.y*y+n.z*z)/Math.sqrt(r+1e-4)))/(1+r*LIGHT.lost)
}
// The room's light out on the pavement: through the doorway, straight on most of all, nothing along the wall.
export function spillAt(q,l,n){
  if(q.closed||l.z<facade-1)return 0
  const x=-l.x,y=1.35-l.y,z=facade-1-l.z,r=x*x+y*y+z*z,d=Math.sqrt(r+1e-4)
  return LIGHT.spill*q.open*clamp(-z/d)*clamp(-z/1.6)*Math.max(0,(n.x*x+n.y*y+n.z*z)/d*.8+.2)/(1+r*LIGHT.thin)*(1-smooth(...LIGHT.reach,d))
}
// How open a door counts: at least its glass while the place is open.
export const openness=(swing,serving=true)=>Math.max(clamp(swing),serving?LIGHT.shut:0)

// The numbers of room q as they go into the shader, from the i-th vec4 of the list (a Float32Array).
export function pack(out,i,q){
  const {f}=q,o=i*4
  out[o]=f.x;out[o+1]=q.y0;out[o+2]=f.z;out[o+3]=q.closed?-1:q.open
  out[o+4]=Math.cos(f.a);out[o+5]=Math.sin(f.a);out[o+6]=q.half;out[o+7]=q.back
  out[o+8]=q.colour[0];out[o+9]=q.colour[1];out[o+10]=q.colour[2];out[o+11]=q.h
  out[o+12]=q.row;out[o+13]=q.gain;out[o+14]=q.mirror||0;out[o+15]=0
}
// B1248: a covered place (room-mirror-rules.js cover) in the same list: it changes no light, only what smooth things mirror.
export function packCover(out,i,q){
  const {f}=q,o=i*4
  out[o]=f.x;out[o+1]=q.y0;out[o+2]=f.z;out[o+3]=0
  out[o+4]=Math.cos(f.a);out[o+5]=Math.sin(f.a);out[o+6]=q.half;out[o+7]=q.back
  out[o+8]=out[o+9]=out[o+10]=0;out[o+11]=q.h
  out[o+12]=out[o+13]=0;out[o+14]=q.mirror||0;out[o+15]=q.reach
}
// How far a point (room-local) is in under a cover: 0 at its opening, 1 reach metres in.
export const underAt=(q,l)=>1-smooth(facade-q.reach,facade-.01,l.z)

// The same in GLSL. nearRooms(at, n): at from the camera and n in the world's axes; sets roomIn (insideAt),
// roomLamps (the room's light there, spill outside) and roomDay (dayAt). first: where the rooms begin in the list.
// B1249: what is laid out of doors and never stands in a room (NEAR_OUTSIDE: the roads and the ground, wet.js) has only
// the light that falls out through the doors; the rest is left out of its program, which the driver took too long to build
// (tests/shader-cost.test.mjs).
const L=LIGHT
export const roomGlsl=first=>`#ifdef NEAR_OUTSIDE
const float roomIn=0.,roomDay=0.;vec3 roomLamps=vec3(0.);const vec3 roomTone=vec3(0.);
#else
float roomIn=0.,roomDay=0.,roomSee=0.,roomOwn=0.;vec3 roomLamps=vec3(0.),roomTone=vec3(0.);
#endif
void nearRooms(vec3 at,vec3 n){
	for(int i=0;i<${ROOMS};i++){
		if(float(i)>=nearLights[0].y)break;
		vec4 a=nearLights[${first}+i*${PER_ROOM}],b=nearLights[${first+1}+i*${PER_ROOM}],c=nearLights[${first+2}+i*${PER_ROOM}];
		vec3 d=at-(a.xyz-cameraPosition),l=vec3(d.x*b.x-d.z*b.y,d.y,d.x*b.y+d.z*b.x);
		if(l.y>=-.6&&l.y<=c.w&&abs(l.x)<=b.z&&l.z>=b.w&&l.z<=${F(facade+L.reach[1])}){
			vec3 m=vec3(n.x*b.x-n.z*b.y,n.y,n.x*b.y+n.z*b.x);
			float spill=0.;
			if(a.w>=0.&&l.z>${F(facade-1)}){
				vec3 v=vec3(-l.x,1.35-l.y,${F(facade-1)}-l.z);float r=dot(v,v),w=sqrt(r+1e-4);
				spill=${F(L.spill)}*a.w*clamp(-v.z/w,0.,1.)*clamp(-v.z*.625,0.,1.)*max(0.,dot(m,v)/w*.8+.2)/(1.+r*${F(L.thin)})*(1.-smoothstep(${F(L.reach[0])},${F(L.reach[1])},w));
			}
			#ifdef NEAR_OUTSIDE
			roomLamps+=c.rgb*spill;
			#else
			vec4 e=nearLights[${first+3}+i*${PER_ROOM}];
			if(e.w>0.){roomSee=max(roomSee,e.z*(1.-smoothstep(${F(facade)}-e.w,${F(facade-.01)},l.z)));roomOwn=1.;continue;}
			float inner=a.w<0.?1.:1.-smoothstep(${F(plain.front-.35)}-(l.y<${F(door.top)}?.8-.8*smoothstep(${F(door.half)},${F(door.half+.25)},abs(l.x)):0.),${F(facade-.01)},l.z),lamps=0.;
			if(inner>0.){
				float top=c.w-.21,y=top-l.y;
				vec2 x=vec2(-e.x,e.x)-l.x,q=x*x+y*y;
				float rows=dot(max(vec2(0.),(m.x*x+m.y*y)/sqrt(q+.25)*${F(1-L.wrap)}+${F(L.wrap)}+${F(L.along)}*m.z*m.z)/(1.+q*${F(1/L.row)}),vec2(1.));
				vec2 ends=max(vec2(0.),vec2(l.z-b.w-.4,${F(plain.front-.4)}-l.z));
				rows*=1.-${F(L.end)}*dot(exp(-ends*${F(1/L.out)}),vec2(1.));
				vec3 dark=1.-${F(L.corner)}*exp(-max(vec3(0.),vec3(b.z-.4-abs(l.x),min(ends.x,ends.y),min(l.y,y)))*${F(1/L.near)});
				float from=l.z-b.w-1.9;
				vec3 g=vec3(max(0.,abs(abs(l.x)-e.x)-${F(L.wide)}),y,max(0.,abs(from-max(0.,floor(from*${F(1/L.gap)}+.5))*${F(L.gap)})-${F(L.deep)}));
				lamps=e.y*(rows*${F(1-L.round)}+(1.-${F(L.down)}*(.5-.5*m.y))*dark.x*dark.y*dark.z*${F(L.round)}+${F(L.lamp)}*exp(-${F(L.tight)}*dot(g,g)));
				if(a.w>=0.){
					vec3 v=vec3(-l.x,1.25-l.y,${F(facade)}-l.z);float r=dot(v,v);
					roomDay=${F(L.day)}*a.w*(.35+.65*max(0.,dot(m,v)/sqrt(r+1e-4)))/(1.+r*${F(L.lost)});
				}
			}
			roomIn=max(roomIn,inner);if(inner>0.){roomSee=max(roomSee,inner);roomOwn=max(roomOwn,e.z);
				#ifdef ROOM_MIRROR
				if(e.z>0.){roomHere=l;roomWalls=vec4(b.z-.4,b.w+.4,c.w-.19,1.);roomWay=b.xy;}
				#endif
			}roomLamps+=c.rgb*mix(spill,lamps,inner);roomTone+=c.rgb*inner*${F(L.floor/Math.PI)};
			#endif
		}
	}
}
`
// For the ambient occlusion (ao.js): whether the world's point `at` is in a room, where neither the sun's maps nor the
// open sky tell anything about the light.
export const boxGlsl=first=>`float roomAt(vec3 at){
	for(int i=0;i<${ROOMS};i++){
		if(float(i)>=nearLights[0].y)break;
		vec4 a=nearLights[${first}+i*${PER_ROOM}],b=nearLights[${first+1}+i*${PER_ROOM}];
		if(nearLights[${first+3}+i*${PER_ROOM}].w>0.)continue;
		vec3 d=at-a.xyz;float x=d.x*b.x-d.z*b.y,z=d.x*b.y+d.z*b.x;
		if(d.y>-.6&&d.y<nearLights[${first+2}+i*${PER_ROOM}].w&&abs(x)<b.z&&z>b.w&&z<${F(facade-.01)})return 1.;
	}
	return 0.;
}
`
// ---- B1210, B1221, B1226: the street lamps and lit signs near the camera, as lights on walls, people, cars and trees.
//
// A lamp laid a pool on the ground (night.js) and left everything beside it dark. The nearest few now shine on all
// that stands in their reach, by the inverse square of the distance, in the shared shader: no light of three.js (a new
// one would build every program again) and no draw call. The ground keeps its pools and takes only a share here. Through the
// material's own answer to a light comes the glint on car paint and glass.
// CARS: the places of the cars' headlights after those of the lamps (B2410): three cars, each with what goes on past another and what does not.
export const LAMPS=8,CARS=6
export const LAMP={
  // How many by the quality tier (quality.js); none from tier 3 down.
  most:[8,8,5],
  // Nothing further from the camera than this; a light's share fades in over this part of the way to the first one left
  // out, so that one coming into the list or leaving it does so at nothing and none pops.
  far:75,fade:.45,
  // A street lamp: its light one metre off (as three.js counts it), over a wide street, metres it reaches and its colour
  // (linear): sodium, but paler than the pool, so a wall keeps its own colour.
  power:34,wide:1.35,reach:19,colour:[1,.66,.36],
  // Close to a lamp the square is softened (m²), so its post does not burn out.
  soft:.7,
  // B2410: within glare metres a lamp is as large as its glass and the eye gives way to it: what comes back from a face square to it goes softly
  // towards bright (linear, before the screen's roll-off; a dull face counts as one of albedo pale) and not without end, so a wall keeps its
  // colour. How it leans still tells in full: its plaster stays to be seen. Further off nothing changes.
  glare:3,bright:.8,pale:.6,
  // The hood: full below the lamp, nothing left steeply above it (the sine of the way up to the lamp).
  hood:[-.75,.1],
  // The ground: a face looking up (its normal's y) this near (m) over the lamp's foot, and so much more a metre away.
  // It has the pool already, so it takes only this share: enough for the kerbs and a dull patch on dry asphalt.
  flat:[.55,.8],rise:[.12,.5],slope:.05,ground:.2,
}
// B2410: the headlights of the nearest cars: one place in the list for the two lamps of a car. Its light is counted from the one nearer
// to the surface, ahead only (the cone's cosines) and, over the cut-off of a low beam (so many metres of sine soft), no more than keep.
// road: a headlight sends the less down the steeper it goes, so the road is lit evenly and not
// burnt out under the bumper: this share of it on the ground, times the metres squared. power: a metre off; rank: they count as further off than a street lamp; near: metres from the camera, for how many cars at most.
export const CAR={power:30,reach:24,cone:[.84,.975],soft:.035,keep:.12,road:.022,near:36,most:3,take:.5}
// How much of the light of a car d metres away counts, where the first car left out stands at `limit` (light-kit-rules.js limitOf): it goes down
// with the distance and is none at the limit, so two that change places there do it in the dark.
export const carShare=(d,limit)=>d>=limit?0:(1-d/CAR.near)*(1-smooth(limit-Math.max(3,limit*.25),limit,d))
// Signs and adverts: their light a metre off, metres they reach, metres out from the wall. Dimmer than lamps, and they
// give way to them (near-light.js offer: rank makes them count as further off).
export const SIGNS={letters:{power:3.2,reach:8},box:{power:4.5,reach:9},neon:{power:5,reach:9},light:{power:4,reach:7},shelter:{power:3,reach:6},
  screen:{power:20,reach:19},big:{power:7,reach:12},out:.8,rank:1.35,pale:.18}
// B2187: the lamps of a yacht, for those who stand aboard.
export const SHIP={power:9,reach:7}
export const lampsFor=tier=>LAMP.most[Math.max(0,Math.trunc(tier)||0)]||0
// The colour (linear) of what a sign shines with: its hue at full, a little paler, so a dark blue board gives blue light.
export function shineOf(c){
  const top=Math.max(...c)
  return top<.02?[1,1,1]:c.map(v=>+(v/top*(1-SIGNS.pale)+SIGNS.pale).toFixed(4))
}
// The nearest `most` of the lights offered, kept sorted in a list whose records are used again: offer(d) gives the record
// to fill, or null when it is too far. cut: the distance at which a light counts nothing.
export function nearest(){
  const list=Array.from({length:LAMPS+1},()=>({d:0,x:0,y:0,z:0,r:0,g:0,b:0,reach:0,foot:0,hood:true,dx:0,dy:0,dz:0,half:0,cut:0}))
  let n=0,most=LAMPS
  return {list,
    start(m){n=0;most=Math.min(m,LAMPS)},
    offer(d){
      if(!most||d>=LAMP.far||n>most&&d>=list[most].d)return null
      // One more than wanted is kept: the first left out says where the others fade.
      let i=n<=most?n++:most
      const q=list[i]
      while(i>0&&list[i-1].d>d){list[i]=list[i-1];i--}
      list[i]=q;q.d=d
      return q
    },
    get count(){return Math.min(n,most)},
    // B2410: where the lamps end when cars have taken so many of their places, which may be a part of one: with whole places a lamp went out
    // in one picture as a car came.
    cutWith(taken){const a=Math.max(0,most-taken),i=Math.floor(a),at=k=>n>k?list[k].d:LAMP.far;return at(i)+(at(i+1)-at(i))*(a-i)},
    get cut(){return n>most?list[most].d:LAMP.far},
  }
}
export const shareAt=(d,cut)=>1-smooth(cut*(1-LAMP.fade),cut,d)
// The numbers of light q at the i-th vec4: place and reach (below zero: no hood), colour × power × share, its foot, and the way a headlight
// shines (none: 0), with how far from the middle each of its two lamps stands (whole centimetres) and the sine of its cut-off in one number.
export const PER_LAMP=3
const pair=(half,cut)=>Math.round(half*100)+Math.min(.99,Math.max(0,.5+cut/2))
export function packLamp(out,i,q,share){
  const o=i*4
  out[o]=q.x;out[o+1]=q.y;out[o+2]=q.z;out[o+3]=q.hood?q.reach:-q.reach
  out[o+4]=q.r*share;out[o+5]=q.g*share;out[o+6]=q.b*share;out[o+7]=q.foot
  out[o+8]=q.dx;out[o+9]=q.dy;out[o+10]=q.dz;out[o+11]=q.dx||q.dz?pair(q.half,q.cut):0
}
// The light (irradiance over the light's colour × power) of q on a face at `at` looking along n.
// albedo: of the face, its strongest part.
export function lampOn(q,at,n,albedo=0){
  const v={x:q.x-at.x,y:q.y-at.y,z:q.z-at.z}
  let beam=1
  if(q.dx||q.dz){
    const s=q.half*(v.x*-q.dz+v.z*q.dx>0?-1:1);v.x+=-q.dz*s;v.z+=q.dx*s
    const l=Math.hypot(v.x,v.y,v.z);beam=smooth(...CAR.cone,-(v.x*q.dx+v.y*q.dy+v.z*q.dz)/l)*(1-(1-CAR.keep)*smooth(q.cut,q.cut+CAR.soft,-v.y/l))
  }
  const r=v.x*v.x+v.y*v.y+v.z*v.z,d=Math.sqrt(r)
  if(d>=q.reach||!d)return 0
  const k=(n.x*v.x+n.y*v.y+n.z*v.z)/d,w=1-(r/(q.reach*q.reach))**2,[a,b]=LAMP.flat
  if(k<=0)return 0
  const low=smooth(a,b,n.y)*(1-smooth(...LAMP.rise,at.y-q.foot-LAMP.slope*d)),ground=q.dx||q.dz?1-low*(1-Math.min(1,r*CAR.road)):1-low*(1-LAMP.ground)
  const light=w*w/(r+LAMP.soft)*(q.hood?smooth(...LAMP.hood,v.y/d):1)*ground*beam,e=light*Math.max(q.r||0,q.g||0,q.b||0)*Math.max(LAMP.pale,albedo)/Math.PI/LAMP.bright
  return k*light/Math.sqrt(1+Math.max(0,1-r/LAMP.glare**2)*e*e)
}
// B1249: the plain surfaces (NEAR_PLAIN: no clear coat, sheen or the like) take three.js's own answer to a light
// (BRDF_GGX_Multiscatter) written out here: what does not change from lamp to lamp is worked out once before the loop, in the
// world's axes. With the whole of RE_Direct inside the loop the lamps alone were a third of the time the driver took to build
// the road's program. The other materials keep RE_Direct.
// NO_NEAR_LAMPS: a surface that has the lamps round it worked into it already (yacht-light.js).
const lampGlsl=first=>`#if defined( RE_Direct ) && ! defined( NO_NEAR_LAMPS )
#if defined( STANDARD ) && ! defined( USE_CLEARCOAT ) && ! defined( USE_SHEEN ) && ! defined( USE_IRIDESCENCE ) && ! defined( USE_ANISOTROPY )
#define NEAR_PLAIN
#endif
if ( nearLights[ 0 ].x > 0.0 && roomIn < 1.0 ) {
	float nearFlat = ${F(1-LAMP.ground)} * smoothstep( ${F(LAMP.flat[0])}, ${F(LAMP.flat[1])}, nearNormal.y );
	#ifdef STANDARD
	vec3 nearOwn = material.diffuseContribution;
	#else
	vec3 nearOwn = material.diffuseColor;
	#endif
	float nearGlare = max( ${F(LAMP.pale)}, max( nearOwn.r, max( nearOwn.g, nearOwn.b ) ) ) * ${F(1/Math.PI/LAMP.bright)};
	#ifdef NEAR_PLAIN
	vec3 nearView = ( vec4( geometryViewDir, 0.0 ) * viewMatrix ).xyz, nearDiffuse = vec3( 0.0 ), nearGlint = vec3( 0.0 );
	float nearNV = saturate( dot( nearNormal, nearView ) ), nearA = pow2( pow2( material.roughness ) ), nearGV = sqrt( nearA + ( 1.0 - nearA ) * nearNV * nearNV );
	vec2 nearLutV = textureLod( dfgLUT, vec2( material.roughness, nearNV ), 0.0 ).rg;
	vec3 nearF0 = material.specularColorBlended, nearFavg = nearF0 + ( 1.0 - nearF0 ) * 0.047619, nearMany = ( nearF0 * nearLutV.x + material.specularF90 * nearLutV.y ) * nearFavg * ( 1.0 - nearLutV.x - nearLutV.y );
	#endif
	for ( int i = 0; i < ${LAMPS+CARS}; i ++ ) {
		if ( float( i ) >= nearLights[ 0 ].x ) break;
		vec4 a = nearLights[ ${first} + i * ${PER_LAMP} ], b = nearLights[ ${first+1} + i * ${PER_LAMP} ], c = nearLights[ ${first+2} + i * ${PER_LAMP} ];
		vec3 v = a.xyz - cameraPosition - nearAt;
		if ( c.w > 0.0 ) { float s = dot( v.xz, vec2( - c.z, c.x ) ); v.xz -= vec2( - c.z, c.x ) * ( sign( s ) * floor( c.w ) * 0.01 ); }
		float r = dot( v, v ), w = 1.0 - r * r / ( a.w * a.w * a.w * a.w ), d = sqrt( r ), k = dot( v, nearNormal ) / d;
		if ( w > 0.0 && k > 0.0 ) {
			v /= d;
			float low = nearFlat * ( 1.0 - smoothstep( ${F(LAMP.rise[0])}, ${F(LAMP.rise[1])}, cameraPosition.y + nearAt.y - b.w - ${F(LAMP.slope)} * d ) );
			w *= w / ( r + ${F(LAMP.soft)} ) * ( 1.0 - roomIn ) * ( 1.0 - low );
			if ( c.w > 0.0 ) { float up = fract( c.w ) * 2.0 - 1.0; w *= mix( 1.0, min( r * ${F(CAR.road)}, 1.0 ), low * ${F(1/(1-LAMP.ground))} ) / ( 1.0 - low ) * smoothstep( ${F(CAR.cone[0])}, ${F(CAR.cone[1])}, - dot( v, c.xyz ) ) * ( 1.0 - ${F(1-CAR.keep)} * smoothstep( up, up + ${F(CAR.soft)}, - v.y ) ); }
			if ( a.w > 0.0 ) w *= smoothstep( ${F(LAMP.hood[0])}, ${F(LAMP.hood[1])}, v.y );
			float e = w * nearGlare * max( b.r, max( b.g, b.b ) );
			w /= sqrt( 1.0 + max( 0.0, 1.0 - r * ${F(1/LAMP.glare**2)} ) * e * e );
			#ifdef NEAR_PLAIN
			w *= k;
			vec3 h = normalize( v + nearView );
			float nh = saturate( dot( nearNormal, h ) ), vh = saturate( dot( nearView, h ) ), g = nh * nh * ( nearA - 1.0 ) + 1.0, f = exp2( ( - 5.55473 * vh - 6.98316 ) * vh );
			vec2 lut = textureLod( dfgLUT, vec2( material.roughness, k ), 0.0 ).rg;
			float ems = 1.0 - lut.x - lut.y;
			nearDiffuse += b.rgb * w;
			nearGlint += b.rgb * w * ( mix( nearF0, vec3( material.specularF90 ), f ) * ( 0.5 / max( k * nearGV + nearNV * sqrt( nearA + ( 1.0 - nearA ) * k * k ), EPSILON ) * RECIPROCAL_PI * nearA / ( g * g ) )
				+ nearMany * ( nearF0 * lut.x + material.specularF90 * lut.y ) * ems / ( 1.0 - ( 1.0 - nearLutV.x - nearLutV.y ) * ems * nearFavg + EPSILON ) );
			#else
			directLight.color = b.rgb * w;
			directLight.direction = ( viewMatrix * vec4( v, 0.0 ) ).xyz;
			directLight.visible = true;
			RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
			#endif
		}
	}
	#ifdef NEAR_PLAIN
	nearDiffuse /= max( 1.0, max( nearDiffuse.r, max( nearDiffuse.g, nearDiffuse.b ) ) * nearGlare * 0.8 ); // two lamps at once
	reflectedLight.directDiffuse += nearDiffuse * BRDF_Lambert( material.diffuseContribution );
	reflectedLight.directSpecular += nearGlint;
	#endif
}
#endif
`
// B1249: three.js's look into the sky's map (textureCubeUV), the same to the last texel: which face and where on it is
// worked out once for the two mips it mixes, not once each through a dozen branches, and there is no way out in the middle.
// It is in every lit surface's program, and with the lamps' part above it was half of what the walls' took to build.
// B1248: in the game's own materials the texture holds two such maps side by side, the sky's and that of the room the
// player is at (skylight.js, room-mirror-rules.js). roomLook: whether this point wants the room's too; roomSeen is what it shows.
const skyGlsl=`	#ifdef STANDARD
		#define SKY_TEXEL ( CUBEUV_TEXEL_WIDTH * 0.5 )
		#ifndef NEAR_OUTSIDE
			#define ROOM_MIRROR
			bool roomLook = false;
			vec3 roomSeen = vec3( 0.0 ), roomHere = vec3( 0.0 );
			vec4 roomWalls = vec4( 0.0 );
			vec2 roomWay = vec2( 1.0, 0.0 );
		#endif
	#else
		#define SKY_TEXEL CUBEUV_TEXEL_WIDTH
	#endif
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		#ifdef ROOM_MIRROR
		// The picture is seen from the middle of the room. From another place the same wall lies another way: where the ray
		// meets the box, looked at from the middle. So a lamp or a shelf shows in the floor before it and stays there.
		if ( roomLook && roomWalls.w > 0.0 ) {
			vec3 l = vec3( sampleDir.x * roomWay.x - sampleDir.z * roomWay.y, sampleDir.y, sampleDir.x * roomWay.y + sampleDir.z * roomWay.x );
			l += vec3( lessThan( abs( l ), vec3( 1e-4 ) ) ) * 2e-4;
			vec3 lo = vec3( - roomWalls.x, 0.0, roomWalls.y ), hi = vec3( roomWalls.xz, ${F(plain.front-.4)} ), here = clamp( roomHere, lo + 0.02, hi - 0.02 );
			vec3 t = max( ( lo - here ) / l, ( hi - here ) / l );
			l = here + l * min( t.x, min( t.y, t.z ) ) - vec3( 0.0, min( ${F(EYE)}, roomWalls.z * 0.6 ), ( lo.z + hi.z ) * 0.5 );
			sampleDir = vec3( l.x * roomWay.x + l.z * roomWay.y, l.y, l.z * roomWay.x - l.x * roomWay.y );
		} else if ( roomLook && roomWalls.w < 0.0 && sampleDir.y > 0.0 ) {
			// A hall with a grid of lamps: where the ray meets the ceiling, looked at from the crossing nearest the camera.
			sampleDir = roomHere + sampleDir * min( max( 0.0, - roomWalls.w - roomHere.y ) / sampleDir.y, 60.0 ) - roomWalls.xyz;
		}
		#endif
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		vec3 a = abs( sampleDir );
		bool alongX = a.x > a.z && a.x > a.y, alongZ = a.x <= a.z && a.z > a.y;
		// Where on the face (times its axis), its axis, and its column in the map; the faces looking the other way lie a row lower.
		vec4 p = alongX ? vec4( sampleDir.zyx * vec3( sign( sampleDir.x ), 1.0, 1.0 ), 0.0 ) : alongZ ? vec4( sampleDir.xyz * vec3( - sign( sampleDir.z ), 1.0, 1.0 ), 2.0 ) : vec4( - sampleDir.x, - sampleDir.z * sign( sampleDir.y ), sampleDir.y, 1.0 );
		vec2 uv = 0.5 * ( p.xy / abs( p.z ) + 1.0 ), mips = floor( mip ) + vec2( 0.0, 1.0 ), size = exp2( max( mips, cubeUV_minMipLevel ) );
		vec2 x = uv.x * ( size - 2.0 ) + 1.0 + p.w * size + max( cubeUV_minMipLevel - mips, 0.0 ) * 3.0 * cubeUV_minTileSize;
		vec2 y = uv.y * ( size - 2.0 ) + 1.0 + ( p.z > 0.0 ? 0.0 : 1.0 ) * size + 4.0 * ( exp2( CUBEUV_MAX_MIP ) - size );
		x *= SKY_TEXEL;
		y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef ROOM_MIRROR
		if ( roomLook ) roomSeen = mix( textureLod( envMap, vec2( x.x + 0.5, y.x ), 0.0 ).rgb, textureLod( envMap, vec2( x.y + 0.5, y.y ), 0.0 ).rgb, fract( mip ) );
		#endif
		return vec4( mix( textureLod( envMap, vec2( x.x, y.x ), 0.0 ).rgb, textureLod( envMap, vec2( x.y, y.y ), 0.0 ).rgb, fract( mip ) ), 1.0 );
	}
#endif`
// Where the point is and which way it faces, in the world's axes, and the rooms' part for it.
const roomAt=`
vec3 nearAt = ( vec4( geometryPosition, 0.0 ) * viewMatrix ).xyz, nearNormal = ( vec4( geometryNormal, 0.0 ) * viewMatrix ).xyz;
if ( nearLights[ 0 ].y > 0.0 ) nearRooms( nearAt, nearNormal );`
// B2002: the same under WebGPU, whose lighting is three.js's nodes and not these chunks: own/patches.js translates this
// text and sets its first part before the lights and its second one after them (split stands between). What stands in
// three.js's struct for the surface are plain names here: near…; nearLit, nearShine: what the lamps add.
export function nearGlsl(glsl,lamps,split){
  let s=lampGlsl(lamps)
  const put=(from,to)=>{if(!s.includes(from))throw new Error('near-light: '+from);s=s.replaceAll(from,to)}
  put(s.slice(s.indexOf('directLight.color'),s.indexOf('\n\t\t\t#endif',s.indexOf('RE_Direct( directLight'))),'nearLit += b.rgb * w * k * RECIPROCAL_PI * nearColour;')
  put('reflectedLight.directDiffuse','nearLit');put('reflectedLight.directSpecular','nearShine')
  put('BRDF_Lambert( material.diffuseContribution )','RECIPROCAL_PI * nearColour')
  put('material.diffuseContribution','nearColour');put('material.diffuseColor','nearColour');put('material.roughness','nearRough');put('material.specularColorBlended','nearSpecular');put('material.specularF90','nearF90')
  return `${glsl}uniform sampler2D dfgLUT;\nvec3 nearLit=vec3(0.),nearShine=vec3(0.);\nvoid main(){${roomAt}\n${split};\n${s}}`
}
// three.js's light chunks with the rooms' and the lamps' light in them. lamps: where the lamps begin in the list. Each place must be there: a newer three.js says so at once.
export function patchChunks(c,glsl,lamps){
  const put=(s,from,to)=>{if(!s.includes(from))throw new Error('near-light: three.js shader chunks changed: '+from);return s.replace(from,to)}
  const at='IncidentLight directLight;',sun='getDirectionalLightInfo( directionalLight, directLight );',spec='#if defined( RE_IndirectSpecular )\n\tvec3 radiance'
  let begin=put(c.lights_fragment_begin,at,at+roomAt)
  begin=put(begin,sun,sun+'\n\t\tdirectLight.color *= 1.0 - roomIn;')
  begin=put(begin,spec,lampGlsl(lamps)+`#if defined( RE_IndirectDiffuse )
	irradiance = irradiance * mix( 1.0, roomDay, roomIn ) + roomLamps;
#endif
`+spec)
  // B1249: three.js looks the sheen of a rough surface up in a table without mipmaps, for each light. Read without the
  // screen's gradients it gives the same, and the compiler need not work out both sides of every branch round a light.
  const table=c.lights_physical_pars_fragment.replace(/texture2D\( dfgLUT, (vec2\([^;]*?\)) \)/g,'textureLod( dfgLUT, $1, 0.0 )')
  if(!table.includes('textureLod( dfgLUT')||table.includes('texture2D( dfgLUT'))throw new Error('near-light: three.js shader chunks changed: dfgLUT')
  return {...patchMirror(c),
    lights_physical_pars_fragment:table,
    lights_pars_begin:glsl+c.lights_pars_begin,
    lights_fragment_begin:begin
  }
}
// Of it what a surface mirrors, which our own renderer draws with too (sky-mirror-rules.js skyGlsl).
export function patchMirror(c){
  const map=c.cube_uv_reflection_fragment,from=map.indexOf('vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {')
  if(from<0||!/\}\s*#endif\s*$/.test(map))throw new Error('near-light: three.js shader chunks changed: textureCubeUV')
  return {
    cube_uv_reflection_fragment:map.slice(0,from)+skyGlsl.trimStart()+'\n',
    // Smooth things mirror the room, not the sky over its roof: its own picture (B1248) as far as it shows, else a light
    // ceiling over a dark floor. nearLights[0].z: a hall without a frame, whose picture everything mirrors.
    lights_fragment_maps:`#ifdef ROOM_MIRROR
	if ( nearLights[ 0 ].z > 0.0 ) {
		roomSee = max( roomSee, nearLights[ 0 ].z ); roomOwn = 1.0;
		if ( nearLights[ 0 ].w > 0.0 ) {
			roomHere = nearAt + cameraPosition;
			vec2 crossing = floor( ( cameraPosition.xz - vec2( ${GRID.at.map(F)} ) ) * ${F(1/GRID.every)} + 0.5 ) * ${F(GRID.every)} + vec2( ${GRID.at.map(F)} );
			roomWalls = vec4( crossing.x, nearLights[ 0 ].w - ${F(GRID.h-EYE)}, crossing.y, - nearLights[ 0 ].w );
		}
	}
	roomLook = roomSee * roomOwn > 0.0;
#endif
`+c.lights_fragment_maps+`
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef ROOM_MIRROR
	if ( roomSee > 0.0 ) radiance = mix( radiance, mix( roomTone * mix( ${F(L.mirror[0])}, ${F(L.mirror[1])}, smoothstep( -0.4, 0.6, reflect( - ( vec4( geometryViewDir, 0.0 ) * viewMatrix ).xyz, nearNormal ).y ) ), roomSeen, roomOwn ), roomSee );
	#endif
#endif`,
  }
}
