// B2213: the music of the bar, our own, made of short figures for the stage's instruments (stage-audio.js): one song for each kind of performer and
// three quiet records for when nobody plays. It runs on the server's clock, so that everybody in the room hears the same bar. Pure.
const roots={A:45,B:47,C:48,D:50,E:52,F:41,G:43},minor=n=>[n+12,n+15,n+19],major=n=>[n+12,n+16,n+19]
const chord=c=>{const r=roots[c[0]];return {r,n:c[1]==='m'?minor(r):major(r)}}
// A line of notes for the melody: "e4:4" with the length in sixteenths, "-:4" a rest.
const names={c:0,d:2,e:4,f:5,g:7,a:9,b:11}
const tune=s=>{const m=new Map();let at=0;for(const q of s.split(' ')){const [n,d]=q.split(':');if(n!=='-')m.set(at,{n:12*(+n.at(-1)+1)+names[n[0]]+(n[1]==='#'?1:n[1]==='b'?-1:0),d:+d});at+=+d}return {m,long:at}}
export function song(bpm,bars,melody,{v='voice',g=.1,beat,every=1}){
  const cs=bars.split(' ').map(chord),t=tune(melody),n=cs.length*16
  return {bpm,step:15/bpm,events(i){const k=i%n,s=k%16,c=cs[k>>4],out=beat(s,c,k>>4,Math.floor(i/n)),m=Math.floor(i/t.long)%every===0&&t.m.get(i%t.long);if(m)out.push({v,n:m.n,d:m.d,g});return out}}
}
const at=(s,...l)=>l.includes(s)
export const songs={
  // Kitarri-Kaja: a slow song in three verses.
  ballaad:song(76,'Am F C G Am F G Am','a4:6 c5:2 b4:4 a4:4 -:4 f4:4 g4:4 a4:4 g4:6 e4:2 c4:8 -:4 d4:4 g4:8 a4:6 c5:2 b4:4 a4:4 f4:4 a4:4 g4:8 -:4 g4:4 e4:4 g4:4 a4:12 -:4',{every:2,beat:(s,c)=>s%4===0?[{v:'pluck',n:s?c.n[(s/4)%3]:c.r,d:10,g:.09}]:at(s,2,6,10,14)?[{v:'pluck',n:c.n[((s-2)/4)%3],d:6,g:.055}]:[]}),
  // Tuuleveski Kolmik: a polka.
  polka:song(118,'G G D G C G D G','g4:2 b4:2 d5:2 b4:2 g4:2 b4:2 d5:4 e5:2 d5:2 b4:2 g4:2 a4:4 b4:4 a4:2 b4:2 a4:2 f#4:2 d4:4 a4:4 b4:2 a4:2 g4:2 f#4:2 g4:8 c5:2 e5:2 g5:2 e5:2 c5:4 e5:4 d5:2 b4:2 g4:2 b4:2 d5:8 a4:2 c5:2 b4:2 a4:2 f#4:4 d4:4 g4:4 b4:4 g4:8',{v:'keys',g:.12,beat:(s,c)=>[...at(s,0,8)?[{v:'kick',g:.45},{v:'bass',n:s?c.r+7-(c.r>45?12:0):c.r,d:3,g:.2}]:[],...at(s,4,12)?[{v:'pluck',n:c.n,d:3,g:.05,strum:.008},{v:'hat',g:.09}]:[]]}),
  // DJ Külmkapp: everything on the beat.
  kylm:song(122,'Am Am F G','a4:3 a4:3 c5:2 -:8 a4:3 g4:3 e4:2 -:8 f4:3 f4:3 a4:2 -:8 g4:3 b4:3 d5:2 -:8',{v:'keys',g:.09,every:2,beat:(s,c,bar,turn)=>[...s%4===0?[{v:'kick',g:.8}]:[],...s%4===2?[{v:'hat',g:.18},{v:'bass',n:c.r-12,d:2,g:.3}]:[{v:'hat',g:.06}],...at(s,4,12)?[{v:'snare',g:.22}]:[],...at(s,0,3,10)?[{v:'keys',n:c.n,g:.055+(turn%4>1?.02:0)}]:[]]}),
  // Vile-Volli: he whistles, the record keeps time.
  vile:song(104,'C Am F G C Am G C','e5:4 g5:4 e5:2 d5:2 c5:4 a4:4 c5:4 e5:8 f5:4 e5:4 d5:2 c5:2 a4:4 g4:4 b4:4 d5:8 e5:4 g5:4 e5:2 d5:2 c5:4 a4:4 c5:4 e5:8 d5:4 b4:4 g4:4 b4:4 c5:12 -:4',{v:'whistle',g:.12,beat:(s,c)=>[...at(s,0,8)?[{v:'bass',n:c.r-12,d:4,g:.16}]:[],...at(s,4,12)?[{v:'keys',n:c.n,g:.045}]:[]]}),
  // Kadunud Kaarel: something creeps, something falls.
  trikk:song(92,'Am Dm Am E','a3:2 -:2 c4:2 -:2 e4:2 -:2 d#4:2 -:2 d4:2 -:2 f4:2 -:2 a4:8 e4:2 -:2 c4:2 -:2 b3:2 -:2 a3:2 -:2 g#3:4 b3:4 e4:8',{v:'keys',g:.13,beat:(s,c)=>[...at(s,0,6,8,14)?[{v:'bass',n:c.r-12,d:2,g:.17}]:[],...s===12?[{v:'snare',g:.05}]:[]]}),
  // Ansambel Märg Müts: four songs, all fast.
  muts:song(152,'E E A E B A E B','e4:4 g4:2 a4:4 g4:2 e4:4 e4:4 g4:2 b4:2 a4:8 a4:4 c5:2 a4:4 g4:2 e4:4 -:4 e4:4 d4:4 e4:4 b4:6 a4:2 b4:8 a4:6 g4:2 a4:8 e4:4 g4:2 a4:4 g4:2 e4:4 -:16',{v:'voice',g:.13,every:2,beat:(s,c)=>[...at(s,0,6,8)?[{v:'kick',g:.65}]:[],...at(s,4,12)?[{v:'snare',g:.3}]:[],...s%2===0?[{v:'hat',g:.1},{v:'pluck',n:[c.r-12,c.r-5],d:2,g:.07}]:[]]}),
  // Records for when nobody performs, one for each kind of evening.
  jutt:song(72,'C Am Dm G','-:8 e5:4 g5:4 a5:12 -:4 -:8 f5:4 e5:4 d5:12 -:4',{v:'keys',g:.045,every:2,beat:(s,c)=>[...s===0?[{v:'pad',n:c.n,d:16,g:.035},{v:'bass',n:c.r-12,d:8,g:.12}]:[],...at(s,4,10,12)?[{v:'hat',g:.03}]:[]]}),
  mang:song(96,'F Dm G C','a4:4 -:4 c5:4 -:4 d5:4 c5:4 a4:8 g4:4 -:4 b4:4 -:4 c5:16',{v:'keys',g:.05,every:2,beat:(s,c)=>[...at(s,0,10)?[{v:'bass',n:c.r-12,d:3,g:.14}]:[],...at(s,4,12)?[{v:'hat',g:.06},{v:'keys',n:c.n,g:.035}]:[]]}),
  tants:song(116,'Am F C G','-:16 e5:2 e5:2 d5:4 c5:8 -:16 d5:2 d5:2 c5:4 b4:8',{v:'keys',g:.07,every:2,beat:(s,c)=>[...s%4===0?[{v:'kick',g:.6}]:[],...s%4===2?[{v:'hat',g:.13},{v:'bass',n:c.r-12,d:2,g:.24}]:[],...at(s,4,12)?[{v:'snare',g:.14}]:[]]})
}
// The song of a moment: 45 s of it, then a breath in which people clap. o gets {song, key, from, clap}. now: the server's clock, seconds.
export const LAP=52,PLAY=45
export function songAt(key,now,o){const from=Math.floor(now/LAP)*LAP,q=songs[key];o.song=q;o.key=key+from;o.from=from;o.step=q?.step;o.events=q?.events;o.clap=now-from>=PLAY;return o}
