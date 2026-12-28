// The furniture one can put into a home (B2068), one line an item. Pure: the server, the tests and tools/scripts read it too.
//
// key: the item's name in what players have saved. A key is never changed and never taken out: a home would lose the item.
// name: what the player reads. kind: a key of `kinds`. words: more words the search finds it by.
// w, d: the place it takes, metres across and deep; h: how high it stands and stops one who walks.
// at: 'floor' (when nothing is said), 'wall', 'ceiling' or 'top' (on a table or a shelf). flat: lies on the floor under the rest.
// B2075: what costs something stands in prices.js as well. style: the look it belongs to (`styles`; B2076 furnishes a whole room by it).
// use: what one could do with it (B2077), nothing yet. A line without w, d, h has the size of its model (home-pieces.js, made in Blender).
// out: outdoors only. window: curtains, before a window, with their rod this high.
// top: things may stand on it, this high. piece: the model of furniture-rules.js (when nothing is said, the one named as the
// key, there or in home-pieces.js), with scale, colours; parts: plain boxes besides or instead, [colour, x, y, z, width, height, depth].
// A new line also wants its picture: node dev/item-photos.mjs (tests/furnish.test.mjs tells when one is missing).
import {homePieces} from '../../home-pieces.js'
export const styles={lihtne:'Lihtne',talu:'Talu',moodne:'Moodne',retro:'Retro',uhke:'Uhke',lahe:'Lahe'}
export const kinds={istu:'Istumiseks',laud:'Lauad',kook:'Kööki',magama:'Magamistuppa',vann:'Vannituppa',kontor:'Kontorisse',aed:'Terrassile ja aeda',hoid:'Kapid ja riiulid',valgus:'Valgus',tekstiil:'Vaibad ja kardinad',ilu:'Kaunistused',tehnika:'Tehnika',muusika:'Muusika ja mängud'}
export const catalog={
  sofa:{name:'Diivan',kind:'istu',w:2,d:1,h:.9,words:'sohva'},
  armchair:{name:'Tugitool',kind:'istu',w:1,d:1,h:.9},
  bed:{name:'Suur voodi',kind:'magama',w:1.5,d:2,h:.6,words:'voodi magama'},
  table:{name:'Laud',kind:'laud',w:1.5,d:1,h:.75,top:.75},
  cafe:{name:'Kohvikulaud',kind:'laud',w:1,d:1,h:.75,top:.75,words:'ümmargune'},
  dining:{name:'Tammepuust söögilaud',kind:'laud',w:2.5,d:1,h:.76,top:.76},
  glass:{name:'Klaasist diivanilaud',kind:'laud',w:1.5,d:.5,h:.42,top:.42},
  low:{name:'Madal jaapani laud',kind:'laud',w:1,d:1,h:.35,top:.34},
  trestle:{name:'Pukklaud',kind:'laud',w:2,d:1,h:.9,words:'töölaud'},
  side:{name:'Väike kõrvallaud',kind:'laud',w:.5,d:.5,h:.55,top:.55,words:'öökapp'},
  chair:{name:'Tool',kind:'istu',w:.5,d:.5,h:.9},
  counter:{name:'Köögikapp kraanikausiga',kind:'kook',w:1,d:.5,h:.92,words:'valamu tööpind'},
  stove:{name:'Pliit',kind:'kook',w:.5,d:.5,h:.92,words:'ahi'},
  fridge:{name:'Külmkapp',kind:'kook',w:1,d:.5,h:1.85,words:'külmik'},
  tv:{name:'Teler kapiga',kind:'tehnika',w:1.5,d:.5,h:1.1,words:'televiisor telekas'},
  lamp:{name:'Põrandalamp',kind:'valgus',w:.5,d:.5,h:1.6},
  plant:{name:'Toataim',kind:'ilu',w:.5,d:.5,h:1.1,words:'lill pott'},
  rug:{name:'Vaip',kind:'ilu',w:2,d:1.5,h:0,flat:true},
  shelf:{name:'Raamaturiiul',kind:'hoid',w:1,d:.5,h:1.85},
  desk:{name:'Kirjutuslaud',kind:'laud',w:1.5,d:.5,h:.76,words:'töölaud arvuti'},
  wardrobe:{name:'Riidekapp',kind:'hoid',w:1.5,d:.5,h:2,words:'riided garderoob'},
  picture:{name:'Maal merest',kind:'ilu',at:'wall',w:1.2,d:.06,h:.8,words:'pilt seinapilt',parts:[[0x8a5636,0,.4,0,1.2,.8,.05],[0xf4efe2,0,.4,.02,1.08,.68,.03],[0xa9d3e6,0,.5,.03,.94,.36,.02],[0x3f7f9e,0,.24,.031,.94,.2,.02],[0xf2c14a,.24,.52,.035,.14,.14,.02],[0xc9382f,-.18,.33,.036,.24,.05,.02],[0xfffaf0,-.18,.45,.036,.1,.2,.02]]},
  mirror:{name:'Peegel',kind:'ilu',at:'wall',w:.62,d:.05,h:1.35,scale:.63},
  walltv:{name:'Seinateler',kind:'tehnika',at:'wall',w:1.6,d:.08,h:.95,piece:'wallscreen',scale:[1.5,1.5,1.5],words:'televiisor telekas'},
  wallshelf:{name:'Seinariiul',kind:'hoid',at:'wall',w:1,d:.28,h:.2,top:.2,parts:[[0xb4794a,0,.18,0,1,.04,.28],[0x2b3140,-.36,.08,-.12,.04,.16,.04],[0x2b3140,.36,.08,-.12,.04,.16,.04],[0x2b3140,-.36,.14,0,.04,.04,.24],[0x2b3140,.36,.14,0,.04,.04,.24]]},
  pendant:{name:'Rippvalgusti',kind:'valgus',at:'ceiling',w:.5,d:.5,h:.82,scale:[.8,.65,.8],words:'laelamp'},
  hangplant:{name:'Amppel taimega',kind:'ilu',at:'ceiling',w:.5,d:.5,h:.9,piece:'potted',scale:1.3,words:'lill',parts:[[0xd8c39a,-.13,.6,0,.012,.6,.012],[0xd8c39a,.13,.6,0,.012,.6,.012],[0xd8c39a,0,.6,.13,.012,.6,.012],[0x8a5636,0,.89,0,.3,.02,.3]]},
  tablelamp:{name:'Laualamp',kind:'valgus',at:'top',w:.3,d:.3,h:.55,piece:'lamp',scale:[.7,.35,.7]},
  pottedplant:{name:'Potilill',kind:'ilu',at:'top',w:.3,d:.3,h:.35,piece:'potted',words:'taim'},
  books:{name:'Raamatud',kind:'ilu',at:'top',w:.3,d:.2,h:.26},
  laptop:{name:'Sülearvuti',kind:'tehnika',at:'top',w:.36,d:.32,h:.24,words:'arvuti läpakas'},
  mug:{name:'Kohvikruus',kind:'kook',at:'top',w:.12,d:.12,h:.1,words:'tass'},
  // B2075. The kitchen.
  toaster:{name:'Röster hüppava saiaga',kind:'kook',style:'retro',at:'top',use:'toast',words:'sai leib'},
  coffeemaker:{name:'Kohvimasin',kind:'kook',style:'moodne',at:'top',w:.62,d:.51,h:.5,piece:'coffee',use:'coffee',words:'espresso'},
  breadbox:{name:'Leivakast rukkileivaga',kind:'kook',style:'talu',at:'top',words:'leib'},
  pickles:{name:'Vanaema hapukurgid',kind:'kook',style:'talu',at:'top',words:'purk hoidis kurk'},
  sprats:{name:'Kiluvõileivad vaagnal',kind:'kook',style:'talu',at:'top',use:'eat',words:'kilu leib söök'},
  fruitbowl:{name:'Puuviljavaagen',kind:'kook',style:'lihtne',at:'top',use:'eat',words:'õun banaan pirn'},
  samovar:{name:'Samovar',kind:'kook',style:'uhke',at:'top',use:'tea',words:'tee teekann'},
  spices:{name:'Maitseaineriiul',kind:'kook',style:'talu',at:'wall',words:'vürtsid till'},
  roosterclock:{name:'Kukekell',kind:'kook',style:'lahe',at:'wall',words:'seinakell kukk'},
  hood:{name:'Pliidikumm',kind:'kook',style:'moodne',at:'wall',words:'õhupuhasti'},
  barstool:{name:'Baaripukk',kind:'istu',style:'moodne',w:.46,d:.46,h:.84,use:'sit',words:'tool'},
  island:{name:'Marmorist köögisaar',kind:'kook',style:'uhke',top:.916,words:'tööpind laud'},
  retrofridge:{name:'Piparmündiroheline külmkapp',kind:'kook',style:'retro',words:'külmik retro'},
  winefridge:{name:'Veinikapp',kind:'kook',style:'uhke',words:'külmik pudelid'},
  // The living room.
  beanbag:{name:'Kott-tool',kind:'istu',style:'lahe',use:'sit',words:'pehme'},
  rocker:{name:'Kiiktool',kind:'istu',style:'talu',use:'sit',words:'vanaema'},
  cornersofa:{name:'Diivan lamamisosaga',kind:'istu',style:'moodne',use:'sit',words:'nurgadiivan sohva'},
  boulder:{name:'Rändrahnust diivanilaud',kind:'laud',style:'uhke',top:.446,words:'kivi klaas'},
  fireplace:{name:'Kamin',kind:'ilu',style:'uhke',use:'fire',words:'tuli ahi'},
  aquarium:{name:'Akvaarium aardekirstuga',kind:'ilu',style:'uhke',use:'feed',words:'kalad'},
  bigplant:{name:'Suur monstera',kind:'ilu',style:'moodne',w:.67,d:.72,h:1.5,words:'taim lill pott'},
  sleepcat:{name:'Magav kass korvis',kind:'ilu',style:'talu',use:'pet',words:'kiisu loom'},
  giraffe:{name:'Plüüšist kaelkirjak',kind:'ilu',style:'lahe',use:'pet',words:'loom mänguasi'},
  moose:{name:'Vildist põdrapea',kind:'ilu',style:'lahe',at:'wall',words:'põder loom sarved'},
  cuckoo:{name:'Käokell',kind:'ilu',style:'talu',at:'wall',use:'clock',words:'seinakell kägu'},
  wallscooter:{name:'Esimene tõuks seinal',kind:'ilu',style:'lahe',at:'wall',words:'tõukeratas'},
  goldscooter:{name:'Kuldne tõuks postamendil',kind:'ilu',style:'uhke',words:'tõukeratas kuld'},
  retrotv:{name:'Vanaema teler',kind:'tehnika',style:'retro',use:'watch',words:'televiisor telekas'},
  turntable:{name:'Plaadimängija',kind:'muusika',style:'retro',at:'top',use:'music',words:'vinüül'},
  gramophone:{name:'Grammofon',kind:'muusika',style:'retro',at:'top',use:'music',words:'plaat'},
  speaker:{name:'Suur kõlar',kind:'muusika',style:'moodne',use:'music'},
  kannel:{name:'Kannel',kind:'muusika',style:'talu',at:'wall',use:'music',words:'pill'},
  piano:{name:'Must klaver',kind:'muusika',style:'uhke',use:'music',words:'pianiino pill'},
  arcade:{name:'Mänguautomaat „Tõuks ja galaktika“',kind:'muusika',style:'retro',use:'play',words:'arkaad mäng'},
  // Lamps.
  lavalamp:{name:'Laavalamp',kind:'valgus',style:'retro',at:'top',use:'light',words:'lamp'},
  lighthouse:{name:'Tuletorn-lamp',kind:'valgus',style:'lahe',use:'light',words:'majakas põrandalamp'},
  discoball:{name:'Diskokera',kind:'valgus',style:'retro',at:'ceiling',use:'light',words:'pidu peeglid'},
  // The bedroom.
  nightstand:{name:'Öökapp sahtlitega',kind:'magama',style:'moodne',top:.5,words:'kapp'},
  singlebed:{name:'Triibuline üksikvoodi',kind:'magama',style:'lihtne',use:'lie',words:'voodi'},
  bunk:{name:'Narivoodi',kind:'magama',style:'lihtne',use:'lie',words:'voodi kahekordne'},
  taxibed:{name:'Takso-voodi',kind:'magama',style:'lahe',use:'lie',words:'voodi auto'},
  canopybed:{name:'Mõisa baldahhiinvoodi',kind:'magama',style:'uhke',use:'lie',words:'voodi kardinad'},
  hammock:{name:'Võrkkiik',kind:'magama',style:'lahe',use:'lie',words:'kiik'},
  dresser:{name:'Kummut ühe sokiga',kind:'magama',style:'talu',top:.81,words:'sahtlid kapp'},
  vanity:{name:'Tualettlaud lampidega',kind:'magama',style:'uhke',use:'mirror',words:'peegel laud'},
  coatrack:{name:'Nagi hommikumantliga',kind:'hoid',style:'talu',words:'riidenagi'},
  bigbear:{name:'Hiigelkaru',kind:'ilu',style:'lahe',use:'pet',words:'mõmmi kaisukaru loom'},
  // The bathroom.
  scale:{name:'Kaal, mis valetab',kind:'vann',style:'lahe',words:'kaalud'},
  saunabucket:{name:'Saunakibu ja viht',kind:'vann',style:'talu',words:'leil kask'},
  towelrail:{name:'Käterätikuivati',kind:'vann',style:'moodne',at:'wall',words:'rätik'},
  toilet:{name:'WC-pott',kind:'vann',style:'lihtne',words:'wc tualett'},
  sink:{name:'Valamukapp kahe hambaharjaga',kind:'vann',style:'moodne',words:'kraanikauss'},
  washer:{name:'Pesumasin, mis sööb sokke',kind:'vann',style:'lihtne',use:'wash',words:'pesu'},
  bathtub:{name:'Vann vahu ja pardiga',kind:'vann',style:'moodne',use:'bath',words:'vannituba part'},
  shower:{name:'Dušinurk',kind:'vann',style:'moodne',use:'bath',words:'dušš'},
  bigduck:{name:'Hiiglaslik kummipart',kind:'vann',style:'lahe',use:'pet',words:'part loom'},
  goldtub:{name:'Kullatud vann käppadel',kind:'vann',style:'uhke',use:'bath',words:'kuld'},
  goldtoilet:{name:'Kuldne troon',kind:'vann',style:'uhke',words:'wc-pott kuld tualett'},
  // The office.
  redbutton:{name:'Nupp „Ära vajuta“',kind:'kontor',style:'lahe',at:'top',use:'press',words:'punane'},
  printer:{name:'Printer paberiummistusega',kind:'kontor',style:'lahe',at:'top',use:'press'},
  monitor:{name:'Suur ekraan klaviatuuriga',kind:'kontor',style:'moodne',at:'top',w:.65,d:.35,h:.4,scale:.7,words:'arvuti kuvar'},
  officechair:{name:'Kontoritool',kind:'kontor',style:'moodne',w:.64,d:.66,h:1.13,use:'sit',words:'ratastel'},
  filecabinet:{name:'Arhiivikapp',kind:'kontor',style:'retro',words:'sahtlid paberid'},
  watercooler:{name:'Veeautomaat',kind:'kontor',style:'moodne',use:'drink',words:'vesi'},
  standdesk:{name:'Tõstetav laud',kind:'kontor',style:'moodne',top:.752,words:'kirjutuslaud töölaud'},
  caseboard:{name:'Uurija tahvel punase niidiga',kind:'kontor',style:'lahe',at:'wall',words:'detektiiv politsei'},
  safe:{name:'Seif, kood uksel',kind:'kontor',style:'uhke',use:'open',words:'raha kuld'},
  bosschair:{name:'Direktori tugitool',kind:'kontor',style:'uhke',use:'sit',words:'nahk ülemus'},
  globebar:{name:'Gloobus, milles on baar',kind:'kontor',style:'uhke',use:'drink',words:'maakera pudelid'},
  bossdesk:{name:'Direktori kirjutuslaud',kind:'kontor',style:'uhke',words:'töölaud ülemus'},
  // The terrace and the garden. out: outdoors only.
  wateringcan:{name:'Lilled kastekannus',kind:'aed',style:'talu',words:'lill'},
  birdhouse:{name:'Kuldnoka pesakast',kind:'aed',style:'talu',at:'wall',words:'lind linnumaja'},
  flamingo:{name:'Plastflamingo',kind:'aed',style:'lahe',words:'lind roosa'},
  gnome:{name:'Päkapikk tõuksil',kind:'aed',style:'lahe',words:'tõukeratas'},
  woodpile:{name:'Puuriit kirvega',kind:'aed',style:'talu',words:'halud küttepuud'},
  cornflowers:{name:'Rukkililled ja karikakrad',kind:'aed',style:'talu',words:'lill peenar'},
  lounger:{name:'Lamamistool',kind:'aed',style:'moodne',use:'lie',words:'päevitus rannatool'},
  firepit:{name:'Lõkkease vorstidega',kind:'aed',style:'talu',out:true,use:'fire',words:'tuli lõke'},
  grill:{name:'Grill, šašlõkk peal',kind:'aed',style:'lahe',out:true,use:'cook',words:'liha vorst'},
  parasoltable:{name:'Päevavarjuga laud',kind:'aed',style:'lihtne',out:true,words:'vihmavari'},
  swingbench:{name:'Kiigepink katusega',kind:'aed',style:'lihtne',use:'sit',words:'aiakiik'},
  greenhouse:{name:'Kasvuhoone tomatitega',kind:'aed',style:'talu',out:true,use:'harvest',words:'kurk'},
  villageswing:{name:'Külakiik',kind:'aed',style:'talu',out:true,use:'swing',words:'jaanipäev'},
  hottub:{name:'Tünnisaun',kind:'aed',style:'uhke',out:true,use:'bath',words:'kümblustünn'},
  fountain:{name:'Purskkaev kuldkalaga',kind:'aed',style:'uhke',out:true,words:'vesi kala'},
  // Lights.
  fairylights:{name:'Tulukeste kett',kind:'valgus',style:'lahe',at:'wall',use:'light',words:'jõulutuled'},
  moonlamp:{name:'Kuulamp',kind:'valgus',style:'lahe',at:'top',use:'light',words:'kuu'},
  paperlamp:{name:'Paberist laelamp',kind:'valgus',style:'lihtne',at:'ceiling',words:'riisipaber kuppel'},
  arclamp:{name:'Kaarlamp',kind:'valgus',style:'moodne',use:'light',words:'põrandalamp'},
  neon:{name:'Neoonsilt „TERE“',kind:'valgus',style:'retro',at:'wall',use:'light',words:'silt'},
  chandelier:{name:'Kristall-lühter',kind:'valgus',style:'uhke',at:'ceiling',words:'laelamp'},
  // Rugs and curtains. window: how high the rod hangs before a window.
  ragrug:{name:'Triibuline kaltsuvaip',kind:'tekstiil',style:'talu',h:0,flat:true,words:'vaip'},
  roundrug:{name:'Ümmargune vaip',kind:'tekstiil',style:'moodne',h:0,flat:true},
  eggrug:{name:'Praemuna-vaip',kind:'tekstiil',style:'lahe',h:0,flat:true,words:'muna'},
  sheepskin:{name:'Lambanahk',kind:'tekstiil',style:'talu',h:0,flat:true,words:'vaip'},
  grandrug:{name:'Uhke mustriga vaip',kind:'tekstiil',style:'uhke',h:0,flat:true,words:'pidulik'},
  folkcurtain:{name:'Rahvusliku vööga kardinad',kind:'tekstiil',style:'talu',at:'wall',window:2.55,words:'kardin aken'},
  blind:{name:'Ruloo',kind:'tekstiil',style:'moodne',at:'wall',window:2.55,use:'pull',words:'kardin aken'},
  linencurtain:{name:'Linased kardinad',kind:'tekstiil',style:'lihtne',at:'wall',window:2.6,use:'pull',words:'kardin aken'},
  velvetcurtain:{name:'Sametkardinad kuldnarmastega',kind:'tekstiil',style:'uhke',at:'wall',window:2.62,use:'pull',words:'kardin aken'},
  // Plants and pictures.
  cactus:{name:'Kaktus õlgkübaraga',kind:'ilu',style:'lahe',words:'taim'},
  juniper:{name:'Kadakas tünnis',kind:'ilu',style:'talu',words:'taim puu saaremaa'},
  bonsai:{name:'Bonsai',kind:'ilu',style:'moodne',at:'top',words:'taim puu'},
  palm:{name:'Palm korvis',kind:'ilu',style:'lihtne',words:'taim puu'},
  plantwall:{name:'Taimesein',kind:'ilu',style:'moodne',at:'wall',words:'taimed'},
  bogpicture:{name:'Maal „Hommik rabas“',kind:'ilu',style:'talu',at:'wall',words:'pilt'},
  skylinepicture:{name:'Maal „Vanalinna öö“',kind:'ilu',style:'moodne',at:'wall',words:'pilt tallinn'},
  mondaypicture:{name:'Maal „Esmaspäev“',kind:'ilu',style:'moodne',at:'wall',words:'pilt abstraktne'},
  catpicture:{name:'Portree „Kass admiralina“',kind:'ilu',style:'lahe',at:'wall',words:'pilt maal'},
  potatopicture:{name:'Portree „Väga tähtis kartul“',kind:'ilu',style:'uhke',at:'wall',words:'pilt maal'}
}
for(const [t,c] of Object.entries(catalog)){
  c.at??='floor';c.style??='lihtne'
  const m=!c.piece&&!c.parts&&homePieces[t];if(m){c.v=m.v;[c.w,c.h,c.d]=[c.w??m.size[0],c.h??m.size[1],c.d??m.size[2]]}
}
// Letters without their dots, so that "kulmkapp" finds Külmkapp.
const bare=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const text=new Map(Object.entries(catalog).map(([t,c])=>[t,bare(c.name+' '+(c.words||'')+' '+kinds[c.kind]+' '+styles[c.style])]))
// The keys of a kind ('' is every one) that have all the words of what was typed.
export function find(kind='',typed='',fits=()=>true){
  const words=bare(typed).split(/\s+/).filter(Boolean)
  return Object.keys(catalog).filter(t=>(!kind||catalog[t].kind===kind)&&fits(t)&&words.every(s=>text.get(t).includes(s)))
}
// The picture's address; its key changes when the line does.
export function pictureKey(t){
  let h=5381
  const {name,kind,words,style,use,...look}=catalog[t]
  for(const c of JSON.stringify(look))h=(h*33^c.charCodeAt(0))>>>0
  return h.toString(36)
}
export const picture=t=>'/items/'+t+'.webp?'+pictureKey(t)
