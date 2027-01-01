// B1248: what smooth things mirror indoors. Pure, for room-mirror.js, near-light-rules.js and the tests.
//
// skylight.js keeps one picture of the sky for the reflections (scene.environment). In a room a smooth thing mirrored
// only a light above and a dark below (near-light-rules.js LIGHT.mirror). Now it mirrors a small drawn room: a box of the
// room's own size and turn, its walls, floor and goods in their colours, the rows of lamps under the ceiling and the
// bright doorway. The box is drawn in a shader (roomShader, the same as seenAt here), not the room itself.
//
// The picture lies in the same texture as the sky's, beside it (BOTH: the sky left, the room right), so no material sees
// another map or another program when a door is walked through. Which of the two a point mirrors goes by where the point is (roomIn):
// a car on the street seen through the shop's door keeps the sky while the bottle in the shop mirrors the shop. There is
// room for one room's picture; the others show the plain light and dark. A new picture is drawn only once the last has
// faded out (step), so nobody ever sees the room before in it, nor a black one.
import {LIGHT,EYE,GRID,lampsOf} from './near-light-rules.js'
import {frame} from './venues.js'
import {typeOf} from './shop-room-rules.js'
import {door as gap,facade,room as plain} from './interior-rules.js'

const toLinear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4
const linear=hex=>[16,8,0].map(s=>toLinear(((hex>>s)&255)/255))
const clamp=v=>Math.max(0,Math.min(1,v)),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),times=(a,b)=>a.map((v,i)=>v*b[i])

export const LOOK={
  fade:.5,      // seconds a picture takes to come or go
  eye:EYE,      // the height the room is seen from (m)
  near:12,      // a room whose open door is this near gets its picture before one walks in (m)
  day:.2,       // drawn again when the daylight in the doorway changed this much
  lamp:16,      // a lamp against a white wall under it: many times as bright, so it shows in a floor
  corner:.35,edge:.9, // darker at the edges of the box, gone in so many metres
  street:.55,   // what an open doorway shows at noon (radiance), and at night a little
  night:.02,
  hall:.55,     // the halls without a light of their own (HALLS) mirror less: they were made without reflections
}
// The colours of a room as places.js furnish and shop-room-art.js build it. band: goods or windows along the walls, from,
// to (m up), every so many metres, this share of it filled; three colours of them.
export function coloursOf(place){
  const k=typeOf(place)
  if(k)return {wall:k.tone[0],floor:k.tone[1],ceiling:k.tone[0],goods:k.stock.slice(0,3),band:[.2,2,.7,.85]}
  const dark=place?.kind==='ooklubi'||place?.kind==='kino'
  return dark?{wall:0x342551,floor:0x20203a,ceiling:0x342551,goods:[0x975da2,0x975da2,0xe362b0],band:[.86,3.14,2.7,.73]}
    :{wall:0xe9ba83,floor:0xbf865f,ceiling:0xe9ba83,goods:[0xbce7ed,0xbce7ed,0xbce7ed],band:[.86,3.14,2.7,.73]}
}
// The halls and separate rooms that have neither a frame nor lamps in near-light.js, by their id: half width, half depth
// and height (m), the colours as they are built, warm: the lamps' colour, lamp: how bright they are (the bar has none, its walls are lit by neon). What is not here mirrors as before: the open-air
// games, and a flat with a terrace or a design of its own (the other flats have their lamps in near-light.js).
const neutral={wall:0xd8d6d0,floor:0x9a958d,ceiling:0xe4e2dc,goods:[0xb8b4aa,0xc9c4b8,0xa9a59b],band:[.4,2.2,1.4,.5]}
const hall=(half,deep,h,o={})=>({...neutral,half,deep,h,warm:[1,.95,.88],level:1,lamp:4.5,...o})
// The shopping centres with floors (mall-art.js) are lined alike.
const centre=hall(12,12,GRID.h,{wall:0xeceae5,floor:0xd9d6cf,ceiling:0xb9b6b0,goods:[0x1f5f73,0x7a2f5a,0x3a4046],band:[0,3,2.6,.85],storey:5,level:1.5,lamp:LOOK.lamp})
export const HALLS={
  'keskus-viru':centre,'keskus-ylemiste':centre,'keskus-kristiine':centre,'keskus-solaris':centre,'keskus-nautica':centre,'keskus-magistrali':centre,'keskus-rocca':centre,'keskus-t1':centre,
  'busstation-hall':hall(22,8,5,{wall:0xeceae4,floor:0x9a958d,ceiling:0xf1f0ec,goods:[0xf2601b,0x2a2f35,0xf2601b],band:[.3,1,1.2,.5]}),
  'tartu-jaam':hall(4.5,10,5.5,{wall:0xf1ead8,floor:0xb68a5a,ceiling:0xf6f3ea,goods:[0x8a6440,0x8a6440,0x9fb7c4],band:[0,1.2,1.5,.96],warm:[1,.88,.7]}),
  erm:hall(16,30,9,{wall:0xe8e8e6,floor:0x8f8f8c,ceiling:0xe8e8e6}),
  bar:hall(9,9,5,{wall:0x2c1a52,floor:0x14142a,ceiling:0x1a1030,goods:[0xe362b0,0x5b2c82,0xf2a516],band:[.9,2.6,1.1,.6],warm:[1,.8,1],level:3,lamp:.08}),
  boutique:hall(6,6,4.2,{wall:0xf8ddd0,floor:0xc9a27a,ceiling:0xf8ddd0,goods:[0x263249,0xb04a5a,0xe9e2d0],band:[.4,1.8,1,.6],warm:[1,.9,.77]}),
  gym:hall(8,9,4.4,{wall:0xd9dde2,floor:0x2a2c30,ceiling:0xd9dde2,goods:[0xbcd3dc,0xbcd3dc,0x7fbf2a],band:[.5,2.7,2,.85]}),
  maakler:hall(11,9,6.2,{wall:0xf2ead8,floor:0xe3d8c2,ceiling:0xf7f1e4,goods:[0x1d5f44,0x8a5a36,0x9fc4c9],band:[.5,4.6,2.2,.6],warm:[1,.93,.8],level:1.2}),
  band:hall(6,4.6,3.4,{wall:0x5a3f38,floor:0x6b4a35,ceiling:0x2c2622,goods:[0x2d2f36,0x383b44,0x2d2f36],band:[.2,3,.8,.95],warm:[1,.88,.68],level:.8}),
  tunnel:hall(4,24,3.2,{wall:0xb7b5ae,floor:0x8d8a82,ceiling:0x8d8a82}),
  varvitehas:hall(9,6.5,6,{wall:0xe9e4da,floor:0x8d8a82,ceiling:0xdcd6ca,goods:[0xe5483d,0x2f74d0,0xf3c428],band:[.4,2.4,1.6,.6]}),
}
// Covered places out of doors whose light stays the street's: only what smooth things mirror goes from the sky to the
// inside, over reach metres from the opening. Kapajev's garage is one (kapajev-rules.js box, open to +u).
// The frame has the opening at facade, as a room has its street wall; at: the middle of the opening, a: the way out of it.
export const cover=({x,z,a,wide,deep,h,reach=2.4,colours})=>
  ({f:frame(x-facade*Math.sin(a),z-facade*Math.cos(a),a),half:wide/2,back:facade-deep,h,reach,colours})

// The numbers of the picture (roomShader's uniforms). q: a room of near-light-rules.js lightRoom or a cover, or a record of HALLS.
// day: the street's daylight (0-1) in the doorway.
export function roomLook(q,day=1){
  const shine=LIGHT.floor/Math.PI,street=(LOOK.night+(LOOK.street-LOOK.night)*clamp(day))
  const from=(c,o)=>({wall:linear(c.wall),floor:linear(c.floor),ceiling:linear(c.ceiling),goods:c.goods.map(linear),band:c.band,...o})
  const daylit=[.92*street,street,1.06*street]
  if(q.deep)return from(q,{turn:[1,0],box:[q.half,-q.deep,q.deep,q.h],row:q.storey?-GRID.every:q.half>4?q.half/2:0,
    light:q.warm.map(v=>v*shine*q.level*LOOK.hall),lamp:q.lamp,door:[0,0],street:daylit})
  const turn=[Math.cos(q.f.a),Math.sin(q.f.a)]
  // A cover has no lamps worth the name: what comes in by its opening lights it.
  if(q.reach)return from(q.colours,{turn,box:[q.half,q.back,facade,q.h],row:0,light:[1,1,1].map(()=>.75*street+.02),lamp:0,door:[q.half,q.h],street:daylit})
  return from(coloursOf(q.place),{turn,box:[q.X,q.back+.4,plain.front-.4,q.h-.19],row:q.row,light:q.colour.map(v=>v*shine),lamp:LOOK.lamp,
    door:q.closed?[0,0]:[gap.half,gap.top],street:daylit})
}
// What is seen in direction d (unit, the world's axes) from the middle of the box: the same as roomShader.
const hash=(a,b)=>{const s=Math.sin(a*12.9898+b*78.233)*43758.5453;return s-Math.floor(s)}
export function seenAt(u,d){
  const [X,z0,z1,top]=u.box,mid=(z0+z1)/2,[c,s]=u.turn,l=[d.x*c-d.z*s,d.y,d.x*s+d.z*c].map(v=>Math.abs(v)<1e-5?1e-5:v)
  const o=[0,Math.min(LOOK.eye,top*.6),mid],lo=[-X,0,z0],hi=[X,top,z1],t=l.map((v,i)=>((v>0?hi[i]:lo[i])-o[i])/v),k=Math.min(...t)
  const p=l.map((v,i)=>o[i]+v*k),dark=v=>1-LOOK.corner*Math.exp(-Math.max(0,v)/LOOK.edge)
  const side=dark(X-Math.abs(p[0])),ends=dark(Math.min(p[2]-z0,z1-p[2])),up=dark(Math.min(p[1],top-p[1]))
  if(k===t[1]){
    if(l[1]<0)return times(u.floor,u.light).map(v=>v*side*ends)
    const every=v=>Math.abs(v+u.row*Math.floor(.5-v/u.row)),from=p[2]-z0-1.5
    const near=u.row<0?every(p[2]-mid):Math.abs(from-Math.max(0,Math.floor(from/LIGHT.gap+.5))*LIGHT.gap),x=u.row<0?every(p[0]):Math.abs(Math.abs(p[0])-u.row)
    const on=(1-clamp((x-.7)/.3))*(1-clamp((near-.1)/.25))
    return times(u.ceiling,u.light).map((v,i)=>v*side*ends*(1-on)+u.light[i]*u.lamp*on)
  }
  const along=k===t[0]?p[2]:p[0],[from,to,every,share]=u.band
  let wall=u.wall
  if(k===t[2]&&l[2]>0){if(Math.abs(along)<u.door[0]&&p[1]<u.door[1])return u.street}
  else if(p[1]>from&&p[1]<to){
    const n=Math.floor(along/every),at=along/every-n
    if(at<share)wall=u.goods[Math.min(2,Math.floor(hash(n,Math.floor(p[1]/.55))*3))]
  }
  return times(wall,u.light).map(v=>v*up*(k===t[0]?ends:side))
}
const F=v=>{const s=String(+(+v).toFixed(5));return /[.e]/.test(s)?s:s+'.'}
export const roomShader=`uniform vec2 roomTurn, roomDoor;
uniform vec4 roomBox, roomBand;
uniform vec3 roomWall, roomFloor, roomCeiling, roomLight, roomStreet, roomGoods[ 3 ];
uniform float roomRow, roomLamp;
varying vec3 vWay;
vec3 dark( vec3 v ) { return 1.0 - ${F(LOOK.corner)} * exp( - max( v, vec3( 0.0 ) ) / ${F(LOOK.edge)} ); }
void main() {
	vec3 d = normalize( vWay ), l = vec3( d.x * roomTurn.x - d.z * roomTurn.y, d.y, d.x * roomTurn.y + d.z * roomTurn.x );
	l = mix( l, vec3( 1e-5 ), vec3( lessThan( abs( l ), vec3( 1e-5 ) ) ) );
	vec3 o = vec3( 0.0, min( ${F(LOOK.eye)}, roomBox.w * 0.6 ), ( roomBox.y + roomBox.z ) * 0.5 ), hi = vec3( roomBox.x, roomBox.w, roomBox.z ), lo = vec3( - roomBox.x, 0.0, roomBox.y );
	vec3 t = ( mix( lo, hi, vec3( greaterThan( l, vec3( 0.0 ) ) ) ) - o ) / l;
	float k = min( t.x, min( t.y, t.z ) );
	vec3 p = o + l * k, edge = dark( vec3( roomBox.x - abs( p.x ), min( p.y, roomBox.w - p.y ), min( p.z - roomBox.y, roomBox.z - p.z ) ) ), c;
	if ( k == t.y ) {
		if ( l.y < 0.0 ) c = roomFloor * roomLight * edge.x * edge.z;
		else {
			float from = p.z - roomBox.y - 1.5, near = abs( from - max( 0.0, floor( from / ${F(LIGHT.gap)} + 0.5 ) ) * ${F(LIGHT.gap)} ), x = abs( abs( p.x ) - roomRow );
			if ( roomRow < 0.0 ) { vec2 g = p.xz - vec2( 0.0, o.z ); g = abs( g + roomRow * floor( 0.5 - g / roomRow ) ); x = g.x; near = g.y; }
			c = mix( roomCeiling * roomLight * edge.x * edge.z, roomLight * roomLamp, ( 1.0 - clamp( ( x - 0.7 ) / 0.3, 0.0, 1.0 ) ) * ( 1.0 - clamp( ( near - 0.1 ) / 0.25, 0.0, 1.0 ) ) );
		}
	} else {
		bool side = k == t.x;
		float along = side ? p.z : p.x, n = floor( along / roomBand.z );
		c = roomWall;
		bool street = ! side && l.z > 0.0;
		if ( ! street && p.y > roomBand.x && p.y < roomBand.y && along / roomBand.z - n < roomBand.w ) {
			float h = fract( sin( n * 12.9898 + floor( p.y / 0.55 ) * 78.233 ) * 43758.5453 );
			c = h < 0.33333 ? roomGoods[ 0 ] : h < 0.66667 ? roomGoods[ 1 ] : roomGoods[ 2 ];
		}
		c *= roomLight * edge.y * ( side ? edge.z : edge.x );
		if ( street && abs( along ) < roomDoor.x && p.y < roomDoor.y ) c = roomStreet;
	}
	gl_FragColor = vec4( c, 1.0 );
}`

// Which room's picture is in the texture and how much of it shows. state {on, share, day}; want: the room that should
// have it (null: none asked for, the last may stay where nobody sees it; a hall's is mirrored everywhere, so it fades). draw(want) draws it.
// cut: the player was moved, nothing to fade between. draw is asked for at most once a call, and only at a share of 0.
export const slot=()=>({on:null,share:0,day:0})
export function step(state,want,{dt=0,day=1,cut=false,draw=()=>{}}={}){
  const move=dt/LOOK.fade
  if(want!==state.on&&(want||state.on?.deep)){
    if(cut)state.share=0
    if(state.share>0&&(state.share=Math.max(0,state.share-move))>0)return state
    state.on=want
    if(!want)return state
    draw(want);state.day=day
    if(cut)state.share=1
    return state
  }
  if(!state.on)return state
  // The doorway's daylight moves slowly: the picture is made again in place.
  if(!state.on.deep&&!state.on.closed&&Math.abs(state.day-day)>LOOK.day){draw(state.on);state.day=day}
  state.share=Math.min(1,state.share+move)
  return state
}
