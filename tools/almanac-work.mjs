// B2457: what docs/almanahh.md (tools/almanac.mjs) says of the code beside each entry: the files and docs of the paid work and the
// side missions, whose entries in public/job-list.js have none, and the areas of the code. Files stand as under public/ unless they
// begin with another folder of the repository; the third is the key that begins the work, where it has one. tests/almanac.test.mjs: every one of them exists, every job and every doc is here.
export const work={
  courier:['jobs.js courier-rules.js bags.js','jobs','J'],taxi:['fares.js taxi.js cab.js','jobs','L taksos'],windows:['work.js','jobs'],leaflets:['work.js','jobs'],
  errand:['errand.js errand-rules.js office-errand.js','jobs'],desk:['desk.js desk-rules.js office-desk.js','jobs'],
  fishing:['city-fishing.js fishing.js fish-rules.js fish-book.js','fishing'],birds:['birds.js birds-rules.js nature-book.js','nature'],beasts:['beasts.js beasts-rules.js nature-kiosk.js','nature'],
  plates:['plate-hunt.js plates.js','jobs'],chores:['chores.js chores-rules.js chores-folk.js','chores'],codriver:['codriver.js codriver-rules.js codriver-lines.js','jobs'],
  farm:['farm.js farm-rules.js farm-trade.js farm-animals.js','jobs'],glider:['glider-course.js glider-course-rules.js','jobs'],turniir:['turniir.js turniir-rules.js','jobs'],
  kevadtuli:['kevadtuli.js kevadtuli-rules.js','jobs'],story:['story.js story-book.js','story'],thief:['thief.js thief-rules.js','jobs'],daam:['daam.js daam-rules.js','jobs'],
  sniper:['sniper.js sniper-rules.js','jobs'],jasper:['jasper.js jasper-rules.js','jobs'],kilekott:['kilekott.js kilekott-rules.js','jobs'],kapajev:['kapajev.js kapajev-rules.js','jobs'],
  cider:['cider.js cider-rules.js','jobs'],kutse:['kutse.js kutse-rules.js','jobs'],salakaup:['turg.js turg-rules.js','jobs'],smuggle:['smuggle.js smuggle-rules.js','jobs'],
  hobusevaras:['horse-thief.js horse-thief-rules.js','jobs'],udunefoto:['zurr.js zurr-rules.js zurr-silo.js','jobs'],vargamae:['vargamae.js vargamae-rules.js','jobs'],
  saared:['island-work.js island-work-rules.js','jobs'],vedu:['haul.js haul-rules.js haul-app.js haul-life.js','jobs'],lumi:['lumi.js lumi-rules.js','jobs'],
  nightplough:['night-plough.js night-plough-rules.js','jobs'],waste:['waste.js waste-rules.js waste-lorry.js','jobs'],laksuamet:['laks-job.js elaks.js plugins/laksuamet/index.js','jobs'],
  sorting:['waste-stations.js waste-rules.js','jobs'],vabaohu:['vabaohu.js vabaohu-rules.js','open-air-museum'],loomaaed:['zoo.js zoo-rules.js','zoo'],
  varbola:['varbola-court.js horse-court.js','jobs'],vosu:['vosu.js vosu-rules.js','jobs']
}
// [area, where to begin, docs]
export const areas=[
  ['Mängu käivitus ja konksud','main.js game.js features.js plugins.js start.js loading.js join.js','first-load architecture-review structure-review game-loop-review practices-review'],
  ['Uus lisa, tööjaotus, testid','tests/ dev/ tools/','contributing ai-workflow tour screenshots draws solids'],
  ['Server ja salvestus','server.mjs server/state.mjs server/msg/ net.js progress-rules.js progress.js name-store.js','play-time'],
  ['Kaart ja teekond','big-map.js spots.js trip.js trip-rules.js mission-starts.js','places middle-level far-country'],
  ['Linn: majad, teed, maastik','city.js townhouse.js road-art.js facades.js server/','roads road-section roads-etak gravel highways city-model-bridges stations indoor-plans lifts'],
  ['Liiklus ja sõidukid','road-art.js motion.js rides.js car-models.js seats.js car-doors.js','driving car-list car-pieces blender-models'],
  ['Inimesed ja jutud','folk.js chats.js talk.js voice.js','street-people news-talk'],
  ['Liikumine ja füüsika','movement.js melee.js airborne-rules.js fall-core.js','physics physics-core'],
  ['Sisend: klahvid, pult, puude','keys.js actions.js gamepad.js touch.js controls-data.js','gamepad'],
  ['Ekraan, aknad, telefon','hud.js window-ui.js phone.js phone-ui.js phone-groups-rules.js menu.js','ui phone labels choices'],
  ['Raha ja maine','earn.js earn-rules.js purse.js fame-rules.js stats.js','economy money reputation'],
  ['Tööd ja missioonid','job-registry.js job-list.js job-book.js mission.js missions.js mission-list.js series-rules.js','jobs missions series'],
  ['Firmad','business.js firm-rules.js firms.js firm-page.js','business'],
  ['Pilt: tuum ja renderdajad','tuum-scene.js own/start.js tuum/','tuum tuum-maailm own-renderer own-gl renderer-differences webgpu-migration'],
  ['Välimus ja liikuvad asjad','art.js surface.js cloth-show.js cloth-look.js','art-direction cloth'],
  ['Film, treiler, kaanepilt','cover.js cinema.js','film trailer cover']
]
// The pages of the phone whose file the tool cannot find by addApp('name': [file, the page's name].
export const pages={bird:['nature-book.js','Linnud'],beast:['nature-book.js','Loomad'],fish:['fish-book.js','Kalad'],wreck:['fish-room.js','Vrakid'],sight:['sight-book.js','Pildid'],messages:['phone.js'],firma:['business.js'],'food-bolt':['foodapp.js'],'food-wolt':['foodapp.js']}
