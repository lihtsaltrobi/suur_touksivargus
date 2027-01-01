import {cityEpoch,cityMinutes} from './public/clock.js'
import http from 'node:http'
import {gunzipSync,gzipSync} from 'node:zlib'
import {readFile} from 'node:fs/promises'
import {byteRange} from './server/byte-range.mjs' // B1935
import {pluginIds} from './server/plugins.mjs'
import {fileURLToPath} from 'node:url'
import {WebSocketServer} from './server/ws/wrapper.mjs'
import {send,broadcast} from './server/send.mjs'
import {PROTOCOL,admits,asked} from './public/protocol.js' // B1621
import {archiveBlocks,archiveWays,bundledWater,data,bundled,venues,transit,country,useElevationCache,closeCaches,nearLine,drivenLine,streetSearch,shopSource,depots,carParks} from './server/geo.mjs'
import {search as addressSearch} from './public/address-search.js'
import {elevationPath} from './server/elevation.mjs'
import {mediaPath,mediaFile} from './server/media.mjs' // B1522
import {project} from './public/projection.js'
import {graffiti} from './server/graffiti.mjs'
import {apartments} from './server/apartment.mjs'
import {photoWall} from './server/photos.mjs'
import {photo} from './public/photo-rules.js'
import {randomBytes} from 'node:crypto'
import {mathContest} from './server/math.mjs'
import {eventBoard} from './server/events.mjs'
import {buildBoard} from './server/build.mjs'
import {seaBoss} from './server/seaboss.mjs'
import {electionBoard} from './server/election.mjs'
import {friendStore} from './server/friends.mjs' // B1503
import {log,fault,throttle,ipTag} from './server/log.mjs'
import {uploadLimit} from './server/upload-limit.mjs'
import {createLimit} from './server/create-limit.mjs'
import {identities} from './server/identity.mjs'
import {linkDesk} from './server/link.mjs' // B2008
import {isLink,linkSocket,gone as deviceGone} from './server/msg/link.mjs'
import {moneyStore} from './server/money.mjs'
import {playerStore,playerKeeper} from './server/players.mjs'
import {progressStore} from './server/progress.mjs'
import {progressField} from './server/msg/progress.mjs'
import {gearStore,gearKeeper,modeOf as gearMode} from './server/gear.mjs'
import {gearField} from './server/msg/gear.mjs'
import {connLimit} from './server/conn-limit.mjs'
import {newsDesk} from './server/news.mjs'
import {publish,priceList,shown as pageShown,rules as pageRules} from './server/economy-page.mjs' // B2252
import {climateStore} from './server/climate.mjs' // B1727
import {climateField} from './server/msg/climate.mjs'
import {alarmDesk} from './server/alarm.mjs'
import {paper,news as newsRules} from './public/news-rules.js'
import {partyOf} from './public/election-rules.js'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))
// B1363: a stray throw in a timer or callback is logged and the game keeps serving; only a server that
// is not listening (or a storm of errors) exits, so the supervisor restarts it.
let crashes=[]
const survive=kind=>e=>{
  const now=Date.now();crashes=[...crashes.filter(t=>now-t<60000),now]
  log('error',kind,fault(e))
  let up=false;try{up=server.listening}catch{} // a throw before the server exists is a startup failure
  if(!up||crashes.length>20)process.exit(1)
}
process.on('uncaughtException',survive('uncaughtException'))
process.on('unhandledRejection',survive('unhandledRejection'))
const plugins=await pluginIds('public/plugins')
// Real police stations from OpenStreetMap (amenity=police), as world coordinates and a name.
const stations=JSON.parse(await readFile('server/police.json','utf8')).map(([lon,lat,name])=>[...project([lon,lat]),name])
const mime={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',ttf:'font/ttf',svg:'image/svg+xml',jpg:'image/jpeg',webp:'image/webp',mp3:'audio/mpeg',glb:'model/gltf-binary',bin:'application/octet-stream'}
import {pickupLedger,wealthBoard,memorialBook} from './server/state.mjs'
import {messageStore} from './server/messages.mjs'
import {chatLimiter} from './server/chat.mjs'
import {robberyLedger} from './public/rob-rules.js'
import {attacks} from './public/cover-rules.js'
import {away,isAway} from './public/away-rules.js'
import {crowds} from './public/start-rules.js' // B1509
import {presence,broadcasted,park,parkSub} from './server/msg/position.mjs'
import {world,leaveDiamond} from './server/msg/world.mjs'
import {contests} from './server/msg/contests.mjs'
import {hits} from './server/msg/hits.mjs'
import {social} from './server/msg/social.mjs'
import {giftStore} from './server/gifts.mjs'
import {cityModel} from './server/citymodel.mjs'
import {pace} from './server/msg/pace.mjs'
import {paceBook} from './server/pace.mjs'
import {bug} from './server/msg/bug.mjs'
import {pageFaults,body as faultBody} from './server/page-faults.mjs'
import {purse,dunRound} from './server/msg/money.mjs'
import {thief} from './server/msg/thief.mjs'
import {mobField} from './server/msg/mob.mjs'
import {tell as tellPurse} from './server/msg/money.mjs'
import {daam} from './server/msg/daam.mjs'
import {invest,bourseRound} from './server/msg/invest.mjs'
import {investStore} from './server/invest.mjs'
import {autod} from './server/msg/autod.mjs' // B2066
import {tyres} from './server/msg/tyres.mjs' // B2291
import {yacht,parkShip} from './server/msg/yacht.mjs' // B2079
import {autodStore} from './server/autod.mjs'
import {salonDesk} from './server/salon.mjs' // B2343
import {salon,salonTick} from './server/msg/salon.mjs'
import {taxStore} from './server/tax.mjs' // B2135
import {laks} from './server/msg/tax.mjs' // B2135
import {piecesStore} from './server/pieces.mjs' // B2075
import {pieces as piecesField} from './server/msg/pieces.mjs'
import {jasper} from './server/msg/jasper.mjs'
import {kilekott} from './server/msg/kilekott.mjs'
import {sniper} from './server/msg/sniper.mjs' // B1511
import {jasperStore} from './server/jasper.mjs'
import {kilekottStore} from './server/kilekott.mjs'
import {insureStore} from './server/insure.mjs'
import {insureField,insureTick} from './server/msg/insure.mjs'
import {scoreBook} from './server/scores.mjs'
import {scoresField} from './server/msg/scores.mjs'
import {catalogue,explorerBook,follower} from './server/explorer.mjs'
import {explorerField,explorerFound} from './server/msg/explorer.mjs'
import {estateStore} from './server/estate.mjs'
import {estate as estateField} from './server/msg/estate.mjs'
import {businessStore} from './server/business.mjs' // B2086
import {wasteStory} from './server/waste-story.mjs' // B2109
import {jlugu,wasteStoryTick} from './server/msg/waste-story.mjs'
import {business as businessField,businessTick,refresh as firmRefresh} from './server/msg/business.mjs'
import {ploughKeeper} from './server/plough.mjs' // B2106
import {pind,ploughTick} from './server/msg/plough.mjs' // B2106
import {rentStore} from './server/rent.mjs' // B2089
import {projectStore} from './server/project.mjs' // B2090
import {projectField,projectTick,projectView} from './server/msg/project.mjs' // B2090
import {rentField,rentTick} from './server/msg/rent.mjs'
import {lockStore} from './server/homelock.mjs' // B871
import {haggleField} from './server/msg/haggle.mjs' // B2072
import {showingField} from './server/msg/showing.mjs' // B2071
import {doorField,guestIn,leave as leaveHome} from './server/msg/homelock.mjs' // B871
import {homeUse} from './server/home-use.mjs' // B2077
import {homeUseField} from './server/msg/homeuse.mjs'
import {billiards,billiardBook,billiardField} from './server/billiards.mjs' // B2184
import {homePoker,pokerBook,pokerField} from './server/home-poker.mjs'
import {storyStore} from './server/story.mjs'
import {story as storyField} from './server/msg/story.mjs'
import {farm as farmField,farmTick,ctxOf as farmCtx} from './server/msg/farm.mjs'
import {voicechat,voiceFrame} from './server/msg/voicechat.mjs' // B1518, B2205
import {cars} from './server/msg/cars.mjs' // B1921
import {late} from './server/msg/late.mjs' // B2238
import {bagKeeper,recover as bagRecover} from './server/bags.mjs' // B1917
import {bagField,bagsTick,bagsClose} from './server/msg/bags.mjs'
import {people,crowd,peopleTick} from './server/msg/people.mjs' // B1922
import {friends as friendsField,friendTick} from './server/msg/friends.mjs' // B1503
import {farmStore} from './server/farm.mjs'
import {tradeStore} from './server/farm-trade.mjs' // B1564
import {thiefRun} from './server/thief.mjs'
import {mobRun} from './server/mob.mjs'
import {den} from './public/mob-rules.js'
import {daamRun} from './server/daam.mjs'
import {fireKeeper} from './server/kevadtuli.mjs' // B883
import {standupKeeper} from './server/standup.mjs' // B1908
import {standupField,standupTick} from './server/msg/standup.mjs' // B1908
import {rapKeeper} from './server/rap.mjs' // B1654
import {rapField,rapTick} from './server/msg/rap.mjs' // B1654
import {tourney} from './server/turniir.mjs' // B2034
import {turniirField,turniirTick} from './server/msg/turniir.mjs' // B2034
import {liftDesk} from './server/lift.mjs' // B1968
import {houseLiftField,liftTick} from './server/msg/house-lift.mjs' // B1968
import {kevadtuli,kevadtuliTick} from './server/msg/kevadtuli.mjs' // B883
import {lumiKeeper} from './server/lumi.mjs' // B2099
import {lumi,lumiTick,lumiGone} from './server/msg/lumi.mjs' // B2099
import {nightKeeper} from './server/night-plough.mjs' // B2280
import {tanav,nightTick} from './server/msg/night-plough.mjs' // B2280
import {wasteKeeper} from './server/waste.mjs' // B2107
import {prygi,wasteTick} from './server/msg/waste.mjs' // B2107
import {wasteFirmTick} from './server/msg/waste-firm.mjs' // B2108
import {haulKeeper} from './server/haul.mjs' // B2113
import {haul,haulTick,haulGone} from './server/msg/haul.mjs' // B2113
import {kohverKeeper} from './server/kohver.mjs' // B2117
import {kohver} from './server/msg/kohver.mjs' // B2117
import {goodsStore} from './server/goods.mjs' // B2255
import {goodsField,goodsTick} from './server/msg/goods.mjs' // B2255
import {turgKeeper} from './server/turg.mjs' // B2324
import {turg,turgTick} from './server/msg/turg.mjs' // B2324
import {santaKeeper,modeOf as santaMode} from './server/santa.mjs' // B1937
import {santa,santaTick} from './server/msg/santa.mjs' // B1937
import {courierKeeper,streets,rainAt,skyAt,step as courierStep} from './server/courier.mjs' // B1945
import {courier,courierTick} from './server/msg/courier.mjs' // B1945
import {favourDesk} from './server/favours.mjs' // B1795
import {fishery,fishBook} from './server/fishing.mjs' // B1943
import {nowAt} from './public/fish-rules.js'
import {fishing} from './server/msg/fishing.mjs' // B1943
import {natureBook,natureDesk} from './server/nature.mjs' // B2100
import {nature} from './server/msg/nature.mjs' // B2100
import {crossHill} from './server/crosses.mjs' // B2378
import {crosses} from './server/msg/crosses.mjs' // B2378
import {cowDesk} from './server/cows.mjs' // B2206
import {cows,cowTick} from './server/msg/cows.mjs' // B2206
import {iceOf,iceField} from './server/msg/ice.mjs' // B2379
import {throwBook} from './server/hiiu-throw.mjs' // B2417
import {stampBook} from './server/hiiu-stamps.mjs'
import {hiiuField,lambad} from './server/msg/hiiu-tasks.mjs'
import {middle as spit} from './public/hiiu-sheep-rules.js'
import {strength} from './public/wind-rules.js'
import {plateBook,plateDesk,rideAt} from './server/plate-hunt.mjs' // B2223
import {yardsOf,yardsFrom} from './server/plate-yards.mjs' // B2223
import {plates as plateField} from './server/msg/plates.mjs' // B2223
import {hunters} from './public/plate-hunt-rules.js' // B2223
import {wrecksField} from './server/msg/wrecks.mjs' // B2212
import {taleBook,taleDesk} from './server/tales.mjs' // B2249
import {talesField,talesTick,talesGone} from './server/msg/tales.mjs' // B2249
import {dealStore} from './server/deals.mjs' // B2317
import {richStore} from './server/rich.mjs' // B2227
import {netWorth,doings,known} from './server/net-worth.mjs'
import {richField} from './server/msg/rich.mjs'
import {dealsField,dealsTick} from './server/msg/deals.mjs' // B2317
import {zooBook,zooDesk} from './server/zoo.mjs' // B2104
import {zoo} from './server/msg/zoo.mjs' // B2104
import {favours} from './server/msg/favours.mjs' // B1795
import {runKeeper,ghostBook,GAME as RUN} from './server/city-run.mjs' // B1942
import {cityrun} from './server/msg/city-run.mjs' // B1942
import {flightKeeper} from './server/glider-course.mjs' // B1944
import {glider} from './server/msg/glider.mjs' // B1944
import {GAME as GLIDER} from './public/glider-course-rules.js'
import {gymKeeper} from './server/gym.mjs' // B1940
import {gymField} from './server/msg/gym.mjs' // B1940
import {blocksKeeper,GAME as BLOCKS} from './server/blocks.mjs' // B1941
import {blocksField} from './server/msg/blocks.mjs' // B1941
import {prizes} from './public/earn-rules.js' // B1941
import {hallKeeper,ROOM as HALL,GAME as HALLGAME} from './server/singalong.mjs' // B1928
import {singField} from './server/msg/singalong.mjs' // B1928
import {tv} from './server/msg/tv.mjs'
import {taara} from './server/msg/enn.mjs'
import {repStore} from './server/rep.mjs'
import {fameStore} from './server/fame.mjs' // B2118
import {tieStore} from './server/ties.mjs' // B2121
import {recordStore} from './server/record.mjs' // B2124
import {record as recordField,recordTick} from './server/msg/record.mjs'
import {looks} from './public/known-rules.js'
import {labelsAt} from './public/areas.js'
import {areaOf} from './public/record-rules.js'
import {areasAt} from './server/areas.mjs'
import {ties as tiesField,tiesTick} from './server/msg/ties.mjs'
import {spared} from './public/ties-rules.js'
import {loanBy} from './public/fame-effects.js' // B2119
import {maine,fameTick} from './server/msg/fame.mjs'
import {desk as deskField,deskTick} from './server/msg/desk.mjs'
import {deskWork} from './server/desk.mjs'
import {tvStudio} from './server/tv.mjs'
import {bugBook} from './server/bugs.mjs'
import {leapGuard} from './server/leap.mjs'
import {shotChecker,modeOf as shotMode} from './server/shot-check.mjs'
import {healthKeeper,modeOf as healthMode} from './server/health.mjs'
import {healthField} from './server/msg/health.mjs'
import {wantedKeeper,modeOf as wantedMode} from './server/wanted.mjs'
import {wantedField} from './server/msg/wanted.mjs'
import {arrestKeeper,modeOf as arrestMode} from './server/arrest.mjs'
import {arrestField} from './server/msg/arrest.mjs'
import {fineKeeper} from './server/fines.mjs' // B1695
import {fineField} from './server/msg/fines.mjs'
import {tookassaStore} from './server/tookassa.mjs' // B1698
import {crewStore} from './server/crew.mjs' // B1740
import {crewJobs} from './server/crew-job.mjs'
import {crewField,crewDeed,crewTick,crewJobTick,crewPrune,crewGone} from './server/msg/crew.mjs'
import {missionBook} from './server/mission-book.mjs' // B2011
import {partyDesk} from './server/party.mjs'
import {missionEngine} from './server/mission.mjs'
import {missionField,missionTick,missionGone,harmed,gainOf,helpOf} from './server/msg/mission.mjs'
import {groundKeeper} from './server/mind-ground.mjs' // B2012
import {districtBy,courierPay} from './public/crew-rules.js'
import {vilksStore} from './server/vilks.mjs' // B1798
import {vilksField} from './server/msg/vilks.mjs'
import {outlines} from './server/areas.mjs'
import {tookassaField,tookassaTick,tookassaGone} from './server/msg/tookassa.mjs'
import {costStore} from './server/costs.mjs' // B2254: what owning things costs
import {costsField,costsTick,costsGone} from './server/msg/costs.mjs'
import {playStore} from './server/playtime.mjs' // B2346: how long one has played
import {playtimeField,present} from './server/msg/playtime.mjs'
import {rideKeeper,modeOf as rideMode} from './server/rides.mjs'
import {ridesField} from './server/msg/rides.mjs'
import {chipStore} from './server/casino-chips.mjs' // B2070
import {casinoKeeper} from './server/casino-tables.mjs'
import {games as casinoGames} from './server/casino-games.mjs'
import {places as casinoPlaces} from './public/plugins/kasiino/places.js'
import {casinoField,casinoPurse} from './server/msg/casino.mjs'
import {CAR as wheelCar} from './public/fortune-rules.js' // B2082
import {most as mostCars,kindOf} from './public/autod-rules.js'
import {lapKeeper,modeOf as lapMode} from './server/laps.mjs'
import {gamesKeeper,modesOf as gameModesOf} from './server/minigames.mjs'
import {gamesField} from './server/msg/games.mjs'
import {hospitals,wake} from './public/hospital-rules.js'
import {arrive,home} from './public/kutse-rules.js'
import {busStops,alight} from './public/idavirumaa-rules.js'
import {quays} from './public/math-rules.js'
import {lines as ferryLines,landing as ferryLanding,carried as ferried} from './public/ferry-rules.js'
import {parseId} from './public/transit.js'
import {serverPerf} from './server/perf.mjs' // B1578
import {clipList} from './server/voice.mjs' // B1936
import {newsEdition} from './server/news-talk.mjs' // B1834
import {moduleList,few} from './server/module-list.mjs'
import {existsSync} from 'node:fs'
import {middle,middlePath} from './server/middle.mjs'
import {packOf,keep as keepMiddle,wants as wantsMiddle,nameOf as middleName} from './server/middle-pack.mjs'
const middleRoot=middlePath(process.env,existsSync),middlePack=await packOf(),sendMiddle=middle(middleRoot,middleName(middlePack)) // B2154
useElevationCache(elevationPath(process.env))
let activeTiles=0
const origin=process.env.PUBLIC_ORIGIN
// B1365: rejections (4xx, full server, bad packets, limits) log at most once a minute per kind with a count.
const quiet=throttle(60000)
const clips=clipList() // B1936
const worldNews=newsEdition(process.env.NEWS_TALK_DIR) // B1834
// B1370: per-address caps on open sockets and new ones a minute (env MAX_CONN_PER_IP, MAX_NEW_CONN_PER_MIN).
const perIp=connLimit()
setInterval(()=>perIp.sweep(),60000).unref()
// B1365: the status says what went wrong: 404 nothing there, 400/405/413/415 a wrong request,
// 500 a real failure, logged with where it was thrown.
const status=code=>Object.assign(Error('http '+code),{status:code})
// B1390: only a published Git revision names an immutable directory. Relative
// imports (including dynamic plugins) and CSS fonts inherit the same prefix.
// Local editing keeps the original unversioned paths.
const revision=process.env.REVISION||'local'
const assets=/^[a-f0-9]{40}$/.test(revision)?'/build/'+revision+'/':''
let modules=null
// Debug tools: only a local DEBUG=1 server lists spots and tells clients to load dev/debug.js (dev/ is never released).
// Never in production: the release sets REVISION, so a stray DEBUG there does nothing.
const debug=process.env.DEBUG&&!process.env.REVISION?await import('./dev/debug-server.mjs'):null
const server=http.createServer(async(req,res)=>{
  const where=String(req.url).split('?')[0].slice(0,100)
  debug?.likeLive(req,res) // B1674: the live page's Content-Security-Policy
  try{
    if(debug&&req.method==='POST'&&req.url==='/debug/note'){ // a finding with its screenshot, local only
      let body='';for await(const c of req){body+=c;if(body.length>2e7)throw status(413)}
      return res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(await debug.note(body)))
    }
    if(req.method==='POST'&&req.url==='/snaps')return await upload(req,res) // B923
    if(req.method==='POST'&&req.url==='/fault')return await heard(req,res) // B1985
    if(!['GET','HEAD'].includes(req.method))throw status(405)
    if(req.url==='/districts')return res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'public,max-age=3600'}).end(districtMap) // B1740: the outlines of Tallinn's districts for the big map
    if(req.url.startsWith('/explorer/')){ // B2102: the settlements, and one's streets; ?v= is the list's own version
      const what=/^\/explorer\/(towns|\d{1,5})(?:\?|$)/.exec(req.url)?.[1],body=what&&(what==='towns'?streetBook.list:streetBook.town(+what));if(!body)throw status(404)
      const zip=/\bgzip\b/.test(req.headers['accept-encoding']||''),out=zip?gzipSync(body):body
      return res.writeHead(200,{'Content-Type':'application/json','Cache-Control':req.url.includes('v='+streetBook.v)?'public,max-age=31536000,immutable':'no-cache',Vary:'Accept-Encoding',...zip&&{'Content-Encoding':'gzip'}}).end(out)
    }
    if(req.url==='/healthz')return res.writeHead(200,{'Content-Type':'text/plain','Cache-Control':'no-store'}).end(process.env.REVISION||'local')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Cache-Control','no-cache')
    let path
    try{path=new URL(req.url,'http://localhost').pathname}catch{throw status(400)}
    if(testClock&&path==='/test/fail')throw Error('forced by test') // a test server's real failure
    // B1534: Tallinn's city model (tools/pack-bridges.mjs), one gzip member per fitted tile.
    if(path==='/citymodel/index'){res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','public,max-age=3600');return res.end(JSON.stringify(model.keys))}
    const piece=/^\/citymodel\/(-?\d{1,4})\/(-?\d{1,4})$/.exec(path)
    if(piece){
      const buf=model.tile(+piece[1],+piece[2])
      if(!buf)throw status(404)
      res.setHeader('Vary','Accept-Encoding')
      res.setHeader('Content-Type','application/octet-stream')
      res.setHeader('Cache-Control','public,max-age=86400')
      if(!/\bgzip\b/.test(req.headers['accept-encoding']||''))return res.end(gunzipSync(buf))
      res.setHeader('Content-Encoding','gzip')
      return res.end(buf)
    }
    const match=/^\/(tile|photo|atlas|live|terrain|cover|water|streets|houses|roads|walks|plan|oldtown|(?:alus|pohi|hybrid)[0-4]?)\/(-?\d{1,4})\/(-?\d{1,4})$/.exec(path)
    if(match){
      const [,type,i,j]=match
      if(activeTiles>=160){quiet.hit('warn','http-busy',{status:503,path:where});return res.writeHead(503).end()}
      activeTiles++
      let value
      try{value=await data(type,+i,+j)}finally{activeTiles--}
      // B1523: a bundled tile has no live streets until the next release: browsers need not ask again for an hour.
      // Other misses may be a service that failed for now, so they are asked again.
      if(!value){if(type==='streets'&&bundled(+i,+j))res.setHeader('Cache-Control','public,max-age=3600');throw status(404)}
      // The bundled map tile changes only with a release (the page's asset path changes then too): an hour.
      if(type==='tile'||type==='houses')res.setHeader('Cache-Control','public,max-age=3600')
      if(['terrain','cover','water'].includes(type))res.setHeader('Cache-Control',value.late?'no-store':'public,max-age=86400') // B1743: water whose levels are still being worked out
      if(['roads','walks','plan','oldtown'].includes(type))return res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'public,max-age=3600',...(/\bgzip\b/.test(req.headers['accept-encoding']||'')?{'Content-Encoding':'gzip'}:{})}).end(/\bgzip\b/.test(req.headers['accept-encoding']||'')?value:gunzipSync(value))
      const image=type==='photo'||type==='atlas'||/^(alus|pohi|hybrid)/.test(type) // B1665: the start map's base maps
      res.setHeader('Content-Type',type.startsWith('hybrid')?'image/png':image?'image/jpeg':'application/json')
      if(image)res.setHeader('Cache-Control','public,max-age=86400')
      return res.end(image?value:JSON.stringify(value))
    }
    // B1460: the phone taxi's address search; q is the typed text, x and z the player for nearer first.
    if(path==='/address'){
      const u=new URL(req.url,'http://localhost'),q=(u.searchParams.get('q')||'').slice(0,60)
      res.setHeader('Content-Type','application/json')
      return res.end(JSON.stringify(addressSearch(streetSearch(),q,{x:+u.searchParams.get('x')||0,z:+u.searchParams.get('z')||0})))
    }
    const whole={'/transit':transit,'/country':country}[path]
    if(whole){
      res.setHeader('Content-Type','application/json')
      if(path==='/country')res.setHeader('Cache-Control','public,max-age=3600') // B2162: the page and the map's worker both read it
      if(/\bgzip\b/.test(req.headers['accept-encoding']||''))return res.writeHead(200,{'Content-Encoding':'gzip'}).end(whole)
      return res.end(gunzipSync(whole))
    }
    const snap=/^\/snaps\/(\d{1,9})\.jpg$/.exec(path),jpeg=snap&&wall.image(+snap[1])
    if(jpeg){res.setHeader('Content-Type','image/jpeg');res.setHeader('Cache-Control','public,max-age=86400');return res.end(jpeg)}
    if(debug&&path==='/debug/notes'){res.setHeader('Content-Type','application/json');return res.end(JSON.stringify(await debug.notes()))}
    const fromTile=debug&&/^\/debug\/origin\/(-?\d{1,4})\/(-?\d{1,4})$/.exec(path)
    if(fromTile){res.setHeader('Content-Type','application/json');return res.end(JSON.stringify(debug.tileOrigin(+fromTile[1],+fromTile[2])))}
    if(debug&&path==='/debug/spots'){res.setHeader('Content-Type','application/json');return res.end(await debug.spots())}
    if(path==='/news'){res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');return res.end(JSON.stringify({paper,items:desk.list(),money:moneyPages}))} // B1520
    if(path==='/pace'){res.setHeader('Content-Type','application/json');return res.end(JSON.stringify(paces.list()))}
    if(path==='/bugs'){res.setHeader('Content-Type','application/json; charset=utf-8');return res.end(JSON.stringify(bugs.list()))} // B1455
    // B1522: songs that are not in git, from the server's own disk; asked for again after an hour (a file may be put there later).
    if(path.startsWith('/media/')){
      const file=await mediaFile(mediaPath(process.env),path.slice(7))
      if(!file)throw status(404)
      return res.writeHead(200,{'Content-Type':file.type,'Content-Length':file.bytes.length,'Cache-Control':'public,max-age=3600'}).end(file.bytes)
    }
    if(path==='/voice/ids.json'){res.setHeader('Content-Type','application/json');return res.end(await clips())} // B1936: the clips there are, not the lines there should be
    if(path==='/news-talk'){res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');return res.end(await worldNews())} // B1834
    if(path==='/plugins')return res.end(JSON.stringify(plugins))
    if(path==='/modules'){ // B1982: what public/few-at-once.js fetches; a release's files do not change
      if(!assets||!modules)modules=moduleList(['main.js','updates.js',...plugins.map(n=>`plugins/${n}/index.js`)])
      res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');return res.end(JSON.stringify(await modules))
    }
    // B1509: how many players stand round each start place of the welcome screen, never where exactly.
    if(path==='/here'){res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');return res.end(JSON.stringify(crowds(peers.values())))}
    if(path==='/depots'){res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','public,max-age=86400');return res.end(JSON.stringify(depots))} // B1790
    if(await sendMiddle(path,req,res))return // B2154
    if(path==='/stations'){res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','public,max-age=86400');return res.end(JSON.stringify(stations))}
    if(path==='/favicon.ico')return res.writeHead(204).end()
    const versioned=assets&&path.startsWith(assets)&&/\.(js|css|ttf|json|glb)$/.test(path)
    const file=versioned?path.slice(assets.length-1):path==='/'?'/index.html':path
    if(!/^\/[\w./-]{1,200}$/.test(file)||file.includes('..'))throw status(400)
    res.setHeader('Content-Type',mime[file.split('.').pop()]||'text/plain')
    if(file==='/index.html'){
      let html=await readFile('public/index.html','utf8')
      if(few(req.url.split('?')[1],req.headers['user-agent'])){
        res.setHeader('Document-Policy','js-profiling') // so that its own page can measure what is slow there
        html=html.replace(/<script type="module" src="\/updates\.js"><\/script>\s*/,'').replace('src="/main.js"','src="/few-at-once.js"') // B1982
      }
      if(assets)html=html.replace(/((?:src|href)=")\/(?=[\w.-]+\.(?:js|css)")/g,'$1'+assets)
      // B1987: links to pictures of a page (og:image) must be whole addresses; without a public origin they stay relative.
      return res.end(html.replaceAll('__ORIGIN__',origin||'').replace('__BUILD__',/^[\w.-]{1,64}$/.test(revision)?revision:'local'))
    }
    // The debug tools live in dev/, which the release archive leaves out; only a DEBUG server serves them.
    const contents=await readFile((debug&&/^\/debug(-rules)?\.js$/.test(file)?'dev':'public')+file)
    if(versioned)res.setHeader('Cache-Control','public,max-age=31536000,immutable')
    if(file.startsWith('/homes/'))res.setHeader('Cache-Control','public,max-age=86400') // B2065: the pictures of the homes for sale
    if(file==='/cover.jpg')res.setHeader('Cache-Control','public,max-age=86400') // B1987
    // B1935: Safari plays a sound file only from a server that answers byte ranges.
    if(file.endsWith('.mp3')){
      res.setHeader('Accept-Ranges','bytes')
      res.setHeader('Cache-Control','public,max-age=86400')
      const part=byteRange(req.headers.range,contents.length)
      if(part===null)return res.writeHead(416,{'Content-Range':'bytes */'+contents.length}).end()
      if(part)return res.writeHead(206,{'Content-Range':`bytes ${part[0]}-${part[1]}/${contents.length}`}).end(contents.subarray(part[0],part[1]+1))
    }
    res.end(contents)
  }catch(e){
    const code=e?.status||(['ENOENT','EISDIR','ENOTDIR'].includes(e?.code)?404:500)
    if(code===500)quiet.hit('error','http-error',{status:500,method:req.method,path:where,...fault(e)},'500 '+where)
    else quiet.hit('info','http-reject',{status:code,method:req.method,path:where},'http '+code)
    if(res.headersSent)return res.destroy()
    res.writeHead(code,code===405?{Allow:'GET, HEAD, POST'}:{}).end()
  }
})
const ownPage=(from,req)=>origin?from===origin:!from||from==='http://'+req.headers.host||from==='https://'+req.headers.host
const sockets=new WebSocketServer({server,path:'/',maxPayload:16384,verifyClient:({origin:from,req})=>{
  if(closing)return false // B1374: shutting down, the next task takes new players
  if(peers.size>=48){quiet.hit('warn','ws-rejected',{why:'full',ip:ipTag(req)},'ws full');return false}
  const ok=ownPage(from,req)
  if(!ok)quiet.hit('warn','ws-rejected',{why:'origin',origin:from,ip:ipTag(req)},'ws origin')
  return ok
}})
// B1985: a page tells of a fault in it. 204 whatever became of it, so that nobody can try out what is let through.
const faults=pageFaults({path:process.env.GRAFFITI_DB})
setInterval(()=>faults.sweep(),60000).unref()
async function heard(req,res){
  const wait=ownPage(req.headers.origin,req)?faults.admit(req):0
  if(wait===null){
    const parts=[];let size=0
    for await(const c of req){size+=c.length;if(size>faultBody)throw status(413);parts.push(c)}
    let o=null;try{o=JSON.parse(Buffer.concat(parts))}catch{}
    await faults.take(o)
  }
  res.writeHead(204,{'Cache-Control':'no-store'}).end()
}
const paint=graffiti(process.env.GRAFFITI_DB)
paint.prune(Date.now())
setInterval(()=>paint.prune(Date.now()),30000).unref()
// B923: phone photos. Uploads come over HTTP, as a photo is larger than a socket message may be;
// the socket's secret key names the player. Likes and the wall go over the socket.
const wall=photoWall(process.env.GRAFFITI_DB),snapKeys=new Map()
function showWall(){for(const [s,q] of peers)send(s,{photos:wall.view(Date.now(),q)})}
// B1376: per-address upload buckets and a cap on the photo bytes kept (env in server/upload-limit.mjs).
const uploads=uploadLimit()
setInterval(()=>uploads.sweep(),60000).unref()
const creates=createLimit() // B1377: new phone IDs and flats per connection and address
setInterval(()=>creates.sweep(),60000).unref()
async function upload(req,res){
  const reply=(code,o,head={})=>{if(code!==200)quiet.hit('info','upload-rejected',{status:code,error:o.error,ip:ipTag(req)},'upload '+code);return res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store',...head}).end(JSON.stringify(o))}
  if(!/^application\/json\b/i.test(req.headers['content-type']||''))return reply(415,{error:'Send JSON'})
  const declared=+req.headers['content-length']
  if(declared>photo.body)return reply(413,{error:'Photo too large'})
  // Before the body is read: a chunked body is charged the largest one allowed.
  const no=uploads.admit(req,declared>=0?declared:photo.body)
  if(no?.status===429)return reply(429,{error:'Too many photos · wait a moment'},{'Retry-After':String(no.retry)})
  if(no)return reply(no.status,{error:'Photo too large'})
  if(wall.stored()+photo.bytes>uploads.store)return reply(507,{error:'Photo wall is full'}) // refuse, never delete
  const parts=[];let size=0
  for await(const c of req){size+=c.length;if(size>photo.body)return reply(413,{error:'Photo too large'});parts.push(c)}
  let o;try{o=JSON.parse(Buffer.concat(parts))}catch{return reply(400,{error:'Bad request'})}
  const p=typeof o?.key==='string'&&snapKeys.get(o.key)
  if(!p)return reply(403,{error:'Not connected'})
  const id=wall.share(p,o,Date.now())
  if(typeof id==='string')return reply(400,{error:id})
  showWall();reply(200,{id})
}
// B924: the phone's arithmetic contest and the Prangli house it wins. Only an offline test
// server with a throwaway database may move the contest's clock.
const contest=mathContest(process.env.GRAFFITI_DB),testClock=!!process.env.OFFLINE&&process.env.GRAFFITI_DB===':memory:'
const awayAfter=testClock&&+process.env.AWAY_MS||away.after // B1081
// B897: player-organised events; every change goes to everyone, a new one as an invitation.
const board=eventBoard(process.env.GRAFFITI_DB)
setInterval(()=>{const now=Date.now();if(board.prune(now))all({events:board.view(now)})},30000).unref()
// B926: self-built houses on the Rapla plots; every change goes to everyone, errors to the builder.
const builds=buildBoard(process.env.GRAFFITI_DB)
// B890: the sea boss runs on the server clock; everyone gets the same start, HP, shots and ending.
const sea=seaBoss()
// B880: the masked gang runs on the server clock too; when Don Kilu is down the server pays each fighter's share
// into the purse of the identity that hit (money.earn, with its caps) and tells that player's tabs.
const gang=mobRun()
setInterval(()=>{const now=Date.now();for(const o of gang.tick(now,[...peers.values()],q=>spared(ties.n(q.uid,'sukk',now)))){all({mob:o});if(o.ended&&o.view?.result==='won')payGang(now)}},500).unref()
function payGang(now){
  for(const q of peers.values())if(q.uid&&gang.payouts()[q.uid])crewDeed(w,q,'mob',now,den.x,den.z) // B1740
  for(const [uid,n] of Object.entries(gang.payouts())){
    ties.act(uid,'sukk','raid',now) // B2121
    const state=money.earn(uid,n,now,'mob')
    if(!state)continue
    tellPurse(w,uid,state)
    for(const [t,q] of peers)if(q.uid===uid)send(t,{mob:{paid:n}})
  }
}
setInterval(()=>{const now=Date.now();for(const o of sea.tick(now,[...peers.values()])){all({seaboss:o});if(o.view?.result){seaShares(o.view);seaNews(o.view)}}},250).unref()
// B1622: each identity that hit him hears its own share (its page pays it once per run); nobody hears another's.
function seaShares(v){
  for(const [uid,n] of Object.entries(sea.shares()))for(const [t,q] of peers)if(q.uid===uid)send(t,{seaboss:{share:{id:v.id,n}}})
}
// B1520: the end of a sea-boss run is news once; the top gunner under the name his hits were counted with.
function seaNews(v){
  const s=sea.state,hits=Object.entries(s?.hits||{}).sort((a,b)=>b[1]-a[1]),top=hits[0]?.[0]
  const by=top&&(s.names?.[top]||top)
  news('sea',{caught:v.result==='caught',crew:v.crew,by,once:'sea:'+v.id})
  if(v.result==='caught'&&by)alarm('sea',{key:top.startsWith('id:')?top.slice(3):undefined,by,caught:true}) // B1525
}
// B918: the weekly city election; each player gets the shared view plus their own membership and ballot.
// A test server may move the election clock (shift) and count the week early.
const elect=electionBoard(process.env.GRAFFITI_DB)
let shift=0
const electNow=()=>Date.now()+shift
const showElection=extra=>{
  const now=electNow()
  for(const [c,q] of peers)send(c,{election:{...elect.view(q,now),...extra}})
  const last=extra?.fresh&&elect.view({},now).last // B1520: a counted week is news, once
  if(last)news('vote',{party:partyOf(last.winner)?.name||'',once:'vote:'+last.week})
}
setInterval(()=>{if(elect.tick(electNow()))showElection({fresh:true})},30000).unref()
const flats=apartments(process.env.APARTMENT_DB)
const ids=identities(process.env.GRAFFITI_DB) // B1368: who votes, owns plots and events
const texts=messageStore(process.env.GRAFFITI_DB) // B983
const gifts=giftStore(process.env.GRAFFITI_DB) // B1483
const model=cityModel('citymodel-bridges') // B1534
const paces=paceBook(process.env.GRAFFITI_DB,revision.slice(0,7)) // B1385
const bugs=bugBook(process.env.GRAFFITI_DB,revision.slice(0,7)) // B1455
const money=moneyStore(process.env.GRAFFITI_DB,process.env,testClock) // B1496: cash and bank account per identity
money.prune(Date.now());setInterval(()=>money.prune(Date.now()),3600000).unref()
// B1620: where each identity last stood on foot and how it looked; saved on disconnect, every 30 s and on shutdown.
const kept=playerStore(process.env.GRAFFITI_DB),keeper=playerKeeper(kept)
kept.prune(Date.now());setInterval(()=>kept.prune(Date.now()),3600000).unref()
// B1622: each identity's progress (missions, collections, stats, records), written as each change comes.
// PROGRESS_SERVER=off is the way back (docs/architecture-review.md step 3): no progress is sent or taken, and every
// page keeps using its own browser copy, which it has kept writing all along.
const progress=process.env.PROGRESS_SERVER==='off'?null:progressStore(process.env.GRAFFITI_DB)
if(progress){progress.prune(Date.now());setInterval(()=>progress.prune(Date.now()),3600000).unref()}
// B1623: each identity's gear (weapons, rounds, grenades, drone, vest): purchases priced and packs added here, the
// rest reported by the page and checked in shadow mode (server/gear.mjs). GEAR_SERVER=off is the way back: no gear
// is sent or taken, and every page buys and keeps its gear itself as before.
const gearSaved=gearMode(process.env.GEAR_SERVER)==='off'?null:gearStore(process.env.GRAFFITI_DB)
const gear=gearSaved&&gearKeeper(gearSaved)
if(gear){
  gearSaved.prune(Date.now());setInterval(()=>gearSaved.prune(Date.now()),3600000).unref()
  setInterval(()=>gear.summary(),600000).unref() // the shadow counters, one line when they moved
}
// B1698: who has a job or is registered as unemployed, and so has health insurance: a knockout's ambulance is then free.
// TOOKASSA=off: none of this, everyone pays the fee as before and the page keeps the job itself.
const tookassa=process.env.TOOKASSA==='off'?null:tookassaStore(process.env.GRAFFITI_DB)
function keepWork(fn){try{fn()}catch(e){quiet.hit('error','tookassa',fault(e),'tookassa')}}
if(tookassa){
  tookassa.prune(Date.now());setInterval(()=>keepWork(()=>tookassa.prune(Date.now())),3600000).unref()
  setInterval(()=>keepWork(()=>tookassaTick(w,Date.now())),5000).unref()
  setInterval(()=>keepWork(()=>tookassa.save(Date.now())),30000).unref()
}
// B1740: players' own gangs: who is in one, its till, hideout, influence over Tallinn's districts and their jobs (B913).
// CREWS=off: none of this, nobody is told of any and p.crew stays unset; the tables keep what they have.
const crews=process.env.CREWS==='off'?null:crewStore(process.env.GRAFFITI_DB,money)
function keepCrew(fn){try{fn()}catch(e){quiet.hit('error','crew',fault(e),'crew')}}
if(crews){
  setTimeout(()=>keepCrew(()=>crewPrune(w,Date.now())),0);setInterval(()=>keepCrew(()=>crewPrune(w,Date.now())),600000).unref()
  setInterval(()=>keepCrew(()=>crewTick(w,Date.now())),5000).unref()
  setInterval(()=>keepCrew(()=>crewJobTick(w,Date.now())),500).unref()
}
const districtMap=JSON.stringify(outlines(names=>names[1]==='Tallinn'&&!!districtBy(names)&&!names[3]).reduce((o,[names,ring])=>{(o[districtBy(names)]??=[]).push(ring);return o},{}))
const fame=fameStore(process.env.GRAFFITI_DB,{before:(who,now)=>progress?.view(who,now)?.v.tulemused?.score}) // B2118: the reputation in five directions
const ties=tieStore(process.env.GRAFFITI_DB);money.books.watchAll(ties.hear) // B2121
// B2124: the police file; its crimes are the reputation's own.
const records=recordStore(process.env.GRAFFITI_DB,{fame,money,area:(x,z)=>areaOf(labelsAt(areasAt(Math.round(x/300),Math.round(z/300)),x,z))})
money.books.watchAll(fame.hear);money.trustBy((who,now)=>loanBy(fame.near({uid:who},now)))
const reps=repStore(process.env.GRAFFITI_DB) // B1590: street rep from Pudeli-Enn's handovers, per identity
// B1569: the Börs, the firms' shares and the players' coins; a running pump's crypto bros buy every half minute.
const bourse=investStore(money)
setInterval(()=>{if(bourse.tick(Date.now()).length)all({invest:{coins:bourse.coinList()}})},30000).unref()
const garage=jasperStore(process.env.GRAFFITI_DB,money) // B1571: Jasper's list per identity
const benchTale=kilekottStore(process.env.GRAFFITI_DB,money) // B913
const insured=insureStore(process.env.GRAFFITI_DB,money,shopSource.shops) // B886: insured shops per identity
const scores=scoreBook(process.env.GRAFFITI_DB) // B966: the minigames' shared leaderboards
const streetBook=catalogue(),explorer=explorerBook(process.env.GRAFFITI_DB,streetBook) // B2102: who has been on which street
const catches=fishBook(process.env.GRAFFITI_DB) // B1943: who caught what
const sightings=natureBook(process.env.GRAFFITI_DB) // B2100: who has seen which bird
const stones=throwBook(process.env.GRAFFITI_DB,{wind:now=>strength(skyAt(now,skies.view(now)),cityMinutes(now))}),stamps=stampBook(process.env.GRAFFITI_DB) // B2417
const hill=crossHill(process.env.GRAFFITI_DB) // B2378: the players' crosses on Ristimägi
setInterval(()=>insureTick(w,Date.now()),15000).unref()
const pieces=piecesStore(process.env.GRAFFITI_DB,money) // B2075: the furniture players have bought
flats.with(pieces)
const homes=estateStore(process.env.GRAFFITI_DB,money,pieces) // B1559: Maakler Mõnus's homes per identity
const ownCars=autodStore(process.env.GRAFFITI_DB,money) // B2066: cars of one's own
const tax=taxStore(money);money.books.hear(tax.earned) // B2135: Laksu- ja Molliamet, every euro earned is counted for its week
tax.prune(Date.now());setInterval(()=>tax.prune(Date.now()),3600000).unref() // B2135
const locks=lockStore(process.env.GRAFFITI_DB) // B871: the home doors' locks and the break-in cool-downs per identity
locks.prune(Date.now());setInterval(()=>locks.prune(Date.now()),3600000).unref()
const tales=storyStore(process.env.GRAFFITI_DB) // B1585: the story „Kuldne Tõuks“ per identity
const plots=farmStore(process.env.GRAFFITI_DB,money) // B1561: Lapitalu's plot sets (B1562: animals paid from the purse)
const trade=tradeStore(process.env.GRAFFITI_DB,money) // B1564: the farm produce sold at the market and on the farm stalls
// B1503: an MP's or minister's influential friends; the seat comes from the election, the money through the purse.
const vilks=vilksStore(process.env.GRAFFITI_DB,money) // B1798: the short-video app's clips, likes and comments
const pals=friendStore(process.env.GRAFFITI_DB,{office:p=>elect.office(p),earn:(who,d,now)=>money.earn(who,d,now,'friends'),money})
setInterval(()=>friendTick(w,Date.now()),15000).unref() // B2248
pals.prune(Date.now());setInterval(()=>pals.prune(Date.now()),3600000).unref()
// B1520: Tõuksi Tõde, the phone's news; the handlers report what they judged, everyone gets each new item.
const desk=newsDesk(process.env.GRAFFITI_DB)
const round=()=>{try{bourseRound(w,Date.now())}catch(e){quiet.hit('error','bourse',fault(e),'bourse')}} // B2037: orders and alerts whose price has come
function news(kind,o){
  const r=desk.report(kind,o,Date.now());if(!r)return
  all({news:r})
  const e=bourse.market.event(kind,o,Date.now());if(e){news('bourse',e);round()} // B2035: what the paper tells moves the Börs
}
setInterval(()=>{for(const e of [...bourse.market.tick(Date.now()),...bourse.more.tick(Date.now())])news('bourse',e);round()},30000).unref() // B2035: the firms' prices and their news; B2038: the fund, bonds, new firms, meetings
setInterval(()=>{const r=desk.tick(Date.now());if(r)all({news:r})},30000).unref()
// B2252: Majandusleht: last week's page when a week is over, and the makers' warning when a source of money has grown suddenly.
let moneyPages=money.books.pages(pageRules.keep).map(pageShown)
function moneyRound(){
  try{
    const now=Date.now(),{season,party}=farmCtx(w,now)
    const page=publish(money.books,now,()=>priceList({season,party,cents:bourse.market.prices()}))
    if(page){moneyPages=money.books.pages(pageRules.keep).map(pageShown);news('money',{title:page.headline,once:'money:'+page.week})}
    money.books.watch(now)
  }catch(e){quiet.hit('error','money-page',fault(e),'money-page')}
}
// B2247: the paper tells of the banks' new terms within an hour of the notice, and when they begin.
function noticeRound(){
  const now=Date.now(),hour=3600e3
  for(const [kind,{told,from}] of [['pank',money.notice],['lepingud',money.passive],['kulud',money.costs]]){ // B2248: the second, B2254: the third
    if(now<from&&now-told<hour)news(kind,{day:new Date(from).toLocaleDateString('et-EE',{timeZone:'Europe/Tallinn',day:'2-digit',month:'2-digit'}),once:kind+':'+told})
    else if(now>=from&&now-from<hour)news(kind,{begun:true,once:kind+':'+from})
  }
}
setTimeout(noticeRound,20000).unref();setInterval(noticeRound,300000).unref()
setTimeout(moneyRound,20000).unref();setInterval(moneyRound,300000).unref()
// B1525: the Hädaolukorra Hüüdja's city-wide alert and siren for something wild the handlers judged themselves;
// it goes to everyone and makes a story in the paper too.
const sirens=alarmDesk()
function alarm(kind,o){const a=sirens.raise(kind,o,Date.now());if(!a)return;all({alert:a});news('alarm',{key:o.key,by:a.who})}
// B1596: Võlakotkas OÜ's own round over the online debtors whose loan is overdue.
setInterval(()=>dunRound(w,Date.now()),20000).unref()
// B1566: the desk tickets at Industry62, judged and paid here; Koodiabi 3000 works on the server clock.
const work=deskWork(process.env.GRAFFITI_DB,{earn:(who,d,now)=>money.earn(who,d,now,'desk')})
setInterval(()=>{const now=Date.now();deskTick(w,now);work.prune(now)},5000).unref()
setInterval(()=>farmTick(w,Date.now()),5000).unref() // B1565: Lapitalu's nights (boars, the fox) and PÕRIA's payments
const skies=climateStore(process.env.GRAFFITI_DB) // B1727: the weather stations' season and weather
// B2086: businesses of the players' own. BUSINESS=off: nobody can look or do anything, the tables keep what they have.
const firms=process.env.BUSINESS==='off'?null:businessStore(money,{rain:t=>rainAt(t,skies.view(t)),season:t=>skies.view(t).season,skill:(who,id)=>({jaatmed:rubbish,veod:hauls}[id]||snowPaths).skill(who),town:who=>fame.view(who,Date.now()).s,heard:(who,deed)=>fame.hear(who,deed,1,Date.now())})
const ploughed=firms&&ploughKeeper(process.env.GRAFFITI_DB,firms.sahk) // B2106: the ground of the clearing firms
const rents=firms&&rentStore(money,homes,pieces) // B2089: homes let out
const projects=firms&&projectStore(money) // B2090: the big shared projects
const costs=costStore(money,{cars:ownCars,homes,rents})
function keepCosts(fn){try{fn()}catch(e){quiet.hit('error','costs',fault(e),'costs')}}
const playtime=playStore(money.db,{batch:money.batch}) // B2346
// Who is there is asked once for both: what one's things cost and how long one has played.
setInterval(()=>{
  const now=Date.now();let who;try{who=present(w,now)}catch(e){return quiet.hit('error','playtime',fault(e),'playtime')}
  keepCosts(()=>costsTick(w,now,5000,who.here));try{playtime.play(who.plays,5000,now)}catch(e){quiet.hit('error','playtime',fault(e),'playtime')}
},5000).unref()
const market=firms&&goodsStore(money,{firms}) // B2255: the market of goods
function keepFirm(fn){try{fn()}catch(e){quiet.hit('error','business',fault(e),'business')}}
if(firms){
  const old=()=>keepFirm(()=>{firms.prune(Date.now());rents.prune(Date.now());projects.prune(Date.now());market.prune(Date.now())});old();setInterval(old,3600000).unref()
  setInterval(()=>keepFirm(()=>businessTick(w,Date.now())),10000).unref()
  setInterval(()=>keepFirm(()=>ploughTick(w,Date.now())),5000).unref() // B2106
  setInterval(()=>keepFirm(()=>wasteFirmTick(w,Date.now())),5000).unref() // B2108
  setInterval(()=>keepFirm(()=>wasteStoryTick(w,Date.now())),5000).unref() // B2109
  setInterval(()=>keepFirm(()=>rentTick(w,Date.now())),10000).unref()
  setInterval(()=>keepFirm(()=>projectTick(w,Date.now())),5000).unref()
  setInterval(()=>keepFirm(()=>goodsTick(w,Date.now())),15000).unref() // B2255
}
// B883: the spring bonfire on Stroomi rand; pallets for it are sold in the map's hardware shops.
const fires=fireKeeper(process.env.GRAFFITI_DB,{shops:shopSource.shops.filter(s=>s.shop==='raud')})
// B2099: the snow of the shoveller's paths, in the season and the weather everybody sees.
const hauls=haulKeeper(process.env.GRAFFITI_DB,{test:!!debug||testClock}) // B2113
const suitcases=kohverKeeper(process.env.GRAFFITI_DB) // B2117
const smugglers=turgKeeper(process.env.GRAFFITI_DB) // B2324
const snowPaths=lumiKeeper(process.env.GRAFFITI_DB,{winter:now=>skies.view(now).season==='winter',falling:now=>skyAt(now,skies.view(now)).rain,test:!!debug||testClock})
// B2280: the streets of the snow plough's night round.
const nightStreets=nightKeeper(process.env.GRAFFITI_DB,{winter:now=>skies.view(now).season==='winter',falling:now=>skyAt(now,skies.view(now)).rain,test:!!debug||testClock})
// B2107: the rounds of the bin lorry's crew.
const rubbish=wasteKeeper(process.env.GRAFFITI_DB,{cold:now=>skies.view(now).season==='winter',test:!!debug||testClock})
const sleigh=santaKeeper(process.env.GRAFFITI_DB,santaMode(process.env.SANTA),!!debug||testClock) // B1937
// B2011: the parties, the missions and what they leave behind (server/party.mjs, mission.mjs, mission-book.mjs).
const missionLog=missionBook(process.env.GRAFFITI_DB)
// B2012: the ground their characters walk on: the bundled map, no network.
const missionGround=groundKeeper({blocks:archiveBlocks,ways:archiveWays,water:bundledWater,
  old:async(i,j)=>JSON.parse(gunzipSync(await data('oldtown',i,j))),roads:async(i,j)=>JSON.parse(gunzipSync(await data('roads',i,j)))})
const quietPerks=new Map(),missions=missionEngine({ground:missionGround,answers:(uid,part,pick,chose)=>w.wasteStory?.answers(uid,part,pick,chose),helpBy:uid=>helpOf(missionLog,quietPerks,uid),keep:(who,id,o,now)=>missionLog.keep(who,id,o,now),batch:missionLog.batch})
const parties=partyDesk({book:missionLog,pack:o=>missions.pack(o),unpack:(r,o,now)=>missions.unpack(r,o,now)})
function keepMission(fn){try{fn()}catch(e){quiet.hit('error','mission',fault(e),'mission')}}
missionLog.prune(Date.now());setInterval(()=>keepMission(()=>missionLog.prune(Date.now())),3600000).unref()
setInterval(()=>keepMission(()=>missionTick(w,Date.now())),250).unref()
const stores=[costs,playtime,ties,missionLog,catches,sightings,hill,stones,stamps,tookassa,crews,skies,fires,snowPaths,nightStreets,hauls,suitcases,smugglers,...ploughed?[ploughed]:[],rubbish,sleigh,kept,progress,gearSaved,paint,wall,contest,board,builds,elect,flats,ids,texts,gifts,paces,bugs,faults,money,desk,work,reps,garage,benchTale,insured,scores,plots,tales,trade,homes,pieces,ownCars,locks,pals,vilks] // B1374: closed on shutdown
texts.prune(Date.now());setInterval(()=>texts.prune(Date.now()),3600000).unref()
gifts.prune(Date.now());setInterval(()=>gifts.prune(Date.now()),3600000).unref()
const loot=pickupLedger() // B906
// B1521: the shoplifter at the Pelgulinn corner shop, one for everyone; handed over at a real police station.
const thieves=thiefRun({stations})
const ladies=daamRun() // B1598: Valge daam in the Haapsalu castle yard
setInterval(()=>kevadtuliTick(w,Date.now()),500).unref()
setInterval(()=>santaTick(w,Date.now()),500).unref() // B1937
setInterval(()=>lumiTick(w,Date.now()),1000).unref() // B2099
setInterval(()=>nightTick(w,Date.now()),1000).unref() // B2280
setInterval(()=>{try{talesTick(w,Date.now())}catch(e){quiet.hit('error','tales',fault(e),'tales')}},500).unref() // B2249
setInterval(()=>wasteTick(w,Date.now()),1000).unref() // B2107
setInterval(()=>{try{haulTick(w,Date.now())}catch(e){quiet.hit('error','haul',fault(e),'haul')}},1000).unref()
setInterval(()=>{try{turgTick(w,Date.now())}catch(e){quiet.hit('error','turg',fault(e),'turg')}},1000).unref() // B2324
// B1945: the courier job: its clock, the parcel and the pay, over the streets of the map's walking planner.
const parcels=courierKeeper({
  around:streets({load:async(i,j)=>JSON.parse(gunzipSync(await data('walks',i,j))),names:async(i,j)=>(await data('tile',i,j))?.labels||[]}),
  pay:(uid,n,now)=>money.earn(uid,n,now,'parcel'),
  tier:uid=>{const t=progress?.view(uid,Date.now())?.v?.tood?.tiers?.courier;return t===1||t===2?t:0},
  more:(uid,n)=>courierPay(!!crews?.perk(uid,'courier'),n), // B913
  rain:now=>rainAt(now,skies.view(now)),open:!!debug||testClock})
setInterval(()=>courierTick(w,Date.now()),courierStep).unref()
// B1942: the city run: its starts, the way and the time are the server's; the record's trace is everybody's ghost.
const runs=runKeeper({ghosts:ghostBook(process.env.GRAFFITI_DB),
  tell:(p,o)=>{const s=sockOf(p);if(s)send(s,{cityrun:o})},
  put:(p,ms,now)=>{
    if(!p.uid)return {}
    const r=scores.put(RUN,p.uid,p.name,ms,now)
    if(r.first)all({scores:{firsts:scores.firsts()}})
    return r
  },
  near:(p,say)=>broadcast([...peers].filter(([,q])=>q!==p&&q.room==='city'&&Math.hypot(q.x-p.x,q.z-p.z)<300).map(([s])=>s),{cityrun:{say}})})
setInterval(()=>runs.tick(Date.now()),2000).unref()
// B1944: the points flight from Patkuli: the gates, the landing, the score and its small pay are the server's.
const gliders=flightKeeper({
  tell:(p,o)=>{const s=sockOf(p);if(s)send(s,{glider:o})},
  put:(p,score,now)=>{
    const r=scores.put(GLIDER,p.uid,p.name,score,now)
    if(r.first)all({scores:{firsts:scores.firsts()}})
    return r
  },
  pay:(p,n,now)=>{const st=n>0?money.earn(p.uid,n,now,'glider'):null;if(st)tellPurse(w,p.uid,st);return st?n:0}})
setInterval(()=>gliders.tick(Date.now()),5000).unref()
// B1940: the gym's judge: each set's chance, the keys played again, and the racked weight on the shared board.
const gym=gymKeeper({
  tell:(p,o)=>{const s=sockOf(p);if(s)send(s,{gym:o})},
  put:(p,game,value,now)=>{
    if(!p.uid)return {}
    const r=scores.put(game,p.uid,p.name,value,now)
    if(r.first)all({scores:{firsts:scores.firsts()}})
    return r
  },
  view:(p,game)=>scores.view(game,p.uid),
  others:p=>[...peers.values()].filter(q=>q!==p&&q.room==='gym')})
setInterval(()=>gym.tick(Date.now()),2000).unref()
// B1941: the match of Klotsisõda: the blocks, the falls, the points, the computer's player and the prizes.
const klotsid=blocksKeeper({prizes:prizes.blocks,
  tell:(p,o)=>{const s=sockOf(p);if(s)send(s,{blocks:o})},
  put:(p,n,now)=>{
    if(!p.uid)return {}
    const r=scores.put(BLOCKS,p.uid,p.name,n,now)
    if(r.first)all({scores:{firsts:scores.firsts()}})
    return r
  },
  best:p=>p.uid?scores.view(BLOCKS,p.uid).mine?.value??null:null,
  pay:(p,n,now)=>{const st=p.uid?money.earn(p.uid,n,now,'blocks'):null;if(st)tellPurse(w,p.uid,st);return st?n:0}})
setInterval(()=>klotsid.tick(Date.now()),50).unref()
// B1928: the sing-along hall: the evening's songs, who leads, how full the hall sounds, the board and the small pay.
const singing=hallKeeper({open:!!debug||testClock,
  tell:(p,o)=>{const s=sockOf(p);if(s)send(s,{sing:o})},
  members:()=>[...peers.values()].filter(q=>q.room===HALL),
  put:(p,voices,now)=>{
    if(!p.uid)return {}
    const r=scores.put(HALLGAME,p.uid,p.name,voices,now)
    if(r.first)all({scores:{firsts:scores.firsts()}})
    return r
  },
  view:p=>scores.view(HALLGAME,p.uid),
  reward:(p,n,now)=>{const st=p.uid?money.earn(p.uid,n,now,'singalong'):null;if(st)tellPurse(w,p.uid,st);return !!st}})
setInterval(()=>singing.tick(Date.now()),250).unref()
setInterval(()=>ladies.prune(Date.now()),3600000).unref()
const studio=tvStudio() // B1514: the Mullijaht interview airs once in 30 min per identity
setInterval(()=>{
  const ids=new Set([...peers.values()].map(q=>q.id)),was=thieves.state
  if(!thieves.tick(Date.now(),id=>ids.has(id)))return
  all({thief:thieves.view()})
  if(thieves.view().escaped)news('escape',{by:was.name}) // B1520: he got away from his catcher
},5000).unref()
// B1369: the far jumps the server grants: respawn at a hospital, release at a police station (or the
// office's), the fast-travel landings and stepping off a timetabled vehicle near its line. A debug
// server grants every jump, and so does a test server unless LEAP=1, for the browser check's warps.
const landings=[...hospitals.map(wake),...stations.map(([x,z])=>({x,z})),{x:0,z:0},arrive,home,...busStops.map(alight),
  ...quays.map(q=>{const d=Math.hypot(q.x-q.boat.x,q.z-q.boat.z)||1;return {x:q.x+(q.x-q.boat.x)/d*4,z:q.z+(q.z-q.boat.z)/d*4}}),
  ...ferryLines.flatMap(q=>[0,1].map(end=>ferryLanding(q,end)))] // B1512: K skips a ferry crossing to the quay
// B1626 (doc step 7): every shot looked at in shadow mode (server/shot-check.mjs) and every granted jump logged with
// its reason; counted, logged, nothing refused. SHOT_CHECK=off turns both off (the jumps are still guarded as before).
const shots=shotMode(process.env.SHOT_CHECK)==='off'?null:shotChecker()
const leaps=leapGuard({free:!!debug||testClock&&process.env.LEAP!=='1',landings,log:shots&&throttle(60000),
  onLine:(bus,x,z)=>{const at=parseId(bus);return !!at&&nearLine(at.index,x,z,80)},carried:(a,t0,b,t)=>ferried(a,t0/1000,b,t/1000)})
if(shots)setInterval(()=>{shots.summary();leaps.summary()},600000).unref() // the shadow counters, one line each when they moved
// B1627 (doc step 8): health and death of city players on the server (server/health.mjs). HEALTH_SERVER=shadow (the
// default) works the damage out and logs the difference only; =on decides PvP damage and death for pages that can take
// it; =off is the way back to before. conns finds a player's connection state (its gear record) from its snapshot.
const conns=new WeakMap()
const sockOf=p=>{for(const [s,q] of peers)if(q===p)return s}
const health=healthMode(process.env.HEALTH_SERVER)==='off'?null:healthKeeper({mode:healthMode(process.env.HEALTH_SERVER),
  send:(p,o)=>{const s=sockOf(p);if(s)send(s,o)},
  harmed:(by,q,now)=>harmed(w,by,q,now),gain:(p,now)=>gainOf(w,p,now), // B2011
  feed:(p,f)=>inRoom('city',{event:{feed:f},by:p.id,key:'city'},false),
  gearOf:p=>{const c=conns.get(p);return c?.gear?.most||c?.gear?.base||null},
  wear:(p,n,now)=>gear?.wear(conns.get(p),p,n,now)||null})
if(health)setInterval(()=>health.summary(),600000).unref()
// B1628 (doc step 9): the wanted level of each player on the server (server/wanted.mjs). WANTED_SERVER=shadow (the
// default) keeps it with the game's rules, compares it with the page's and logs the difference; =on makes it the game's
// for pages that can take it (and the stars everyone sees); =off is the way back to before.
const plates=new WeakMap() // B2122
const wanted=wantedMode(process.env.WANTED_SERVER)==='off'?null:wantedKeeper({mode:wantedMode(process.env.WANTED_SERVER),
  send:(p,o)=>{const s=sockOf(p);if(s)send(s,o)},
  // B2122: the id of the car p drives, looked up again only when it is another's by now, and how many of their brigade or gang stand by.
  around(p){
    const now=Date.now()
    let q0=plates.get(p);if(!q0)plates.set(p,q0={k:'',at:0})
    const rides=room('city').values
    if(p.ride&&rides[q0.k]?.owner!==p.id&&!(now-q0.at<1000)){q0.at=now;q0.k='';for(const k in rides)if(k.startsWith('ride:')&&rides[k]?.owner===p.id){q0.k=k;break}}
    let mates=0;const party=p.uid&&parties.of(p.uid)?.id
    for(const q of peers.values())if(q!==p&&q.room==='city'&&Math.hypot(q.x-p.x,q.z-p.z)<15&&(q.crew&&q.crew===p.crew||party&&q.uid&&parties.of(q.uid)?.id===party))mates++
    return {plate:p.ride?q0.k.slice(5):'',mates}
  }})
if(wanted)setInterval(()=>wanted.summary(),600000).unref()
// B1629 (doc step 10): the arrest on the server (server/arrest.mjs). ARREST_SERVER=shadow (the default) compares the
// page's own arrest with what the server would take and logs the difference; =on makes the bail and the confiscation
// the server's for pages that ask it; =off (or no wanted level: WANTED_SERVER=off) is the way back to before.
const arrests=!wanted||arrestMode(process.env.ARREST_SERVER)==='off'?null:arrestKeeper({mode:arrestMode(process.env.ARREST_SERVER),wanted,money,gear})
if(arrests)setInterval(()=>arrests.summary(),600000).unref()
// B1630 (doc step 11): who may write a city ride (server/rides.mjs). RIDES_SERVER=shadow (the default) sets the owner
// and logs the writes to someone else's car it would refuse, letting them through; =on refuses them; =off is as before.
const rides=rideMode(process.env.RIDES_SERVER)==='off'?null:rideKeeper({mode:rideMode(process.env.RIDES_SERVER),
  online:id=>{for(const q of peers.values())if(q.id===id)return true;return false}})
if(rides)setInterval(()=>rides.summary(),600000).unref()
// B2070: the casino's chips and tables (server/casino-chips.mjs, casino-tables.mjs), poker among them (before it B1631, server/poker.mjs). Chips that a
// server of the release before still held for its poker table go back to the purses at start and every five minutes.
const casino=casinoKeeper({chips:chipStore(money,{host:randomBytes(6).toString('hex')}),games:casinoGames,places:casinoPlaces,
  viewers:()=>peers.entries(),send:(s,o)=>send(s,o),purse:uid=>casinoPurse(w,money)(uid),
  cars:{room:uid=>{const l=ownCars.list(uid);return l.length<mostCars&&!l.some(c=>c.type===wheelCar.type)},give:(uid,id,now)=>ownCars.give(uid,wheelCar.type,wheelCar.color,now,id)}}) // B2082
function pokerBack(){try{for(const b of money.unheld('poker',Date.now()-300000,Date.now(),'poker-out'))tellPurse(w,b.who,b.state)}catch(e){quiet.hit('error','poker-recover',fault(e),'poker-recover')}}
setTimeout(pokerBack,0);setInterval(pokerBack,300000).unref()
setInterval(()=>casino.guard(()=>casino.tick(Date.now())),200).unref()
// B1631 (doc step 12, part 3): the race's lap time measured by the server (server/laps.mjs). LAPS_SERVER=shadow (the default)
// compares the page's lap with the server's and logs the difference; =on puts only the server's lap on the board; =off as before.
const laps=lapMode(process.env.LAPS_SERVER)==='off'?null:lapKeeper({mode:lapMode(process.env.LAPS_SERVER),
  onFinish:(p,values,now)=>games?.guard(()=>games.finish(p,values,now))})
if(laps)setInterval(()=>laps.summary(),600000).unref()
// B1633 (doc step 12, part 2): the money minigames by the server's rules (server/minigames.mjs): duel, arena, ctf, blocks and
// race. GAMES_SERVER (or DUEL_SERVER, ARENA_SERVER, CTF_SERVER, BLOCKS_SERVER, RACE_SERVER for one) =shadow (the default)
// checks the room writes and the pages' own prizes and logs the difference; =on refuses a write the rules do not explain
// and pays the prizes itself to pages that say games:1; =off is as before. The race takes its places from the laps above.
const gameModes=gameModesOf(process.env)
if(!laps)gameModes.race='off'
const games=Object.values(gameModes).every(m=>m==='off')?null:gamesKeeper({modes:gameModes,money,
  tell:(uid,st)=>tellPurse(w,uid,st),send:(p,o)=>{const s=sockOf(p);if(s)send(s,o)},
  members:room=>[...peers.values()].filter(q=>q.room===room).map(q=>q.id).sort((a,b)=>a-b),
  peer:id=>{for(const q of peers.values())if(q.id===id)return q;return null}})
if(games){
  setInterval(()=>games.summary(),600000).unref()
  setInterval(()=>games.guard(()=>games.sweep(Date.now())),5000).unref()
}
// B870: robberies. With both purses on the server (B1496) it moves the cash itself; otherwise the
// victim's client hands it over under the transfer id and is asked again while the answer is missing; the robber is paid once.
const robs=robberyLedger()
setInterval(()=>{for(const {on,ask} of robs.due(Date.now())){
  const c=[...peers].find(([,q])=>q.id===on)?.[0]
  if(c)send(c,{rob:{ask}});else robs.drop(ask.id)
}},500).unref()
function sendTags(s,p,now,force=false){
  if(p.room!=='city')return
  const tx=Math.round(p.x/300),tz=Math.round(p.z/300)
  if(!force&&s.tx===tx&&s.tz===tz)return
  s.tx=tx;s.tz=tz
  send(s,{tags:paint.list(tx,tz,now)})
}
let serial=0
const wealth=wealthBoard() // B902
const memorial=memorialBook() // B882
const peers=new Map(), rooms=new Map()
serverPerf({conns:()=>peers.size,log}) // B1578: memory, event loop delay and connections in the log
function all(obj){broadcast(peers.keys(),obj)}
// B1375: a room's state and events go only to those inside it, and its state also to anyone standing
// at its door (s.near), so the room opens with the current state; nobody else hears of it.
function inRoom(key,obj,door=true){broadcast([...peers].filter(([s,q])=>q.room===key||door&&s.near===key).map(([s])=>s),obj)}
function room(key){
  if(!rooms.has(key))rooms.set(key,{rev:0,values:{}})
  return rooms.get(key)
}
// B989: the field handlers by domain (server/msg). One packet's fields run in this fixed order,
// whatever order they arrive in; a handler returning true ends the packet, and '|' ends it for a visit.
const w={playtime,peers,send,all,inRoom,some:broadcast,room,sendTags,venues,plugins,contest,awayAfter,testClock,loot,leaps,paint,wealth,memorial,board,sea,gang,insured,scores,elect,electNow,
  setShift:v=>{shift=v},showElection,builds,wall,showWall,robs,texts,gifts,flats,ids,paces,bugs,money,keeper,progress,gear,thieves,ladies,fires,sleigh,parcels,gliders,runs,gym,klotsid,singing,studio,reps,fame,news,alarm,bourse,work,garage,farm:plots,story:tales,trade,homes,firms,rents,projects,projectRev:0,pieces,autod:ownCars,tax,costs,locks,pals,vilks,shots,health,wanted,arrests,fines:fineKeeper({money}),rides,casino,laps,games,climate:skies,folk:crowd(),tookassa,crews,crewJobs:crewJobs(),crewMade:new Map(),parties,missions,missionLog,quietPerks,testState:!!debug||testClock,
  bags:process.env.BAGS==='off'?null:bagKeeper({money,gear}),connOf:p=>conns.get(p)}
setInterval(()=>peopleTick(w,Date.now()),1000).unref() // B1922
w.kilekott=benchTale
w.salon=salonDesk() // B2343: the test drives
setInterval(()=>{try{salonTick(w,Date.now())}catch(e){quiet.hit('error','salon',fault(e),'salon')}},500).unref()
w.records=records;w.around=p=>wanted?.around(p)||{}
if(wanted){
  wanted.heard=(p,k,now)=>{fame.crime(p,k,now);records.crime(p,k,looks(p,w.around(p)),now)} // B2118: a crime somebody saw or reported; B2124
  wanted.file=(p,k,l,now)=>records.begins(p,k,l,now)
}
if(arrests)arrests.caught=(p,gave,now)=>records.caught(p,gave,wanted.deeds(p),now)
setInterval(()=>{try{recordTick(w,Date.now())}catch(e){quiet.hit('error','record',fault(e),'record')}},1000).unref()
w.ties=ties;if(arrests)arrests.fame=fame;w.fines.fame=fame;w.turg?.known((p,now)=>fame.near(p,now)) // B2119
setInterval(()=>{try{tiesTick(w,Date.now())}catch(e){quiet.hit('error','ties',fault(e),'ties')}},1000).unref()
setInterval(()=>{try{fameTick(w,Date.now())}catch(e){quiet.hit('error','fame',fault(e),'fame')}},1000).unref()
w.homeUse=homeUse(w) // B2077
w.homeGames={billiard:billiards(w,{book:billiardBook(process.env.GRAFFITI_DB),fault:e=>quiet.hit('error','billiards',fault(e),'billiards')}), // B2184
  homepoker:homePoker(w,{book:pokerBook(process.env.GRAFFITI_DB),guest:guestIn,fault:e=>quiet.hit('error','home-poker',fault(e),'home-poker')})}
setInterval(()=>{const now=Date.now();for(const k in w.homeGames)w.homeGames[k].tick(now)},100).unref()
w.explorer=explorer // B2102
const steps=follower({ways:archiveWays,map:streetBook,known:explorer.has,found:(p,id,now)=>explorerFound(w,p,id,now)})
setInterval(()=>{const now=Date.now();for(const p of peers.values())steps.look(p,now).catch(e=>quiet.hit('error','explorer',fault(e),'explorer'))},1000).unref()
w.line=drivenLine // B2238
// B2008: the codes that tie another device to a player. LINK_LIFE shortens them on a test server only.
w.links=linkDesk({life:testClock&&+process.env.LINK_LIFE||undefined})
w.linkFault=e=>quiet.hit('error','link',fault(e),'link')
setInterval(()=>w.links.sweep(Date.now()),60000).unref()
w.lumi=snowPaths // B2099
w.night=nightStreets // B2280
w.haul=hauls // B2113
w.kohver=suitcases // B2117
w.turg=smugglers // B2324
w.goods=market // B2255
w.plough=ploughed;w.refresh=(k,uid,now)=>firmRefresh(w,k,uid,now) // B2106
w.waste=rubbish // B2107
w.wasteStory=firms&&wasteStory(money,firms,{holds:uid=>{const m=w.crews?.mine(uid);return !!m&&Object.values(w.crews.book().hold).includes(m.crew)}}) // B2109, B2110
w.standup=standupKeeper() // B1908
setInterval(()=>standupTick(w,Date.now()),5000).unref()
w.rap=rapKeeper() // B1654
setInterval(()=>rapTick(w,Date.now()),500).unref()
w.turniir=tourney() // B2034
setInterval(()=>turniirTick(w,Date.now()),50).unref()
w.lifts=liftDesk((id,p)=>id!=='kasiino-vip'||!!casino.may(p)) // B1968, B2234
setInterval(()=>liftTick(w,Date.now()),200).unref()
w.fishery=fishery({book:catches,here:now=>nowAt(now,skies.view(now)),open:!!debug||testClock}) // B1943
setInterval(()=>w.fishery.tick(Date.now()),60000).unref()
w.nature=natureDesk({store:sightings,here:now=>nowAt(now,skies.view(now)),money:w.money,open:!!debug||testClock}) // B2100
setInterval(()=>w.nature.tick(Date.now()),60000).unref()
w.crosses=hill // B2378
w.cows=cowDesk({farm:plots,open:!!debug||testClock});w.sightings=sightings // B2206
setInterval(()=>{try{cowTick(w,Date.now())}catch(e){quiet.hit('error','cows',fault(e),'cows')}},250).unref()
w.kivivise=stones;w.stamps=stamps;w.fame??=fame;w.lambad=lambad(w,spit) // B2417
setInterval(()=>{if(stones.busy)stones.tick(Date.now())},100).unref()
setInterval(()=>{try{w.lambad.tick(Date.now())}catch(e){quiet.hit('error','lambad',fault(e),'lambad')}},200).unref()
w.ice=iceOf(w,now=>skies.view(now)) // B2379
setInterval(()=>{try{w.ice.tick(Date.now())}catch(e){quiet.hit('error','ice',fault(e),'ice')}},250).unref()
// B2223: the game of number plates; its yards are worked out at the first tip.
let yards=null
w.plates=plateDesk({store:plateBook(process.env.GRAFFITI_DB),money:w.money,hunters,yards:(...q)=>(yards??=yardsFrom(yardsOf(carParks,streetSearch().streets)))(...q),rideHome:id=>rideAt(room('city').values,peers,id),line:drivenLine,open:!!debug||testClock})
setInterval(()=>w.plates.tick(Date.now()),30000).unref()
const taleStore=taleBook(process.env.GRAFFITI_DB);w.tales=taleDesk({book:taleStore,money}) // B2249
w.deals=dealStore(money) // B2317
setInterval(()=>{try{dealsTick(w,Date.now())}catch(e){quiet.hit('error','deals',fault(e),'deals')}},30000).unref()
taleStore.prune(Date.now());setInterval(()=>taleStore.prune(Date.now()),36e5).unref()
w.zoo=zooDesk({store:zooBook(process.env.GRAFFITI_DB),here:now=>nowAt(now,skies.view(now)),money:w.money,open:!!debug||testClock}) // B2104
w.favours=favourDesk({folk:w.folk,climate:now=>skies.view(now),free:!!debug||testClock}) // B1795
setInterval(()=>w.favours.tick(Date.now()),60000).unref()
// B1917: a dead player's bag lies in the city for a few minutes (server/bags.mjs). BAGS=off: nobody leaves one. Cash that a
// stopped server still held for its owners goes back at start and every five minutes, whatever BAGS says.
setInterval(()=>bagsTick(w,Date.now()),1000).unref()
function bagsBack(){try{for(const b of bagRecover(money,Date.now()))tellPurse(w,b.who,b.state)}catch(e){quiet.hit('error','bag-recover',fault(e),'bag-recover')}}
setTimeout(bagsBack,0);setInterval(bagsBack,300000).unref()
// B2227: the list of the rich, worked out a few players at a time.
const lies=(id,type)=>{const v=room('city').values[(kindOf(type)==='car'?'ride:':'craft:')+id];return !!v&&(v.wear>=3||!!v.sank)}
const rich=w.rich=richStore(process.env.GRAFFITI_DB,{everybody:money.everybody,
  worth:netWorth({money,bourse,homes,pieces,rents,cars:ownCars,hauls,firms,projects,deals:w.deals,goods:market},{wrecked:lies}),
  facts:doings({money,cars:ownCars,hauls,catches,streets:explorer,missions:missionLog,fame}),
  known:known({ids,players:kept,scores},who=>{for(const q of peers.values())if(q.uid===who&&!q.stale&&q.name)return q}),
  first:(who,name,sum)=>{if(sum>=newsRules.rich)news('rich',{key:who,by:name})},
  fault:e=>quiet.hit('error','rich',fault(e),'rich')},{vip:uid=>casino.isVip(uid),played:uid=>playtime.of(uid,Date.now())}) // B2234
stores.push(rich)
setTimeout(()=>setInterval(()=>{try{rich.step(Date.now())}catch(e){quiet.hit('error','rich',fault(e),'rich')}},250).unref(),3000).unref()
const fields={...recordField,...iceField(!!debug||testClock),...hiiuField(!!debug||testClock),...salon,...presence,...tiesField,...talesField,...dealsField,...world,...contests,...hits,...social,...pace,...bug,...purse,...thief,...mobField,...insureField,...scoresField,...explorerField,...daam,...kevadtuli,...lumi,...tanav,...prygi,...jlugu,...haul,...kohver,...turg,...goodsField,...santa,...standupField,...rapField,...turniirField,...houseLiftField,...courier,...glider,...cityrun,...gymField,...blocksField,...singField,...tv,...taara,maine:maine.maine,...invest,...autod,...tyres,...laks,...yacht,...piecesField,...deskField,...jasper,...kilekott,...estateField,...businessField,...pind,...rentField,...projectField,...doorField,...homeUseField,...billiardField,...pokerField,...showingField,...haggleField,...sniper,...farmField,...voicechat,...cars,...late,...people,...favours,...fishing,...nature,...crosses,plates:plateField,...cows,...wrecksField,...richField,...zoo,...storyField,...friendsField,...vilksField,...progressField,...gearField,...healthField,...wantedField,...arrestField,...fineField,...tookassaField,...playtimeField,...costsField,...crewField,...missionField,...ridesField,...casinoField,...gamesField,...climateField,...bagField}
// B1629: arrest before gear, money and crime, so a page's arrest is checked against the record, purse and chase from
// before its own changes in the same packet.
const fieldOrder=['ping','who','toggleChill','pos','air','arrest','fine','gear','pickup','bag','money','tookassa','kulud','aeg','crew','party','mission','perk','jlugu','crime','wealth','fallen','candle','ice','math','gather','seaboss','mob','insure','scores','explorer','election','friends','vilks','build','like','pop','rob','thief','daam','kevadtuli','lumi','tanav','prygi','vedu','kohver','turg','kaup','santa','standup','rap','turniir','houseLift','courier','glider','cityrun','gym','blocks','sing','tv','taara','maine','suhted','toimik','invest','salong','autod','tyres','laks','yacht','pieces','desk','jasper','kilekott','estate','firm','yard','cafe','baar','remont','sahk','pind','jaatmed','veod','rent','project','door','homeuse','billiard','homepoker','showing','haggle','sniper','farm','voice','cars','late','people','favour','fish','nature','rist','hiiu','cow','plates','wreck','rikkad','zoo','tales','deals','story','progress','bug','rides','casino','games','climate','|',
  'spray','contact','strike','change','phone','dm','gift','giftOpen','chat','apartment','event','ward','shots','health','pace']
// B1365: a test server can make a handler throw, to check the error path and its log line.
if(testClock){fields.fail=()=>{throw Error('forced by test')};fieldOrder.unshift('fail')}
sockets.on('connection',(s,req)=>{
  // B1621: a tab whose protocol is older than this server's is told so before it can send anything, and reloads
  // itself (public/protocol.js admits, updates.js). Tabs from before B1621 send no number and are still let in.
  const proto=asked(req.url)
  if(!admits(proto)){quiet.hit('info','ws-outdated',{proto:String(proto).slice(0,12),ip:ipTag(req)},'ws outdated');send(s,{bye:'update',proto:PROTOCOL});return s.close(4426,'update')}
  // B1370: over the address's cap the socket opens only to say why, so the browser can show it and wait.
  const {ip,why:over}=perIp.admit(req)
  if(over){quiet.hit('warn','ws-rejected',{why:over,ip:ipTag(req)},'ws '+over);return s.close(1008,over)}
  if(isLink(req.url))return linkSocket(s,ip,w,()=>perIp.release(ip)) // B2008: the window for linking devices, no player
  const id=++serial,opened=Date.now()
  const p={id,room:'city',x:0,y:0,z:0,a:0,look:0,name:''}
  // B1081: when the player last did something themselves; kept off the wire.
  Object.defineProperty(p,'active',{value:opened,writable:true})
  Object.defineProperties(p,{press:{value:0,writable:true},since:{value:opened}}) // B2346: the same for the time played, and when they came
  Object.defineProperty(p,'spot',{value:null,writable:true}) // B1620: the last plain spot on foot (server/players.mjs)
  peers.set(s,p)
  send(s,{id,proto:PROTOCOL,slot:peers.size-1,epoch:cityEpoch,time:Date.now(),rooms:{city:room('city')},...debug&&{debug:true}})
  send(s,{pickup:{state:loot.snapshot(Date.now())}})
  send(s,{memorial:memorial.view(Date.now())})
  const snapKey=randomBytes(18).toString('base64url');snapKeys.set(snapKey,p)
  send(s,{snapKey,photos:wall.view(Date.now())})
  send(s,{math:contest.view(Date.now())})
  send(s,{events:board.view(Date.now())})
  send(s,{builds:builds.view()})
  send(s,{seaboss:{view:sea.view(),next:sea.next()}})
  send(s,{mob:{view:gang.view(),next:gang.next()}}) // B880
  {const give=w.plates.over(Date.now());if(give.length)send(s,{plates:{give}})} // B2223
  send(s,{thief:thieves.view()})
  send(s,{daam:ladies.view(Date.now())})
  send(s,{kevadtuli:fires.view(Date.now())}) // B883
  send(s,{santa:sleigh.view(Date.now())}) // B1937
  send(s,{standup:w.standup.view(Date.now())}) // B1908
  send(s,{rap:w.rap.view(Date.now())}) // B1654
  send(s,{houseLift:w.lifts.view()}) // B1968
  send(s,{climate:{state:skies.view(Date.now())}}) // B1727
  for(const m of projectView(w,Date.now()))send(s,m) // B2090
  {const view=w.cows.view(Date.now());if(view.length)send(s,{cow:{view}})} // B2206
  send(s,{ice:w.ice.view()}) // B2379
  // B989: this connection's own pace limits and state; the field handlers in server/msg read and change it.
  const c={thrown:[],chatAllow:chatLimiter(),attacked:0,trail:p,nextPop:0,nextAir:0,hasRadio:false,nextDrop:0,
    nextVote:0,nextLike:0,nextMath:0,nextPlan:0,nextBuild:0,credits:100,updated:Date.now(),nextWealth:0,nextFallen:0,nextCandle:0,nextContact:0,nextSpray:0,nextRob:0,lastStrike:0,meter:0,nextText:0,nextGift:0,owner:'',faults:0,made:creates.conn(req)}
  conns.set(p,c)
  s.on('error',e=>{
    c.error=e?.code
    // B1429: ws has already queued the 1009 close and armed its timeout.
    // Destroying the socket now can discard the frame before it is sent.
    if(c.error==='WS_ERR_UNSUPPORTED_MESSAGE_LENGTH'&&s.readyState===s.CLOSING)return
    s.terminate()
  })
  s.alive=true
  s.on('pong',()=>{s.alive=true})
  s.on('message',(raw,binary)=>{
    const now=Date.now()
    if(binary&&voiceFrame(raw,{s,p,now,c,w}))return // B2205: a voice through the server; what is over its rate counts below
    c.credits=Math.min(100,c.credits+(now-c.updated)*.05)-1
    c.updated=now
    if(c.credits<0){c.why='rate-limit';return s.close(1008)}
    if(binary)return
    let m
    try{m=JSON.parse(raw)}catch{}
    if(!m || typeof m!=='object')return quiet.hit('warn','bad-packet',{conn:id,bytes:raw.length},'bad '+id)
    // B878: an attack ends the attacker's own protection.
    if(p.room==='city'&&attacks(m)){c.attacked=p.active=now;p.safe=p.away=undefined}
    const k={s,p,id,now,raw,c,w}
    for(const f of fieldOrder){
      if(f==='|'){if(p.venue)return;continue} // Visits share movement only.
      // B1363: a throw ends this packet only; one that keeps throwing loses its connection.
      try{if(m[f]!==undefined&&!w.salon.shut(p,f)&&fields[f](m,k))return}
      catch(e){
        const o=fault(e)
        quiet.hit('error','handler-error',{conn:id,field:f,name:p.name||undefined,...o},'threw '+f+' '+o.at)
        if(++c.faults>=3){c.why='faults';s.close(1011)}
        return
      }
    }
  })
  s.on('close',(code,reason)=>{
    peers.delete(s);w.cows.gone(p);stones.gone(p);lumiGone(w,p);nightStreets.gone(p.id);talesGone(w,p);haulGone(w,p);ploughed?.gone(p.id);keepPlayer(()=>deviceGone(w,p,Date.now()));park(w,p);parkShip(w,p);parkSub(w,p);keepWork(()=>tookassaGone(w,p,Date.now()));keepCosts(()=>costsGone(w,p,Date.now()));keepCrew(()=>crewGone(w,p,Date.now()));keepMission(()=>missionGone(w,p,Date.now()));leaveHome(w,p);fires.gone(p.id);sleigh.gone(p.id);gliders.leave(p);runs.leave(p);gym.leave(p,Date.now());klotsid.leave(p,Date.now());singing.leave(p);keepPlayer(()=>keeper.leave(p,Date.now()));health?.guard(()=>health.leave(p,Date.now()));wanted?.guard(()=>wanted.leave(p,Date.now()));if(gear&&p.stale!==2)keepGear(()=>gear.leave(p,Date.now()));leaveDiamond(w,p);perIp.release(ip);contest.forget(id);snapKeys.delete(snapKey);if(!peers.size){rooms.clear();rides?.clear()}
    // B1365: an abnormal close is logged with its code; a limit's flood of closes as one line a minute.
    quiet.end('bad '+id)
    const why=c.why||(c.error==='WS_ERR_UNSUPPORTED_MESSAGE_LENGTH'?'size-limit':c.error)
    const o={conn:id,code:why==='size-limit'?1009:code,reason:String(reason).slice(0,60)||undefined,why,secs:Math.round((Date.now()-opened)/1000)}
    if(why==='rate-limit'||why==='size-limit')quiet.hit('warn',why,o)
    else if(why||![1000,1001,1005,1006,1012].includes(code))log('warn','ws-closed',o)
  })
})
setInterval(()=>{
  for(const s of peers.keys()){
    if(!s.alive)s.terminate()
    else{s.alive=false;s.ping()}
  }
},30000).unref()
setInterval(()=>{
  const time=Date.now()
  for(const p of peers.values())if(p.changing&&time>=p.changing){
    p.chill=!p.chill;p.changing=0
    if(p.uid)keepPlayer(()=>keeper.setChill(p.uid,p.chill,time)) // B1794
  }
  // A frozen tab sends little or nothing, so being away does not wait for its next message.
  for(const p of peers.values())if(p.room==='city'&&isAway(p.active,time,awayAfter)){p.away=true;p.safe=time+away.shield}
  health?.guard(()=>health.due(time)) // B1627: punches and blasts whose victim did not answer in time
  if(peers.size){const players=[...peers.values()];all({players,time});broadcasted(players)} // B1634: p.was went out
},66).unref()
// B1620: the kept spots and looks of everyone online whose spot or look changed, in one transaction every 30 s.
// A failed write is logged and tried again next round; it never takes a connection or the server down.
function keepPlayer(fn){try{fn()}catch(e){quiet.hit('error','players-save',fault(e),'players-save')}}
function keepGear(fn){try{fn()}catch(e){quiet.hit('error','gear-save',fault(e),'gear-save')}} // B1623: the same for gear
setInterval(()=>{keepPlayer(()=>keeper.save(peers.values(),Date.now()));if(gear)keepGear(()=>gear.save(Date.now()))},30000).unref()
// B1374: a deploy starts the new task first, then stops this one with SIGTERM (Swarm kills it 10 s later).
// Take no one new, tell everyone it is an update, close with 1012 so browsers come back with a random
// delay, close the databases and exit 0 within 3 s.
let closing=false
function shutdown(signal){
  if(closing)return
  closing=true
  log('notice','stop',{signal,players:peers.size})
  keepPlayer(()=>keeper.save(peers.values(),Date.now())) // B1620: everyone's spot before the sockets go
  keepMission(()=>parties.saveAll(Date.now())) // B2011: the parties and the step their mission is at
  bagsClose(w,Date.now()) // B1917: what lies in bags back to its owners, before the gear is saved
  if(gear){keepGear(()=>gear.save(Date.now()));gear.summary()} // B1623: and their gear
  if(shots){shots.summary();leaps.summary()} // B1626: the shot and jump counters
  health?.summary() // B1627: the health counters
  wanted?.summary() // B1628: the wanted counters
  arrests?.summary() // B1629: the arrest counters
  rides?.summary() // B1630: the ride counters
  casino.guard(()=>casino.close(Date.now())) // B2070: what lies on the casino's tables back to its owners, before the sockets go
  laps?.summary() // B1631: the lap counters
  games?.summary() // B1633: the minigames' counters
  server.close();server.closeIdleConnections()
  for(const s of peers.keys()){send(s,{bye:'update'});s.close(1012,'update')}
  const until=Date.now()+3000
  const t=setInterval(()=>{
    if(peers.size&&Date.now()<until)return
    clearInterval(t)
    for(const s of peers.keys())s.terminate() // no closing handshake back in time
    for(const db of stores)try{db.close()}catch{}
    try{closeCaches()}catch{}
    process.exit(0)
  },25)
}
process.on('SIGTERM',()=>shutdown('SIGTERM'))
process.on('SIGINT',()=>shutdown('SIGINT'))
server.listen(Number(process.env.PORT||8080),process.env.HOST||'0.0.0.0',()=>{
  // The plain line stays first and alone on stdout: test and check scripts read the port from it.
  console.log('Suur Tõuksivargus • http://localhost:'+server.address().port)
  log('notice','start',{url:'http://localhost:'+server.address().port,revision:process.env.REVISION||'local',node:process.version,plugins:plugins.length})
  if(middlePack&&wantsMiddle(process.env))keepMiddle(middlePack,middleRoot) // B2154: in the background
})
