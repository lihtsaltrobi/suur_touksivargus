// B2135 part 3: Laksu- ja Molliameti maja (plugins/laksuamet), the Amet's house on Liivalaia: a made-up sign, a hall with a ticket
// machine, a board of numbers, four counters with big and very polite officials, and rows of chairs. Take a number, wait to be
// called, go to that counter: the official opens e-Laks (the declaration, paying, putting a bill off). Pure, for the room and the tests.
// x to the right and z towards the street, metres from the middle of the hall. A person looks along -sin a, -cos a: an official at
// a = PI faces the hall.
export const amet={name:'Laksu- ja Molliamet',street:'Liivalaia 33',door:{x:1239.46,z:1033.75}} // open ground before Liivalaia 33 (OSM)
export const hall={X:10,Z:7,H:4.4,spawn:{x:0,z:5.4,a:0},exit:{x:0,z:6.8}}
export const machine={x:-6.2,z:4.6,r:1.6} // where E takes a number
export const board={x:0,y:3.2,z:-6.8} // the numbers called, over the counters
// The counters along the back wall, the official behind each, the spot before it where E is answered.
export const counters=[-6,-2,2,6].map((x,i)=>({n:i+1,x,z:-4.6,official:{x,z:-5.5,a:Math.PI},front:{x,z:-3.6},r:1.4}))
export const chairs=[-1,1].flatMap(row=>[-4.5,-3.3,-2.1,2.1,3.3,4.5].map(x=>({x,z:row*1.1+1.4})))
// A number is called after this many seconds of waiting, about; a called number waits at its counter this long.
export const queue={wait:[6,14],keep:60}
export const ticket=n=>'A'+String(n%1000).padStart(3,'0')
// The officials' words: each greets, says what is to be done and thanks.
export const officials=[
  {name:'Ametnik Lauri Laks',hello:'Tere päevast! Palun istuge. Mina olen väga viisakas.'},
  {name:'Ametnik Mall Moll',hello:'Tere tulemast! Kas tulite maksma või ainult ilusat ilma vaatama?'},
  {name:'Ametnik Tiit Trahv',hello:'Tervist! Ärge muretsege, ma olen suur, aga õrn.'},
  {name:'Ametnik Kai Kviitung',hello:'Tere! Kviitungid on minu armastus. Kuidas saan aidata?'}]
export const words={
  take:'Võta järjekorranumber',taken:n=>'Teie number on '+n+' · palun oodake',called:(n,k)=>'Number '+n+' · lett '+k,
  wait:n=>'Ootad · sinu number '+n,go:k=>'Sinu number on ekraanil · mine lette '+k,
  served:'Ametnik avab e-Laksi: deklaratsioon, tasumine ja ajatamine',
  wrong:'Palun oodake oma numbrit. Väga viisakalt.',
  poster:['MAKS ON ARMASTUSE KEEL','AUS MAKSUMAKSJA ON ILUS','LAKS · MOLL · KVIITUNG']}
export const atSpot=(p,s,r=s.r)=>!!p&&Math.hypot(p.x-s.x,p.z-s.z)<=r
