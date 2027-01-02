import {readPlayerRow} from './player-rows.js'
import {believes} from './away-rules.js'
import {retryDelay,restarting} from './reconnect-rules.js'
import {PROTOCOL,verdict,PATIENCE} from './protocol.js'
import {clockSync} from './clock-sync.js'
import {deviceName} from './link-rules.js'
import {talk} from './voicechat-rules.js'
import {canHear} from './voice-sound.js'

export function connect(player,event,onContact,notice){
  let socket,next=0,offset=0
  const queue=new Map(),synced=clockSync(),out={at:0},inbox={at:0},door={id:'',until:0}
  // B916: test hook. net.lag={ms,jitter} delays every message both ways, in order like TCP.
  const later=(q,fn)=>{
    if(!net.lag)return fn()
    q.at=Math.max(q.at,Date.now()+net.lag.ms+(Math.random()*2-1)*(net.lag.jitter||0))
    setTimeout(fn,q.at-Date.now())
  }
  const net={id:0,heard:null,tags:[],players:[],rooms:{},online:false,
    // B1723: the shared clock the town's traffic, lights and timers run on. It took the offset of every message that
    // carried the server's time (each 66 ms beat), so it stepped back and forth by each one's delay on the way and in
    // this tab's queue and every traffic car jerked with it; now it is the eased offset of the fastest pings
    // (clock-sync.js), the welcome's until the first pong.
    now:()=>net.clock(),
    // B916: server time from the fastest recent ping, steadier than now() for snapshot stamps. B1634: eased toward
    // a new fastest ping, never stepping (clock-sync.js).
    clock:()=>{const t=Date.now();return t+(synced.offset(t)??offset)},
    synced,
    get state(){return net.rooms[player.room]?.values||{}},
    send(data){if(hold)return;net.heard?.(data);const text=JSON.stringify(data);later(out,()=>{if(socket.readyState===1&&!hold)socket.send(text)})},
    // B2205: a voice for the server to pass on (voicechat.js), a Uint8Array. Left out while the line is behind: the game's own go first.
    sendVoice(bytes){if(hold||socket.readyState!==1||socket.bufferedAmount>talk.backed)return false;later(out,()=>{if(socket.readyState===1&&!hold)socket.send(bytes)});return true},
    // B1375: a room's state only reaches those inside or at its door; a door prompt calls watch(id) so the room opens current.
    // B1052: the 60 ms timer stamps with the frame that moved the player (main.js sets net.stamp), not the moment it
    // fires, so the others' interpolation sees the true speed whatever this tab's frame rate. A direct call (a warp,
    // a seat) stamps now, so it is never older than what the timer sent before.
    update(t){net.send({pos:{...player,t:t??net.clock(),near:door.until>Date.now()?door.id:undefined}})},
    watch(id){door.id=id;door.until=Date.now()+1500},
    // B871: the menu's Lahku: close for good (no reconnect); the server drops the character from the world and keeps its spot.
    leave(){hold='left';net.left=true;try{if(socket.readyState<2)socket.close(1000,'leave')}catch{}},
    change(change,ok,fail){
      const seq=++next
      if(!net.online)return fail?.()
      queue.set(seq,{ok,fail})
      net.send({rev:net.rooms[player.room]?.rev||0,change,seq})
    },
    emit(data){net.send({event:data})},
    // A phone message goes to one player only; phone.js sets onDirect.
    direct(to,text){net.send({dm:{to,text}})}
  }
  // B1370/B1374: failed tries back off with a random wait (reconnect-rules.js) so a restart isn't one
  // stampede; a per-address refusal says so in Estonian and waits a minute or so.
  // B1621: nothing is sent while hold is set: 'hello' until the server's first message says its protocol fits, 'wait'
  // (the server is older: a deploy is swapping, come back in a moment) or 'reload' (this tab's code is older:
  // updates.js reloads it). behind counts the waits in a row.
  let fails=0,bye=null,hold=null,behind=0
  const refused={'ip-open':'Sinu võrgust on liiga palju mängijaid korraga · proovin hiljem uuesti',
    'ip-rate':'Liiga palju ühendusi lühikese ajaga · proovin minuti pärast uuesti'}
  function open(){
    hold='hello'
    socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/?proto='+PROTOCOL)
    socket.binaryType='arraybuffer'
    socket.onclose=({code,reason})=>{
      net.online=false;net.players=[];net.air?.({reset:true})
      for(const q of queue.values())q.fail?.()
      queue.clear()
      if(hold==='hello')hold=null // closed before the server said anything: the usual retry
      if(hold==='reload')return // updates.js takes over; no new socket for old code
      if(hold==='left')return // B871: the player left the game (leave.js)
      if(hold==='wait'){
        bye=null;behind++
        if(behind>=PATIENCE)return outdated(0) // still older after 1–2 minutes: a rollback, so take the server's own page
        hold=null;return setTimeout(open,retryDelay(behind))
      }
      const over=code===1008&&refused[reason]
      if(over)notice(over)
      // B1374: a deploy closes with 1012 after a bye; the player, ride and room stay in this tab and are sent again on reconnect.
      else if(!fails&&restarting(code,bye)){net.restarted=true;notice('Uuendus, ühendan uuesti…')}
      bye=null
      const wait=over?(reason==='ip-rate'?60000:30000)*(1+Math.random()*.3):retryDelay(fails)
      fails++;setTimeout(open,wait)
    }
    socket.onmessage=({data})=>later(inbox,()=>receive(data))
  }
  function receive(data){
    if(typeof data!=='string'){if(!hold)net.onVoiceData?.(new Uint8Array(data));return} // B2205
    const m=JSON.parse(data)
    // B1621: the server's protocol comes with its first message and with a refusal (public/protocol.js).
    if(hold&&hold!=='hello')return
    if(m.id||m.bye&&m.proto!=null){
      const v=verdict(m.proto)
      if(v==='reload')return outdated(m.proto)
      if(v==='wait'){
        if(!behind)notice('Uuendus, ühendan uuesti…')
        hold='wait';return socket.close(4000,'wait')
      }
      hold=null;behind=0
    }
    if(m.bye)bye=m.bye // B1374: the server is about to close for an update
    if(m.time&&m.id)offset=m.time-Date.now() // B1723: the welcome's guess, until the first pong (a beat's would make the clock jerk)
    if(m.pong){
      const now=Date.now(),rtt=now-m.pong
      synced.pong(rtt,m.time+rtt/2-now,now)
    }
    if(m.id){if(!net.id&&m.slot&&net.spread!==false){
      const offset=(m.slot%4)*1.45
      player.x+=offset;player.z-=offset
    }
    net.id=m.id;net.epoch=m.epoch;net.online=true;net.hurts=false;net.wantedOn=false;net.arrestOn=false;net.games=new Set();net.debug=m.debug===true;fails=0;net.rooms=m.rooms;sayWho();net.onPhoneConnect?.();net.update()
    if(net.restarted){net.restarted=false;dispatchEvent(new Event('touks-back'))}} // updates.js asks for the new version now
    if(m.who?.id){ // B1368: the server's identity for this browser, the same under every name
      if(m.who.token)try{localStorage.setItem('playerToken',m.who.token)}catch{} // blocked storage: a new identity each visit
      net.uid=m.who.id;net.moved=m.moved===true // B2008: another device of this player played last
      if(!m.idle)net.onResume?.(m.resume||null) // B1620: where this identity last stood and how it looked (main.js, resume.js kept)
      net.onWho?.() // B1496: the purse says hello for this identity (purse.js)
    }
    // B2008: another device of this player plays now (taken), did meanwhile (reload), was linked or this one removed (link-live.js).
    if(m.taken||m.reload||m.unlinked||m.linked)import('./link-live.js').then(l=>l.device(m,net))
    if(m.money)net.onMoney?.(m.money)
    if(m.progress)net.onProgress?.(m.progress) // B1622: this identity's progress (progress.js)
    if(m.gear)net.onGear?.(m.gear) // B1623: this identity's gear and purchase answers (gear.js)
    // B1627: the server keeps this player's health (HEALTH_SERVER=on): its word on a hit and on the health (wounds.js).
    if(m.health){if(m.health.on===true)net.hurts=true;net.onHealth?.(m.health)}
    if(m.hurt&&player.room==='city')net.onHurt?.(m.hurt)
    // B1628: the server keeps this player's wanted level (WANTED_SERVER=on): its word on the level (wanted.js).
    if(m.wanted){if(m.wanted.on===true)net.wantedOn=true;net.onWanted?.(m.wanted)}
    // B1629: the server makes this player's arrest (ARREST_SERVER=on), and its answer to one (arrest.js).
    if(m.arrest){if(m.arrest.on===true)net.arrestOn=true;net.onArrest?.(m.arrest)}
    // B1740: the players' gangs (crew.js): everyone's names and districts, this player's own.
    if(m.crews||m.crew){if(net.onCrew){if(m.crews)net.onCrews(m.crews);if(m.crew)net.onCrew(m.crew)}else (net.crewEarly??=[]).push(m)}
    // B2011: the party, its mission and the lasting perks (party.js, mission.js, perks.js).
    if(m.party){if(net.onParty)net.onParty(m.party);else (net.partyEarly??=[]).push(m.party)}
    if(m.mission){if(net.onMission)net.onMission(m.mission);else (net.missionEarly??=[]).push(m.mission)}
    if(m.perk){if(net.onPerk)net.onPerk(m.perk);else (net.perkEarly??=[]).push(m.perk)}
    if(m.vilks)net.onVilks?.(m.vilks) // B1798: the short-video app (vilks.js)
    if(m.tookassa)net.onTookassa?.(m.tookassa) // B1698: the job and the health insurance (tookassa.js)
    if(m.fine)net.onFine?.(m.fine) // B1695: what a speeding fine took (fines.js)
    if(m.salong)net.onSalon?.(m.salong) // B2343: the test drive (salon-drive.js)
    if(m.casino)net.onCasino?.(m.casino) // B2070: chips and tables of the casino (plugins/kasiino/till.js)
    // B1633: the minigames whose prizes the server pays (server/minigames.mjs): their pages do not pay those prizes themselves.
    if(m.games){if(Array.isArray(m.games.on))net.games=new Set(m.games.on);net.onGames?.(m.games)}
    if(m.players){
      net.players=m.players.map(readPlayerRow)
      const me=net.players.find(q=>q.id===net.id)
      player.chill=!!me?.chill
      player.away=believes(me?.away,player.input,net.clock())
      player.changing=me?.changing||0
    }
    if(player.room==='city'){
      if(m.pop)event({pop:m.pop},null)
      if(m.tumble&&!player.chill&&!player.away&&!player.ride&&!player.seat)player.fall=net.now()
    }
    if(m.air)net.air?.(m.air)
    // B906: pickups that arrive before pickups.js listens wait in net.early.
    if(m.pickup)net.onPickup?net.onPickup(m.pickup):(net.early??=[]).push(m.pickup)
    if(m.rikkad)net.onRich?.(m.rikkad) // B2227: the list of the rich
    if(m.snapKey)net.snapKey=m.snapKey // B923: names this player's photo uploads
    if(m.photos){net.photos=m.photos;net.onPhotos?.(m.photos)}
    if(m.math){net.math=m.math;net.onMath?.(m.math)} // B924
    if(m.events){net.events=m.events;net.onEvents?.(m.events)} // B897
    if(m.seaboss)net.onSeaboss?net.onSeaboss(m.seaboss):(net.seaEarly??=[]).push(m.seaboss) // B890
    if(m.mob)net.onMob?net.onMob(m.mob):(net.mobEarly??=[]).push(m.mob) // B880: the masked gang
    if(m.insure)net.onInsure?.(m.insure) // B886: insured shops
    if(m.explorer)net.onExplorer?.(m.explorer) // B2102
    if(m.scores)net.onScores?.(m.scores) // B966: the minigames' leaderboards
    if(m.praam)net.onPraam?.(m.praam) // B2421: a ferry's horn (ferry-life.js)
    if(m.rist)net.onCross?.(m.rist) // B2378: the crosses on Ristimägi (hiiu-work.js)
    if(m.thief){net.thief=m.thief;net.onThief?.(m.thief)} // B1521: the shared shoplifter
    if(m.kevadtuli){net.kevadtuli=m.kevadtuli;net.onKevadtuli?.(m.kevadtuli)} // B883: the spring bonfire on Stroomi rand
    if(m.lumi)net.onLumi?.(m.lumi) // B2099: the snow of the shoveller's paths (lumi.js)
    if(m.tanav)net.onNight?.(m.tanav) // B2280: the streets of the plough's night round (night-plough.js)
    if(m.prygi)net.onPrygi?.(m.prygi) // B2107: the rounds of the bin lorry (waste.js)
    if(m.standup){if(m.standup.guests)net.standup=m.standup;net.onStandup?.(m.standup)} // B1908: the players' own standups in the morning ring
    if(m.rap){if(m.rap.votes)net.rap=m.rap;net.onRap?.(m.rap)} // B1654: the rap battle's votes and who is on its stage
    if(m.turniir)net.onTurniir?.(m.turniir) // B2034: the bout on the tournament ground (turniir.js)
    if(m.houseLift){Object.assign(net.houseLift??={},m.houseLift);net.onHouseLift?.(m.houseLift)} // B1968: the shared lifts
    if(m.santa){if('lag' in m.santa)net.santa=m.santa;net.onSanta?.(m.santa)} // B1937: Santa's sleigh
    if(m.cityrun)net.onCityRun?.(m.cityrun) // B1942: the city run's starts, ghost and results (run.js)
    if(m.blocks)net.onBlocks?.(m.blocks) // B1941: the match of Klotsisõda (plugins/blocks)
    if(m.sing)net.onSing?.(m.sing) // B1928: the sing-along hall (plugins/rahvamaja)
    if(m.gym)net.onGym?.(m.gym) // B1940: the gym's judge and its boards (plugins/gym)
    if(m.courier)net.onCourier?.(m.courier) // B1945: the courier job as the server keeps it (jobs.js)
    if(m.glider)net.onGlider?.(m.glider) // B1944: the points flight as the server judges it (glider-course.js)
    if(m.daam){net.daam=m.daam;net.onDaam?.(m.daam)} // B1598: Valge daam in Haapsalu
    if(m.climate){net.climate=m.climate;net.onClimate?.(m.climate)} // B1727: the weather stations' shared season and weather
    if(m.ice){if(m.ice.sheet&&'on' in m.ice)net.ice=m.ice;net.onIce?.(m.ice)} // B2379: the sea ice (ice.js)
    if(m.kilekott)net.onKilekott?.(m.kilekott) // B913
    if(m.jasper)net.onJasper?.(m.jasper) // B1571: Jasper's list and sales
    if(m.firm)net.onFirm?.(m.firm) // B2086: a business of one's own
    if(m.rent)net.onRent?.(m.rent) // B2089: homes let out
    if(m.project){if(m.project.sites)net.project=m.project;net.onProject?.(m.project)} // B2090: the shared big projects
    if(m.cafe)net.onCafe?.(m.cafe) // B2088: the café: one's own or the one one has walked into
    if(m.vedu)net.onHaul?.(m.vedu) // B2113: the long-haul driver (haul.js)
    if(m.kaup)net.onKaup?.(m.kaup) // B2255: the market of goods (goods.js)
    if(m.turg)net.onTurg?.(m.turg) // B2324: the smugglers' markets (turg.js)
    if(m.kohver)net.onKohver?.(m.kohver) // B2117: the trading challenge (kohver.js)
    if(m.sahk)net.onPlough?.(m.sahk) // B2106: the clearing firm
    if(m.pind)net.onGround?.(m.pind) // B2106: what lies on its places (plough.js)
    if(m.jaatmed)net.onWasteFirm?.(m.jaatmed) // B2108: a waste firm of one's own (waste-firm.js)
    if(m.veod)net.onHaulFirm?.(m.veod) // B2115: a haulage firm of one's own (haul-firm.js)
    if(m.jlugu)net.onWasteStory?net.onWasteStory(m.jlugu):net.wasteStoryEarly=m.jlugu // B2109: the story of one's own waste firm (waste-story.js)
    if(m.jaat)net.onWasteFirms?.(m.jaat) // B2108: what everybody sees of all of them (waste-firm-street.js)
    if(m.baar)net.onBaar?.(m.baar) // B2213: the bar: one's own or the one one has walked into
    if(m.remont)net.onRemont?.(m.remont) // B2232: the car workshop: one's own or the one one has walked into
    if(m.yard)net.onYard?.(m.yard) // B2091: the submarine yard: one's own, and the launches everybody sees
    if(m.estate)net.onEstate?.(m.estate) // B1559: Maakler Mõnus's homes, owned on the server
    if(m.haggle)net.onHaggle?.(m.haggle) // B2072: the broker's answer to an offer (broker-talk.js)
    if(m.showing)net.onShowing?.(m.showing) // B2071: a home shown by the broker (showing.js)
    if(m.billiard)net.onBilliard?.(m.billiard) // B2184: billiards at home (billiards/play.js)
    if(m.homepoker)net.onHomePoker?.(m.homepoker) // home-poker/play.js
    if(m.homeuse)net.onHomeUse?.(m.homeuse) // B2077: what the people in this home do (plugins/home/use.js)
    if(m.door)net.onDoor?.(m.door) // B871: home locks, visits and break-ins (homelock.js, burglary.js)
    if(m.story){net.story=m.story;net.onStory?.(m.story)} // B1585: the story „Kuldne Tõuks“ (story.js)
    if(m.sniper)net.onSniper?.(m.sniper) // B1511: the pay for a balloon popped from Pikk Hermann
    if(m.farm)net.onFarm?.(m.farm) // B1561: Lapitalu's plot sets
    if(m.cars)net.onCars?.(m.cars) // B1921: the traffic near by as its leader's page runs it (shared-cars.js)
    if(m.late)net.onLate?.(m.late) // B2238: buses and trams held up by somebody on the road (transit-halt.js)
    if(m.fish)net.onFish?.(m.fish) // B1943: fishing (city-fishing.js)
    if(m.cow)net.onCow?.(m.cow) // B2206: cows pushed over (cow-tip.js)
    if(m.plates)net.onPlates?.(m.plates) // B2223: the game of number plates (plate-hunt.js)
    if(m.wreck)net.onWreck?.(m.wreck) // B2212 (sub-crew.js)
    if(m.nature)net.onNature?.(m.nature) // B2100: what one has seen of the birds (nature-book.js)
    if(m.deals)net.onDeals?.(m.deals) // B2317: the bank's deals (deals.js)
    if(m.tales)net.onTales?.(m.tales) // B2249: the long stories' pay (tales.js)
    if(m.zoo)net.onZoo?.(m.zoo) // B2104: one's ticket and what one has done in the zoo (zoo.js)
    if(m.favour)net.onFavour?.(m.favour) // B1795: a favour for a passer-by (favours.js)
    if(m.people)net.onPeople?.(m.people) // B1922: who is busy with whom among the people near by (shared-people.js)
    if(m.voice)net.onVoice?.(m.voice) // B1518: voice chat signalling (voicechat.js)
    if(m.tv)net.onTv?.(m.tv) // B1514: whether the interview with the TV crew airs
    if(m.suhted){net.ties=m.suhted;net.onTies?.(m.suhted)} // B2121: how one stands with the groups (ties.js)
    if(m.toimik){net.record=m.toimik;net.onRecord?.(m.toimik)} // B2124: the police file (record.js)
    if(m.teada){net.known=m.teada;net.onKnown?.(m.teada)} // B2122: what the police know (known.js)
    if(m.maine){net.maine=m.maine;net.onMaine?.(m.maine)} // B2118: the reputation (stats.js)
    if(m.taara){net.taara=m.taara;net.onTaara?.(m.taara)} // B1590: street rep from Pudeli-Enn (enn.js, stats.js)
    if(m.desk)net.onDesk?.(m.desk) // B1566: the desk tickets and Koodiabi 3000 (desk.js)
    if(m.builds){net.builds=m.builds;net.onBuilds?.(m.builds)} // B926
    if(m.election){net.election=m.election;net.onElection?.(m.election)} // B918
    if(m.friends){net.friends=m.friends;net.onFriends?.(m.friends)} // B1503: an MP's influential friends (friends.js)
    if(m.memorial){net.memorial=m.memorial;net.onMemorial?.(m.memorial)} // B882
    if(m.news)net.onNews?.(m.news) // B1520: a new story in Tõuksi Tõde (news.js)
    if(m.alert)net.onAlert?.(m.alert) // B1525: the city-wide emergency alert (alarm.js)
    if(m.invest)net.onInvest?.(m.invest) // B1569: the Börs (bourse.js)
    if(m.pieces)net.onPieces?.(m.pieces) // B2075: bought furniture (home-store.js)
    if(m.yacht)net.onYacht?.(m.yacht) // B2079
    if(m.tyres)net.onTyres?.(m.tyres) // B2291: tyre-service.js
    if(m.autod)net.onAutod?.(m.autod) // B2066: cars of one's own (autod.js)
    if(m.laks)net.onLaks?.(m.laks) // B2135: the tax (elaks.js)
    if(m.aeg)net.onTime?.(m.aeg) // B2346: how long one has played (stats.js)
    if(m.kulud)net.onCosts?.(m.kulud) // B2254: what owning things costs (costs.js)
    if(m.luxury)net.onLuxury?.(m.luxury) // B2074: a garage door near opens (luxury.js)
    if(m.tags)net.tags=m.tags
    if(m.sprayResult)notice(m.sprayResult)
    if(m.apartment)net.apartment=m.apartment
    if(m.state){
      net.rooms[m.key]=m.state
      if(m.retry||m.by===net.id){
        const seq=m.retry||m.seq,q=queue.get(seq)
        queue.delete(seq)
        if(m.key===player.room)(m.retry?q?.fail:q?.ok)?.()
      }
    }
    if(m.fc&&net.rooms.city){const v=net.rooms.city.values;for(const k in m.fc)if(m.fc[k])v[k]=m.fc[k];else delete v[k]} // B2387: the ferries' cars (ferry-queue.js)
    if(m.dm||m.dmFail!=null||m.phone)net.onDirect?.(m) // B983: m.phone carries the identity and history
    if(m.gifts||m.giftSent||m.giftFail!=null||m.giftOpened||m.giftGone!=null)net.onGift?.(m) // B1483
    if(m.chat)net.onChat?.(m.chat) // B1051: the chat box (chat.js)
    if(m.contact&&player.room==='city')onContact?.(m.contact)
    if(m.strike&&player.room==='city')net.onStrike?.(m.strike)
    if(m.diamondWin)net.onDiamondWin?.(m.diamondWin)
    if(m.bugged)net.onBugged?.(m.bugged) // B1455: the answer to a bug report (bugs.js)
    if(m.special)net.onSpecial?.(m.special) // B881: this player's special meter
    if(m.knock)net.onKnock?.(m.knock) // B869: a refused Nokauthaak
    if(m.rob)net.onRob?.(m.rob) // B870: a robbery asked of, refused to or settled for this player
    if(m.bag)net.onBag?net.onBag(m.bag):(net.bagsEarly??=[]).push(m.bag) // B1917: the bags of dead players (bags.js)
    if(m.event&&m.key===player.room&&m.by!==net.id)event(m.event,m.by)
  }
  // B1621: the tab runs older code than the server: stop talking and let updates.js save the spot and reload (with its guard).
  function outdated(to){
    hold='reload'
    try{if(socket.readyState<2)socket.close(4000,'update')}catch{}
    dispatchEvent(new CustomEvent('touks-outdated',{detail:{to,notice}}))
  }
  // B1368: votes, plots, events and the Prangli house belong to this token's identity, not the name.
  function sayWho(){let token=null;try{token=localStorage.getItem('playerToken')}catch{};net.send({dev:deviceName(navigator.userAgent,navigator.maxTouchPoints),again:!!net.uid,fresh:!net.uid&&!net.resumed?.(),voiceData:canHear()?1:0,bag:1,who:token,playerRows:1,hurt:1,wanted:1,arrest:1,games:1})}
  const ping=()=>net.send({ping:Date.now()})
  open();setInterval(()=>net.update(net.stamp),60);setInterval(ping,2000);setTimeout(ping,300);return net
}
