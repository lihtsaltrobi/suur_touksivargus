// B2411: the known places of Estonia one can take a picture of: where each stands, what is told of it, from how far it may be taken, and whether it is in
// a picture. Pure: the page (sights.js) judges its own picture by it, the server (server/sights.mjs) the place and the distance, the book (sight-book.js)
// and the map show it. docs/sights.md. Only places that are really built in the game and that one knows by sight (dev/sights-check.mjs goes to each).
import {inside} from './shapes.js'
import {state as flagState} from './flag-rules.js'

// The counties in the order of the book; Tallinn is a chapter of its own.
export const counties=['Tallinn','Harjumaa','Hiiumaa','Ida-Virumaa','Jõgevamaa','Järvamaa','Läänemaa','Lääne-Virumaa','Põlvamaa','Pärnumaa','Raplamaa','Saaremaa','Tartumaa','Valgamaa','Viljandimaa','Võrumaa']
// x,z: the middle; h: its top over the ground (low: where it begins, when it stands on a roof); r: half of how wide it is; say: true, dry, at most 90 signs.
const S=(id,county,name,x,z,h,r,say,more)=>({id,county,name,x,z,h,r,say,...more})
export const sights=[
  S('hermann','Tallinn','Pikk Hermann',153.8,367.7,59,5.4,'Lipp tõuseb siin koos päikesega. Ka siis, kui päikest ei paista.',{flag:true}),
  S('raekoda','Tallinn','Tallinna raekoda',643.4,162,64,15,'Vana Toomas valvab tornis 1530. aastast. Puhkust pole küsinud.'),
  S('oleviste','Tallinn','Oleviste kirik',741.9,-327.7,123,15,'Välk on torni mitu korda maha põletanud. Iga kord ehitati uus.'),
  S('niguliste','Tallinn','Niguliste kirik',472,280,100,17,'Kirik, millest sai muuseum. Surmatants on siin maalitud, tantsida ei pea.'),
  S('toomkirik','Tallinn','Tallinna toomkirik',262,153.6,69,16,'Lävepaku all puhkab Tallinna Don Juan. Ise tahtis, et temast üle käidaks.'),
  S('nevski','Tallinn','Aleksander Nevski katedraal',290.1,300.9,58,17,'Suurim kell kaalub 15 tonni. Äratuskellaks natuke palju.'),
  S('viru','Tallinn','Viru värav',909.5,200.3,23,9,'Kaks torni, kust käib läbi terve linn ja pool Soomet.'),
  S('margareeta','Tallinn','Paks Margareeta',861.7,-464.7,20,12.8,'Müürid on ligi viis meetrit paksud. Nimi ei valeta.'),
  S('kiek','Tallinn','Kiek in de Kök',400.7,415.1,40,9.5,'Tornist nähti vaenlase kööki. Nimi ütlebki: piilu kööki.'),
  S('kaarli','Tallinn','Kaarli kirik',282,721,46,22,'Altari kohal on Köleri fresko aastast 1879. Käis selleks Saksamaal õppimas.'),
  S('jaani','Tallinn','Tallinna Jaani kirik',638,522,46,18,'Nõukogude ajal taheti lammutada. Seisab ikka ja vaatab väljakut.'),
  S('voit','Tallinn','Vabadussõja võidusammas',502,488.5,23.6,3.3,'Klaasist sammas, mis öösel helendab. Kui just remondis ei ole.'),
  S('estonia','Tallinn','Rahvusooper Estonia',935,407,35,35,'Ühes tiivas ooper, teises kontsert. Vahel eksib mõni ukse taga.'),
  S('linnahall','Tallinn','Linnahall',1081,-902,19,70,'Ehitatud 1980. aasta olümpiaks. Katusele saab minna jalutama.'),
  S('lennusadam','Tallinn','Lennusadama angaar',220,-1481,25,45,'Betoonkuplid aastast 1917. Vesilennukid läksid, allveelaev tuli.'),
  S('kumu','Tallinn','Kumu',3521,209,28,45,'Kunst elab paekaldas. Väljast ei arvakski, kui palju seda on.'),
  S('laulukaar','Tallinn','Laululava',4088,-733,26,36,'Siin laulavad kümned tuhanded. Vale noodi võttis alati naaber.'),
  S('vaateratas','Tallinn','T1 vaateratas',3334.5,1571.3,76,19,'Vaateratas kaubamaja katusel. Allahindlust sealt ei paista.',{low:36}),
  S('viruhotell','Tallinn','Hotell Viru',1173.5,202.5,68,22,'Liftis oli 22 korrust. 23. korrusel istus KGB ja kuulas.'),
  S('sutlepa','Tallinn','Sutlepa kabel',-5344.3,451.1,8,8,'Puukabel, mis kolis Läänemaalt linna. Nagu paljud.'),

  S('keila','Harjumaa','Keila kirik',-17189,14706,49,18,'Põhja-Eesti suurim keskaegne maakirik. Linn kasvas ümber.'),
  S('risti','Harjumaa','Harju-Risti kirik',-41722,23381,30,15,'Päris tornist varises kunagi pool maha. Siin on see veel terve.'),
  S('kose','Harjumaa','Kose kirik',25030,27527,56,17,'Kose kalmistul puhkab Kotzebue, kes purjetas kolm korda ümber ilma.'),
  S('joelahtme','Harjumaa','Jõelähtme kirik',22106,-1134,37,15,'Lähedal on ligi 3000-aastased kivikalmed. Vaiksed naabrid.'),
  S('kuusalu','Harjumaa','Kuusalu kirik',39838,-1381,32,15,'Lahemaa väravas. Siit edasi on rohkem kive kui inimesi.'),

  S('kopu','Hiiumaa','Kõpu tuletorn',-145374,57042,27,7,'Näitab teed 1531. aastast. Vanemaid töötavaid on maailmas vähe.'),
  S('ristna','Hiiumaa','Ristna tuletorn',-153610,54127,24,3.2,'Hiiumaa läänetipp. Edasi tuleb ainult Rootsi.'),
  S('tahkuna','Hiiumaa','Tahkuna tuletorn',-122698,38037,37,3.6,'Malmist torn Hiiumaa põhjatipus. Kohale tuli laevaga, tükkhaaval.'),
  S('pikkmaja','Hiiumaa','Kärdla Pikk maja',-113704,47940,8,20,'Siin elasid kalevivabriku direktorid. Maja on tõesti pikk.'),
  S('suuremoisa','Hiiumaa','Suuremõisa loss',-102526.7,63050,16,20,'Kunagi kutsuti siia ballile, hiljem tundi: lossis on olnud kool.'),
  S('ristimagi','Hiiumaa','Ristimägi',-119290,47181,3,10,'Esimest korda Hiiumaal? Siis jäta siia omatehtud rist.',{far:45}),
  S('leiger','Hiiumaa','Leiger',-109131,71891,3,2,'Hiidlaste hiid ja Suure Tõllu sugulane. Kive jätkus mõlemale.'),
  S('kassari','Hiiumaa','Kassari kabel',-107276.5,69644,10,8,'Ainus roogkatusega kivikirik, mis Eestis veel tööl käib.'),

  S('kuremae','Ida-Virumaa','Kuremäe klooster',160226,21553,36,16,'Nunnad laovad puuriidad ümaraks ja kõrgeks. Talve nad ei karda.'),
  S('aleksandri','Ida-Virumaa','Narva Aleksandri kirik',197070,291,52,18,'Ehitati Kreenholmi töölistele. Mahutas viis tuhat inimest.'),
  S('ylestousmise','Ida-Virumaa','Narva Ülestõusmise katedraal',196610,274,38,16,'Jäi sõjas püsti, kui vanalinn ei jäänud.'),
  S('johvi','Ida-Virumaa','Jõhvi Mihkli kirik',152238,4085,36,15,'Kunagi kaitses seda vallikraav. Nüüd kaitseb ristmik.'),
  S('iisaku','Ida-Virumaa','Iisaku kirik',147832,33141,25,14,'Künka otsas, et jumal ja naabrid paremini näeksid.'),

  S('palamuse','Jõgevamaa','Palamuse kirik',108132,81410,36,15,'„Kevade“ kirik ja koolimaja on kõrvuti. Tootsil oli lühike tee.'),
  S('laiuse','Jõgevamaa','Laiuse kirik',103100,70895,39,15,'Laiuse linnuses talvitus Karl XII. Ootas kevadet nagu kõik.'),
  S('poltsamaa','Jõgevamaa','Põltsamaa kirik',73168,86345,30,15,'Seisab linnuse müüride vahel. 1941 pommitati puruks, ehitati uuesti üles.'),
  S('torma','Jõgevamaa','Torma kirik',117465,67046,34,15,'Tormas pidas kooli Carl Robert Jakobson. Kirik kuulas pealt.'),
  S('alver','Jõgevamaa','Betti Alver',97187.3,74775.3,2.6,1,'Sündis Jõgeval. Ootab pargis riimi, mitte bussi.'),

  S('turi','Järvamaa','Türi kirik',41323,69469,37,15,'Kevadpealinna kirik. Kevad algab Türil varem, vähemalt paberil.'),
  S('paide','Järvamaa','Paide kirik',48864,60532,26,14,'Seisab otse keskväljakul. Kohtumist siin juba maha ei maga.'),
  S('koeru','Järvamaa','Koeru kirik',75137,51304,42,16,'Torn näeb kogu Koerut korraga. Koeru ei pane pahaks.'),
  S('ambla','Järvamaa','Ambla kirik',63518,26312,37,15,'Järvamaa vanimaid kirikuid, 13. sajandist. Uks on uuem.'),
  S('vargamae','Järvamaa','Vargamäe',49373.7,35472.8,8.4,15,'Siin algas „Tõde ja õigus“. Kraavi pärast vaieldakse siiani.'),

  S('haapsalu','Läänemaa','Haapsalu piiskopilinnuse toomkirik',-68220,54865,25,17,'Augusti täiskuuga näitab end aknal Valge Daam. Muidu on vaba.'),
  S('magdaleena','Läänemaa','Haapsalu Maria-Magdaleena kirik',-68092,54561,19,10,'Õigeusu kirik otse vee ääres. Luiged ujuvad mööda ja ei pööra pead.'),
  S('noarootsi','Läänemaa','Noarootsi kirik',-69848,44751,36,15,'Rannarootslaste kirik. Siin palvetati kaua rootsi keeles.'),
  S('saxby','Läänemaa','Saxby tuletorn',-92347,45666,21,3,'Vormsi läänetipp. Siit edasi saab ainult tagasi.'),

  S('rakvere','Lääne-Virumaa','Rakvere kirik',92352,8015,60,18,'Rakvere kõrgeim torn. Tarvas on madalam, aga sarvedega.'),
  S('haljala','Lääne-Virumaa','Haljala kirik',87060,-1179,53,17,'Paksude seintega. Ehitati jumalateenistuseks ja igaks juhuks.'),
  S('vaikemaarja','Lääne-Virumaa','Väike-Maarja kirik',87108,32411,32,15,'Väike ainult nime poolest. Torn paistab üle põldude.'),
  S('kadrina','Lääne-Virumaa','Kadrina kirik',79422,8904,22,15,'Kadrina tuleb Katariinast. Rahva suus läks pühak lühemaks.'),
  S('kasmu','Lääne-Virumaa','Käsmu kabel',66620,-19597,22,10,'Kaptenite küla kabel. Siin palvetati hea tuule pärast.'),

  S('polva','Põlvamaa','Põlva kirik',138795,150216,47,16,'Jutu järgi müüriti seina sisse põlvili neiu. Sellest ka linna nimi.'),
  S('rapina','Põlvamaa','Räpina kirik',162162,144131,28,15,'Räpinas tehakse paberit 1734. aastast. Patukahetsus käib suuliselt.'),
  S('sakariase','Põlvamaa','Räpina õigeusu kirik',161979,144899,24,11,'Räpina teine kirik, kupliga. Linn on väike, aga valikut on.'),
  S('kanepi','Põlvamaa','Kanepi kirik',121547,158635,29,15,'Kanepi valla lipul on kanepileht. Kirik teeb näo, et ei näe.'),

  S('elisabeti','Pärnumaa','Pärnu Eliisabeti kirik',-12415,117608,24,15,'Keisrinna Jelizaveta andis ehituseks raha. Nime sai kauba peale.'),
  S('katariina','Pärnumaa','Pärnu Katariina kirik',-12547,117437,29,14,'Katariina Teise käsul, valmis 1768. Tagasihoidlikkust ei tellitud.'),
  S('audru','Pärnumaa','Audru kirik',-20948,114412,48,16,'Seisab 17. sajandist. Kõrtsist paistab ka, kui uks lahti on.'),
  S('tori','Pärnumaa','Tori kirik',5830,106379,27,15,'Eesti sõjameeste mälestuskirik. Püha Jüri on kohal, draakon mitte.'),
  S('kihnutorn','Pärnumaa','Kihnu tuletorn',-43370,149642,24,2.9,'Malmist, toodi Inglismaalt 1864. Kihnlaseks loetakse ikka.'),
  S('kihnukirik','Pärnumaa','Kihnu kirik',-42645,145624,21,10,'Sündis luteri kirikuna, 19. sajandil sai õigeusklikuks. Kupli ka.'),

  S('rapla','Raplamaa','Rapla kirik',4015,47939,41,18,'Kahe torniga, valmis 1901. Ühega oleks olnud nagu teistel.'),
  S('marjamaa','Raplamaa','Märjamaa kirik',-16797,58915,50,17,'Kindluskirik 14. sajandist. Väikesed aknad, kindel meel.'),
  S('juuru','Raplamaa','Juuru kirik',13087,41956,42,15,'Samas kihelkonnas peeti 1858 Mahtra sõda. Kirik jäi rahulikuks.'),
  S('hageri','Raplamaa','Hageri kirik',-4403,31270,25,15,'Püha Lambertuse kirik. Lambad on siin ainult jutluses.'),

  S('linnus','Saaremaa','Kuressaare linnus',-130958,131941.7,37,25,'Jutu järgi pidas piiskop siin lõvisid. Süüdlased viidi neile külla.'),
  S('angla','Saaremaa','Angla tuulikud',-117380,101030,15,55,'Viis tuulikut ühel künkal. Tuult jätkub kõigile.'),
  S('sorve','Saaremaa','Sõrve tuletorn',-156933,168826,46,4.7,'Selge ilmaga paistab Läti. Lätist paistab Sõrve.'),
  S('vilsandi','Saaremaa','Vilsandi tuletorn',-169592,115724,31,4.2,'Näitab teed 1809. aastast. Linnud leiavad ka ilma.'),
  S('kihelkonna','Saaremaa','Kihelkonna kirik',-156626,118648,52,17,'Torn tuli alles 1899. Enne helistati kella eraldi tornist.'),

  S('tarturaekoda','Tartumaa','Tartu raekoda',117520,114900,30,14,'Tornikellad mängivad viise. Tudengid magavad edasi.'),
  S('tudengid','Tartumaa','Suudlevad tudengid',117545.6,114888.6,4,3.6,'Suudlevad vihma käes 1998. aastast. Ära sega.'),
  S('ylikool','Tartumaa','Tartu Ülikooli peahoone',117384,114789,16,30,'Kuus sammast ees, kartser pööningul. Tasakaal peab olema.'),
  S('toom','Tartumaa','Tartu toomkiriku varemed',117123,114888,26,26,'Kirikust jäi pool. Muuseum mahtus ikka sisse.'),
  S('tartujaani','Tartumaa','Tartu Jaani kirik',117412,114607,57,17,'Siin on ligi tuhat savikuju. Igaühel oma nägu, nagu bussis.'),
  S('peetri','Tartumaa','Tartu Peetri kirik',117872,113735,56,17,'Siin lähedal peeti 1869 esimene üldlaulupidu. Kajab siiani.'),
  S('kaarsild','Tartumaa','Kaarsild',117755.3,114803.5,9,30,'Kaarest üle ronida ei tohi. Tudengid õpivad seda esimesena.'),
  S('erm','Tartumaa','Eesti Rahva Muuseum',118750,113155,15,35,'Katus kasvab välja vanast lennurajast. Õhku ta ei tõuse.',{wide:200}),
  S('alatskivi','Tartumaa','Alatskivi loss',140830,88577,36,25,'Eeskujuks Balmorali loss Šotimaal. Kuninganna ei ole kurtnud.'),

  S('valga','Valgamaa','Valga Jaani kirik',79160,183472,40,16,'Ovaalne kirik. Nurka siin kedagi panna ei saa.'),
  S('otepaa','Valgamaa','Otepää kirik',106053,151046,36,15,'Sinimustvalge pühitseti Otepääl 1884. Kirik teab, kuidas see käis.'),
  S('sangaste','Valgamaa','Sangaste kirik',96592,166302,34,15,'Sangaste tegi kuulsaks krahv Berg oma rukkiga. Leib enne, jutlus pärast.'),
  S('torva','Valgamaa','Tõrva kirik-kammersaal',72439,158811,36,15,'Pool kirik, pool kontserdisaal. Plaksutada tohib.'),

  S('pauluse','Viljandimaa','Viljandi Pauluse kirik',51486,118796,32,17,'Näeb välja nagu loss, aga on kirik. Valmis 1866.'),
  S('viljandijaani','Viljandimaa','Viljandi Jaani kirik',51773,119024,33,14,'Kunagine frantsiskaanide klooster. Vaikus jäi alles.'),
  S('tarvastu','Viljandimaa','Tarvastu kirik',69051,133268,55,17,'Kõrge torn Mulgimaal. Mulk ehitab korra, aga korralikult.'),
  S('suurejaani','Viljandimaa','Suure-Jaani kirik',43847,100068,49,17,'Siit on pärit heliloojad Kapid. Mitu Kappi ühest peost.'),

  S('voru','Võrumaa','Võru Katariina kirik',136136,173352,27,14,'Linn asutati Katariina Teise ajal. Kirik kannab targu sama nime.'),
  S('vastseliina','Võrumaa','Vastseliina kirik',152797,183861,45,16,'Siit edasi algab Setomaa. Kirik lubab läbi.'),
  S('rouge','Võrumaa','Rõuge kirik',132764,186595,36,15,'All on Eesti sügavaim järv, 38 meetrit. Jutlus on lühem.'),
  S('obinitsa','Võrumaa','Obinitsa kirik',162867,175793,23,10,'Paasapäeval on siin rahvast rohkem kui külas maju.'),
  S('varska','Võrumaa','Värska kirik',173110,159063,24,11,'Mineraalvesi tuleb maa seest, pühitsetud vesi siit.')
]
const by=new Map(sights.map(s=>[s.id,s]))
export const sightOf=id=>typeof id==='string'?by.get(id)||null:null
export const inCounty=c=>sights.filter(s=>s.county===c)
export const total=sights.length

// ---- From how far. A tenth of the picture's height at the game's own angle of view (59 degrees), and not past what the haze lets one see.
const PART=.1,FOV=59,HAZE=300,tanOf=fov=>Math.tan(fov*Math.PI/360)
const tallOf=s=>s.h-(s.low||0)
export const sizeOf=s=>Math.max(tallOf(s),s.r)
// far: of its own where the things are small, as crosses in a wood.
export const farOf=s=>s.far||Math.min(HAZE,Math.round(sizeOf(s)/(2*PART*tanOf(FOV))))+Math.round(s.r)

// ---- Is it in the picture? cam: {x,y,z, fx,fy,fz (where it looks, a unit), fov (degrees, up and down), aspect}; y: the ground under the sight;
// walls: what may hide it (shapes.js solids, tops over the sea); ground(x,z): the land's height, or nothing. Answers null, or why not:
// 'near' (one stands in it), 'far', 'out' (its middle is not in the picture or too little of it is), 'small', 'hidden'.
export function missed(s,cam,y,walls=[],ground=null){
  const dx=s.x-cam.x,dz=s.z-cam.z,flat=Math.hypot(dx,dz)
  if(flat<s.r*.8&&cam.y<y+s.h&&cam.y>y+(s.low||0))return 'near'
  const mid={x:s.x,y:y+(s.h+(s.low||0))/2,z:s.z},d=Math.hypot(dx,mid.y-cam.y,dz)
  const see=lens(cam)
  if(!see(mid))return 'out'
  if(d>farOf(s)+s.h/2)return 'far'
  // What of its height shows from here; of its breadth half from the side, all of it from above.
  const tall=tallOf(s)*flat/d,size=Math.max(tall,s.r*(1+Math.abs(mid.y-cam.y)/d))/(2*d*tanOf(cam.fov))
  if(size<PART)return 'small'
  // Twelve points of it: four heights, and the middle and both sides of each.
  const sx=-dz/(flat||1)*s.r*.6,sz=dx/(flat||1)*s.r*.6
  let seen=0,open=0,body=0,bare=0
  const near=walls.filter(w=>!own(s,w))
  for(const f of [.12,.32,.66,.97])for(const k of [0,-1,1]){
    const q={x:s.x+sx*k,y:y+(s.low||0)+tallOf(s)*f,z:s.z+sz*k}
    if(!see(q))continue
    seen++;if(f<.5)body++
    if(!blocked(cam,q,near,s)&&!(ground&&under(cam,q,ground,s.r))){open++;if(f<.5)bare++}
  }
  if(seen<5)return 'out'
  // Of all but a lone tower something of the lower third too: beside a spire the upper points are sky, and a spire over a roof is not a church.
  if(s.r>=9&&body>2&&!bare)return 'hidden'
  return open<seen*.4?'hidden':null
}
// A wall of the sight itself hides nothing of it: one whose middle is within its breadth, or wide for a building far longer than what one aims at; or one it stands in, as the hotel in its shopping centre.
function own(s,w){
  const x=w.line?(w.minX+w.maxX)/2:w.x,z=w.line?(w.minZ+w.maxZ)/2:w.z
  return Math.hypot(x-s.x,z-s.z)<(s.wide||s.r+1)||!!w.line&&inside(w,s.x,s.z,0)
}
const ROOF=12 // no pitched roof goes higher over its eaves
// Whether a wall or the roof on it stands in the straight line to q, up to where the sight itself begins.
function blocked(a,q,walls,s){
  const dx=q.x-a.x,dy=q.y-a.y,dz=q.z-a.z,d=Math.hypot(dx,dz),n=Math.ceil(d/.4)
  const on=walls.filter(w=>{
    if(!(w.h+(w.roofAt?ROOF:0)>Math.min(a.y,q.y)))return false
    const r=w.line?0:Math.hypot(w.w,w.d)/2,x0=w.line?w.minX:w.x-r,x1=w.line?w.maxX:w.x+r,z0=w.line?w.minZ:w.z-r,z1=w.line?w.maxZ:w.z+r
    return x1>=Math.min(a.x,q.x)&&x0<=Math.max(a.x,q.x)&&z1>=Math.min(a.z,q.z)&&z0<=Math.max(a.z,q.z)
  })
  for(let i=1;i<n&&on.length;i++){
    const f=i/n,x=a.x+dx*f,z=a.z+dz*f,y=a.y+dy*f
    if(Math.hypot(x-s.x,z-s.z)<s.r)return false
    for(const w of on)if(Math.max(w.h,w.roofAt?w.h+ROOF:0)>y&&!(w.base>y)&&inside(w,x,z,.1)&&(w.roofAt?.(x,z)??w.h)>y)return true
  }
  return false
}
// Whether the land itself stands between.
function under(a,b,ground,r){
  const d=Math.hypot(b.x-a.x,b.z-a.z),n=Math.min(40,Math.ceil(d/8))
  for(let i=1;i<n;i++){const f=i/n;if(d*(1-f)>r+4&&ground(a.x+(b.x-a.x)*f,a.z+(b.z-a.z)*f)>a.y+(b.y-a.y)*f+.5)return true}
  return false
}
// A point in the picture or not, for a camera that does not lean.
function lens({x,y,z,fx,fy,fz,fov,aspect}){
  const k=Math.hypot(fx,fz)||1e-6,rx=-fz/k,rz=fx/k,ux=-rz*fy,uy=rz*fx-rx*fz,uz=rx*fy,t=tanOf(fov)
  return q=>{
    const dx=q.x-x,dy=q.y-y,dz=q.z-z,f=dx*fx+dy*fy+dz*fz
    return f>0&&Math.abs(dx*rx+dz*rz)<f*t*aspect&&Math.abs(dx*ux+dy*uy+dz*uz)<f*t
  }
}
// Of the sights near x,z those that may be in a picture, the nearest first.
export const around=(x,z,list=sights,more=1)=>list.filter(s=>Math.hypot(s.x-x,s.z-z)<(farOf(s)+s.h/2)*more).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))
export const why={near:'Seisad ise pildi sees, mine kaugemale',far:'Jäi liiga kaugeks, mine lähemale',out:'Ei mahtunud pildile ära',small:'Jäi liiga väikeseks, mine lähemale',hidden:'Miski on ees'}

// ---- What a picture brings.
export const pay=s=>5+Math.min(10,Math.round((Math.hypot(s.x,s.z)>12000?4:0)+(sizeOf(s)<12?4:0)+(s.x<-80000?3:0))) // further off and harder to find is worth more
export const steps=[[Math.ceil(total*.3),25],[Math.ceil(total*.6),60],[total,250]]
export const nextStep=n=>steps.find(([m])=>m>n)||null
// The rare pictures, each once for a place. now: nowAt() of fish-rules.js {h, season, rain, cloud}.
export const rare={sunset:'loojangus',storm:'äikeses',snow:'lumesajus',flag:'lipu heiskamisel'},RARE=5
export function rareOf(s,now){
  if(s.flag&&flagState(now.h*60).phase==='raising')return 'flag'
  if(now.season==='winter')return now.rain>.1?'snow':now.h>=20&&now.h<21.5&&now.cloud<.5?'sunset':null
  if(now.rain>=.5&&now.cloud>=.95)return 'storm'
  return now.h>=20&&now.h<21.5&&now.cloud<.5&&now.rain<.05?'sunset':null
}
// What a whole chapter brings: a title under one's name, worn like the explorer's (explorer-rules.js).
export const whole=(c,have)=>inCounty(c).every(s=>have.includes(s.id))
export const isCounty=c=>counties.includes(c)
