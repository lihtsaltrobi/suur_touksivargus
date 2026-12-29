// B2091: how a launch and a trial go, by the seconds since the server told of them: pure, for yard-launch.js and the tests, so that everybody
// sees the same thing at the same moment. v: metres from the hall's wall along the slip towards the sea, of the ship's middle.
const f=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a))),ease=k=>k*k*(3-2*k)
export const path={quay:16,moored:long=>path.quay+long/2+3}
// party: a crowd, a bottle and music; without it the ship just goes into the water a little sooner.
export function launchOf(t,long,quay,party,to){
  const swing=party?33:0,slide=party?38:26,inside=-long/2-2,waits=quay-long/2-.5
  const out=ease(f(t,7,party?25:22)),go=f(t,slide,slide+8),v0=inside+(waits-inside)*out,end=path.moored(long)
  const v=go>0?waits+(end-waits)*(go<.7?go*go*1.45:.7105+(go-.7)*.965):v0,wet=f(v,quay-1,quay+long*.42),since=t-slide-8
  const q=to||(launchOf.out??={})
  q.open=ease(f(t,2,6.5))*(1-ease(f(t,58,63)));q.v=v;q.wet=wet;q.swing=swing;q.slide=slide;q.wetFrom=3.2
  q.pitch=go>0&&wet<1?.13*Math.sin(Math.PI*Math.min(1,wet+.1)):since>0?.05*Math.sin(since*1.7)*Math.exp(-since*.25):0 // the bow dips first
  q.roll=since>0?.09*Math.sin(since*1.4)*Math.exp(-since*.12):0;q.bob=since>0?.35*Math.sin(since*1.9)*Math.exp(-since*.3):0
  q.splash=wet>0&&wet<1?Math.sin(Math.PI*Math.min(1,wet*.8+.15)):since>0?Math.max(0,.5-since*.25):0
  q.joy=t>slide-.5?t<62?1:0:party&&t>swing&&t<swing+4?1:t>10&&t<14?.3:0
  return q
}
// Out from the moorings, down, back under water, up and home stern first. leaks: water runs out of the hull once it is up;
// motor: the engine gives up on the way home and a line has to do the rest, more slowly.
export function trialOf(t,home,leaks,motor,to){
  const out=ease(f(t,3,19)),back=ease(f(t,24,40)),far=home+34,mid=home+20,q=to||(trialOf.out??={}),stop=47
  const last=motor?(t<stop?.42*ease(f(t,42,stop)):.42+.58*ease(f(t,52,61))):ease(f(t,42,56))
  q.v=t<24?home+(far-home)*out:t<42?far+(mid-far)*back:mid+(home-mid)*last
  q.down=ease(f(t,17,23))*(1-ease(f(t,36,41)));q.back=t>24
  q.pitch=.1*Math.sin(Math.PI*f(t,17,23))-.12*Math.sin(Math.PI*f(t,36,41));q.roll=.025*Math.sin(t*1.1)+(leaks>2&&t>41?.05:0)
  q.leak=leaks>0&&t>40&&t<58?1:0;q.stop=stop;q.smoke=!!motor&&t>stop-2&&t<56
  q.joy=t>2&&t<6?.3:t>41&&t<57?leaks||motor?.1:1:0
  return q
}
// Paper bits thrown up from both sides of the slip: where the i-th is after so many seconds. No two alike, none remembered.
const mix=(i,k)=>{const v=Math.sin(i*12.9898+k*78.233)*43758.5453;return v-Math.floor(v)}
export function confettiAt(i,t,to){
  const side=i%2?1:-1,late=mix(i,1)*1.2,s=Math.max(0,t-late),up=6+4*mix(i,2),rise=Math.min(s,.9),fall=Math.max(0,s-.9)
  to.x=side*(6-3.5*Math.min(1,s*.8)*(.4+mix(i,3)))+.8*Math.sin(s*1.7+i)+mix(i,6)*2-1;to.z=(mix(i,4)-.5)*12+.5*Math.sin(s*1.3+i*2)
  to.y=1.4+up*(rise-.45*rise*rise)-fall*(.55+.35*mix(i,5));if(s<=0||to.y<.03)to.y=s<=0?-9:.03
  to.a=to.y>.04?s*(3+4*mix(i,7)):1.57;to.b=to.y>.04?s*(2+3*mix(i,8)):0
  return to
}
// The yard's own march, for this game: sixteenths at 100 beats a minute, eight bars in F, a brass tune over an oom-pah.
const notes=[[65,4],[69,4],[72,6],[74,2],[72,4],[69,4],[65,8],[67,4],[70,4],[74,6],[76,2],[74,4],[70,4],[67,8],[69,4],[72,4],[77,6],[76,2],[74,4],[72,4],[70,8],[72,4],[74,2],[76,2],[77,4],[72,4],[77,12],[0,4]]
const line=[];for(const [n,d] of notes){line.push({n,d});for(let i=1;i<d;i++)line.push(null)}
const chords=[53,53,55,48,53,53,55,48,53,53,58,58,48,48,53,53]
export const bars=line.length
export function tune(n){
  const i=n%line.length,out=[],root=chords[Math.floor(i/line.length*chords.length)],beat=n%8,q=line[i]
  if(beat===0)out.push({v:'bass',n:root-12,g:.5,d:4},{v:'kick',g:.45});if(beat===4)out.push({v:'bass',n:root-5,g:.42,d:4},{v:'snare',g:.16},{v:'keys',n:[root+7,root+12,root+16],g:.14});if(n%2===0)out.push({v:'hat',g:.04})
  if(q?.n)out.push({v:'voice',n:[q.n-12,q.n],g:.34,d:q.d*.9});if(q?.n&&n>=line.length)out.push({v:'whistle',n:q.n+12,g:.07,d:q.d*.85})
  return out
}
