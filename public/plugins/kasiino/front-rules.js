// B2084: the street side of the casino Kuldne Tamm, pure: the walls of the corner house it stands in (map metres, as one walks along them with the
// house on the left), where the door and the marker are. For front.js, index.js, the server and the tests.
export const walls=[[1949,491.2],[1948.5,485.2],[1952,481.7],[1959.5,478.7],[1962.5,470.7]]
// A wall as a place: its middle, how long it is, and a: the turn whose +z looks away from the house.
export const faces=walls.slice(1).map(([x1,z1],i)=>{const [x0,z0]=walls[i],dx=x1-x0,dz=z1-z0,l=Math.hypot(dx,dz);return {x:(x0+x1)/2,z:(z0+z1)/2,w:l,a:Math.atan2(dz/l,-dx/l)}})
export const entrance=faces[2]
export const spot=(f,u,v)=>({x:f.x+u*Math.cos(f.a)+v*Math.sin(f.a),z:f.z-u*Math.sin(f.a)+v*Math.cos(f.a)})
export const marker=spot(entrance,0,2.7)
// The night club the map data had in this house: the casino is there now (server/geo.mjs leaves it out).
export const oldPlace=156743
export const H=4.35 // how high the casino's own front is
