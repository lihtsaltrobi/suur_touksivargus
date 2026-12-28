// B1982: how many pictures a graphics card may have before it, pure for the tests (card-lag.js).
//
// Chrome asks the page for the next picture whether or not the card has done the last ones (requestAnimationFrame knows nothing of
// the page's WebGPU queue). Only when the browser's own pictures wait for the card too, it stops asking (Chromium, viz: DisplayScheduler
// marks the card busy at its limit of swaps, BeginFrameSource lets one more frame through and holds the rest), and asks again when
// everything has been done. A card that needs 50 ms a picture was so given five in 12 ms each, and then the game stood for 240 ms: a
// player's laptop, 19 frames a second in bursts. Here a picture is left out while the card has enough: as many are drawn, but evenly.

// most: so many may always be out: one being drawn, one waiting, so the card never stands idle for want of us. room: more than that only
// while what is out is this much work (ms): a quick screen (144 Hz) has four on their way without being behind, and so has a card that
// keeps up but is told of late (the browser's own work with the orders comes before the card's). silent: no word for so long: the card is asked no longer (a driver at work for seconds, a promise the
// browser never answers), and after `tired` times nothing is held any more, until it answers again. ease: how fast needs follows.
export const lag={most:2,room:52,silent:1000,tired:3,ease:.2}
// out: when each picture that is not done was handed over; first: the number of the first of them; needs: what the card takes for
// one, ms, from answer to answer while it had more to do; last: its last answer.
export const card=()=>({out:[],first:0,quiet:0,held:0,needs:10,last:-1e9})
// Whether this frame may draw.
export function may(s,now){
  const {out}=s
  if(out.length<lag.most||s.quiet>=lag.tired)return true
  // The one it is at may take longer than usual.
  if(Math.max(s.needs,now-Math.max(s.last,out[0]))+(out.length-1)*s.needs<=lag.room)return true
  if(now-Math.max(s.last,out[0])<lag.silent){s.held++;return false}
  s.first+=out.length;out.length=0;s.quiet++
  return true
}
// A picture was handed over; its number, for done().
export function given(s,now){
  if(s.quiet>=lag.tired&&s.out.length>=lag.most){s.first+=s.out.length;s.out.length=0} // (nobody answers: the list must not grow)
  s.out.push(now);return s.first+s.out.length-1
}
// The card has done picture n, and with it all before.
export function done(s,n,now){
  s.quiet=0
  const {out}=s
  if(!out.length||n<s.first)return
  const many=Math.min(out.length,n-s.first+1),took=(now-Math.max(s.last,out[0]))/many
  for(let i=0;i<many;i++)s.needs+=(took-s.needs)*lag.ease
  s.last=now;out.splice(0,many);s.first+=many
}
