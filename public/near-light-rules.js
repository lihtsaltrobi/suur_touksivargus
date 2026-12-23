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
  const q={f,y0,h,half,back,X,row:X>4?X/2:0,colour:lampsOf(place),closed,open:0,gain:1}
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
  out[o+12]=q.row;out[o+13]=q.gain;out[o+14]=out[o+15]=0
}

// The same in GLSL. nearRoom(at, n, first): at from the camera and n in the world's axes; sets roomIn (insideAt),
// roomLamps (the room's light there, spill outside) and roomDay (dayAt). first: where the rooms begin in the list.
const L=LIGHT
export const roomGlsl=first=>`float roomIn=0.,roomDay=0.;vec3 roomLamps=vec3(0.),roomTone=vec3(0.);
void nearRooms(vec3 at,vec3 n){
	for(int i=0;i<${ROOMS};i++){
		if(float(i)>=nearLights[0].y)break;
		vec4 a=nearLights[${first}+i*${PER_ROOM}],b=nearLights[${first+1}+i*${PER_ROOM}],c=nearLights[${first+2}+i*${PER_ROOM}];
		vec3 d=at-(a.xyz-cameraPosition),l=vec3(d.x*b.x-d.z*b.y,d.y,d.x*b.y+d.z*b.x);
		bool closed=a.w<0.;
		if(l.y<-.6||l.y>c.w||abs(l.x)>b.z||l.z<b.w||l.z>${F(facade+L.reach[1])})continue;
		vec4 e=nearLights[${first+3}+i*${PER_ROOM}];
		vec3 m=vec3(n.x*b.x-n.z*b.y,n.y,n.x*b.y+n.z*b.x);
		float inner=closed?1.:1.-smoothstep(${F(plain.front-.35)}-(l.y<${F(door.top)}?.8-.8*smoothstep(${F(door.half)},${F(door.half+.25)},abs(l.x)):0.),${F(facade-.01)},l.z);
		float lamps=0.;
		if(inner>0.){
			float top=c.w-.21,rows=0.,y=top-l.y;
			for(int s=0;s<2;s++){
				float x=(s==0?-e.x:e.x)-l.x,r=x*x+y*y;
				rows+=max(0.,(m.x*x+m.y*y)/sqrt(r+.25)*${F(1-L.wrap)}+${F(L.wrap)}+${F(L.along)}*m.z*m.z)/(1.+r*${F(1/L.row)});
			}
			float back=max(0.,l.z-b.w-.4),front=max(0.,${F(plain.front-.4)}-l.z);
			rows*=1.-${F(L.end)}*(exp(-back*${F(1/L.out)})+exp(-front*${F(1/L.out)}));
			vec3 dark=1.-${F(L.corner)}*exp(-max(vec3(0.),vec3(b.z-.4-abs(l.x),min(back,front),min(l.y,y)))*${F(1/L.near)});
			float from=l.z-b.w-1.9;
			vec3 g=vec3(max(0.,abs(abs(l.x)-e.x)-${F(L.wide)}),y,max(0.,abs(from-max(0.,floor(from*${F(1/L.gap)}+.5))*${F(L.gap)})-${F(L.deep)}));
			lamps=e.y*(rows*${F(1-L.round)}+(1.-${F(L.down)}*(.5-.5*m.y))*dark.x*dark.y*dark.z*${F(L.round)}+${F(L.lamp)}*exp(-${F(L.tight)}*dot(g,g)));
			if(!closed){
				vec3 v=vec3(-l.x,1.25-l.y,${F(facade)}-l.z);float r=dot(v,v);
				roomDay=${F(L.day)}*a.w*(.35+.65*max(0.,dot(m,v)/sqrt(r+1e-4)))/(1.+r*${F(L.lost)});
			}
		}
		float spill=0.;
		if(!closed&&l.z>${F(facade-1)}){
			vec3 v=vec3(-l.x,1.35-l.y,${F(facade-1)}-l.z);float r=dot(v,v),w=sqrt(r+1e-4);
			spill=${F(L.spill)}*a.w*clamp(-v.z/w,0.,1.)*clamp(-v.z*.625,0.,1.)*max(0.,dot(m,v)/w*.8+.2)/(1.+r*${F(L.thin)})*(1.-smoothstep(${F(L.reach[0])},${F(L.reach[1])},w));
		}
		roomIn=max(roomIn,inner);roomLamps+=c.rgb*mix(spill,lamps,inner);roomTone+=c.rgb*inner*${F(L.floor/Math.PI)};
	}
}
`
// For the ambient occlusion (ao.js): whether the world's point `at` is in a room, where neither the sun's maps nor the
// open sky tell anything about the light.
export const boxGlsl=first=>`float roomAt(vec3 at){
	for(int i=0;i<${ROOMS};i++){
		if(float(i)>=nearLights[0].y)break;
		vec4 a=nearLights[${first}+i*${PER_ROOM}],b=nearLights[${first+1}+i*${PER_ROOM}];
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
export const LAMPS=8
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
  // The hood: full below the lamp, nothing left steeply above it (the sine of the way up to the lamp).
  hood:[-.75,.1],
  // The ground: a face looking up (its normal's y) this near (m) over the lamp's foot, and so much more a metre away.
  // It has the pool already, so it takes only this share: enough for the kerbs and a dull patch on dry asphalt.
  flat:[.55,.8],rise:[.12,.5],slope:.05,ground:.2,
}
// Signs and adverts: their light a metre off, metres they reach, metres out from the wall. Dimmer than lamps, and they
// give way to them (near-light.js offer: rank makes them count as further off).
export const SIGNS={letters:{power:3.2,reach:8},box:{power:4.5,reach:9},neon:{power:5,reach:9},light:{power:4,reach:7},shelter:{power:3,reach:6},
  screen:{power:20,reach:19},big:{power:7,reach:12},out:.8,rank:1.35,pale:.18}
export const lampsFor=tier=>LAMP.most[Math.max(0,Math.trunc(tier)||0)]||0
// The colour (linear) of what a sign shines with: its hue at full, a little paler, so a dark blue board gives blue light.
export function shineOf(c){
  const top=Math.max(...c)
  return top<.02?[1,1,1]:c.map(v=>+(v/top*(1-SIGNS.pale)+SIGNS.pale).toFixed(4))
}
// The nearest `most` of the lights offered, kept sorted in a list whose records are used again: offer(d) gives the record
// to fill, or null when it is too far. cut: the distance at which a light counts nothing.
export function nearest(){
  const list=Array.from({length:LAMPS+1},()=>({d:0,x:0,y:0,z:0,r:0,g:0,b:0,reach:0,foot:0,hood:true}))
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
    get cut(){return n>most?list[most].d:LAMP.far},
  }
}
export const shareAt=(d,cut)=>1-smooth(cut*(1-LAMP.fade),cut,d)
// The numbers of light q at the i-th vec4: place and reach (below zero: no hood), colour × power × share, its foot.
export function packLamp(out,i,q,share){
  const o=i*4
  out[o]=q.x;out[o+1]=q.y;out[o+2]=q.z;out[o+3]=q.hood?q.reach:-q.reach
  out[o+4]=q.r*share;out[o+5]=q.g*share;out[o+6]=q.b*share;out[o+7]=q.foot
}
// The light (irradiance over the light's colour × power) of q on a face at `at` looking along n.
export function lampOn(q,at,n){
  const v={x:q.x-at.x,y:q.y-at.y,z:q.z-at.z},r=v.x*v.x+v.y*v.y+v.z*v.z,d=Math.sqrt(r)
  if(d>=q.reach||!d)return 0
  const k=(n.x*v.x+n.y*v.y+n.z*v.z)/d,w=1-(r/(q.reach*q.reach))**2,[a,b]=LAMP.flat
  if(k<=0)return 0
  const ground=1-smooth(a,b,n.y)*(1-smooth(...LAMP.rise,at.y-q.foot-LAMP.slope*d))*(1-LAMP.ground)
  return k*w*w/(r+LAMP.soft)*(q.hood?smooth(...LAMP.hood,v.y/d):1)*ground
}
const lampGlsl=first=>`#if defined( RE_Direct )
if ( nearLights[ 0 ].x > 0.0 && roomIn < 1.0 ) {
	float nearFlat = smoothstep( ${F(LAMP.flat[0])}, ${F(LAMP.flat[1])}, nearNormal.y );
	for ( int i = 0; i < ${LAMPS}; i ++ ) {
		if ( float( i ) >= nearLights[ 0 ].x ) break;
		vec4 a = nearLights[ ${first} + i * 2 ];
		vec3 v = a.xyz - cameraPosition - nearAt;
		float r = dot( v, v ), w = 1.0 - r * r / ( a.w * a.w * a.w * a.w );
		if ( w <= 0.0 || dot( v, nearNormal ) <= 0.0 ) continue;
		vec4 b = nearLights[ ${first+1} + i * 2 ];
		float d = sqrt( r );
		v /= d;
		w *= w / ( r + ${F(LAMP.soft)} ) * ( 1.0 - roomIn );
		if ( a.w > 0.0 ) w *= smoothstep( ${F(LAMP.hood[0])}, ${F(LAMP.hood[1])}, v.y );
		w *= 1.0 - ${F(1-LAMP.ground)} * nearFlat * ( 1.0 - smoothstep( ${F(LAMP.rise[0])}, ${F(LAMP.rise[1])}, cameraPosition.y + nearAt.y - b.w - ${F(LAMP.slope)} * d ) );
		directLight.color = b.rgb * w;
		directLight.direction = ( viewMatrix * vec4( v, 0.0 ) ).xyz;
		directLight.visible = true;
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
}
#endif
`
// three.js's light chunks with the rooms' and the lamps' light in them. lamps: where the lamps begin in the list. Each place must be there: a newer three.js says so at once.
export function patchChunks(c,glsl,lamps){
  const put=(s,from,to)=>{if(!s.includes(from))throw new Error('near-light: three.js shader chunks changed: '+from);return s.replace(from,to)}
  const at='IncidentLight directLight;',sun='getDirectionalLightInfo( directionalLight, directLight );',spec='#if defined( RE_IndirectSpecular )\n\tvec3 radiance'
  let begin=put(c.lights_fragment_begin,at,at+`
vec3 nearAt = ( vec4( geometryPosition, 0.0 ) * viewMatrix ).xyz, nearNormal = ( vec4( geometryNormal, 0.0 ) * viewMatrix ).xyz;
if ( nearLights[ 0 ].y > 0.0 ) nearRooms( nearAt, nearNormal );`)
  begin=put(begin,sun,sun+'\n\t\tdirectLight.color *= 1.0 - roomIn;')
  begin=put(begin,spec,lampGlsl(lamps)+`#if defined( RE_IndirectDiffuse )
	irradiance = irradiance * mix( 1.0, roomDay, roomIn ) + roomLamps;
#endif
`+spec)
  return {
    lights_pars_begin:glsl+c.lights_pars_begin,
    lights_fragment_begin:begin,
    // Smooth things mirror the room, not the sky over its roof.
    lights_fragment_maps:c.lights_fragment_maps+`
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	if ( roomIn > 0.0 ) radiance = mix( radiance, roomTone * mix( ${F(L.mirror[0])}, ${F(L.mirror[1])}, smoothstep( -0.4, 0.6, reflect( - ( vec4( geometryViewDir, 0.0 ) * viewMatrix ).xyz, nearNormal ).y ) ), roomIn );
#endif`,
  }
}
