// B2109: the places of the waste firm's story (docs/waste-story.md): the back terrace of the canteen „Kolmas Kotlet“ on Peterburi tee, the
// yard of boxes by the harbour, Leida's summer house and the clearing in the wood at Kloostrimetsa. Pure: the missions, the page
// (waste-story-street.js) and the tests ask here. In a place's own metres v goes to its front and u to the side.
import {toWorld} from './props-rules.js'
import {inYard,yard} from './waste-firm-places.js'
import {plantSolids} from './waste-plant-rules.js' // B2111
const H=Math.PI/2,r2=n=>Math.round(n*100)/100
export const sites={
  terrass:{x:7432,z:492,a:-H,r:9,name:'Tagumine laud'},
  sadam:{x:1318,z:-1146,a:-H,r:15,name:'Kastihoov'},
  suvila:{x:7076,z:-3602,a:H,r:22,name:'Leida suvila'},
  mets:{x:7194,z:-3760,a:-H,r:26,name:'Talgute lagendik'},
  jaam:{x:7160,z:908,a:0,r:26,name:'Sorteerimisjaam'} // B2111: the city's sorting plant, open to the street north of which it stands
}
// B2111: places of the honest road where nothing of the firm stands between the missions: the field before the school in Lasnamäe and the
// paved square before the arch of the Song Festival Grounds (song-arch.js), v away from its stage.
export const fields={kool:{x:7940,z:-1237,a:0},laul:{x:4088,z:-733,a:1.23}}
// The firm's yard is open ground, though the bundled map still has the old depot there: for the server (mind-ground.mjs, `bare`).
const mid=inYard(-1.2,2.6)
export const yardOpen=[[r2(mid.x),r2(mid.z),28.6,30.8,yard.a]]
// A spot of a place in the world; a: turned so much against looking to its back.
export const at=(id,u,v,a)=>{const s=sites[id]||fields[id],q=toWorld(s.x,s.z,s.a,u,v);return {x:r2(q.x),z:r2(q.z),...a!==undefined&&{a:r2(Math.atan2(Math.sin(s.a+a),Math.cos(s.a+a)))}}}
// What stops a walker: [u, v, wide, deep, high].
export const solids={
  terrass:[[0,-3.25,10.2,.2,2.7],[-5,-1.3,.2,3.8,2.7],[5,-1.3,.2,3.8,2.7],[-1.9,-1.5,1.5,.9,.76],[2.3,-.2,.9,.9,.76],[.4,-2.6,.5,.5,2.1],[4.3,-2.5,.8,.8,1.1],[-4.9,3.1,.16,.16,2.7],[4.9,3.1,.16,.16,2.7]],
  sadam:[[-8,-7,6.1,2.5,2.6],[-8,-9.7,6.1,2.5,2.6],[-1.2,-8.4,2.5,6.1,2.6],[8.6,-6.2,.4,.4,6],[5,-8.6,1.3,1.3,1.1],[6.6,-8.8,1.3,1.3,1.1]],
  suvila:[[-1,-8,9,6.4,3.4],[8.4,-7.4,3.6,3.2,2.7],[-5.2,-3.9,.16,.16,2.6],[3.2,-3.9,.16,.16,2.6],[1,3.4,7.4,1,.76],[-10,-1.2,1,3.4,1.1]],
  mets:[[-12,-3,2.4,1,.9],[-9.2,-3.2,.8,.8,1.1],[13,-9,2.7,4.6,2.6],[-4,-11.5,.5,.5,4]],
  jaam:plantSolids
}
// The same for the server's ground of a mission: its `solid`.
export const ground=(...ids)=>ids.flatMap(id=>solids[id].map(([u,v,w,d])=>{const q=at(id,u,v);return [q.x,q.z,w,d,sites[id].a]}))
