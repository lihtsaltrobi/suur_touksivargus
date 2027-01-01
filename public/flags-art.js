// B1535: small flags on staffs for buses, trolleybuses and trams: two on the front roof corners.
import {group,cyl} from './art.js'
import {mounts,staff,flagSize} from './flags-rules.js'
import {flag} from './cloth-flags.js'

// Two staffs on the front roof corners of a section L metres long, leaning a little out and forward:
// the guest's on the right (+x, the doors' side), Estonia's on the left.
// back: how far behind the front, on the flat of the roof (B1821). B2386: their cloth is in the wind of the drive (cloth-flags.js).
export function dress(g,guest,L,back=.32){
  const root=group(g)
  for(const {flag:look,side} of mounts(guest)){
    const s=group(root,side*(back>.5?.88:1.02),2.97,-L/2+back);s.rotation.set(-.14,0,-side*.16)
    cyl(s,0xd5d8dc,0,staff/2,0,.018,staff,.018)
    flag({on:s,at:[0,staff-.01,0],size:flagSize,mast:.009,look,moves:true,high:3.5})
  }
  return {g:root,guest}
}
