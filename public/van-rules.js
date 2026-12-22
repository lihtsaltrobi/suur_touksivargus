// B1820: the panel van (tools/blender/van.py): which paint it wears and what is written on it. Pure, for vehicles-art.js,
// far-cars.js, acts.js, patrol.js, van-art.js and the tests.
// The courier's gold wears the parcel and the speed lines; a van nobody painted is the courier's. In any other paint it
// is a plain van.
export const vanGold=0xffac20,unpainted=0x3458ee // vehicles-art.js defaultPaint
export const vanPaint=color=>color==null||color===unpainted?vanGold:color
// The vans in the traffic (trucks-rules.js load picks): half of them the courier's, then white, silver and dark ones.
export const vanPaints=[vanGold,vanGold,vanGold,vanGold,0xf1f1ec,0xf1f1ec,0xc3c9cf,0x3a3f47]
// The blue bar on the roof of the police van and the ambulance: where its lamps flash (patrol.js flash): x, y, z.
export const bar=[.43,2.41,-.62]
// Lettering: [centre, half of the width, half of the height, part of the picture] (patrol.js letters).
// Police: 1 the word over the stripes, 0 the word alone, 2 the stripes. Ambulance: 1 the word, 0 the same in a mirror.
const side=(x,y,z,w,h,lean,part)=>[1,-1].map(d=>[[d*x,y,z],[0,0,-d*w],[-d*lean*h,h,0],part])
export const plates={
  PatrolVan:[...side(.995,.86,0,.98,.2,.01,1),[[0,1.165,-2.13],[-.56,0,0],[0,.094,.105],0],[[0,1.195,2.40],[.52,0,0],[0,.075,-.004],0],[[0,.668,2.40],[.76,0,0],[0,.065,0],2]],
  Ambulance:[...side(.974,1.4,1.13,.86,.15,.06,1),[[0,1.165,-2.13],[-.5,0,0],[0,.094,.105],0],[[0,2.075,2.33],[.5,0,0],[0,.09,-.012],1]]
}
