// B1249: what the roads and the ground look like while the driver still builds their real program (stand-in.js). Pure.
// The real one is the largest of the game and takes the driver seconds; till then patient.js left them out of the picture,
// and the city stood on grass or on nothing. The stand-in takes a small unlit program: the mesh's own colours or its map,
// in the light that falls on open flat ground, wet as the streets are and in winter under snow, so that the swap to the
// real one is a gain in detail and not a flash.
// sun: the share of the sun's light it counts (streets lie half in the shade of the houses), wet: how much darker soaked
// ground is (wet-rules.js GROUPS: a road .5, the lawns nothing), snow: what lies on it in winter and how much of it.
// B1982: a house's walls too: their program is as large (13 to 28 s with an empty shader cache), and balconies and window frames hung
// in the air till then. sky: the share of the open sky's light an upright face has.
export const LOOKS={
  road:{sun:.6,wet:.45,snow:[.46,.46,.45],lies:.75},
  wall:{sun:.5,wet:.2,sky:.62,snow:[1,1,1],lies:0},
  ground:{sun:.75,wet:0,snow:[.76,.8,.86],lies:.86},
}
// The light (a radiance, linear) of a white flat face under open sky. up: the fill sky's irradiance on it (skylight-rules.js
// irradianceAt, or the hemisphere light's sky colour), sun: the sun's colour times its strength, height: its sine.
export const lit=(look,up,sun,height,wet=0)=>up.map((v,i)=>(v*(look.sky??1)+sun[i]*Math.max(0,height)*look.sun)/Math.PI*(1-look.wet*Math.min(1,Math.max(0,wet))))
