// B2088: the words of the café: what it sells, who comes every day, what goes on in town, who turns up, what the staff say. Everybody is made up
// and grown up. Each spoken line has one voice and holds no number and no name of a player, so that it can be recorded.
// look, heal, boost, drink: what another player who buys it gets into the hand (foods.js).
export const goods={
  kohv:{name:'Kohv',many:'kohvi',look:'cup',heal:0,boost:25,drink:true,line:'Seisab kaua. Hommikul tahavad kõik'},
  sai:{name:'Kaneelisai',many:'kaneelisaia',look:'roll',heal:12,boost:0,line:'Hommikune. Õhtul läheb prügikasti'},
  voi:{name:'Võileib',many:'võileiba',look:'sandwich',heal:18,boost:0,line:'Lõunaks ja kaasa. Peab kaks päeva'},
  supp:{name:'Päevasupp',many:'suppi',look:'bowl',heal:25,boost:0,line:'Lõunal, vihmaga eriti. Homseks ei seisa'},
  kook:{name:'Marjakook',many:'marjakooki',look:'cake',heal:15,boost:0,line:'Pärastlõunal ja nädalavahetusel. Peab kaks päeva'},
  limo:{name:'Limonaad',many:'limonaadi',look:'glass',heal:0,boost:18,drink:true,line:'Kuiva ilmaga. Seisab kaua'},
  pann:{name:'Pannkoogid',many:'pannkooki',look:'plate',heal:22,boost:0,line:'Nädalavahetuse hommikul. Homseks ei seisa'}
}
export const levelName={odav:'Odav',tava:'Tavaline',kallis:'Kallis'}
// What goes on in town on a day; one knows of it the day before. wants: how many times more or less of a thing.
export const events={
  tavaline:{name:'Tavaline päev',text:'Midagi erilist ei ole.',wants:{}},
  jooks:{name:'Jooksupäev',text:'Tuhat jooksjat mööda Vana-Kalamaja tänavat. Kõigil on janu.',wants:{limo:3.2,voi:1.5,kook:.7}},
  tuul:{name:'Meretuul',text:'Merelt puhub nii, et mütsid lendavad. Kõik tahavad suppi.',wants:{supp:2,kohv:1.2,limo:.4}},
  laat:{name:'Tänavalaat',text:'Lauad on terve tänava täis ja kõik söövad käest.',wants:{sai:1.8,kook:1.6,supp:.6},crowd:1.12},
  tramm:{name:'Tramm seisab',text:'Tramm ei sõida. Inimesed ootavad ja söövad.',wants:{kohv:1.5,sai:1.5,voi:1.3}},
  koosolek:{name:'Suur koosolek',text:'Kontorirahvas istub kõrvalmajas ja tahab lõunat.',wants:{voi:2,supp:1.5,kook:1.2}},
  vaikne:{name:'Linn on tühi',text:'Kõik sõitsid maale. Telli vähem.',wants:{},crowd:.62},
  juubel:{name:'Naabri juubel',text:'Naabermajas saab keegi saja-aastaseks. Terve maja tuleb koogi järele.',wants:{kook:2.6,limo:1.4,sai:.8}}
}
// Those who come every day at their hour for their own dish. rich: does not look at the price.
export const regulars=[
  {name:'Kapten Kiisk',model:0,wants:'supp',hour:12,rich:true,line:'Mere peal sai suppi ainult siis, kui tuult ei olnud. Siin on parem.',cross:'Suppi ei ole? Laeval oleks nüüd mäss.',
    profile:{model:0,skin:1,hair:0,hairColor:6,gear:4,bag:0,jewel:0,fit:[10,1,0,1,2,2]}},
  {name:'Proua Mokka',model:1,wants:'kohv',hour:8,line:'Üks kohv, must nagu minu huumor.',cross:'Ilma kohvita olen ma ainult proua.',
    profile:{model:1,skin:0,hair:3,hairColor:6,gear:3,bag:1,jewel:1,fit:[5,3,1,3,1,2]}},
  {name:'Näitleja Nööp',model:0,wants:'sai',hour:10,line:'Ma mängin täna puud. Saia söön ainult vaheajal.',cross:'Pole saia. Küll ma seda laval kasutan.',
    profile:{model:0,skin:2,hair:5,hairColor:0,gear:2,bag:0,jewel:0,fit:[6,2,1,2,3,2]}},
  {name:'Tädi Vahukoor',model:1,wants:'kook',hour:15,line:'Ma ei söö magusat. See siin on puuvili.',cross:'Kooki ei ole? Siis ma istun siin ja ohkan.',
    profile:{model:1,skin:1,hair:7,hairColor:3,gear:0,bag:2,jewel:1,fit:[8,7,3,1,3,2]}},
  {name:'Programmeerija Pirn',model:0,wants:'voi',hour:13,rich:true,line:'Kood töötab. Ma ei tea, miks. Üks võileib, palun.',cross:'Võileiba ei leitud. Viga neli null neli.',
    profile:{model:0,skin:0,hair:4,hairColor:2,gear:1,bag:3,jewel:0,fit:[7,8,0,3,4,4]}}
]
// What a strength or a weakness (business-lines.js) means here.
export const traits={quick:'Teenindab veerandi võrra kiiremini',neat:'Paneb kõik ilusti taldrikule: maine kasvab',hands:'Valab nii ilusa kohvi, et inimesed räägivad sellest',night:'Tuleb alati ja on rõõmus ka enne kella seitset',
  late:'Tuleb tööle alles kella üheteistkümneks',forgets:'Ajab tellimused segi: teenindab natuke aeglasemalt',clumsy:'Vahel kukub taldrik: üks kahekümnest läheb maha',rain:'Vihmaga töötab poole aeglasemalt',grump:'Tuju läheb kergesti ära'}
export const said={
  serve:{m:'Kaks kohvi, üks sai ja üks mure. Kõik laual.',w:'Ära sega, ma pean peas kolme tellimust ja ühte laulu.'},
  idle:{m:'Ma pühin seda letti juba teist korda. Ta läigib.',w:'Vaikne on. Isegi supp ei mullita.'},
  empty:{m:'Riiul on tühi. Ma müün varsti salvrätte.',w:'Kõik küsivad ja mina naeratan. Rohkem ei ole mul anda.'}
}
// The owner behind the counter: what a customer says; the dishes are on the screen.
export const wishes=[{m:'Tere! Mul on kiire, aga mitte väga.',w:'Tere! Ma võtaks kõik, aga täna ainult selle.'},{m:'Palun mulle midagi, mis teeb inimeseks.',w:'Kas see on värske? Hea. Mina ei ole.'},{m:'Sama nagu eile. Ah, eile ma ei käinud.',w:'Mu sõber ütles, et siin on hea. Mul on üks sõber.'}]
export const thanks=[{m:'Aitäh! Ma toon homme ema ka.',w:'Aitäh! See lõhnab nagu laupäev.'},{m:'Täpselt see! Kuidas sa teadsid?',w:'Imeline. Ma istun siia ja ei lähe kunagi ära.'}]
// Who turns up; the shape is that of business-lines.js, what they do in business-parts.js and cafe-rules.js.
export const surprises={
  kriitik:{at:'hall',cafe:true,who:'Kriitik Kahvel',model:0,title:'Toidukriitik istub laua taga',text:'Kriitik Kahvel istub nurgalauas ja kirjutab midagi väikesesse vihikusse.',line:'Ärge minust välja tehke. Ma olen siin salaja. Mu nimi on seljal.',
    near:[['Näita riiulit ja kööki',{proud:24},'Hm. Hmm. Kolm korda hmm. See on minu kõige pikem kiitus.'],['Küsi temalt nõu',{fame:14},'Rohkem soola. Alati rohkem soola. Koogile ka.']],far:['Saada talle kohv lauda',{fame:7}]},
  ekskursioon:{at:'hall',cafe:true,who:'Giid Lipp',model:1,title:'Näljane ekskursioon',text:'Giid Lipp seisab ukse taga ja tal on kaasas bussitäis inimesi.',line:'Mul on kakskümmend turisti ja nad pole hommikust saadik söönud. Kaks on juba kohvri kallal.',
    near:[['Anna neile kõik, mis riiulil on',{kind:'group'},'Nad söövad! Nad pildistavad ka, aga peamiselt söövad.'],['Tee neile lühike ringkäik',{fame:22},'Nad ütlevad, et see oli reisi parim osa. Loss oli kinni.']],far:['Soovita neile lauda õues',{fame:7}]},
  muusik:{at:'hall',cafe:true,who:'Akordionist Lõõts',model:0,title:'Muusik nurgas',text:'Akordionist Lõõts tahab kohvikus mängida.',line:'Ma oskan kahte lugu. Teine on sama mis esimene, aga kiiremini.',
    near:[['Las mängib õhtuni',{fame:22},'Aitäh! Ma alustan aeglasest. Siis tuleb ta uuesti.'],['Müü talle lõuna',{till:12},'Supp on hea. Supi kohta ma teen loo.']],far:['Lase tal ukse ees mängida',{fame:7}]},
  kass:{at:'hall',cafe:true,who:'Kassi-Kati',model:1,title:'Kadunud kass',text:'Kassi-Kati otsib oma kassi. Kass on sinu köögis.',line:'Ta on hall, tark ja ei kuula kunagi. Nagu mina.',
    near:[['Otsige koos kass üles',{mood:12,fame:12},'Seal ta on, pannkoogi peal! Ta on teile hinde pannud.'],['Küsi piima eest raha',{till:14},'Neliteist eurot piima! Ta oskab elada.']],far:['Saada talle kassist pilt',{fame:7}]}
}
export const chanceLooks={kriitik:{model:0,skin:0,hair:0,hairColor:2,gear:3,bag:0,jewel:0,fit:[5,3,1,3,1,2]},ekskursioon:{model:1,skin:1,hair:5,hairColor:3,gear:6,bag:1,jewel:0,fit:[1,6,2,4,4,4]},
  muusik:{model:0,skin:1,hair:4,hairColor:1,gear:4,bag:0,jewel:0,fit:[10,1,0,1,2,2]},kass:{model:1,skin:0,hair:2,hairColor:5,gear:0,bag:2,jewel:1,fit:[8,7,3,1,3,2]}}
const g=n=>n?'w':'m',both=o=>['m','w'].map(voice=>({voice,text:o[voice]}))
export const voiced=()=>[...Object.values(said).flatMap(both),...wishes.flatMap(both),...thanks.flatMap(both),...regulars.flatMap(r=>[{voice:g(r.model),text:r.line},{voice:g(r.model),text:r.cross}]),
  ...Object.values(surprises).flatMap(s=>[{voice:g(s.model),text:s.line},...s.near.map(n=>({voice:g(s.model),text:n[2]}))])]
