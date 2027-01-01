// B1385, B1357: how sharp the picture is drawn. A slow graphics card gets fewer pixels until the game runs
// smoothly, a fast one keeps the full sharpness. Pure rules for quality.js.
export const steps=[1,.84,.7,.58,.48]
export const most=1.6,least=.62
// Pixels drawn for each pixel of the page. device: the screen's own ratio (1.5 on many laptops).
// floor: the fewest (leastFor).
export const ratio=(level,device=1,floor=least)=>{const full=Math.min(most,device||1);return Math.max(Math.min(full,floor),full*steps[level])}
// The last step that still draws fewer pixels than the one before it.
export const last=(device,floor=least)=>{let n=0;while(n<steps.length-1&&ratio(n+1,device,floor)<ratio(n,device,floor)-.01)n++;return n}
// B1837: the tier goes on down to the lowest all the same, since each one also draws fewer things and does less work. It
// used to stop with the pixels: at 2 on a very large screen, at 3 on an ordinary one, however slow the game was.
export const lowest=steps.length-1
// A very large page (over 3.4 million pixels) may go below `least`, to small pixels in all: 2806×1670 kept 1.8 million at
// its last step and ran at 30 frames a second with the processor idle.
export const small=1.3e6
export const leastFor=(w,h)=>Math.min(least,Math.sqrt(small/Math.max(1,w*h)))
// B1582: the drawing buffer holds at most so many pixels, whatever the screen size and ratio. A 3600×1640 window
// drew 5.9 MP (15 MP at ratio 1.6), 4× multisampled, until the integrated graphics ran out of memory and the browser
// took the 3D away. Above the budget the canvas is stretched by CSS, as on a slow card. Each time the browser takes the
// graphics away anyway the budget drops by a quarter of what was drawn then, never below 1280×720; it is remembered
// for a week (quality.js).
export const budget=2560*1440,floor=1280*720,keep=7*864e5
// The ratio at which w×h page pixels fill area pixels.
export const room=(w,h,area=budget)=>Math.sqrt(area/Math.max(1,w*h))
// The screen's own ratio, as far as the budget allows. It goes to ratio() and fit() in place of the screen's.
export const capped=(device,w,h,area=budget)=>Math.min(device||1,room(w,h,area))
// The budget after a loss, with drawn the pixels in the buffer when it happened.
export const shrink=(area,drawn)=>Math.round(Math.min(area,Math.max(floor,Math.min(area,drawn||area)*.75)))
export const remember=(area,now)=>JSON.stringify({area,at:now})
export function recall(text,now){
  try{
    const {area,at}=JSON.parse(text)
    return area>=floor&&area<budget&&now-at>=0&&now-at<keep?area:budget
  }catch{return budget}
}
// B1982: an Xbox (its browser, or the app that asks for ?few). There the game's own work holds the frames up while the
// graphics card idles, so the picture stays sharp whatever the tier; the budget above still holds.
export const strong=(query,agent)=>/(^|[?&])few(&|=|$)/.test(query||'')||/\bXbox\b/.test(agent||'')
// B2350: the app for the Xbox draws with WebGPU, and there the card was at work 18 % of the time at 60 pictures a second (1920×1080), 25 % at
// 2560×1440: it gets as many pixels as the budget holds, up to two for each of the page's. own: how many the screen shows of each: never more than
// those (B2420), since the app lays the picture on the screen pixel by pixel and a larger one was cut to its left upper part.
export const fullest=(w,h,area=budget,own=2)=>Math.min(2,own,room(w,h,area))
export const slow=23,quick=17.6,frames=40
// B1669: the graphics setting in the settings (H). Automaatne finds the tier from the frame times as before;
// the others fix it: Kõrge the sharpest tier with every effect, Keskmine the middle one, Madal the lowest (fewer
// pixels, the costly effects off: every feature that asks the tier, quality.js level(), follows it).
export const presets={auto:null,high:0,medium:2,low:4}
export const presetNames={auto:'Automaatne',low:'Madal',medium:'Keskmine',high:'Kõrge'}
// B1982: the table's own name for it, not the text that was read: a text out of localStorage is another copy of the name, by which V8's
// optimised code never finds its place in the table. It gave up there each time and was made anew, contact.js update() 340 times.
const names=Object.keys(presets)
export const readPreset=text=>names[names.indexOf(text)]??'auto'
// The tier the features use, and the one the pixels are drawn at (as low as this screen allows).
export const tierOf=(choice,auto)=>presets[choice]??auto
export const pixelTier=(choice,auto,device,floor=least)=>presets[choice]==null?auto:Math.min(presets[choice],last(device,floor))
// B1722: a change is followed by settle ms whose frames do not count (the new size and effects cost a frame or two);
// the first try at more sharpness comes after wait ms of calm, and a try the game falls back from within relapse ms
// doubles the wait, up to most of it. A sharper picture and back every ten seconds made the game jerk.
export const settle=2500,relapse=60000,longest=600000
// B1837: soft is the step the pixels are drawn at, never softer than the tier (level). Fewer pixels help only where the
// graphics card is what holds the frames up; on many laptops it is the processor, and the players had a blurred picture
// for nothing. So where the frames are still not quick `pause` ms after the last change, the pixels alone are tried at the
// sharpest step: when the middle of the next `proof` runs is no more than `worse` slower they stay, else they go back,
// the next try is one step more modest and comes after twice the pause.
export const proof=3,worse=.06,pause=15000
export const fresh=(level=0,soft=level)=>({level,soft:Math.min(level,soft),times:[],calm:0,wait:15000,after:0,changed:-Infinity,slowRuns:0,recent:[],trial:null,pause,aim:0,proven:0})
const middleOf=l=>l.slice().sort((a,b)=>a-b)[l.length>>1]
// B1357: a suspended tab supplies no evidence that a sharper picture
// would run well. Keep the chosen level and the backoff from earlier tries.
export function interrupt(s){
  s.times.length=0
  s.calm=0
  s.slowRuns=0
  if(s.trial)s.trial.seen.length=0
  if(s.recent)s.recent.length=0
}
// Whether a frame's time tells how the city runs on this graphics card: not on a fixed setting, not in the first
// seconds while the city is still being built round a newcomer, not in a hidden tab and (B1687) not in a separate room
// (rooms.js, w.game). A room is cheap to draw: its frames sharpened the tier step by step, and coming out the whole
// city was drawn at it, with its effects and recompiled materials, until the judge had stepped back down (seconds of
// half-second frames). A room's time does not count as calm either (interrupt).
export const telling=({fixed=false,since=Infinity,hidden=false,room=false}={})=>!fixed&&since>=5000&&!hidden&&!room
export function fit(s,device,floor=least){
  s.level=Math.max(0,Math.min(lowest,Math.trunc(s.level)||0))
  s.soft=Math.max(0,Math.min(s.level,last(device,floor),Math.trunc(s.soft)||0))
  return ratio(s.soft,device,floor)
}
// B1982: a card that falls behind may hand its frames over in bursts: five in 12 ms each, then one of 240. The middle frame
// said "quick" and the picture was even made sharper, at 19 frames a second on a player's laptop. So a long frame in which the game's own
// work (work, ms) was short counts as the card's, and where such frames take more than `share` of a run's time, the run's average speaks
// instead of its middle. A hitch of the game's own (a street being built) is still no reason.
export const long=50,share=.25
export const cardLate=(ms,work,middle)=>ms>long&&ms>middle*2.5&&work<ms/2
export function paceOf(times,works){
  const middle=times.slice().sort((a,b)=>a-b)[times.length>>1];let sum=0,late=0,n=0
  times.forEach((ms,i)=>{
    const card=cardLate(ms,works[i],middle)
    if(ms>long&&ms>middle*2.5&&!card)return
    sum+=ms;n++;if(card)late+=ms
  })
  return late>sum*share?{pace:Math.max(middle,sum/n),bursts:true}:{pace:middle,bursts:false}
}
// One frame took ms. Returns true when the sharpness should change now. The middle frame of a short run counts,
// so a hitch while the city loads does not. Going sharper is tried only after a calm while, and a try that
// makes the game slow again doubles the wait before the next one.
export function judge(s,ms,now,device=1,floor=least,work=Infinity){
  if(!(ms>0)||ms>400){interrupt(s);return false}
  if(now-(s.changed??-Infinity)<settle){s.times.length=0;return false}
  if(!s.times.length)s.works=[]
  s.times.push(ms);s.works.push(work)
  if(s.times.length<frames)return false
  const {pace:middle,bursts}=paceOf(s.times,s.works);s.times.length=0
  const softest=last(device,floor),change=soft=>{s.soft=Math.min(soft,softest);s.recent.length=0;s.changed=now;return true}
  if(s.trial){
    const {was,from,seen}=s.trial;seen.push(middle)
    if(seen.length<proof)return false
    s.trial=null
    if(middleOf(seen)<=was*(1+worse)){s.changed=now;s.proven=was} // they stay
    else{s.pause=Math.min(longest,s.pause*2);s.aim=s.aim+1<from?s.aim+1:0;return change(from)}
  }
  s.recent.push(middle);if(s.recent.length>proof)s.recent.shift()
  if(middle>quick&&s.soft>s.aim&&s.recent.length===proof&&now-s.changed>=s.pause&&(middle<=slow||s.level>=lowest)){
    s.trial={was:middleOf(s.recent),from:s.soft,seen:[]};s.calm=0;s.slowRuns=0
    return change(s.aim)
  }
  if(middle>slow){
    s.calm=0
    if(s.level>=lowest){
      s.slowRuns=0
      // Much slower on the lowest tier than when the sharp pixels were found free: perhaps the card is the limit here.
      if(s.soft>=Math.min(s.level,softest)||now-s.changed<s.pause||middle<=(s.proven||0)*1.3)return false
      s.pause=Math.min(longest,s.pause*2);return change(s.level)
    }
    // B1722: a little slow (up to 30 ms) has to last three runs in a row (about 2 s) before a step down: a busy street for a
    // moment is no reason. Clearly slow steps down at once, as before.
    s.slowRuns=(s.slowRuns||0)+1
    if((middle<=30||bursts)&&s.slowRuns<3)return false
    s.slowRuns=0
    if(s.after&&now-s.after<relapse)s.wait=Math.min(longest,(s.wait||15000)*2)
    // Far too slow: two steps at once.
    s.level=Math.min(lowest,s.level+(middle>38?2:1));s.after=0;return change(s.level)
  }
  s.slowRuns=0
  if(middle>quick||!s.level){s.calm=0;return false}
  s.calm||=now
  if(now-s.calm<s.wait)return false
  s.level--;s.calm=0;s.after=now;return change(Math.min(s.soft,s.level))
}
