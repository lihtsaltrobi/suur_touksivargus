// B876: the feature modules, loaded for the hooks they register in game.js.
// A new feature is a new module with one line here; main.js stays as it is.
import './view.js'
import './input.js'
import './keys.js'
import './key-scheme.js' // B1174
import './hit-react.js' // B1169
import './startle.js' // B1180
import './grudge.js' // B1181
import './animal-fear.js' // B1187
import './held-up.js' // B1179
import './temper.js' // B1182
import './depots.js' // B1790
import './rescue.js' // B1194
import './movement.js'
import './rides.js'
import './rollaway.js' // B1809
import './ride-name.js' // B2224: the vehicle's name when one gets in
import './weapons-play.js'
import './melee.js'
import './police-play.js'
import './chase-share.js' // B2123
import './record.js' // B2124
import './cuffs.js' // B1666: the arrest as a struggle
import './wounds.js'
import './rooms.js'
import './prompts.js'
import './interiors.js' // B1529
import './doors.js' // B1160
import './near-light.js' // B1222: the rooms' own light
import './room-mirror.js' // B1248: and what smooth things mirror there
import './tartu-jaam-hall.js' // B1612
import './erm-hall.js' // B1613
import './sync.js'
import './city-events.js'
import './market-live.js' // B1688
import './city-run.js'
import './hitch.js'
import './codriver.js' // B1953
import './treeman.js'
import './office-errand.js'
import './pickups.js'
import './bags.js' // B1917: a dead player's bag
import './office-desk.js'
import './bosscar.js'
import './heli.js'
import './care.js'
import './favours.js' // B1795
import './fish-book.js' // B1943
import './fish-room.js' // B2105
import './stats.js'
import './mina.js' // B2412
import './city-trip.js'
import './way-chip.js' // B2429
import './taxi-road.js'
import './taxi-phone.js' // B1460
import './chores.js'
import './bank.js'
import './pets.js'
import './city-tunnel.js'
import './cemetery.js'
import './hospitals.js' // B1079
import './pantry.js'
import './hitfx.js'
import './city-songfest.js'
import './city-singalong.js' // B1928
import './garden.js'
import './cotton.js'
import './city-fishing.js'
import './snaps.js'
import './secret.js'
import './cider.js'
import './office-furniture.js'
import './smuggle.js'
import './shops.js'
import './math.js'
import './canvass.js'
import './shady.js'
import './mupo-fines.js'
import './kaarsild.js' // B1782: the walk over the arch of Tartu's footbridge
import './kaarsild-pair.js' // B1784: the two students in love on it
import './gangs.js'
import './motorcade.js'
import './escape.js'
import './reaalkool.js'
import './xmas-panic.js'
import './blood.js'
import './bourse.js'
import './autod.js' // B2066: cars of one's own
import './elaks.js' // B2135: e-Laks, Laksu- ja Molliamet's tax
import './costs.js' // B2254: Kulud, what one's things cost
import './laks-officer.js' // B2135: its officers on the street, a laks and a moll
import './laks-job.js' // B2135: the officer's job, from counter 4
import './gamepad.js'
import './bankapp.js'
import './couriers.js' // B1615: Bolt and Wolt couriers on the streets
import './foodapp.js' // B1615: ordering food on the phone
import './simulation.js'
import './hiphop.js'
import './work.js'
import './job-book.js' // B1881: Tööotsad, the paid jobs and missions with guidance
import './tried.js' // B2457: Mida proovida, what there is to do beside the paid work, and what one has tried
import './crew.js' // B1740: players' own gangs: the phone app, the chat, the map
import './crew-hideout.js' // B1740: their hideouts, the signs on doors and walls
import './business.js' // B2086: a business of one's own: the phone app
import './yard.js' // B2091: the submarine yard at Noblessner: its page in the app
import './plugins/laevatehas/life.js' // B2091: who works in its hall and what one does there
import './yard-launch.js' // B2091: a ship goes into the water, for everybody on the quay
import './goods.js' // B2255: the market of goods: Kaubaturg in the app Äri
import './project.js' // B2090: the big projects with others: their page in the app
import './project-site.js' // B2090: how they are built in the city
import './rent-room.js' // B2089: homes let out: the tenant, the applicants and the repairs in a home (rent.js, its pages in portal.js)
import './cafe.js' // B2088: the café in Vana-Kalamaja: its page in the app
import './plugins/kohvik/life.js' // B2088: who eats and works there, buying, the owner behind the counter
import './cafe-street.js' // B2088: the owner's name over its front and the tables in the street
import './plough.js' // B2106: the clearing firm: its page in the app; plough-street.js has its places, machines and the driving
import './plough-street.js'
import './bar.js' // B2213: the bar in Kesk-Ameerika: its page in the app, where the evening is made
import './plugins/nurk/life.js' // B2213: its guests, staff and performers, the music, the stage
import './plugins/kasiino/life.js' // B2084: the casino's rooms, its people, the lift, the stage, drinks
import './bar-street.js' // B2213: the owner's name over its front, the doorkeeper and the queue
import './repair.js' // B2232: the car workshop in Kopli: its page in the app
import './plugins/velg/life.js' // B2232: its lifts, cars, customers and staff, finding the fault, mending by hand
import './repair-street.js' // B2232: the owner's name over its front, the cars that wait in the lane, another player's own car
import './salon-street.js' // B2343: the two halls of the car salon in the street
import './salon-drive.js' // B2343: the test drive
import './heli-yard.js' // B2344: the yard of the helicopters at the airport
import './boat-quay.js' // B2345: the quay of the boats and the yacht at Lennusadam
import './plugins/salong/life.js' // B2343: what goes on in the hall: choosing, sitting in, buying
import './business-people.js' // B2087: who works there and who turns up
import './business-hall.js' // B2086: its hall by Põhja puiestee and the scooters in the street
import './crew-job.js' // B1740, B913: the gangs' jobs
import './perks.js' // B2011: the lasting perks of the missions
import './mission.js' // B2011: the missions of the main story
import './mission-talk.js' // B2013: what their characters say
import './mission-hour.js' // B2014: and the hour a mission is played at
import './mission-tram.js' // B2014: and those played aboard a tram
import './mission-scenes.js' // B2013: and the scenes a party sees together
import './party.js' // B2011: the party that plays them, with its phone app
import './tookassa.js' // B1698: health insurance by work, the Töötukassa
import './club-girls.js' // B1576
import './concerts-play.js'
import './office.js' // B910
import './office-core.js' // B1968: the lift and the stairs of Toompuiestee 35
import './glider.js' // B1510
import './glider-course.js' // B1944
import './idavirumaa.js'
import './events.js' // B897
import './street-events.js' // B1196: random street events on the shared clock
import './estate.js' // B912
import './home-store.js' // B2075: bought furniture
import './homelock.js' // B871: home door locks and visits
import './burglary.js' // B871: break-ins into the NPC flats
import './build.js' // B926
import './boats.js' // B889
import './sub.js' // B2092
import './own-craft.js'
import './craft-mates.js' // B2079
import './yacht.js' // B2079
import './luxury.js' // B2074
import './yacht-play.js' // B2079 // B2069: helicopters and boats of one's own
import './seaboss.js' // B890
import './mob.js' // B880: the masked gang and Don Kilu
import './insure.js' // B886: insuring the shops of a street
import './map-kinds.js' // B2435: the big map's lists of places
import './phone-doors.js' // B2436: the phone's tiles for the chat and for oneself
import './scores.js' // B966: the minigames' shared leaderboards
import './powers.js' // B1042: Treener Välk and his superpowers
import './activities.js' // B1003: something to do in every kind of place
import './town-lore.js' // B941: what the ten largest towns are like
import './slush.js' // B891
import './kutse.js' // B888
import './benches.js'
import './election.js' // B918
import './friends.js' // B1503
import './vilks-tape.js' // B1798: the last seconds as numbers, for a player's own clip
import './vilks.js' // B1798: the short-video app
import './news.js' // B1520
import './alarm.js' // B1525
import './props.js' // B936
import './things.js' // B1384
import './meet.js' // B2331
import './blows.js' // B1398
import './breakables.js' // B1200
import './grab.js' // B1159
import './trains.js' // B1391
import './train-folk.js' // B1637
import './transit-folk.js' // B1638
import './ships.js' // B1394
import './ferry.js' // B1512
import './ferry-harbour.js' // B2320
import './ferry-queue.js'
import './ferry-crew.js'
import './ferry-life.js' // B2421
import './ice.js' // B2379
import './ice-road.js'
import './airport.js' // B1395
import './plane.js' // B1395
import './hangar.js' // B2278
import './jetpack.js' // B1653
import './trucks.js' // B1396
import './parked-real.js' // B1459
import './car-models.js' // B2127
import './stickers.js' // B1027: stickers on the back of some cars
import './plates.js'
import './plate-hunt.js' // B2223: the number plates
import './cycle.js'
import './quad.js' // B1393
import './pace.js' // B1385
import './phone-play.js' // B938
import './busride.js' // B975
import './rail-wait.js' // B2161
import './buswalk.js' // B1362
import './stop-times.js' // B967
import './transit-play.js' // B1001
import './transit-knock.js' // B1919
import './transit-halt.js' // B2238
import './players.js' // B1040
import './rob.js' // B870
import './chat.js' // B1051
import './coach.js' // B1039
import './trainride.js' // B1438
import './coach-inside.js' // B1408
import './rooftops.js' // B1026
import './busker.js' // B1080
import './station-anthem.js' // B1011
import './maestro.js' // B1516
import './techno.js' // B1660
import './tourists.js' // B1470
import './thief.js' // B1521
import './tv.js' // B1514
import './chats.js' // B1334
import './shoppers.js' // B1475
import './daypart.js' // B1197
import './health-point.js' // B1070
import './weather-npc.js' // B1198
import './jostle.js' // B1528
import './folk-play.js' // B1920
import './accident.js' // B1193
import './valka.js' // B1519
import './passing.js' // B1324
import './diners.js' // B1387
import './staff.js' // B1524
import './shop-rooms.js' // B1442
import './ambience.js' // B1331, B1332
import './reverb.js' // B1323
import './suspension.js' // B1329
import './spatial.js' // B1320
import './mood.js' // B1336
import './footfall.js' // B1337
import './vignette.js' // B1313
import './exposure.js' // B1307 B1308
import './flare.js' // B1314
import './grading.js' // B1305
import './finish.js' // B2431
import './blaze.js' // B1300
import './sharpen.js' // B1317
import './tone.js' // B1303, B1304
import './mist.js' // B1255
import './aerial.js' // B1253, B1254
import './sparks.js' // B1297
import './motes.js' // B1266
import './cloudshade.js' // B1219
import './splash.js' // B1260
import './puddle.js' // B1261
import './water-rings.js' // B1264
import './bugs.js' // B1455
import './away.js' // B1081
import './busstation.js' // B1083
import './busstation-hall.js' // B1407
import './mall.js' // B1409
import './petting.js' // B1082
import './carjack.js' // B2426
import './bus-take.js' // B2443: a bus of a line taken out of its driver's hands
import './board.js' // B2453
import './uphill.js' // B1071
import './lamps.js' // B1225
import './eyes.js' // B1292
import './faces.js' // B1293
import './loose.js' // B1289
import './night.js' // B1223, B1224, B1269
import './volfog.js' // B1256
import './skyline.js' // B1286
import './middle.js' // B2154
import './wet-reflect.js' // B1262
import './led-posts.js' // B2202
import './ads-jingle.js' // B1617: the casino's song by a big screen
import './puffs.js' // B1263, B1295, B1296
import './car-wear.js' // B2188
import './leaves.js' // B1267
import './lean.js' // B1117, B1138, B1139
import './parts.js' // B1302, B1381
import './surface.js' // B1294, B1325
import './cloth-show.js' // B2386
import './wind.js' // B1259
import './whoosh.js' // B1326, B1328, B1333
import './speeding.js' // B1450, B1695: with traffic-stop.js and speed-cameras.js
import './cruise.js' // B1694
import './signals-play.js' // B1190
import './rink.js' // B1474
import './varbola-court.js' // B1486, B1487
import './court-music.js' // B1522: a quiet song by the court (media/court.mp3)
import './start.js' // B1482
import './loading.js' // B1493
import './kaarealune.js' // B1488
import './voice.js' // B1517
import './conductor.js' // B1560
import './turbo-art.js' // B1273
import './ride-camera.js' // B1128-B1130
import './rumble-play.js' // B2141
import './shoulder-side.js' // B1123, B1124
import './camera-modes.js' // B1126, B1116
import './first-person.js' // B1134
import './look-ahead.js' // B1118, B1119
import './cinema.js' // B1135
import './driving-aids.js' // B1144, B1145
import './lockon.js' // B1164
import './takecover.js' // B1170
import './body-lean.js' // B1095
import './footing.js' // B1112
import './sit-ease.js' // B1162
import './foot-lock.js' // B1099
import './foot-plant.js' // B1098
import './hand-place.js' // B1158
import './stroll.js' // B1093
import './camera-blend.js' // B1125
import './near-plane.js' // B1748, B1791
import './see-through.js' // B1122
import './finns.js' // B1513
import './enn.js' // B1590
import './residents.js' // B1177
import './laulasmaa.js' // B1588
import './anne-beach.js' // B1785
import './menu.js' // B1574
import './leave.js' // B871: the protection line and Lahku in the menu
import './kapajev.js' // B1568
import './jasper.js' // B1571
import './tyre-service.js' // B2291
import './tyre-song.js' // B2291
import './kilekott.js' // B913: the bench that is not there
import './farm.js' // B1561
import './farm-animals.js' // B1562
import './farm-yard.js' // B1609
import './farm-machines.js' // B1563
import './herds.js' // B1800
import './cow-tip.js' // B2206: with cow-model.js, cow-pose.js
import './riding.js' // B1800
import './horse-thief.js' // B1800
import './deals.js' // B2317: the bank's deals: the owners and the people of their hitches
import './vargamae.js' // B1801: with vargamae-art.js
import './turniir.js' // B2034: with turniir-art.js
import './vabaohu.js' // B1802: with vabaohu-art.js
import './island-work.js' // B2031: with island-art.js
import './island-market.js' // B2276
import './kardla-art.js' // B2378: with kardla-houses.js
import './kardla-work.js'
import './hiiu-art.js' // B2378: with hiiu-things.js
import './hiiu-work.js'
import './lighthouse.js' // B2378
import './series-hint.js' // B2394
import './hiiu-silt.js'
import './birds.js' // B2100: with birds-art.js, nature-book.js and nature-room.js
import './sights.js' // B2411: with sight-book.js and sight-mark.js
import './sight-book.js'
import './beasts.js' // B2103: with beasts-art.js and nature-kiosk.js
import './hike.js' // B2321: with hike-art.js and hike-plants.js
import './zoo.js' // B2104: with zoo-build.js, zoo-art.js and zoo-people.js
import './zurr.js' // B1781: the story of Ülo's blurry photo
import './farm-trade.js' // B1564
import './farm-events.js' // B1565
import './maapood.js' // B1565
import './piro.js' // B1580
import './parnu.js' // B1594
import './daam.js' // B1598
import './kevadtuli.js' // B883
import './haul.js' // B2113: the long-haul lorry driver: haul-yard.js the yards, haul-art.js the trailers, haul-view.js the camera, haul-app.js the app
import './haul-view.js'
import './haul-app.js'
import './haul-firm.js' // B2115: a haulage firm of one's own; its garages: haul-firm-yard.js
import './haul-firm-yard.js'
import './haul-bar.js' // B2115: the bar of lamps on a lorry of one's own
import './haul-life.js' // B2116: what happens on the way, the rest stops, who comes along, the column
import './haul-guest.js' // B2116: the elephant in its trailer
import './turg.js' // B2324: the smugglers' markets in the towns
import './kohver.js' // B2117: "30 päeva kohvriga", the trading challenge in the phone
import './cab.js' // B2114: a lorry from its cab, with cab-art.js, cab-paint.js, cab-sound.js
import './cab-mirror.js' // its two mirrors
import './cab-radio.js' // and its radio
import './wheel-device.js' // B2114: a steering wheel on the table
import './lumi.js' // B2099: the snow-shoveller's work, with lumi-art.js
import './night-plough.js' // B2280: the snow plough's night round, with night-plough-art.js
import './waste.js' // B2107: the bin lorry's crew, with waste-bins.js, waste-lorry.js and waste-art.js
import './bin-lorries.js' // B2112: the bin lorries of the street traffic at work
import './waste-stations.js' // B2323: the waste stations where the real ones are, sorting by kind
import './waste-firm.js' // B2108: a waste firm of one's own: its page in the app; waste-firm-street.js has its yard, bins, lorries and people
import './waste-firm-street.js'
import './waste-story.js' // B2109: the story of that firm: the calls, whom one knows; waste-story-street.js has its places and people
import './waste-story-street.js'
import './waste-clean.js' // B2111: its honest road: the tab of the city's sorting plant, the other towns, who is at the door on both roads
import './waste-plant.js' // B2111: the plant in the city: its machines, moved by hand, and the belt
import './waste-family.js' // B2110: its mafia road in the firm's page: the jar, the black book, whom one sends, who is at the door
import './santa.js' // B1937
import './standup.js' // B1908: the morning ring in front of the office
import './rap.js' // B1654: the rap battle in front of Linnahall
import './courier-way.js' // B1945: the dog, the second parcel and the parcel's sounds
import './umbrella.js' // B1787: the player's own umbrella in rain and snow
import './phone-view.js' // B1799: one's own phone in 3D in the hand
import './phone-hold.js' // B1799: figures in the street hold theirs
import './climate.js' // B1727: weather stations set the season and the weather
import './calendar.js' // B2025: the game's date
import './ski-music.js' // B1065: a quiet song on the ski slopes (media/ski.mp3)
import './ski-play.js' // B1887: tricks on the slopes: points, hints, snow spray
import './ski-crowd.js' // B1888: chairs, bars and skiers moving on the slopes, snow guns, the slalom's clock
import './trail-folk.js' // B1812: skiers and joggers on the fitness trails
import './explorer.js' // B2102: which streets one has been on
import './travel.js' // B2222: how far one has gone, for the statistics
import './vosu.js' // B1595
import './camps.js' // B1572
import './tank.js' // B1572
import './sniper.js' // B1511
import './flight.js' // B1581
import './inkasso.js' // B1596
import './voicechat.js' // B1518
import './story.js' // B1585
import './toompark.js' // B1602
import './stadium.js' // B1508
import './shared-cars.js' // B1921: players near each other see the same traffic
import './view-clock.js' // B1635: the town's clock slows with slow motion and catches up after
import './slowmo.js' // B1171: a moment of slow motion on a hard crash, a blast close by or a knockout
import './contact.js' // B1284, B1212: contact shadows of what moves, and the light of them all
import './back-light.js' // B1220, B1251
import './debug-gate.js' // debug tools, DEBUG=1 servers only
import './fame-app.js' // B2120: the reputation in the phone
import './repute.js' // B2119: what people say of one's name
import './talk-focus.js' // B1312: the soft background in a talk
import './speed-blur.js' // B1311: motion blur at speed
import './goal-lines.js' // B2290: what a press on the line of the task tells
import './stars.js' // B2432
import './rain-light.js' // B2432
import './snow-drift.js' // B2432
import './thunder.js' // B2432
