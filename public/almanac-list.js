// B2457: what there is to try in the game beside paid work (job-list.js) and the missions (mission-list.js): one table, one
// entry a thing. The phone's "Mida proovida" shows it (try-app.js), docs/almanahh.md is written from it (tools/almanac.mjs).
// A new feature gets an entry here; tests/almanac.test.mjs says which one is missing.
//
// {id, group, title, line (at most 90 characters), steps, at | plugin, needs, mode, docs, files, tried}
//   at       from the feature's own rules: a place, a list of places (the nearest counts), or nothing when it is anywhere
//   plugin   the id of a room in public/plugins: its place is its marker
//   steps    a key stands in braces and is said as the device has it: {E}, or {seat:K} where it is not pressed on foot (almanac.js)
//   tried    what shows that one has tried it. Any of:
//     press  beginnings of the hints whose key does it        room   the id of the room one is in
//     is     ({p,G})=> what one is in or on right now         near   metres from `at`
//     sent   the page's message to the server: 'gift', 'gear.buy' (it has that field) or 'firm.op=buy'
//     app    the page of the phone that is open
//     paid   the reason of an earning   deed  of a deed       went, did  what the statistics already count (travel-rules.js)
// Pure: loaded when the page is opened or the game has been on for a while (tried.js), never with the game's start.
import {sights} from './sight-rules.js'
import {quay,aegna} from './boat-rules.js'
import {berths} from './ferry-rules.js'
import {gates} from './ice-road-rules.js'
import {terminals} from './coach-rules.js'
import {stops} from './rail.js'
import {hangar} from './plane-rules.js'
import {pads} from './heli-rules.js'
import {stand as jetpack} from './jetpack-rules.js'
import {spots as gliders} from './glider-rules.js'
import {desk as tickets} from './flight-rules.js'
import {siteBy} from './salon-rules.js'
import {bay} from './seaboss-rules.js'
import {wrecks} from './wreck-rules.js'
import {trails} from './hike-rules.js'
import {pin as zoo} from './zoo-place.js'
import {pin as museum} from './vabaohu-place.js'
import {castle} from './castle-rules.js'
import {angla,lights,koguva} from './island-place.js'
import {towers} from './lighthouse-rules.js'
import {hill as crosses} from './hiiu-cross-rules.js'
import {square as kardla} from './kardla-market-rules.js'
import {square as kuressaare} from './island-market-rules.js'
import {standing as sidecars} from './sidecar-rules.js'
import {areas} from './ski.js'
import {counter as rink} from './rink-rules.js'
import {start as run} from './run-rules.js'
import {posts as quads} from './quad-rules.js'
import {stables} from './herd-rules.js'
import {garden} from './garden-rules.js'
import {field as cotton} from './cotton-rules.js'
import {site as rapla} from './build-rules.js'
import {stations} from './weather-station-rules.js'
import {shelters,gunShops,healthPoint} from './service-places.js'
import {shops} from './shop-rules.js'
import {spot as busker} from './busker-rules.js'
import {ruupor} from './maestro-rules.js'
import {venue as techno} from './techno-rules.js'
import {club} from './concerts.js'
import {site as rap,hours as rapHours} from './rap-rules.js'
import {centre as standup} from './standup-rules.js'
import {gateIn as stadium} from './stadium-rules.js'
import {spots as tv} from './tv-rules.js'
import {world as anne} from './anne-beach-rules.js'
import {centre as kaarsild} from './kaarsild-rules.js'
import {promenade} from './parnu-rules.js'
import {centre as valga} from './valka-rules.js'
import {memorials} from './cemetery-rules.js'
import {column} from './victory.js'
import {front as loco,loco as engine} from './loco.js'
import {statue} from './dish.js'
import {square as market} from './market-rules.js'
import {spots as coaches} from './powers-rules.js'
import {banks} from './bank-rules.js'
import {offices} from './tookassa-rules.js'
import {bays as turbo} from './turbo-rules.js'
import {spot as jasper} from './jasper-rules.js'
import {hall as scooters} from './business-rules.js'
import {cafe} from './cafe-rules.js'
import {baar} from './bar-rules.js'
import {remont} from './repair-rules.js'
import {yard as ploughs} from './plough-rules.js'
import {spot as garageAt,garages} from './haul-firm-rules.js'
import {yard as bins} from './waste-firm-places.js'
import {kinds as projects} from './project-rules.js'
import {homes as luxury} from './luxury-rules.js'
import {flats} from './burglary-rules.js'
import {hideouts} from './crew-rules.js'
import {den} from './mob-rules.js'
import {camps} from './camps-rules.js'
import {quays,house as prangli} from './math-rules.js'
import {home as bossBay} from './bosscar-rules.js'
import {isTrain} from './trainride-rules.js'

const spot=(q,label)=>({x:q.x,z:q.z,label})
const all=(list,label)=>list.map(q=>spot(q,typeof label==='function'?label(q):label))
const shop=id=>{const s=shops.find(s=>s.id===id);return spot(s,s.name)}
const coach=8 // the kind of a long-distance coach in the timetable (coach.js)
const rides=(...types)=>({p})=>types.includes(p.ride)
const craft=k=>({p})=>!!p.heli&&(p.heli.k||0)===k

// [id, its name, its icon in phone-ui.js]
export const groups=[
  ['liiklus','Sõida','car'],['ohk','Lenda','heli'],['meri','Merel ja saartel','boat'],['loodus','Loodus','explorer'],['sport','Sport','run'],
  ['melu','Muusika ja melu','play'],['linn','Linnas','city'],['raha','Kodu ja raha','house'],['jama','Pahandused','jouk'],['koos','Koos teistega','friends']
]

export const things=[
  // ---- Getting about.
  {id:'kaaperdus',group:'liiklus',title:'Võõras auto',line:'Iga auto on sinu oma, kui omanik parasjagu ei vaata.',
    steps:['Mine pargitud auto kõrvale ja vajuta {E}. Seisev auto on kohe sinu.','Liikluses: astu seisva auto juhiukse juurde ja vali „Varasta auto“ ({E}).','Juht võib vastu hakata ja pealtnägija helistab politseisse.'],
    docs:[],files:['rides.js','ride-name-rules.js','carjack.js','carjack-rules.js'],tried:{press:['Varasta auto','Istu autosse'],went:{auto:200}}},
  {id:'ratas',group:'liiklus',title:'Tõuks ja ratas',line:'Linna kiireim viis ummikust mööda. Kiiver on soovituslik.',
    steps:['Leia kõnniteelt tõuks või jalgratas.','Vajuta {E} ja sõida. Maha saab sama nupuga.'],docs:['docs/driving.md'],files:['rides.js','cycle.js','motion.js'],tried:{is:rides('Bolt','Kick','Bike','Cargo'),went:{ratas:200}}},
  {id:'buss',group:'liiklus',title:'Buss, tramm ja troll',line:'Päris liinid ja päris peatused. Piletitädi on ka päris.',
    steps:['Oota peatuses. Peatuse silt näitab aegu.','Kui uksed on lahti, vajuta {E}.','Sees: {seat:T} valib peatuse, {seat:K} kerib sinna.'],docs:[],files:['busride.js','stop-times.js','transit-play.js','conductor.js'],
    tried:{is:({G})=>!!G.passenger&&G.passenger.kind!==coach&&!isTrain(G.passenger.kind)}},
  {id:'bussivargus',group:'liiklus',title:'Võta buss üle',line:'Liinibuss koos reisijatega. Nad tahavad ikkagi koju.',
    steps:['Mine peatuses seisva bussi esiukse juurde.','Hoia {E} all, kuni juht on väljas.','Roolis avab {drive:L} uksed.'],docs:['docs/driving.md'],files:['bus-take.js','bus-take-rules.js','buses.js'],tried:{is:rides('Bus','Troll')}},
  {id:'rong',group:'liiklus',title:'Rongisõit',line:'Tallinnast Tartusse, Narva või Viljandisse. Aknast paistab päris Eesti.',at:all(stops,q=>q.label),
    steps:['Mine perroonile. {K} kerib järgmise rongini.','Uste avanedes vajuta {E}.','Sees: {seat:T} valib jaama, {seat:K} kerib kohale.'],docs:[],files:['trainride.js','rail-wait.js','rail.js','trains.js'],
    tried:{is:({G})=>!!G.passenger&&isTrain(G.passenger.kind)}},
  {id:'kaugbuss',group:'liiklus',title:'Kaugbuss',line:'Pikk ots, pehme iste ja tasuta kohv, mis jookseb aeglaselt.',at:all(terminals,q=>q.name),
    steps:['Mine bussijaama perroonile.','Uste avanedes vajuta {E}.','Sees: {seat:K} kerib, kohvimasin on ukse juures.'],docs:[],files:['coach.js','coach-inside.js','coach-rules.js','busstation.js','busstation-hall.js'],
    tried:{is:({G})=>G.passenger?.kind===coach}},
  {id:'takso',group:'liiklus',title:'Takso kohale',line:'Kutsu takso ja keri kohale. Kiireim viis teise Eesti otsa.',
    steps:['Ava telefonis Takso ja vali, kuhu sõita.','Oota autot ja istu peale ({E}).','Sõidu ajal kerib {seat:K} kohale.'],docs:[],files:['taxi.js','taxi-phone.js','taxi-road.js'],tried:{press:['Istu peale · ']}},
  {id:'turbo',group:'liiklus',title:'Turbo',line:'75 eurot ja auto arvab, et ta on lennuk.',needs:'€75 ja auto',at:turbo.map(b=>spot(b,'Turbo · '+b.name)),
    steps:['Sõida autoga Turbo boksi.','Vajuta {drive:U}.'],docs:[],files:['turbo-rules.js','turbo-art.js','rides.js'],tried:{press:['Turbo · ']}},
  {id:'rehvid',group:'liiklus',title:'Uued rehvid',line:'Jasper paneb alla naastud, slikid või midagi vahepealset.',needs:'auto',at:spot(jasper,'Jasperi töökoda'),
    steps:['Sõida autoga Jasperi töökoja ette.','Vajuta {drive:U} ja vali rehvid.'],docs:[],files:['tyre-service.js','tyre-rules.js','jasper-rules.js'],tried:{press:['Vaheta rehvid']}},
  {id:'atv',group:'liiklus',title:'ATV',line:'Rand, mets ja neli suurt ratast. Liiv läheb igale poole.',at:all(quads,q=>q.name),
    steps:['Leia ATV rannast, metsast või taluõuest.','Vajuta {E} ja hoia kõvasti kinni.'],docs:[],files:['quad.js','quad-rules.js','quad-art.js'],tried:{is:rides('Quad')}},
  {id:'traktor',group:'liiklus',title:'Traktor ja põllutöö',line:'Külgehaagitav ader, heinapallid ja kiirus, mis ei kiirusta.',
    steps:['Leia taluõuest traktor ja istu sisse ({E}).','Tagurda haagise või adra ette.','Vali „Haagi külge“ ({drive:E}).'],docs:[],files:['farm-machines.js','farm-machines-rules.js','farm-yard.js'],tried:{is:rides('Tractor')}},
  {id:'hobune',group:'liiklus',title:'Ratsutamine',line:'Traavib, galopeerib ja hüppab üle aia. Kütust ei küsi.',at:all(stables,q=>q.name),
    steps:['Leia saduldatud hobune ratsatalust või karjast.','Mine kõrvale ja vajuta {E}.','{horse:Shift} paneb galopeerima, {horse:Space} hüppab.'],docs:[],files:['riding.js','riding-rules.js','herds.js','herd-rules.js'],tried:{is:rides('Horse')}},
  {id:'kylgkorv',group:'liiklus',title:'Külgkorviga Kihnus',line:'Kihnu päris ühistransport: üks sõidab, teine istub korvis.',at:sidecars.map(([id,x,z])=>({x,z,label:'Kihnu'})),
    steps:['Sõida praamiga Kihnu.','Otsi külgkorviga mootorratas ja vajuta {E}.'],docs:[],files:['sidecar-rules.js','sidecar-art.js','cycle.js'],tried:{is:rides('Sidecar')}},
  {id:'ylemuseauto',group:'liiklus',title:'Ülemuse auto',line:'Põrsas Tšilli seisab kontori ees. Kes selle võtab, saab kinga.',at:spot(bossBay,'Kontori parkla'),
    steps:['Mine kontori ette parklasse.','Vali „Võta ülemuse auto“ ({E}).','Uuesti tööle saab kümne minuti pärast.'],docs:[],files:['bosscar.js','bosscar-rules.js','employ.js','ride-name-rules.js'],tried:{press:['Võta ülemuse auto']}},

  // ---- In the air.
  {id:'lennuk',group:'ohk',title:'Lennuk ise',line:'Pääsuke P-1 ootab lennuväljal, võti on sees.',at:spot(hangar,'Tallinna lennujaam'),mode:'plane',
    steps:['Istu lennukisse ({foot:E}).','Hoia {W}, kuni hoog on sees, siis {Space} tõstab nina.','Maandumiseks {S} ja sirge tee.'],docs:[],files:['plane.js','plane-rules.js','hangar.js','airport.js'],tried:{is:({p})=>!!p.heli&&(p.heli.k===1||p.heli.k>=10)}},
  {id:'kopter',group:'ohk',title:'Kopter',line:'Linnahalli katuselt üles ja üle vanalinna. Korstnaid tuleb vältida.',at:all(pads,q=>q.name),mode:'heli',
    steps:['Istu kopterisse ({foot:E}).','{Space} tõuseb, {Shift} laskub.','Maandu aeglaselt, siis {E}.'],docs:[],files:['heli.js','heli-rules.js'],tried:{is:craft(0)}},
  {id:'havitaja',group:'ohk',title:'Kiirkajakas K-9',line:'Reaktiivlennuk lennubaasis. Ametlikult sind seal ei ole.',at:spot(camps.find(c=>c.plane).plane,'Ämari lennubaas'),mode:'plane',
    steps:['Hiili Ämari baasi: auk aias, pimedus või varustusveok.','Istu lennukisse ({foot:E}).','Kui sireen hakkab, hoia {W}.'],docs:[],files:['camps.js','camps-rules.js','plane.js'],tried:{is:craft(2)}},
  {id:'jetpack',group:'ohk',title:'Jetpack',line:'Minut kütust ja üsna vähe ohutusjuhendit.',at:spot(jetpack,'Ämari lennubaas'),mode:'jet',
    steps:['Leia Tõusik T-1 Ämari baasist hävitaja kõrvalt.','Pane selga ({foot:E}).','{Space} tõuseb, {Shift} laskub. Maa peal täitub paak ise.'],docs:[],files:['jetpack.js','jetpack-rules.js'],tried:{is:craft(3)}},
  {id:'tiibvari',group:'ohk',title:'Paraplaan',line:'Hüppa Patkulilt alla. Varju avamine on soovitatav.',needs:'€5',at:spot(gliders.find(s=>s.id==='patkuli'),'Patkuli vaateplatvorm'),
    steps:['Laenuta paraplaan ({E}).','Hüppa üle ääre ja ava vari ({Space}).','Pööra vasakule ja paremale, maandu pehmelt.'],docs:[],files:['glider.js','glider-rules.js'],tried:{is:({p})=>p.glide!==undefined}},
  {id:'reis',group:'ohk',title:'Puhkusereis',line:'Pilet Londonisse, Pariisi või Istanbuli. Kohale pole veel keegi jõudnud.',needs:'€40–€150',at:spot(tickets,'Tallinna lennujaam · piletid'),
    steps:['Osta lennujaama ees pilet ({E}).','Istu lennukisse ja naudi vaadet.','Riigipiiril juhtub alati midagi.'],docs:[],files:['flight.js','flight-rules.js','flights-rules.js'],tried:{is:({G})=>!!G.flight}},
  {id:'droon',group:'ohk',title:'Droon',line:'Väike, sumisev ja kolme pommiga. Naabritele ei meeldi.',needs:'€350',at:all(gunShops,q=>q.name),
    steps:['Osta droon relvapoest.','Lase lendu: {6}.','Alla tuleb sama nupuga. Aku kestab minuti.'],docs:[],files:['drone.js','weapons.js','gear-rules.js'],tried:{is:({copter})=>!!copter?.flying}},
  {id:'vurr',group:'ohk',title:'Oma kopter',line:'Kopteriõues võib enne ostmist proovilennu teha.',at:spot(siteBy.vurr,'Kopteriõu Vurr'),
    steps:['Mine lennujaama platsile Kopteriõue.','Istu sisse ja vaata ringi ({E}).','Proovi või osta ({F}). Oma kopteri kutsub telefon: Sõidukid.'],docs:['docs/salon.md'],files:['heli-yard.js','sale-yard.js','craft-types.js','salon-drive.js'],tried:{near:14}},

  // ---- The sea and the islands.
  {id:'praam',group:'meri',title:'Praamiga saarele',line:'Hiiumaa, Saaremaa, Vormsi või Kihnu. Pardal on pallimeri ja pirukad.',needs:'€3 jala, €10 autoga',at:all(berths,q=>'Praamisadam · '+q.name),
    steps:['Hiiumaale ja Vormsile Rohukülast, Saaremaale Virtsust, Kihnu Munalaiust.','Osta sadamas pilet putkast või automaadist ({E}).','Oota oma rida. Kui lastakse, mine või sõida rampi mööda peale.','{K} kerib teisele kaldale.'],docs:['docs/ferries.md'],files:['ferry.js','ferry-rules.js','ferry-harbour.js','ferry-queue.js'],
    tried:{press:['Osta pilet ','Osta praamipilet pardal'],is:({p})=>!!p.sea}},
  {id:'praamielu',group:'meri',title:'Elu praamil',line:'Lase kaptenilt laeva pasunat või hüppa pallimerre.',at:all(berths,q=>'Praamisadam · '+q.name),
    steps:['Sõida praamiga.','Käi pardal ringi: reeling, kiiker, pallimeri, kapteni sild.','Koputa kaptenisillal ja räägi kapteniga ({E}).'],docs:['docs/ferries.md'],files:['ferry-life.js','ferry-life-rules.js','ferry-life-art.js'],
    tried:{press:['Hüppa pallimerre','Lase laeva pasunat','Viska kajakatele saia','Vaata kiikriga merele','Toetu reelingule']}},
  {id:'jaatee',group:'meri',title:'Jäätee Hiiumaale',line:'22 kilomeetrit üle mere. Sõida alla 25 või 40–70, aga mitte vahepealset.',needs:'talv ja avatud jäätee',at:all(gates,q=>'Jäätee · '+(q.end?'Heltermaa':'Rohuküla')),
    steps:['Sõida autoga Rohuküla või Heltermaa jäätee väravasse.','Kuula valvuri reegleid.','Hoia kiirust ja vaata pragusid.'],docs:['docs/ice-road.md'],files:['ice-road.js','ice-road-rules.js','ice.js','ice-rules.js'],
    tried:{near:150}},
  {id:'paat',group:'meri',title:'Paat ja jaht',line:'Kalapaat, jaht või purjekas Linnahalli kai äärest. Tasuta.',at:spot({x:1442,z:-1160},'Linnahalli paadisadam'),mode:'boat',
    steps:['Mine Linnahalli paadisadamasse.','Vali paat ({foot:E}).','Maale saab kai või ranna ääres ({E}).'],docs:[],files:['boats.js','boat-rules.js'],tried:{is:({G})=>!!G.boat&&!G.boat.own,went:{paat:200}}},
  {id:'aegna',group:'meri',title:'Aegna',line:'Väike saar, suur vangla ja väga rahulikud kajakad.',at:spot(aegna,'Aegna'),
    steps:['Võta Linnahalli kai äärest paat.','Sõida põhja, umbes 14 km.','Astu Aegna sadamas maale ({boat:E}).'],docs:[],files:['boats.js','boat-rules.js'],tried:{near:1400}},
  {id:'kihnu',group:'meri',title:'Kihnu',line:'Triibulised seelikud, tuletorn ja mootorrattad.',at:spot({x:sidecars[0][1],z:sidecars[0][2]},'Kihnu'),
    steps:['Sõida Munalaiu sadamasse ja osta praamipilet.','Saarel sõidab kõige paremini külgkorv.'],docs:['docs/ferries.md'],files:['ferry-rules.js','sidecar-rules.js','island-place.js'],tried:{near:4000}},
  {id:'linnus',group:'meri',title:'Kuressaare linnus',line:'Kindlus vallikraavi taga. Lõvi ei ole enam kodus.',at:spot(castle,castle.name),
    steps:['Sõida praamiga Muhusse ja üle tammi Kuressaarde.','Mine väravast sisehoovi.'],docs:[],files:['castle-rules.js','castle-art.js','island-place.js'],tried:{near:60}},
  {id:'tuletorn',group:'meri',title:'Hiiumaa tuletornid',line:'Kõpu, Ristna ja Tahkuna. Trepp on pikk, vaade veel pikem.',at:all(towers,q=>q.name),
    steps:['Sõida Hiiumaale.','Mine tuletorni uksest sisse ja trepist üles.','Rõdult näeb merd igas suunas.'],docs:['docs/hiiumaa.md'],files:['lighthouse.js','lighthouse-rules.js'],tried:{near:9}},
  {id:'ristimagi',group:'meri',title:'Rist Ristimäele',line:'Esimest korda Hiiumaal? Siis jäta siia kahest oksast rist.',at:spot(crosses,'Ristimägi'),
    steps:['Korja metsa alt kaks oksa ({E}).','Vali koht ja pane rist ({E}).','Sinu rist jääb teistele näha.'],docs:['docs/hiiumaa.md'],files:['hiiu-work.js','hiiu-cross-rules.js'],tried:{press:['Pane rist siia'],sent:['rist.o=set']}},
  {id:'saareturg',group:'meri',title:'Saarte turud',line:'Kärdla ja Kuressaare turg: mesi, suitsukala ja mahl.',at:[spot(kardla,'Kärdla turg'),spot(kuressaare,'Kuressaare turg')],
    steps:['Mine päeval turule.','Astu leti juurde ja vali kaup ({E}).'],docs:['docs/kardla.md'],files:['island-market.js','island-market-rules.js','kardla-market-rules.js','kardla-work.js'],tried:{near:22}},
  {id:'pangatuli',group:'meri',title:'Saaremaa tuulikud ja tuletorn',line:'Angla veskid, Koguva küla ja Sõrve tuli. Ühe päeva ring.',at:[spot(angla[0],'Angla tuulikud'),spot(koguva,'Koguva küla'),spot(lights.find(q=>q.id==='sorve'),'Sõrve tuletorn')],
    steps:['Sõida praamiga Kuivastusse.','Edasi autoga, päris teid mööda.'],docs:[],files:['island-place.js','island-art.js'],tried:{near:120}},
  {id:'allveelaev',group:'meri',title:'Allveelaev',line:'Oma allveelaev, periskoop ja väga vaikne naabruskond.',needs:'oma allveelaev',plugin:'laevatehas',mode:'sub',
    steps:['Osta telefonis Sõidukid alt allveelaev.','Lase see vette tuua ja astu peale ({foot:E}).','{Shift} sukeldub, {Space} tõuseb, {B} avab periskoobi.'],docs:[],files:['sub.js','sub-rules.js','deep.js','sub-crew-rules.js'],tried:{is:({p})=>!!p.sub}},
  {id:'vrakid',group:'meri',title:'Vrakid lahe põhjas',line:'Kuus laeva Tallinna lahe põhjas ja igas üks asi, mille saab kaasa võtta.',needs:'allveelaev',at:Object.values(wrecks).map(q=>spot(q,'Vrakk')),
    steps:['Küsi Meremuheumis Arvo Periskoobilt vrakkide raamatut.','Sukeldu vraki juurde.','Haarats toob leiu üles.'],docs:['docs/fishing.md'],files:['wreck-rules.js','fish-room.js','sonar-rules.js'],tried:{near:120}},
  {id:'varvas',group:'meri',title:'Oma paat või jaht',line:'Paadikai Märg Varvas müüb kõike, mis ei upu kohe.',at:spot(siteBy.varvas,'Paadikai Märg Varvas'),
    steps:['Mine Lennusadama paadikaile.','Istu paati ja vaata ringi ({E}).','Proovi või osta ({F}).'],docs:['docs/salon.md'],files:['boat-quay.js','sale-yard.js','yacht.js','yacht-play.js'],tried:{near:18}},
  {id:'kouts',group:'meri',title:'Kapten Kõuts',line:'Merekarvane piraatkass tiirleb lahel. Teda jahitakse koos.',at:spot(bay,'Tallinna laht'),
    steps:['Kogunemine on iga kahe tunni tagant poolel tunnil Linnahalli paadisadamas.','Võta paat ja relv.','Lase koos teistega. Preemia jagatakse.'],docs:[],files:['seaboss.js','seaboss-rules.js'],tried:{sent:['seaboss'],paid:['seaboss']}},

  // ---- Nature.
  {id:'matkarada',group:'loodus',title:'Matkarajad',line:'Seitse päris rada: rabad, Nõmme nõlv ja Sääretirp.',at:trails.map(t=>spot(t.head,t.name)),
    steps:['Mine raja algusesse ja loe rajatahvlit ({E}).','Kõnni rada läbi. Käidud osa jääb meelde.','Ära astu laudteelt kõrvale.'],docs:['docs/hikes.md'],files:['hike.js','hike-rules.js','hike-list.js','hike-ground.js','hike-art.js','hike-plants.js'],tried:{press:['Loe rajatahvlit','Loe tahvlit']}},
  {id:'zoopark',group:'loodus',title:'Loomaaed',line:'Jääkarust kaljukitseni. Pilet on odavam kui inspektor.',at:spot(zoo,'Tallinna loomaaed'),
    steps:['Osta väravas pilet ({E}).','Vaata plaani ja loe tahvleid.','Söötmise ajad on plaanil.'],docs:['docs/zoo.md'],files:['zoo.js','zoo-rules.js','zoo-place.js','zoo-build.js'],tried:{sent:['zoo.o=ticket'],press:['Vaata loomaaia plaani']}},
  {id:'kassikoer',group:'loodus',title:'Silita kassi',line:'Iga kass ja koer linnas lubab. Mõni nõuab.',steps:['Leia tänavalt kass või koer.','Mine lähedale ja vajuta {E}.'],docs:[],files:['petting.js','animals.js'],tried:{press:['Paita kassi','Paita koera']}},
  {id:'lemmikloom',group:'loodus',title:'Oma lemmikloom',line:'Võta varjupaigast kass või koer. Iseloomu saad ise valida.',at:all(shelters,q=>q.name),
    steps:['Mine varjupaika ({E}).','Vali tõug, iseloom ja nimi.','Jalutama läheb nupuga {7}.'],docs:[],files:['pets.js','pet-rules.js'],tried:{is:({p})=>!!p.pet}},
  {id:'muki',group:'loodus',title:'Krokodill Muki',line:'Anne kanali rannas elab krokodill. Ta armastab silitamist.',at:spot(anne(0,5),'Anne kanali rand'),
    steps:['Mine Tartus Anne kanali randa.','Silita Mukit või boat ({E}). Aeglaselt.'],docs:[],files:['anne-beach.js','anne-beach-rules.js'],tried:{press:['Silita krokodilli','Silita boat']}},
  {id:'lehm',group:'loodus',title:'Lükka lehm ümber',line:'Öösel, tasa ja pigem kahekesi. Talumees magab kerge unega.',
    steps:['Leia öösel väljaspool linna magav lehmakari.','Hiili kõrvale, ära jookse.','Lükka ({E}) ja jookse siis küll.'],docs:[],files:['cow-tip.js','cow-tip-rules.js','cow-model.js'],tried:{press:['Lükka lehm ümber','Lükka kaasa'],sent:['cow.push']}},
  {id:'aed',group:'loodus',title:'Peenar Toompargis',line:'Istuta, kasta ja korja. Porgand ei küsi, kes sa oled.',at:spot(garden,'Kogukonnaaed Toompargis'),
    steps:['Mine Toompargi aeda.','Vali peenar ja istuta ({E}).','Tule hiljem kastma ja korjama.'],docs:[],files:['garden.js','garden-rules.js','pantry.js'],tried:{press:['Peenar ']}},
  {id:'puuvill',group:'loodus',title:'Puuvill ja kangas',line:'Eesti ainus puuvillapõld. Viiest tupsust saab kanga.',at:spot(cotton,'Puuvillapõld Toompargis'),
    steps:['Korja küpsed tupsud ({E}).','Koo viiest tupsust kuuris kangas.'],docs:[],files:['cotton.js','cotton-rules.js'],tried:{near:12}},
  {id:'ilmajaam',group:'loodus',title:'Telli ilma',line:'Ilmajaamas saab kogu Eestile lume või päikese osta.',needs:'€15 ilm, €40 aastaaeg',at:stations.map(q=>spot(q,'Ilmajaam · '+q.name)),
    steps:['Mine ilmajaama masti juurde ({E}).','Vali ilm või aastaaeg.','Kõik mängijad näevad seda.'],docs:[],files:['climate.js','weather-station-rules.js','weather.js','season.js'],tried:{sent:['climate']}},
  {id:'vabaohumuuseum',group:'loodus',title:'Vabaõhumuuseum',line:'Tuulikud, kiik ja Kuie kool, kus tund päriselt algab.',at:spot(museum,'Eesti Vabaõhumuuseum'),
    steps:['Osta väravas pilet ({E}).','Mine kiigele või Kuie kooli tundi.','Kõht täis: Kolu kõrts.'],docs:['docs/open-air-museum.md'],files:['vabaohu.js','vabaohu-rules.js','vabaohu-place.js','vabaohu-school.js'],tried:{press:['Astu kiigele','Vaata muuseumi plaani','Mine Kuie kooli tundi']}},

  // ---- Sport.
  {id:'suusad',group:'sport',title:'Suusad ja lumelaud',line:'Viis päris mäge tõstukitega. Laenutus on tasuta.',at:all(areas.map(a=>({...a.stop,name:a.name})),q=>q.name),mode:'ski',
    steps:['Laenuta suusad või lumelaud ({foot:E}).','Sõida tõstukiga üles ({E}).','Õhus teevad {Q} ja {F} haaret.'],docs:[],files:['slopes.js','ski.js','ski-hills.js'],tried:{is:rides('Ski','Board')}},
  {id:'uisud',group:'sport',title:'Harju tänava liuväli',line:'Uisud 4 eurot, kukkumine tasuta.',needs:'€4, detsember kuni veebruar',at:spot(rink,'Harju tänava uisulaenutus'),
    steps:['Laenuta uisud ({E}).','Uisuta ringi. Järsk pööre lõpeb istuli.'],docs:[],files:['rink.js','rink-rules.js'],tried:{press:['Laenuta uisud']}},
  {id:'linnajooks',group:'sport',title:'Linnajooks',line:'441 meetrit Hirvepargis koos tõketega. Su eelmine aeg jookseb kõrval.',at:spot(run,'Hirvepark'),
    steps:['Mine Hirveparki stardi juurde ({E}).','Jookse läbi väravate, {Space} viib üle tõkke.'],docs:[],files:['city-run.js','run.js','run-rules.js'],tried:{press:['Linnajooks']}},
  {id:'jousaal',group:'sport',title:'Jõusaal',line:'Tõsta, kuni käsi väriseb. Edetabel on seinal.',plugin:'gym',
    steps:['Mine sisse ja vali masin ({E}).','Iga seeria on raskem ja kiirem. Pane raskus ära, enne kui käed alla annavad.'],docs:[],files:['plugins/gym/index.js','plugins/gym/train.js'],tried:{room:'gym'}},
  {id:'rulahoov',group:'sport',title:'Rulahoov',line:'Renn, käsipuu ja kõva asfalt.',plugin:'skate',
    steps:['Mine Rulahoovi ({E}).','Hoog sisse, {Space} hüppab, trikid on {skate:Q} ja {skate:F}.'],docs:[],files:['plugins/skate/index.js'],tried:{room:'skate'}},
  {id:'suusahyppetorn',group:'sport',title:'Tehvandi hüppemägi',line:'K90. Alla saab igal juhul.',plugin:'tehvandi',
    steps:['Mine Otepääl hüppemäele ({E}).','Lükka hoog sisse ja tõuka õigel hetkel: {Space}.'],docs:[],files:['plugins/tehvandi/index.js'],tried:{room:'tehvandi'}},
  {id:'ujumine',group:'sport',title:'Ujumine',line:'Meri, järv või kanal. Talvel on vesi karastav.',steps:['Jookse vette.','Kaldale tagasi saab ujudes, paati ka.'],docs:[],files:['movement.js','travel-rules.js'],tried:{is:({p})=>!!p.swimming,went:{ujudes:10}}},
  {id:'supervoimed',group:'sport',title:'Supervõime pudelist',line:'Treener Välk segab joogi, mis töötab täpselt minuti.',needs:'€15',at:coaches.map(q=>spot(q,'Treener Välk')),
    steps:['Leia Treener Välk Otepäält või Tartust ({E}).','Vali superhüpe, välkjooks või kilbinahk.'],docs:[],files:['powers.js','powers-rules.js'],tried:{press:['Treener Välk']}},

  // ---- Music and crowds.
  {id:'band',group:'melu',title:'Oma bänd',line:'Kitarr, bass, trummid ja süntesaator. Kuulajaid kohe ei lubata.',plugin:'band',
    steps:['Mine Prooviruumi ja võta pill ({E}).','Alusta lugu ja mängi numbreid rütmis.','Sõbrad võtavad teised pillid.'],docs:[],files:['plugins/band/index.js'],tried:{room:'band'}},
  {id:'triinu',group:'melu',title:'Triinu baar',line:'Teeäärne baar Rimmi külas, kus pidu ei lõpe kunagi.',plugin:'bar',
    steps:['Sõida Võrumaale Rimmi külla.','Mine sisse, tantsi või osta jook ({E}).'],docs:[],files:['plugins/bar/index.js'],tried:{room:'bar'}},
  {id:'elvafest',group:'melu',title:'Elva hiphopifestival',line:'Lava, bass ja rahvas, kes teab kõiki sõnu.',plugin:'hiphop',
    steps:['Sõida rongi või autoga Elvasse.','Lava ees liitu rahvaga ({E}).'],docs:[],files:['hiphop.js','plugins/hiphop/index.js'],tried:{room:'hiphop',press:['Liitu rahvaga']}},
  {id:'rapiduell',group:'melu',title:'Räpiduell Linnahallis',line:'Vasta räpparile laval. Publik hääletab.',at:spot(rap,'Linnahalli ees'),needs:'linna kell '+rapHours.join(' või '),
    steps:['Tule õigel tunnil Linnahalli ette.','Ela kaasa ja hääleta ({E}).','Kui lava on vaba, astu ise üles.'],docs:[],files:['rap.js','rap-rules.js'],tried:{press:['Astu lavale','Ela kaasa','Hääleta võitja poolt']}},
  {id:'noep',group:'melu',title:'Staadionikontsert',line:'NOEP Lilleküla staadionil. Värav avatakse kell 19, pill algab 20.',needs:'€25, linna kell 19 kuni 24',at:spot(stadium,'Lilleküla staadion'),
    steps:['Tule õhtul staadioni väravasse.','Osta pilet ({E}) ja mine lava ette.'],docs:[],files:['stadium.js','stadium-rules.js'],tried:{press:['Osta pilet · ']}},
  {id:'helmi',group:'melu',title:'Helmi Neoon Raplas',line:'Ööklubi kontsert iga tunni kolmveerandil. Kolm minutit kurbust.',at:spot(club,'Ööklubi Madhouse, Rapla'),
    steps:['Sõida Raplasse ööklubisse ({E}).','Kontsert algab iga tunni 45. minutil.'],docs:[],files:['concerts-play.js','concerts.js'],tried:{near:14}},
  {id:'techno',group:'melu',title:'Hard techno Tulikal',line:'Uks on kinni, aga tänav tantsib. Sina ka.',at:spot(techno,'Tulika 9/11'),
    steps:['Mine Tulika tänavale ukse ette.','Seisa rahva sekka.'],docs:[],files:['techno.js','techno-rules.js'],tried:{near:18}},
  {id:'maestro',group:'melu',title:'Maestro Mart',line:'Mees, ratas ja makk Rakvere keskväljakul. Ta ootab kiitust.',at:spot(ruupor,'Rakvere keskväljak'),
    steps:['Mine Rakvere ruupori juurde.','Astu Mardi ette ja ütle, mis sa arvad ({E}).'],docs:[],files:['maestro.js','maestro-rules.js'],tried:{near:20}},
  {id:'lootsamees',group:'melu',title:'Lõõtsamängija',line:'Balti jaama valss, mida kõik kuulevad samal hetkel.',needs:'€2',at:spot(busker,'Balti jaama ootepaviljon'),
    steps:['Mine ootepaviljoni ette.','Pane kaks eurot kübarasse ({E}).'],docs:[],files:['busker.js','busker-rules.js','accordion.js'],tried:{press:['Anneta €']}},
  {id:'katused',group:'melu',title:'Vanalinna katused',line:'Roni vanalinna katusele ja lugu hakkab ise mängima.',at:spot(market,'Raekoja plats'),
    steps:['Seisa vanalinnas seina ees ja hoia {Space} all.','Jookse katuselt katusele.'],docs:[],files:['rooftops.js','rooftops-rules.js','climb-rules.js','movement.js'],tried:{press:['Ronin · ']}},
  {id:'joulud',group:'melu',title:'Jõuluturg',line:'Glögi, piparkoogid ja karussell Raekoja platsil.',needs:'jõuluaeg',at:spot(market,'Raekoja plats'),
    steps:['Mine jõulude ajal Raekoja platsile.','Osta letist midagi sooja ({E}).'],docs:[],files:['market.js','market-rules.js','market-live.js'],tried:{press:['Jõuluturg · ']}},
  {id:'jouluvana',group:'melu',title:'Jõuluvana',line:'23.–27. detsembril käib ta vanalinnas ringi. Kott on päris.',needs:'23.–27. detsember',at:spot(market,'Vanalinn'),
    steps:['Kuula kelli vanalinna ümber.','Räägi jõuluvanaga ({E}).'],docs:[],files:['santa.js','santa-rules.js'],tried:{press:['Räägi jõuluvanaga'],paid:['santa']}},

  // ---- In town.
  {id:'kaubanduskeskus',group:'linn',title:'Viru keskus',line:'Neli korrust, eskalaatorid ja lift, kuhu kunagi ei mahu.',at:spot({x:1226.3,z:172.4},'Viru keskus'),
    steps:['Mine uksest sisse ({E}).','Vaata korruste plaani.','Poodi saab lihtsalt sisse jalutada.'],docs:['docs/lifts.md','docs/indoor-plans.md'],files:['mall.js','mall-rules.js','mall-lift.js','malls.js'],tried:{press:['Korruste plaan','Kutsu lift','Istu pingile']}},
  {id:'riided',group:'linn',title:'Uued riided',line:'Dressid, kleit või talvemantel. Peegel ei valeta.',plugin:'boutique',
    steps:['Mine riidepoodi.','Proovi riideid ({E}).'],docs:[],files:['plugins/boutique/index.js','shop-rooms.js','appearance.js'],tried:{press:['Proovi riideid'],room:'boutique'}},
  {id:'juuksur',group:'linn',title:'Juuksur',line:'Uus soeng viie minutiga. Kahetseda saab kauem.',at:spot({x:0,z:0},'Industry62 maja'),
    steps:['Mine kontorimaja juuksuri ukse juurde.','Vali soeng ({E}).'],docs:[],files:['prompts.js','office-rules.js','hair.js'],tried:{press:['Juuksur ']}},
  {id:'saun',group:'linn',title:'Avalik saun',line:'Viska leili. Kes esimesena välja läheb, on kaotanud.',at:shop('saun'),
    steps:['Mine Vana-Kalamaja sauna.','Viska kerisele leili ({E}).'],docs:[],files:['shops.js','shop-rules.js'],tried:{press:['Viska kerisele leili']}},
  {id:'toit',group:'linn',title:'Söök tänavalt',line:'Burger, sõõrik või kilu. Söömine teeb terveks ja kiireks.',at:['part','kunn','soorik','kringel'].map(shop),
    steps:['Mine poodi või kioski juurde ({E}).','Vali söök.','Ampsu võtab {F}.'],docs:[],files:['shops.js','shop-rules.js','snack.js'],tried:{is:({G,stats})=>!!stats?.snack}},
  {id:'kojuvedu',group:'linn',title:'Toit kulleriga',line:'Telli burger sinna, kus sa parasjagu seisad.',steps:['Ava telefonis Toit.','Vali söök ja oota kullerit.','Kuller annab toidu kätte, ampsu võtab {F}.'],docs:[],files:['foodapp.js','couriers.js','couriers-rules.js','purse.js'],tried:{sent:['money.why=food-order']}},
  {id:'apteek',group:'linn',title:'Raeapteek',line:'Aastast 1422. Mõni rohi on samast ajast.',at:shop('raeapteek'),
    steps:['Mine Raekoja platsil apteeki ({E}).','Osta midagi, mida keegi ei soovita.'],docs:[],files:['raeapteek-rules.js','shops.js','shop-rules.js'],tried:{near:5}},
  {id:'seapraad',group:'linn',title:'Legendaarne seapraad',line:'Monument toidule. Kummarda.',at:spot(statue,'Vabaduse väljak'),
    steps:['Mine Vabaduse väljakule.','Uuri taldrikut ({E}).'],docs:[],files:['dish.js','prompts.js'],tried:{press:['Legendaarne seapraad']}},
  {id:'vaated',group:'linn',title:'Vabadussammas ja auruvedur',line:'Kaks vaatamisväärsust, mille ees kõik pilti teevad.',at:[spot(column,column.name),spot(loco,engine.name)],
    steps:['Mine samba või veduri juurde.','Tee telefoniga pilt.'],docs:[],files:['victory.js','loco.js','spots.js'],tried:{near:22}},
  {id:'kyynal',group:'linn',title:'Küünal kalmistul',line:'Süüta Rahumäel küünal. Seda näevad kõik.',at:memorials.map(m=>spot(m,'Kalmistu · '+m.place)),
    steps:['Mine kalmistu mälestuskivi juurde.','Vali „Mälesta“ ({E}).'],docs:[],files:['cemetery.js','cemetery-rules.js'],tried:{press:['Mälesta'],sent:['candle']}},
  {id:'kaarsild',group:'linn',title:'Üle kaarsilla',line:'Tartu tudengi eksam: jalgsi üle kaare, mitte läbi.',at:spot(kaarsild,'Kaarsild, Tartu'),
    steps:['Mine Tartus kaarsillale.','Roni kaarele ja kõnni teise otsa.'],docs:[],files:['kaarsild.js','kaarsild-rules.js'],tried:{deed:['kaarsild'],did:'kaarsild'}},
  {id:'parnu',group:'linn',title:'Pärnu rand',line:'Suvel liiv ja jäätis, talvel ainult tuul.',at:spot({x:promenade[2][0],z:promenade[2][1]},'Pärnu rannapromenaad'),
    steps:['Sõida Pärnusse.','Mine rannale ja leia Jäätisejänku.'],docs:[],files:['parnu.js','parnu-rules.js'],tried:{near:300}},
  {id:'valga',group:'linn',title:'Valga ja Valka',line:'Üks linn, kaks riiki. Naaber ütleb „Sveiki!“.',at:spot(valga,'Valga'),
    steps:['Sõida rongiga Valgasse.','Jaluta ja tervita naabreid.'],docs:[],files:['valka.js','valka-rules.js'],tried:{near:900}},
  {id:'intervjuu',group:'linn',title:'Teleintervjuu',line:'Mullijaht küsib mullivee kohta. Homme oled uudistes.',at:spot(tv.reporter,'Lastekodu 48'),
    steps:['Mine Tervisekassa ukse juurde.','Anna Mirjamile intervjuu ({E}).'],docs:[],files:['tv.js','tv-rules.js'],tried:{near:5}},
  {id:'eksam',group:'linn',title:'Viktoriin ja eksam',line:'Inimkonna viimane eksam. Kümme küsimust ja kohe süda paha.',steps:['Mine ükskõik millise kooli ukse juurde.','Vali viktoriin või eksam ({E}).'],docs:[],files:['exam.js','exam-rules.js','prompts.js'],tried:{press:['Sisene kooli']}},
  {id:'graffiti',group:'linn',title:'Graffiti',line:'Värvi sein ära, enne kui naaber akna avab.',steps:['Seisa maja seina ees ja vajuta {T}.','Joonista ja salvesta.','Teised näevad seda ka.'],docs:[],files:['graffiti.js','prompts.js'],tried:{press:['Graffiti']}},
  {id:'pink',group:'linn',title:'Istu pingile',line:'Mitte midagi tegemine on ka tegemine.',steps:['Leia pink, soovitavalt vaatega.','Istu maha ({E}).'],docs:[],files:['benches.js','bench-rules.js'],tried:{press:['Istu']}},
  {id:'tervisepunkt',group:'linn',title:'Tervisepunkt Kajakas',line:'Koplis seotakse haavad kinni ilma küsimusteta.',at:spot(healthPoint,healthPoint.name),
    steps:['Mine haavatuna Kopli tervisepunkti.','Räägi õega ({E}).'],docs:[],files:['health-point.js','health-point-rules.js'],tried:{near:5}},
  {id:'hommikuring',group:'linn',title:'Arendajate hommikuring',line:'Kaheksa inimest, kohvitassid ja „eile ma tegin…“.',at:spot(standup,'Kontori ees'),
    steps:['Tule hommikul kontori ette.','Nooguta kaasa või räägi ise ({E}).'],docs:[],files:['standup.js','standup-rules.js'],tried:{press:['Noogutad kaasa','Räägi koosolekul ka ise']}},
  {id:'liit',group:'linn',title:'Tõukside Liit',line:'Kontor, kus load liiguvad kiiremini, kui keegi neid õlitab.',needs:'raha',plugin:'touksiliit',
    steps:['Mine Tõukside Liidu kontorisse ({E}).','Küsi luba või õlita asja ({E}).'],docs:[],files:['plugins/touksiliit/index.js','plugins/touksiliit/rules.js'],tried:{room:'touksiliit'}},
  {id:'pildikogu',group:'linn',title:'Pildikogu',line:'Kuulsad kohad kuulsast nurgast. Täis maakond annab tiitli.',at:sights.map(s=>({x:s.x,z:s.z,label:s.name})),
    steps:['Sõida koha juurde. Kaardil on kaamera märk.','Ava telefonis Kaamera ja tee pilt nii, et koht on tervelt näha.','Uus koht läheb Pildikokku ja maksab.'],docs:['docs/sights.md'],files:['sights.js','sight-rules.js','sight-book.js','sight-mark.js'],tried:{sent:['nature.o=snap']}},
  {id:'kaevandus',group:'linn',title:'Kaevandusrong',line:'Estonia kaevanduses sõidetakse maa all. Kiiver on peas.',plugin:'kaevandus',
    steps:['Sõida Jõhvist tööstusbussiga kaevandusse.','Mine liftiga alla ({E}).'],docs:[],files:['plugins/kaevandus/index.js','idavirumaa.js','idavirumaa-rules.js'],tried:{room:'kaevandus'}},
  {id:'avastaja',group:'linn',title:'Avasta Eesti asulad',line:'Iga linn ja küla, kus käid, jääb kaardile sinu nimele.',steps:['Sõida mõnda uude kohta.','Vaata telefonist Avastajat: seal on märgid ja linnad.'],docs:['docs/explorer.md'],files:['explorer.js','explorer-rules.js','town-lore.js'],tried:{app:'explorer'}},

  // ---- Homes, money, firms.
  {id:'korter',group:'raha',title:'Oma korter',line:'75 eurot ja uks on sinu. Mööbli valid ise.',needs:'€75',plugin:'home',
    steps:['Osta kontorimajas korteri võti ({E}).','Sees saab mööblit osta ja paigutada.'],docs:[],files:['plugins/home/index.js','plugins/home/use.js','home-store.js'],tried:{room:'home'}},
  {id:'maakler',group:'raha',title:'Päris kodu',line:'Maakler Mõnus müüb kõike peldikust penthouse’ini.',needs:'raha',plugin:'maakler',
    steps:['Vaata kuulutusi telefonist: Kodud.','Lepi aeg kokku ja mine maja ukse ette.','Kauple ja osta ({E}).'],docs:['docs/luxury-homes.md'],files:['estate.js','portal.js','portal-rules.js','broker-talk.js','plugins/maakler/rules.js','homelock.js'],tried:{room:'maakler'}},
  {id:'luksuskodu',group:'raha',title:'Luksuskodud',line:'Seitse erilist maja. Õue peal unistamine on tasuta.',needs:'väga palju raha',at:Object.values(luxury).map(h=>spot(h.at,h.title)),
    steps:['Mine maja juurde ja vaata aknast sisse.','Ostmine käib nagu teistel kodudel: telefonis Kodud.'],docs:['docs/luxury-homes.md'],files:['luxury.js','luxury-rules.js','luxury-room.js'],tried:{near:40}},
  {id:'omamaja',group:'raha',title:'Ehita ise maja',line:'Krunt Raplas, kirves kätte ja neli etappi katuseni.',needs:'€50 ja palgid',at:spot(rapla,'Ehitusplats, Rapla'),
    steps:['Võta krunt ({E}).','Raiu metsatukas palke.','Ehita vundament, seinad, katus ja aknad.'],docs:[],files:['build.js','build-rules.js','grove.js'],tried:{sent:['build.claim','build.step'],press:['Ehitusplats · võta krunt']}},
  {id:'kodupokker',group:'raha',title:'Pokker ja piljard kodus',line:'Osta laud ja kutsu naabrid. Nemad mängivad ka sinuta.',needs:'oma kodu ja laud',plugin:'home',
    steps:['Osta kodus poest pokkeri- või piljardilaud.','Mine laua juurde ja alusta ({E}).','Sõbrad saavad kaasa mängida.'],docs:['docs/home-poker.md','docs/billiards.md'],files:['home-poker/play.js','home-poker/rules.js','billiards/play.js','billiards/rules.js'],tried:{sent:['homepoker.k','billiard.k']}},
  {id:'kasiino',group:'raha',title:'Kasiino Kuldne Tamm',line:'Rulett, blackjack, pokker ja automaadid. Maja võidab. Peaaegu alati.',plugin:'kasiino',
    steps:['Vaheta kassas raha žetoonide vastu ({E}).','Istu lauda või automaadi taha ({E}).','Vaheta lõpuks žetoonid tagasi.'],docs:['docs/casino.md'],files:['plugins/kasiino/life.js','plugins/kasiino/places.js','casino-rules.js','blackjack-rules.js'],tried:{room:'kasiino'}},
  {id:'pank',group:'raha',title:'Hoius ja laen',line:'Kolm panka, kolm intressi. Laenu tuleb kahjuks tagasi maksta.',at:banks.map(b=>spot(b,b.name)),
    steps:['Ava telefonis Pank või mine automaadi juurde ({E}).','Pane raha kontole või tähtajaliseks hoiuseks.'],docs:['docs/money.md'],files:['bankapp.js','bank.js','purse.js','bank-rules.js','deals.js','inkasso.js'],tried:{sent:['money.bank']}},
  {id:'bors',group:'raha',title:'Börs',line:'Aktsiad, võlakirjad ja kindel tunne, et seekord tõuseb.',steps:['Ava telefonis Pank › Börs.','Osta väike kogus ja oota.','Müü enne, kui naaber müüb.'],docs:[],files:['bourse.js','bourse-more.js','invest-rules.js'],tried:{sent:['invest.buy','invest.order']}},
  {id:'kindlustus',group:'raha',title:'Kindlusta tänav',line:'Müü poodidele kindlustust. Terve tänav maksab rohkem.',steps:['Mine poodi sisse.','Räägi omanikuga ({E} või {K}).','Vaata makseid telefonist: Kindlustus.'],docs:['docs/money.md'],files:['insure.js','insure-rules.js'],tried:{sent:['insure.offer']}},
  {id:'kohver',group:'raha',title:'Kohver: 30 päeva',line:'Osta odavalt, müü kallilt ja maksa võlg enne, kui tullakse küsima.',steps:['Ava telefonis Proovi › Kohver.','Osta, sõida teise linna ja müü.','Nädala parim on edetabelis.'],docs:[],files:['kohver.js','kohver-rules.js'],tried:{sent:['kohver.start','kohver.in']}},
  {id:'peastarvutus',group:'raha',title:'Peastarvutus',line:'Nädala parim saab võtmed Prangli majja.',at:[spot(quays[0],quays[0].label),spot(prangli,'Prangli maja')],
    steps:['Ava telefonis Proovi › Peastarvutus.','Arvuta kiiresti ja õigesti.','Võitja sõidab Pirita kailt paadiga Pranglile ({E}).'],docs:[],files:['math.js','math-rules.js','plugins/prangli/index.js'],tried:{sent:['math.start','math.submit'],room:'prangli'}},
  {id:'autosalong',group:'raha',title:'Oma auto',line:'Autosalongis saab istuda, proovida ja siis hinnast ehmuda.',plugin:'salong',
    steps:['Mine Autosalongi Neli Ratast.','Vali auto ja tee proovisõit ({E}).','Ostetud auto toob telefon: Sõidukid.'],docs:['docs/salon.md'],files:['plugins/salong/life.js','salon-rules.js','salon-street.js','salon-drive.js','autod.js'],tried:{room:'salong'}},
  {id:'garaaz',group:'raha',title:'Garaaž',line:'Seal seisavad su autod ja teiste kadedus.',plugin:'garaaz',needs:'oma auto',
    steps:['Sõida oma autoga kodu garaaži ({drive:U}).','Vaata teiste garaaže ({F}).'],docs:[],files:['plugins/garaaz/index.js','garage-state.js','autod.js'],tried:{room:'garaaz',sent:['autod.gate','autod.visit']}},
  {id:'toukefirma',group:'raha',title:'Firma: tõuksirent',line:'Osta tõuksid, palka inimesed ja korja masinaid kraavist.',at:spot(scooters,'Tõuksihall, Põhja puiestee'),needs:'algkapital',
    steps:['Ava telefonis Töö › Firmad ja vali tõuksirent.','Käi hallis: akud, remont, inimesed ({E}).'],docs:['docs/business.md'],files:['business.js','business-rules.js','business-hall.js','business-people.js'],tried:{sent:['firm.op=buy']}},
  {id:'kohvikufirma',group:'raha',title:'Firma: kohvik',line:'Kohvik Kõrvetis. Saiad lõpevad täpselt siis, kui järjekord tuleb.',at:spot(cafe,cafe.name),needs:'algkapital',
    steps:['Mine kohvikusse.','Osta koht ja mine ise leti taha ({E}).'],docs:['docs/business.md'],files:['cafe.js','cafe-rules.js','cafe-street.js','plugins/kohvik/life.js'],tried:{room:'kohvik'}},
  {id:'baarifirma',group:'raha',title:'Firma: baar',line:'Vaikne Nurk ei ole vaikne. Bänd, turvamees ja naabri kõne.',at:spot(baar,baar.name),needs:'algkapital',
    steps:['Mine baari ja räägi ({E}).','Osta baar, vali õhtu ja esineja.'],docs:['docs/business.md'],files:['bar.js','bar-rules.js','bar-street.js','plugins/nurk/life.js'],tried:{room:'nurk'}},
  {id:'remondifirma',group:'raha',title:'Firma: autotöökoda',line:'Kuula mootorit ja arva, mis katki on. Klient kuulab ka.',at:spot(remont,remont.name),needs:'algkapital',
    steps:['Mine Koplis töökotta.','Osta töökoda või too oma auto remonti ({E}).'],docs:['docs/business.md'],files:['repair.js','repair-rules.js','repair-street.js','plugins/velg/life.js'],tried:{room:'velg'}},
  {id:'laevatehas',group:'raha',title:'Firma: laevatehas',line:'Noblessneris ehitatakse allveelaevu. Lekked kuuluvad hinda.',plugin:'laevatehas',needs:'suur algkapital',
    steps:['Mine Allveelaevahalli.','Osta tehas kapteni laua juures ({E}).','Keevita ise kaasa.'],docs:['docs/business.md'],files:['yard.js','yard-rules.js','yard-launch.js','plugins/laevatehas/life.js'],tried:{room:'laevatehas'}},
  {id:'lumefirma',group:'raha',title:'Firma: lumesahad',line:'Sahad, liiv ja kliendid, kes helistavad kell viis hommikul.',at:spot(ploughs,ploughs.name),needs:'algkapital',
    steps:['Mine Mustamäe õue.','Asuta lumefirma ({E}) ja sõida masin välja.'],docs:['docs/business.md'],files:['plough.js','plough-rules.js','plough-street.js'],tried:{press:['Asuta lumefirma','Firma paberid']}},
  {id:'veofirma',group:'raha',title:'Firma: veokid',line:'Juhid teel, kütus otsas ja lepingud laual.',at:Object.keys(garages).map(k=>spot(garageAt(k),garages[k].name)),needs:'algkapital',
    steps:['Mine Muuga, Tartu või Pärnu garaaži.','Asuta veofirma ({E}).'],docs:['docs/business.md'],files:['haul-firm.js','haul-firm-rules.js','haul-firm-yard.js'],tried:{press:['Asuta veofirma','Firma paberid']}},
  {id:'prygifirma',group:'raha',title:'Firma: prügivedu',line:'Aus tee või pere tee. Kumbki ei lõhna hästi.',at:spot(bins,bins.name),needs:'algkapital',
    steps:['Mine Silde tänava õue.','Asuta prügifirma ({E}) ja vali esimesed kliendid.'],docs:['docs/business.md','docs/waste-story.md'],files:['waste-firm.js','waste-firm-rules.js','waste-firm-street.js','waste-story.js'],tried:{press:['Asuta prügifirma','Firma paberid']}},
  {id:'suurprojekt',group:'raha',title:'Suurprojekt koos teistega',line:'Torn või midagi suuremat. Tulu jagatakse osade järgi.',needs:'osamaks',at:Object.values(projects).filter(k=>k.at).map(k=>spot(k.at,k.first||k.name)),
    steps:['Ava telefonis Töö › Firmad › projektid.','Pane raha sisse ja hääleta.','Käi ehitust vaatamas ({E}).'],docs:['docs/business.md'],files:['project.js','project-rules.js','project-site.js'],tried:{sent:['project.op'],press:['Vaba krunt · alusta projekti','Vaata ehitus üle']}},
  {id:'yyrikodu',group:'raha',title:'Üüri kodu välja',line:'Vali üürnik. Mõni maksab, mõni kasvatab kitse.',needs:'teine kodu',steps:['Ava telefonis Vara › Kodud.','Pane kodu üürile ja vali üürnik.','Käi remonti tegemas ({E}).'],docs:['docs/business.md'],files:['rent.js','rent-rules.js','rent-room.js','rent-page.js'],tried:{sent:['rent.op']}},
  {id:'kaubaturg',group:'raha',title:'Kaubaturg',line:'Müü kala, porgandeid ja autojuppe teistele mängijatele.',steps:['Hoia saak või jupp alles, ära müü kohe.','Ava telefonis Töö › Firmad › Kaubaturg.','Pane hind ja oota.'],docs:['docs/market.md'],files:['goods.js','market-goods-rules.js'],tried:{sent:['kaup.op']}},
  {id:'tootukassa',group:'raha',title:'Töötukassa',line:'Ravikindlustus, nõustaja ja järjekorranumber.',at:offices.map(q=>spot(q,'Töötukassa · '+q.city)),
    steps:['Mine Töötukassasse ({E}).','Räägi nõustajaga.'],docs:[],files:['tookassa.js','tookassa-rules.js'],tried:{near:6}},

  // ---- Trouble.
  {id:'politsei',group:'jama',title:'Põgene politsei eest',line:'Rohkem tähti, rohkem autosid. Kasuta nurki ja väravaid.',steps:['Tee pahandust, kuni tähed süttivad.','Kao silmist ja oota, kuni tähed kustuvad.','Kinni jäädes rabele käeraudadest lahti.'],docs:['docs/police.md'],files:['police-play.js','chase.js','cuffs.js','record.js'],tried:{deed:['crime','arrest'],did:'police'}},
  {id:'rusikad',group:'jama',title:'Rusikavõitlus',line:'Löö, tõrju ja tee jalahoop. Vabandada saab pärast.',steps:['Pane relv ära: {0}.','Löömine: {hit}. Tõrje: {Z}.'],docs:[],files:['melee.js','fists.js'],tried:{did:'npc'}},
  {id:'relvapood',group:'jama',title:'Relvapood',line:'Püstolist snaiprini. Kviitungit ei anta.',at:[...all(gunShops,q=>q.name),shop('alma')],
    steps:['Mine relvapoodi ({E}).','Osta relv, padrunid või granaat.','Relva vahetab {1}–{4}.'],docs:[],files:['gear.js','gear-rules.js','weapons.js','weapons-play.js','service-places.js'],tried:{sent:['gear.buy']}},
  {id:'muukimine',group:'jama',title:'Muugi lukk lahti',line:'Ärimees Kõrvits hoiab raha raamatu vahel. Sina seda ei tea.',at:flats.map(f=>spot(f.door,f.name)),
    steps:['Mine korteri ukse juurde ({E}).','Lükka tihvtid õigel hetkel üles: {Space}.','Kui luku rikud, läheb alarm.'],docs:[],files:['burglary.js','burglary-rules.js','homelock.js'],tried:{press:['Muugi lukku'],sent:['door.pick']}},
  {id:'roov',group:'jama',title:'Röövi mängijat',line:'Viiendik tema sularahast. Pangas olev raha jääb talle.',steps:['Mine jalgsi teise mängija kõrvale.','Vali „Rööv“ ({E}).','Jookse.'],docs:[],files:['rob.js'],tried:{press:['Rööv · ']}},
  {id:'baas',group:'jama',title:'Sõjaväelinnak',line:'Paldiski, Tapa ja Ämari. Sees on tank, väljas on valvurid.',at:camps.map(c=>spot(c.gate,c.name)),
    steps:['Leia auk aias või poe varustusveoki kasti ({E}).','Hoia valvurite vaatest eemale.','Istu tanki ({E}).'],docs:[],files:['camps.js','camps-rules.js','camps-art.js','tank.js'],tried:{is:rides('Tank'),press:['Roni varustusveoki kasti','Võta varustusveok']}},
  {id:'kilu',group:'jama',title:'Don Kilu jõuk',line:'Iga kahe tunni tagant Koplis. Üksi minna ei tasu.',at:spot(den,den.name),
    steps:['Tule täistunnil Kopli tühermaale.','Löö kuus sukkmaski pikali.','Siis tuleb Don Kilu ise.'],docs:[],files:['mob.js','mob-rules.js'],tried:{sent:['mob.hit']}},
  {id:'gangisoda',group:'jama',title:'Põlva–Võru gängisõda',line:'Kolm meest kummalgi pool teed ja väga rumal põhjus.',steps:['Sõida Põlva- või Võrumaal väikestel teedel.','Näed kähmlust? Sekku või lepita ({E}).'],docs:[],files:['gangs.js','gang-rules.js'],tried:{press:['Gängisõda']}},
  {id:'korteez',group:'jama',title:'Riigivisiidi korteež',line:'Kaks musta maasturit ja neli ihukaitsjat. Võti on sees.',steps:['Oota kesklinna suurtel tänavatel korteeži.','Mine jalgsi maasturi lähedale ({E}).','Võida ihukaitsjad ja sõida minema.'],docs:[],files:['motorcade.js','motorcade-rules.js'],tried:{press:['Korteež · murra autosse','Istu korteeži autosse']}},
  {id:'jouk',group:'jama',title:'Oma jõuk',line:'Nimi, märk, peidik ja linnaosad, mida hoida.',needs:'€100',at:hideouts.map(h=>spot(h,h.name)),
    steps:['Ava telefonis Inimesed › Jõuk ja tee oma jõuk või ühine.','Ostke peidik.','Peidikust algavad jõugu tööd ({E}).'],docs:[],files:['crew.js','crew-rules.js','crew-hideout.js','crew-job.js'],tried:{sent:['crew.make','crew.yes']}},
  {id:'elaks',group:'jama',title:'Maksa laksumaks',line:'Ametnik ootab tänaval. Maksa või saad laksu ja molli.',steps:['Vaata telefonist Pank › e-Laks, palju sa võlgu oled.','Maksa seal või räägi ametnikuga ({E}).'],docs:[],files:['elaks.js','laks-officer.js','laks-job.js'],tried:{sent:['laks.declare','laks.pay']}},

  // ---- With others.
  {id:'brigaad',group:'koos',title:'Brigaad',line:'Kutsu sõbrad kampa. Missioonid on mitmekesi lihtsamad ja valjemad.',steps:['Ava telefonis Inimesed › Brigaad.','Kutsu lähedal olev mängija.','Alustage koos missiooni kaardilt.'],docs:['docs/missions.md'],files:['party.js','party-rules.js','perks.js'],tried:{sent:['party.invite','party.yes']}},
  {id:'vestlus',group:'koos',title:'Vestlus',line:'Ütle tere. Keegi kuskil Eestis vastab.',steps:['Vajuta Enter või ava telefonis Vestlus.','Kirjuta ja saada.'],docs:[],files:['chat.js','phone.js','voicechat.js'],tried:{sent:['chat']}},
  {id:'raadio',group:'koos',title:'Räägi päriselt',line:'Kes seisab lähedal, see kuuleb. Ka siis, kui sa laulad.',steps:['Lülita ☰ › Seaded alt mikrofon sisse.','Hoia rääkides ~ all või telefonis nuppu „Räägi“.'],docs:[],files:['voicechat.js','voicechat-rules.js'],tried:{is:({G})=>!!G.voiceHeld}},
  {id:'kingitus',group:'koos',title:'Saada kingitus',line:'Kuller viib paki kohale, kuhu iganes ta ka ei peidaks.',at:shops.filter(s=>s.gifts).map(s=>spot(s,s.name)),
    steps:['Mine kinkidega poodi.','Vali kink ja saaja ({E}).'],docs:[],files:['gifts.js','gift-rules.js'],tried:{sent:['gift']}},
  {id:'syndmus',group:'koos',title:'Korralda sündmus',line:'Piknik, paraad või pidu. Kõik mängijad saavad kutse.',steps:['Ava telefonis Uudised › Sündmused.','Vali koht ja aeg.','Kutse läheb kõigile, kes on mängus.'],docs:[],files:['events.js','events-rules.js'],tried:{sent:['gather.create','gather.rsvp']}},
  {id:'selfi',group:'koos',title:'Selfi Pildiseinale',line:'Päeva kõige meeldivam pilt läheb suurele ekraanile.',steps:['Ava telefonis Kaamera.','Tee pilt ja jaga.','Vaata Pildiseina ja pane teistele südameid.'],docs:[],files:['snaps.js','focus.js'],tried:{sent:['like']}},
  {id:'vilks',group:'koos',title:'Vilks',line:'Lühivideod linnast. Ka sinu viimane kukkumine.',steps:['Ava telefonis Kaamera › Vilks.','Libista järgmise klipini.','Tee oma klipp viimastest sekunditest.'],docs:['docs/phone.md'],files:['vilks.js','vilks-tape.js','vilks-clips.js'],tried:{app:'vilks'}},
  {id:'valimised',group:'koos',title:'Valimised',line:'Astu parteisse, jaga voldikuid ja muuda linna hindu.',steps:['Ava telefonis Uudised › Valimised.','Liitu parteiga ja jaga bussi juures voldikuid ({E}).','Hääleta. Pühapäeval loetakse hääled.'],docs:[],files:['election.js','election-rules.js','canvass.js'],tried:{sent:['election.join','election.vote','election.act']}},
  {id:'sobraauto',group:'koos',title:'Istu sõbra autosse',line:'Juhib tema, muusika valid sina.',steps:['Mine teise mängija auto juurde.','Istu kõrvale ({E}).'],docs:[],files:['seats.js','rides.js'],tried:{is:({p})=>!!p.seat}},
  {id:'teineseade',group:'koos',title:'Sama mängija telefonis',line:'Alusta arvutis, jätka bussis. Raha tuleb kaasa.',steps:['Vali ☰ › Seaded › Mäng › Seo seade.','Ava teises seadmes QR-kood või kirjuta kood.'],docs:['docs/devices.md'],files:['link.js','link-boot.js'],tried:{deed:['linked']}}
]
