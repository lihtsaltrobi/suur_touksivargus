// B2378: small things of Hiiumaa's places for old-farm-kit.js's Sheet: crosses of twigs and of boards, heaps of fallen twigs. Pure geometry: no three.js.
import {colours} from './old-farm-kit.js'

// The bark of each wood of hiiu-cross-rules.js: pine, birch, juniper; the grass or root that binds two twigs.
export const bark=[[0x8a6a50,0x7a5c46],[0xd9d5c8,0xbfb8a8],[0x77624e,0x67533f]]
const TIE=0xb3a06a,PAINT=[0xdcdad0,0x5f86ad,0x8c8579]
// A cross of height h at x,y,z, turned by a and leaning; look: a wood, or 3 to 5 boards painted white, blue or left grey.
export function cross(s,x,y,z,a,h,lean,look,snow=false){
  s.frame(x,y,z,a)
  if(look>2){
    const c=PAINT[look-3],w=.07+.02*h;s.box(c,-lean*h*.5,h*.5-.1,0,w,h+.2,.04,0,lean,.95+.1*s.r());s.box(c,-lean*h*.7,h*.7,.03,h*.52,w,.035,0,lean,.9+.1*s.r())
    if(snow)s.box(colours.snow,-lean*h*.7,h*.7+w*.6,.03,h*.5,.03,.07,0,lean);return
  }
  const r=s.r,[c,c2]=bark[look],w=.008+.012*h,bend=(r()-.5)*.12*h,top=-lean*h,k=.9+.2*r(),f=.62+.14*r(),b=h*(.2+.1*r()),t=(r()-.5)*.3,m=[top*f+bend,h*f,w]
  s.pole(c,[0,-.08,0],[top*f+bend,h*f,0],w,4,k);s.pole(c,[top*f+bend,h*f,0],[top,h,0],w*.72,4,k)
  s.pole(c2,[m[0]-b,m[1]-b*t,m[2]*1.6],[m[0]+b*1.05,m[1]+b*t,m[2]*1.6],w*.8,4,k);s.box(TIE,...m,w*3.2,w*3.6,w*4.4,0,.5)
  if(snow&&h>.5)s.box(colours.snow,m[0],m[1]+w*1.4,m[2]*1.6,b*1.7,.018,w*2.2)
}
// Fallen twigs of a wood swept together beside the path.
export function heap(s,x,y,z,wood,snow=false){
  s.frame(x,y,z,0);const r=s.r,c=bark[wood]
  for(let i=0;i<34;i++){const a=r()*6.28,l=.35+.45*r(),d=.45*r(),b=r()*6.28,h=.03+.3*(1-d/.45)*r(),u=Math.cos(b)*d,v=Math.sin(b)*d,q=(r()-.5)*.16;s.pole(c[i%2],[u-Math.cos(a)*l,Math.max(.01,h-q),v-Math.sin(a)*l],[u+Math.cos(a)*l,Math.max(.01,h+q),v+Math.sin(a)*l],.009+.011*r(),3,.8+.4*r())}
  if(snow)s.lathe(colours.snow,0,0,[[.16,.42],[.27,.24],[.3,.05]],7,.3)
}
