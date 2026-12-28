// B2014: act I, mission 1 „Öövahetus“ (docs/story.md): the night shift of the scooter brigade on Soo tänav. The right scooter
// among those that look like it, a neighbour who wants less blinking, one scooter that rides off by itself, and the wrong
// number on the roof of the van. What the kinds of work are: public/mission-tricks.js.
const at=(x,z,a)=>({x,z,...a!==undefined&&{a}})
// The two pavements of Soo tänav by x, from the map; the scooters stand at their house side.
const line=(pts,x)=>{for(let i=1;i<pts.length;i++)if(x<=pts[i][0]||i===pts.length-1){const [a,b]=[pts[i-1],pts[i]];return Math.round((a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]))*10)/10}}
const north=x=>line([[-100,-937.4],[-55.6,-927.8],[-23.3,-920.2],[-8.9,-917.8],[3.9,-915.9],[60,-914.2]],x)
const south=x=>line([[-100,-929.9],[-50,-918.5],[-23,-913],[3.9,-909.2],[60,-908]],x)
const n=(x,no)=>({...at(x,north(x),2.9),no}),s=(x,no)=>({...at(x,south(x),-.25),no})
const items=[n(-6,'4071'),s(4,'0417'),n(-16,'0471'),s(-10,'7014'),n(-26,'1047'),s(-19,'4710'),n(-38,'0147'),s(-27,'0741'),n(-46,'1407'),s(-41,'4017'),n(-54,'1704'),s(-57,'0714'),
  s(20,'4170'),n(33,'1740'),s(38,'7041'),n(52,'7104'),n(-72,'7410'),s(-84,'4701')]
const no=q=>items.find(o=>o.no===q),without=(...l)=>items.filter(o=>!l.includes(o.no))
const calm=['1047','4710','0147','0741','1407','4017','7014','4071','1704','0714'].map(no) // under Linda's balcony
const van={id:'buss',type:'Van',...at(17,-923.5,2.9),color:0x2f9e6b}
// Round the block, the way the streets go.
const block=[at(-16,-917.6),at(3.9,-912.4),at(30,-911.6),at(60,-910.6),at(85,-906),at(77,-886),at(66,-862),at(54,-833),at(48,-820),at(50,-808),at(54,-797),at(44,-775),at(33,-750),at(25,-732),at(7,-749),at(-17,-770),at(-46,-796),at(-75,-820.5),at(-66,-836),at(-60,-852),at(-52,-893),at(-46.5,-920.5)]

export const mission={
  id:'oovahetus',act:1,
  title:'Öövahetus',line:'Vaheta tõuksidel akud numbri järgi. Rasmus ütleb, et see on lihtne.',
  start:{...at(9,-914.5,.5),label:'Soo tänav'},minutes:12,people:[1,6],pay:120,hour:2.5,
  with:['rasmus'],
  folk:{
    tauri:{name:'Tauri',voice:'m2',look:1,profile:{model:0,skin:0,hair:0,hairColor:4,gear:0,bag:3,tall:7,mass:10,coat:0x2c4a63,scarf:1,fit:[9,2,1,2,2,2]}},
    linda:{name:'Linda',voice:'w2',look:2,profile:{model:1,skin:2,hair:3,hairColor:6,gear:0,bag:3,jewel:1,coat:0xc46a8c,tall:1,mass:6,fit:[7,0,4,10,1,10]}}
  },
  steps:[
    {id:'akud',text:'Tõuksidel tuleb akud vahetada',cp:at(9,-914.5,.5),cars:[van],
      stand:[{who:'linda',at:{...at(-32.9,-915.3,-.26),up:2.9}}],
      scene:{at:at(24,-922,1.3),told:'Tauri andis brigaadile paberi numbritega. Rasmus luges selle läbi ja sai kohe valesti aru.',
        cast:[{who:'tauri',at:[-.45,1.3],face:[0,-1.6]},{who:'rasmus',at:[.75,.9],face:[-.45,1.3]}],
        shots:[
          {cut:{pos:[2.2,1.95,.3],look:[-.1,1.35,1.1]},dur:5},
          {cut:{pos:[-.1,1.7,-.5],look:[-.45,1.5,1.3]},dur:4}
        ],
        lines:[
          {who:'tauri',text:'Siin on numbrid. Vahetage akud ainult nendel. Ainult nendel, Rasmus.'},
          {who:'rasmus',text:'Tauri, ma olen seda tööd teinud kolm nädalat. Ma tunnen neid nägupidi.'},
          {who:'tauri',text:'Neil ei ole nägu. Sellepärast ongi number.'}
        ]},do:[
      {kind:'swap',text:'Vaheta akud numbri järgi',items,want:['0417','4017','1047','7041','4170','1704','7410','1740','0741'],n:[4,1],from:at(11.5,-918.6,.1),secs:2.5,most:4,
        lost:'Terve Soo tänav on ärkvel. Rasmus tervitab kõiki.',
        talk:[{who:'rasmus',text:'Täis aku võta kaubiku kõrvalt. Number on tõuksi kohal, loe see kaks korda läbi.',wait:1},{who:'rasmus',text:'Null neli üks seitse on seal. Või seal. Neid on siin palju.',wait:4}],
        quips:{
          wrong:[{who:'rasmus',text:'Ei, see on teine. Ta lihtsalt näeb samasugune välja nagu kõik.'},{who:'linda',text:'Kes seal piiksub? Kell on nii palju, et ma ei hakka ütlemagi!'},{who:'rasmus',text:'Peaaegu! Numbrid olid õiged, järjekord oli loominguline.'}],
          right:[{who:'rasmus',text:'Näed, rohkem ta ei vingu.'},{who:'rasmus',text:'Tubli. Tõuks, ma mõtlesin tõuksi.'},{who:'rasmus',text:'Selle kohta ütles vend: üks aku korraga.'}]
        }}
    ]},
    {id:'linda',text:'Linda tahab vähem vilkumist',cp:at(-20,-916.5,1.2),cars:[van],
      stand:[{who:'linda',at:{...at(-32.9,-915.3,-.26),up:2.9}}],do:[
      {kind:'blink',text:'Tee vilkujad vait',spots:calm,also:without(...calm.map(o=>o.no),'0471'),n:[5,.4],secs:50,wait:9,
        lost:'Linda pani kõigile tuled põlema.',
        talk:[{who:'linda',text:'Noormees! Jah, sina seal akuga! Siin all vilgub nagu diskol.'},
          {who:'rasmus',text:'Proua, see on ohutusvilkumine.'},{who:'linda',text:'Minu ohutus on see, kui ma magan. Tehke, et vilguks vähem!'},{who:'rasmus',text:'Käsi lenksule ja ütle „tasa“. Mitte nii kõvasti!'}],
        quips:{
          bad:[{who:'linda',text:'Seda ei ole vähem. Seda on rohkem!'}],
          worse:[{who:'linda',text:'Ma lähen nüüd rõivistun ja tulen ise alla!'}],
          good:[{who:'linda',text:'Vaat nii. Parem juba.'},{who:'linda',text:'Vasakul üks veel pilgutab. Ta teeb seda meelega.'}]
        }}
    ]},
    {id:'jooks',text:'Üks tõuks sõitis ise minema',cp:at(-20,-916.5,1.2),cars:[van],
      stand:[{who:'linda',at:{...at(-32.9,-915.3,-.26),up:2.9}}],do:[
      {kind:'stray',text:'Püüa plehku pannud tõuks kinni',way:block,from:1,tire:300,also:without('0471'),to:{...at(12,-915),r:4},
        lost:'Tõuks kadus nurga taha. Rasmus kutsub teda tagasi.',
        talk:[{who:'linda',text:'Too seal hakkas ise minema! Kas nad nüüd oskavad seda ka?'},{who:'rasmus',text:'Aja teda! Ma lähen teiselt poolt vastu!'}],
        quips:{
          stuck:[{who:'rasmus',text:'Käes! Ta ei tea, kummale poole minna. Ma tunnen seda tunnet.'}],
          flat:[{who:'rasmus',text:'Aku sai tühjaks. Nüüd rahulikult, ära teda solva.'}],
          led:[{who:'rasmus',text:'Kuule, tõuks. Kas sa sõitsid ise? Üks vilgutus on jah, kaks on ei.'},{who:'rasmus',text:'Üks kord. See oli jah. Mulle ei vastata nii ausalt isegi kodus.'},
            {who:'linda',text:'Selle jättis siia üks punase mantliga naine. Palus tõuksilt andeks ja läks.'},{who:'rasmus',text:'Naine palus andeks? Tõuksilt? Mida sa talle tegid?'}]
        }}
    ]},
    {id:'number',text:'Tõuks tuleb Koplisse viia',cp:at(12,-915.5,.5),cars:[van],
      scene:{at:at(24,-922,1.3),told:'Kinni püütud tõuksi number on 0471, aga paberil on 0417. Tauri tahtis kohe teada, kus te olete.',
        cast:[{who:'rasmus',at:[.1,1.3],face:[0,-1.6]}],
        shots:[
          {move:{from:{pos:[1.9,1.75,-.5],look:[.1,1.5,1.3]},to:{pos:[1.2,1.7,-.2],look:[.1,1.5,1.3]}},dur:5},
          {cut:{pos:[-1.5,1.6,.1],look:[.1,1.5,1.3]},dur:5}
        ],
        lines:[
          {who:'rasmus',text:'Tauri? Kõik on tehtud. Ja üks lisaks. Null neli seitse üks.'},
          {who:'tauri',text:'Kus sa praegu oled?'},
          {who:'rasmus',text:'Miks sa küsid? Sa ei küsi seda kunagi.'},
          {who:'tauri',text:'Niisama. Ära liigu sealt. Ja ära räägi sellest kellelegi.'},
          {who:'rasmus',text:'Selge. Me liigume ja räägime kõigile. Minu juurde, Koplisse!'}
        ]},do:[
      {kind:'haul',text:'Vii 0471 kaubikuga Koplisse',ride:'Van',most:5,to:{...at(-1733,-1551),r:9},
        lost:'0471 kukkus katuselt ja läks tagasi Soo tänavale.',
        talk:[{who:'rasmus',text:'Sisse ta ei mahtunud, seal on akud. Katusel on tal vaade.',wait:2},{who:'rasmus',text:'Sõida rahulikult. Kui pidurdad järsult, siis ta kukub ja solvub.'},
          {who:'rasmus',text:'Tauri küsis, kus ma olen. Mitte, kuidas läheb. Imelik, eks?',wait:14},{who:'rasmus',text:'Vaata, politsei. Naerata. Mitte nii palju.',wait:16},{who:'rasmus',text:'Kodus paneme ta esikusse. Ema on trammis, ta ei saa kohe teada.',wait:14}],
        quips:{bump:[{who:'rasmus',text:'Kolm vilgutust! See tähendab, et ta on solvunud.'},{who:'rasmus',text:'Ta ripub ühe rattaga. Ma räägin temaga.'},{who:'rasmus',text:'See ei olnud pidurdus, see oli arvamus.'}]}}
    ]}
  ]
}
