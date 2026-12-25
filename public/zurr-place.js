// B1781: where the story „Udune foto“ stands (zurr-rules.js): a field south of the road from Alu to the Tallinn highway in Rapla
// county, and the north end of the town of Rapla. The road, the field track, the fields and the river are the map's; the stop,
// Ülo's cabin, the silo, the sauna, the bales, the cellar and everybody in them are made up. x, z: metres of the world; a: which
// way a figure or a front looks (facing.js). Pure: for the rules, zurr-art.js and the tests.
export const TILE=300
export const owns=(t,x,z)=>Math.round(x/TILE)*TILE===t.x&&Math.round(z/TILE)*TILE===t.z
export const village={x:3480,z:45930,r:330},town={x:4025,z:47995,r:260} // built while one is this near
export const stop={x:3398.4,z:45843.6,a:.2895}
export const ulo={x:3403.3,z:45841.1,a:.1}
export const photo={x:3338,z:45902}          // where the picture was taken
export const house={x:3415,z:45885,a:.29}    // Ülo's cabin, the dish on its roof
export const bench={x:3414.2,z:45879.2,a:.29} // before it: what may take the dish's place
export const grain={x:3602,z:45926,w:96,d:72,a:0},ring={x:3614,z:45934,r:9,wide:1.7}
export const hilve={x:3549,z:45921,a:-1.6}
export const silo={x:3445,z:45985,r:4.2,h:11.5,a:-1.33} // its door looks east, to the track
export const door={x:3450.2,z:45983.7}
export const barn={x:3423,z:45997,a:-.4},cooler={x:3427.2,z:45990.4}
export const tractor={x:3437,z:45966,a:-1.2}
export const sauna={x:3352,z:45988,a:-1.3},stove={x:3356.6,z:45986.6}
export const ship={x:3398,z:45962,a:.35},wood={x:3401.8,z:45957.6}
export const bales=[[3386,45954,1.2],[3391,45971,.2],[3407,45973,-.7],[3380,45965,.9],[3411,45952,.1]]
export const yard={x:3464,z:45977,a:.24}     // a car waits here
export const table={x:3994,z:47821,a:-1.35}    // Aino's pickles by Tallinna maantee in Rapla
export const cellar={x:4034,z:48008,a:.05},kerb={x:4030,z:47990,a:1.5}
export const grey={x:4004,z:47989,a:-1.6},post={x:4009,z:47995}
// Where Zurr waits again after a part went wrong: at its start, or in the bushes before the town if one had come that far.
export const bush={x:4222,z:47092}
export const inTown=q=>q.z>47440&&q.z<48600&&q.x>3400&&q.x<4500
export const gate={x:3462,z:45953,a:-1.9} // where the two gentlemen fill in Kalju's form
export const safe=35                      // metres from the yard at which the grey car has lost
