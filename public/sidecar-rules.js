// B2276: the sidecar motorcycle of Kihnu: where its wheels, seats and lamps are and how one sits on it and in it. The vehicle's own middle is
// halfway between the wheels, so that what it drives into is as wide as what one sees; the bike stands AT metres to the left of that, the boat
// on its right. Pure: the body is sidecar-art.js, its speed and grip are in motion.js, its seats in seats.js.
export const AT=-.42
// Wheels [x, z, radius]: front, rear, the boat's own a little ahead of the rear one.
export const wheels=[[AT,-.75,.34],[AT,.71,.34],[.74,.55,.34]]
// The middle of the boat and where one sits in it.
export const boat={x:.28,z:.16}
export const paints=[0x2f4a34,0x7a2420,0x24405e,0x3a3d42,0xb5682a]
// The rider's joints (cycle-pose.js settle) on the sprung saddle, the boots on the boards; who sits in the boat has the legs stretched out
// under its nose and a hand on the rim. reach: cycle-rules.js.
export const sitting=reach=>({body:[-.1,0,0],up:-.05,back:.2,legs:[0,1].map(i=>[...reach(.36,.6),(i?1:-1)*.3]),arms:[.95,.3,.16]})
export const inBoat={body:[.16,0,0],up:-.44,back:.02,legs:[0,1].map(i=>[1.8,-.78,(i?1:-1)*-.02]),arms:[.75,.75,.3]}
// Where they stand on Kihnu for anybody, beside a road (© OpenStreetMap contributors): [id, x, z, heading, paint]. The one by the harbour is
// Kihnu Manni's own.
export const standing=[['saar:kihnu',-40903.4,144550.1,-.32,0],['saar:kihnu-sadam',-40909.7,144563,-.54,1],['saar:kihnu-kirik',-42663.9,145617.7,2.78,2],['saar:kihnu-muuseum',-42557.2,145564.3,2.47,0],['saar:kihnu-tuletorn',-43346.7,149649.3,-.05,1],['saar:kihnu-lemsi',-41420.1,145423.7,.82,2]]
