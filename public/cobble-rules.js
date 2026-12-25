// B1646: the cobbles' pattern: rounded stones on a jittered grid. B1231: their joints lie deeper than their tops, so from
// the side the near stone hides its joint's near edge and the far stone's side shows (parallax mapping). Pure, for
// winter.js and the tests. No height map and no second search: at a pixel only the three nearest stones matter (three meet
// in a corner), and how deep the surface lies at a place follows from how near it is to the joint between the nearest two. Lengths are in stones.
import {PAVING} from './ground-detail-rules.js'

const F=v=>Number(v).toFixed(4),{gap,tone,dome,grey,brown,gaps}=PAVING.cobbles
// depth: how far the joint's floor lies under the tops (0.2 of a 15 cm stone: 3 cm). round: from this far off the joint's
// middle a stone is at its full height. most: how far the look may slide however flat it is, short enough that the
// nearest stones stay the nearest ones. dark: how much of the light is lost on the joint's floor. steps: places looked at on the way down. fade: the stones a pixel spans at which
// the depth begins to go and is gone, before the pattern itself does (cobbles() near).
export const DEEP={depth:.2,round:.24,most:.3,steps:5,fade:[.1,.3],dark:.5}
const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)}
// How deep the surface lies (0 a stone's top, 1 the joint's floor) at y from the middle of the joint.
export const depthAt=y=>1-smooth(y/DEEP.round)
// Where the look goes on the way from the tops to the joint's floor: way, the ground it covers for each metre down.
export function slideOf([x,z]){
  const s=[x*DEEP.depth,z*DEEP.depth],l=Math.hypot(...s),k=l>DEEP.most?DEEP.most/l:1
  return [s[0]*k,s[1]*k]
}
// The share of the slide at which the look meets the surface; stones: from the place to the nearest stones' middles.
export function meets(stones,slide){
  const deep=t=>{const [a,b]=stones.map(r=>Math.hypot(r[0]-slide[0]*t,r[1]-slide[1]*t)).sort((a,b)=>a-b);return depthAt(.5*(b-a))}
  let over=deep(0)
  if(over<=0)return 0
  for(let i=1;i<=DEEP.steps;i++){
    const t=i/DEEP.steps,left=deep(t)-t
    if(left<=0)return (i-1+over/(over-left))/DEEP.steps
    over=left
  }
  return 1
}
// The same for the shaders. Needs grain() (winter.js).
export const cobbleGLSL=`
      // How far a place is from the joint, by its ways to the three nearest stones' middles.
      float cobbleEdge(vec2 r1,vec2 r2,vec2 r3){vec3 l=vec3(length(r1),length(r2),length(r3));float a=min(l.x,min(l.y,l.z)),c=max(l.x,max(l.y,l.z));
        return .5*(l.x+l.y+l.z-c-2.*a);}
      float cobbleDepth(vec2 r1,vec2 r2,vec2 r3){return 1.-smoothstep(0.,${F(DEEP.round)},cobbleEdge(r1,r2,r3));}
      // p in stones, slide the ground the look covers down to the joint's floor (0: flat): the seed of the stone, its
      // distance to the joint in stones, the offset from its middle; at: how deep the place lies (0 a top, 1 the floor).
      vec4 cobble(vec2 p,vec2 slide,out float at){vec2 ip=floor(p),fp=fract(p),r1=vec2(9.),c1=vec2(0.),r2=r1,c2=c1,r3=r1,c3=c1;float d1=99.,d2=99.,d3=99.;
        for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 o=vec2(float(i),float(j)),c=ip+o;
          vec2 r=o+.5+.4*(vec2(grain(c+.5),grain(c+vec2(51.5,29.5)))-.5)-fp;float d=dot(r,r);
          if(d<d1){d3=d2;r3=r2;c3=c2;d2=d1;r2=r1;c2=c1;d1=d;r1=r;c1=c;}else if(d<d2){d3=d2;r3=r2;c3=c2;d2=d;r2=r;c2=c;}else if(d<d3){d3=d;r3=r;c3=c;}}
        at=0.;
        if(dot(slide,slide)>1e-6){
          float over=cobbleDepth(r1,r2,r3);at=over>0.?-1.:0.;
          for(int i=1;i<=${DEEP.steps};i++)if(at<0.){
            float t=float(i)*${F(1/DEEP.steps)},left=cobbleDepth(r1-slide*t,r2-slide*t,r3-slide*t)-t;
            if(left<=0.)at=t-${F(1/DEEP.steps)}*(1.-over/max(over-left,1e-5));
            over=left;
          }
          if(at<0.)at=1.;
          r1-=slide*at;r2-=slide*at;r3-=slide*at;
        }
        float edge=cobbleEdge(r1,r2,r3);
        if(dot(r2,r2)<dot(r1,r1)){r1=r2;c1=c2;}
        if(dot(r3,r3)<dot(r1,r1)){r1=r3;c1=c3;}
        return vec4(grain(c1+vec2(7.5,3.5)),edge,-r1);}
      // A cobbled surface at p (stones), a the stones a pixel spans, way the ground (along p's axes) the look covers for
      // each metre down: its colour, how its domed stones tilt the light (along p's axes) and the share of joint; far off
      // the stones' mean with their joints.
      vec3 cobbles(vec2 p,float a,vec2 way,out vec2 tilt,out float gap){
        vec3 grey=vec3(${grey.map(F).join(',')}),brown=vec3(${brown.map(F).join(',')}),gaps=vec3(${gaps.map(F).join(',')});
        float near=1.-smoothstep(.12,.4,a),share=${F(Math.min(.5,gap*1.9))};
        vec3 far=mix(mix(grey,brown,.4),gaps,share);tilt=vec2(0.);gap=share;
        if(near<.001)return far;
        vec2 slide=way*${F(DEEP.depth)};
        slide*=min(1.,${F(DEEP.most)}/max(length(slide),1e-4))*(1.-smoothstep(${F(DEEP.fade[0])},${F(DEEP.fade[1])},a));
        float at;vec4 c=cobble(p,slide,at);float h=c.x,h2=fract(h*7.13+.21),g=${F(gap/2)},aa=max(a,.002);
        gap=1.-smoothstep(g-aa,g+aa,c.y);
        float rim=.72+.28*smoothstep(0.,.16,c.y-g);
        vec3 stone=mix(grey,brown,h2*h2)*(1.+${F(tone)}*(h-.5))*rim*(1.-.25*dot(c.zw,c.zw));
        tilt=c.zw*2.*${F(dome)}*near*(1.-gap);
        return mix(far,mix(stone*(1.-${F(DEEP.dark)}*at),gaps,gap),near);}`
