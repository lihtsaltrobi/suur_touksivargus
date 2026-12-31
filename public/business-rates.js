// B2087: every rate of the players' businesses, HERE AND NOWHERE ELSE: `scale` changes all sums at once. Sums are whole cents where eur()
// makes them, whole euros for what goes to and from the purse. After a change: node dev/business-year.mjs --choices.
export const H=3600e3,DAY=24*H
const scale=1,eur=n=>Math.round(n*100*scale)
export const rates={
  // ---- The scooter rental (B2086).
  price:Math.round(2400*scale),back:.3,       // euros for the firm; the share of what was paid that closing it brings
  put:1000,                                   // the owner's own euros go in up to here: the till is no hiding place for a purse
  cash:eur(50),                               // in the till of a new firm
  start:8,step:4,most:16,more:eur(600),       // scooters at first, in one order, at most; what an order costs
  ride:eur(1),rides:10,                       // what a ride brings, rides on one battery
  permit:30,                                  // rides a scooter may make in one day (Tallinn's midnight): the ceiling of a day
  battery:eur(.5),van:eur(5),                 // for each scooter: a charged battery, the hired van that brings it home
  repair:eur(6),handy:eur(3),tape:eur(1.5),   // a broken one mended by a mechanic, by oneself in the hall, held together with tape
  taped:2.5,                                  // how many times likelier a taped one breaks again
  rent:eur(30),rentMore:eur(5),               // the hall for a day; and for each order of more scooters
  grace:4*H,fine:eur(.5),fines:5,tow:eur(6),   // empty ones may lie so long; then a fine an hour for each, so many hours; then they are towed
  rest:48*H,                                  // so long without a word from the owner and the hall shuts: no more costs
  floor:eur(150),                             // the till never owes more than this
  streak:.8,streakLeast:.5,                   // customers of a district one keeps going back to
  board:4*H,up:1.5,down:.6,                   // how long what goes on in town lasts, and what it does
  fetch:9*60e3,mend:30*60e3,part:eur(1),      // how long one of the staff needs for a scooter: to bring it home, to mend it, and with what parts
  // ---- What every kind of business shares (B2087): staff,
  people:2,wage:eur(85),less:.8,refuse:40,wageMost:1.3,hire:eur(25), // at most; a working day before what one is good and bad at; what one may offer below, and how many of a hundred say no to it; how far raises go; clothes and papers
  comfy:24,over:eur(3),                       // jobs in a day without a grumble; each one more costs so much and is done at half the speed
  from:7,to:22,late:11,                       // working hours, Tallinn's clock; from when those who sleep in
  quick:.6,neat:.6,clumsy:8,wet:.5,grump:2,   // time, risk, every how manieth breaks, speed in the rain, how much faster the mood falls
  mood:62,moodLess:42,moodDays:2,moodTired:2,moodUnpaid:25, // where it comes to rest, for a lower wage too; days it takes; what a job too many and a day without pay cost
  warn:30,calm:35,notice:DAY,                 // below: they say so; above: all is well; after so long still below: they go
  bonus:eur(20),bonusMood:15,praise:6,free:8, // a bonus, a good word on the spot and a day off, each once a day
  fame:50,fameDays:4,fameCare:1,fameLeft:-12, // what people think of the firm: where it comes to rest, days it takes, how much better its things are treated for it, one who walked out
  // equipment
  kits:2,big:{price:eur(700),rides:14},cart:{price:eur(450)},bench:{price:eur(500),risk:.55},corner:{price:eur(350),mood:14,comfy:40},
  // and surprises.
  gap:20*H,gapMore:24*H,stands:6*H,           // the least between two, up to so much more, how long one waits for an answer
  goodDay:eur(80),                             // a day the book calls good
  // ---- The submarine yard at Noblessner (B2091). A unit is an hour of one worker's work at the usual pace; needs are units, shares are of the price of the ship.
  yard:{price:Math.round(7500*scale),cash:eur(400),rent:eur(60),people:3,comfy:18,quick:1.25,crowd:[0,1,.93,.86],party:eur(90),
    models:{vaatleja:{hull:38,engine:14,fit:28,price:eur(1600),steel:eur(300),motor:eur(380)},aknalaev:{hull:52,engine:18,fit:42,price:eur(2180),steel:eur(420),motor:eur(520)},kuldkala:{hull:70,engine:24,fit:58,price:eur(2980),steel:eur(580),motor:eur(700)}},
    clients:{teadus:{pays:1,first:.4,leak:.09,late:.02,slack:1.9},turism:{pays:1.07,first:.3,leak:.035,late:.07,slack:1.2},miljon:{pays:1.17,first:.1,leak:.06,late:.03,slack:1.6,whim:18}},
    steel:{ladu:{cost:1,wait:0,fault:1},laev:{cost:.65,wait:14*H,fault:1},vana:{cost:.5,wait:0,fault:3.6}},
    motor:{uus:{cost:.95,wait:20*H,trouble:.02},korras:{cost:.75,wait:5*H,trouble:.3},tramm:{cost:.45,wait:0,trouble:.65}},
    sway:.15,                                 // how far prices go up and down from day to day
    pace:{hoolas:{speed:.87,fault:.3},tava:{speed:1,fault:1},kiire:{speed:1.35,fault:2.6}},
    fault:.045,neat:.4,clumsy:1.8,angry:1.5,forgets:.88,   // how likely a unit of work leaves a leak, and for whom
    check:{price:eur(90),time:3*H,finds:.9},mend:1.2, // the pressure test; units to mend one leak
    back:{price:eur(220),leak:2.5,motor:14},trouble:.3,worst:.6,  // lifted out again after the trial, units for a bad engine; what one costs, the most that is taken off
    lateMost:6,drop:.1,keep:.5,fameDays:14,famePay:.2, // days of fines at most; the cost of giving an order up; what the owner pays of the shop's price to keep the ship (B2212); how slowly people forget; what a good name adds
    weld:{units:.8,day:8,finds:.3}},          // a seam welded by the owner in the hall, so many a day
  // ---- The café in Vana-Kalamaja (B2088). Prices are for one of a thing; life: days it can be sold, from the morning it came.
  cafe:{price:Math.round(4200*scale),cash:eur(250),rent:eur(75),people:3,comfy:24,quick:1.3,
    goods:{kohv:{fair:eur(2.6),cost:eur(.8),life:14},sai:{fair:eur(2.9),cost:eur(1.35),life:1},voi:{fair:eur(4.6),cost:eur(2.2),life:2},supp:{fair:eur(5.8),cost:eur(2.8),life:1},
      kook:{fair:eur(4.6),cost:eur(2.2),life:2},limo:{fair:eur(3),cost:eur(1.15),life:14},pann:{fair:eur(5.2),cost:eur(2.4),life:1}},
    menu:5,shelf:80,                           // how many kinds fit the counter, how many of one kind the shelf
    level:{odav:{pays:.85,name:.085},tava:{pays:1,name:.042},kallis:{pays:1.15,name:.018}}, // the three prices, and what one sold so does for the good name
    cheap:1.75,dear:[.45,.92],                   // customers at the low price; at the high one, for the worst and the best name
    open:7,shut:20,morning:6,                  // hours, Tallinn's clock; when the baker comes
    crowd:112,weekend:.92,name:[.62,.76],      // who would come in a day; how many of them: so many at least, and so many more for the best name
    rain:.88,rainSoup:1.5,rainLimo:.4,         // a downpour: fewer come, they want soup and no lemonade
    serve:6*60e3,job:5,                       // one of the staff serves so many in that time: one job
    miss:.2,queue:.1,                          // what one who found it sold out, or the queue too long, does to the name
    soon:{dearer:1.35,wait:30*60e3},           // sent for in the middle of the day
    more:{price:eur(600),most:2,crowd:.13,rent:eur(9)}, // more tables
    regular:{joy:3,most:5,crowd:.03,cross:2},  // so many good days make a regular, what each brings along, what a day without their dish costs
    counter:{day:10,gap:5e3,name:.5},          // the owner behind the counter: customers a day, the least between two
    guests:{day:12,each:3},                    // other players as customers: so many a day in one café, so many of them the same player
    fameDays:6},
  // ---- The bar in Kesk-Ameerika (B2213). Prices are for one drink; slow: how long it takes to make against a glass from the tap.
  baar:{price:Math.round(5400*scale),cash:eur(300),rent:eur(92),people:3,comfy:30,quick:1.3,from:16,to:24,late:19,
    drinks:{kali:{fair:eur(3.2),cost:eur(.8),slow:.7},kask:{fair:eur(4),cost:eur(1.2),slow:1},kuusk:{fair:eur(4.4),cost:eur(1.2),slow:1.2},ingver:{fair:eur(4.8),cost:eur(1.5),slow:1},meri:{fair:eur(6.6),cost:eur(2.1),slow:1.8},kass:{fair:eur(7.4),cost:eur(2.5),slow:2.1}},
    taps:3,open:17,shut:24,hush:22,show:[20,23],        // how many drinks are poured; the hours, Tallinn's clock; from when the neighbours sleep; when somebody plays
    places:26,more:{price:eur(700),most:2,places:8,rent:eur(12)}, // room for so many; the side room, twice
    crowd:56,name:[.6,.7],spread:.12,rain:.85,             // who would come in an evening; how many of them for the worst name and how many more for the best; what the side room adds
    stay:1.7*H,leave:.75,thirst:1.24,pour:3.6*60e3,job:5,            // how long a guest stays, how much shorter when it is no fun, drinks an hour, how long a glass from the tap takes, drinks in one job
    full:{hore:.7,paras:.85,puupusti:1.1},door:{crowd:.94,risk:.4,mood:.1,pours:.6},crush:.86, // the share of the places filled; somebody at the door, who pours at half the speed; how fast one pours when nobody can get past
    tired:.09,tiredMost:3,rested:.5,                       // the same kind of evening again and again
    joy:.037,fameDays:8,                                 // what an hour of one glad guest does for the name; how slowly people forget
    quiet:.5,cross:2.8,isol:.5,fine:eur(75),fineName:-6,   // how loud it may be when the neighbours sleep, how fast their patience goes, what thick walls leave of the noise
    risk:.36,riskOpen:.4,riskFull:.24,riskLoud:.1,trouble:-.38,stands:50*60e3,calm:.35,calmMood:.115,sore:-2, // something goes wrong, twice an evening at most; what it does while nobody has seen to it; how long until the staff have, what a calm one among them makes of it all, what is left for the name when nobody came
    intro:{glow:.12,name:1.6,off:.4},cheer:.1,             // the owner opens the evening from the stage; what the right words do, and the wrong ones
    guests:{day:12,each:3}},
  // ---- The clearing firm in Mustamäe (B2106). A job is one place cleared once; amounts of what fell: 1 a little, 2 properly, 3 a storm.
  sahk:{price:Math.round(480*scale),cash:eur(280),rent:eur(24),people:3,comfy:7,quick:1.25,from:6,to:22,late:11,
    skill:{paths:5,regulars:2},                // with the shovel first: paths cleared, places cleared twice
    deals:7,term:7,drop:eur(45),lates:3,again:5, // contracts at most; days of one; given up before its day; late so many times and the customer goes; days until they ask again
    sorts:{hoov:{pay:eur(69),work:1.1*H,due:14*H,fine:eur(20)},parkla:{pay:eur(134),work:2.3*H,due:7*H,fine:eur(95)},tanav:{pay:eur(97),work:1.6*H,due:9*H,fine:eur(38)}}, // for a little snow
    fall:{lumi:[30,65,90],liiv:[45,82,96],leht:[34,70,92]},           // of a hundred days: below the first nothing comes, below the next a little, and so on
    pays:{lumi:1,liiv:.9,leht:.98},amount:[0,1,1.35,1.8],works:[0,1,1.45,2.1], // what each season pays; what more on the ground does to the pay and to the work
    day:.83,name:[.9,.2],half:.4,              // a fixed sum a day against one clearing of a little snow; what the name does to the pay; a job done late
    machines:{traktor:{rent:eur(48),price:eur(2100),speed:[0,1,1,1],wide:1.35},kastiauto:{rent:eur(29),price:eur(1350),speed:[0,1.25,.68,.45],wide:1.1}},
    most:3,credit:.5,creditMost:.6,            // machines at most; how much of the rent paid comes off the price, and at most so much of it
    fuel:eur(3),upkeep:eur(2.5),breaks:.04,repair:eur(75),down:6*H, // a job's fuel; for one's own machine besides: grease and tyres, how often it breaks, what that costs and how long it takes
    help:1.15,                                  // somebody else's machine sent by phone, against what the job pays
    pace:{hoolas:{speed:.85,slip:.45},kiire:{speed:1.3,slip:1.7}},slip:.17,neat:.5,clumsy:1.7,forgets:.88, // how fast, and how often one of the staff does something silly
    damage:eur(55),paid:eur(26),coffee:eur(6),sore:-5,stands:5*H,eats:2.5*H, // when nobody saw to it; settled by phone; settled on the spot; how long a kebab takes
    own:{away:3*H,hit:eur(24),blocked:.15,fame:1.6,hitFame:-3,blockedFame:-2}, // the owner at the wheel: how long the machine is theirs; what a thing struck costs; a bank where none may be
    done:.9,lateFame:-4,lostFame:-6,fameDays:12},
  lai:{price:eur(520),speed:1.22,wide:.3},vilkur:{price:eur(380),slip:.3},soolak:{price:eur(450),pay:1.13},
  kraanid:{price:eur(600),speed:1.4},isol:{price:eur(750)},lava:{price:eur(650),draw:.16},
  // ---- A waste firm of one's own (B2108). Everything is counted in bins; a customer pays for each time all of theirs were emptied.
  jaatmed:{price:Math.round(650*scale),cash:eur(240),rent:eur(26),people:3,comfy:6,quick:1.25,from:6,to:18,late:10,
    skill:{rounds:2},                           // rounds driven to the end for Kolm Kotti first (B2107)
    deals:12,drop:eur(40),lates:3,mends:.25,again:4,gone:9,offers:7, // contracts at most; given up; so many missed days and the customer goes, and what a day in time takes off that; days until they ask again, and after they went by themselves; how many look for somebody on a day
    kinds:{maja:{pay:eur(23),fine:eur(58)},pood:{pay:eur(23),fine:eur(68)},resto:{pay:eur(27),fine:eur(52)}}, // for one bin; for a missed day
    area:{kuuli:1,paneeli:1,mustakivi:1.06,karberi:1.15,laagna:1.03}, // farther away they pay more
    price3:{odav:{pays:.86,bid:.012,name:.35},tava:{pays:1,bid:.03,name:.1},kallis:{pays:1.16,bid:.22,name:0}}, // the three prices: what they pay, how likely Kolm Kotti bids under it on a day, what a customer glad of the price does for the name
    rival:[1.02,1.12,1.24],loyal:.65,          // what Kolm Kotti asks in a week, against the usual price; how much more a good name may ask
    bid:{stands:30*H,talk:eur(6),fame:2,again:4}, // the underbid waits so long for an answer; what a talk on the spot costs and does; days without another
    raise:5,                                   // so many times emptied and a customer may be asked for a step more
    lateFame:-3,lostFame:-5,half:.5,fameDays:12,
    lorries:{vana:{price:eur(900),hold:9,speed:20,breaks:.03},uus:{price:eur(2300),hold:15,speed:25,breaks:.012},elekter:{price:eur(3600),hold:16,speed:25,breaks:.006,fuel:.25}}, // elekter (B2111): once the story's boiler can load it; fuel: its part of the usual. bins, km/h with the traffic, how often one breaks on a round
    most:3,scrap:eur(60),load:{paras:1,triiki:1.35},cram:1.6,over:.8,  // lorries at most; what the first one is worth; how full, and what nobody can press in; how much likelier it breaks for each full load too much
    repair:eur(85),down:7*H,fuel:eur(1.2),gate:eur(2.7), // a breakdown with the tow; a kilometre; a bin at the tip
    bin:23*60e3,tip:20*60e3,                    // how long one of the staff needs for a bin; at the tip
    sort:{time:10*60e3,jobs:4,gate:.7,own:.5},  // sorting a bin at the yard; so many bins are a job; what is left to pay at the tip; how much of it one finds alone
    gives:{maja:{paber:3,metall:4,taara:2},pood:{paber:9,metall:2,taara:1},resto:{paber:1,metall:2,taara:6}}, // out of one bin
    sells:{paber:eur(.24),metall:eur(.45),taara:eur(.36)},swing:.6,heap:140,wet:.1, // what one of each brings, how far that goes up and down, how much fits a heap, how much paper an hour of rain spoils
    help:1.12,                                 // Kolm Kotti sent by phone, against what the customer pays
    slip:.1,neat:.45,clumsy:1.8,forgets:.88,damage:eur(62),paid:eur(24),coffee:eur(6),sore:-5,stands:5*H,
    own:{away:2*H,fame:1},friend:.35},         // the owner or a friend on the round: how long the lorry is theirs; the friend's share of what the round's customers pay
  press:{price:eur(480),hold:1.35},tookoda:{price:eur(420),breaks:.4,repair:.5,time:.5},katus:{price:eur(320),heap:300},
  // ---- A haulage firm of one's own (B2115): garages in towns, lorries, drivers and lines between the haul yards (haul-places.js).
  veod:{price:Math.round(1400*scale),cash:eur(300),rent:eur(22),people:2,comfy:4,quick:1.25,from:5,to:22,late:10,lastOut:16, // people: for each garage; comfy: jobs a day, a line is one for each `part` metres
    skill:{exp:110},                           // what one has learnt at the wheel first (haul-career-rules.js)
    deals:8,drop:eur(60),lates:3,mends:.34,again:4,gone:8,offers:5,raise:4,lateFame:-3,lostFame:-5,half:.5,fine:.35,fameDays:12,help:1.15,
    pay:{start:eur(62),km:eur(1.14),ferry:eur(40)}, // for one load: so much, and for each kilometre one way
    price3:{odav:{pays:.86,name:.6,sore:1},tava:{pays:1,name:.25,sore:1},kallis:{pays:1.16,name:0,sore:2}}, // what they pay, what a customer glad of the price does for the name, how much a missed day counts
    rival:[1.02,1.12,1.24],loyal:.65,
    lorries:{vana:{price:eur(1800),speed:62,fuel:eur(.13),wears:.06},uus:{price:eur(4600),speed:72,fuel:eur(.1),wears:.04}}, // km/h with the traffic; a kilometre; points of wear a kilometre
    slots:3,garage:eur(1500),scrap:eur(150),    // lorries in a garage; the second garage, the third one twice that
    load:45*60e3,sea:70*60e3,fix:4*H,part:70e3,forgets:.86,
    service:{start:eur(40),point:eur(1.1),time:3*H},care:{varakult:50,harva:100,ise:999},risk:{least:.006,from:60,more:.9},repair:eur(170),
    slip:.07,neat:.45,clumsy:1.8,damage:eur(90),paid:eur(40),coffee:eur(8),sore:-4,stands:8*H},
  korrapidaja:{price:eur(420),load:.65},
  // ---- Homes let out, repaired and sold (B2089). A home's own size of money is base+root*sqrt(price/100): the rent of a day in a home like that, at its best.
  kodu:{most:5,base:eur(3),root:eur(7.5),       // how many may be let or offered to tenants at the same time
    start:{peldik:45,keskmine:68,luksus:86},other:70, // the condition a class of homes is sold in, of 100
    cond:[.5,.6],furn:[.85,.03,.2],luxe:[200,.25],    // what the rent is worth at condition 0 and how much more at 100; unfurnished, for each of five things one needs, for good furniture; how much paid furniture counts in full: so much and a share of the price
    slot:8*H,ceil:[1.14,1,.9,.8],jitter:.06,talk:.06,wreck:25,rentMost:2, // new applicants so often; up to what share of a fair rent each of the four comes; what a neighbour's talk takes off that; nobody comes to a home in a worse state than that; the highest rent that may be asked
    asks:2,                                    // questions to one applicant on the phone; in the home as many as there are
    odds:{pays:[.25,.45],cares:[.25,.45],stays:[.25,.45],quiet:[.3]}, // how many are the worst and the middling kind
    days:[[4,6],[8,13],[16,24]],more:5,mores:2,happy:72,notice:3, // days one stays; a content one stays so much longer, so many times; the owner's notice
    wear:[2.4,.9,.3],pet:1.25,quick:2,          // points of condition a day by how one looks after things; with a pet; where the repair was cheap
    point:.15,odav:{part:.45,to:80,value:.35},self:.75, // a point of the whole home as a share of its size of money; a cheap repair: what it costs, how far it goes, what a buyer gives for it; done by oneself
    sign:1.5,                                  // what the portal takes for each new tenant, in days of the home's size of money
    mood:60,cheap:120,drift:.1,angry:20,bad:40, // where a tenant's mood comes to rest, how much a rent under or over a fair one moves that, how fast; below it they move out; a home worse than that wears on it
    late:[.32,.06,0],leak:.05,noise:.22,broke:[.2,.04,0],paint:.2,petDay:.16, // how likely a day brings each
    wait:30*H,promise:[.7,.95,1],half:.4,back:.75,       // an answer is waited for so long; how likely a promised rent comes in full, and what comes if not; how likely a taped pipe leaks again
    grow:.002,growMost:.14,gain:1.15,least:.4,  // a home gains so much of its price a day, at most; what a buyer gives for a point well repaired; the least a home is worth, of what it cost
    fee:.08,now:.85,offers:[.88,.12],offer:8*H,stands:24*H,furniture:.65}, // the portal's share of a sale; what the agency gives at once; what buyers offer, how often one comes and how long the offer stands; what furniture left behind brings
  // ---- The car workshop in the old machine works in Kopli (B2232). A unit of work is an hour of one worker's work; pay is for an ordinary car.
  remont:{price:Math.round(4600*scale),cash:eur(260),rent:eur(46),people:2,comfy:9,quick:1.25,from:8,to:18,late:11,
    open:8,shut:22,gate:4,bays:3,more:{price:eur(650),most:1,rent:eur(12)}, // hours in which customers come, how many wait at the gate, lifts; one lift more
    town:{come:.1},come:[.32,.5],waits:6*H,first:30*60e3,next:.75,      // how likely a customer comes in an hour: at the worst name, and so much more at the best; how long they wait; how long before the staff take one by themselves; how much seldomer they do for each other firm of the owner's
    hour:eur(39),look:.3,                       // what an hour of work costs the customer; hours one of the staff needs to find a fault
    faults:{rihm:[eur(24),1.4],klots:[eur(38),1.6],laager:[eur(46),2.3],tuul:[eur(14),1],amort:[eur(52),2.2],pomm:[eur(9),.7],summuti:[eur(48),1.7],kilp:[eur(12),1],kuunal:[eur(20),1.2],kartul:[eur(5),.6],
      aku:[eur(58),.9],kaitse:[eur(11),.9],laadija:[eur(54),1.9],hiir:[eur(17),1],lehed:[eur(15),.9],voolik:[eur(22),1.4],paak:[eur(50),2],varv:[eur(26),3.5]}, // what the part costs, hours of work
    class:{vana:.85,tava:1,uhke:1.35},fancy:[62,.3],      // what a car of each class pays; from which name fancy ones come and how many of them
    part:{uus:{cost:1,pays:1.3,wait:2*H},vana:{cost:.4,pays:.88,wait:0,breaks:.3,hands:.2}},shelf:5,ahead:.78,ships:18*H, // a new part is waited for; a used one breaks again; new ones ordered ahead: how many fit, what they cost, how long they take
    level:{odav:.84,aus:1,krobe:1.32},due:{kiire:{time:5*H,pays:1.2},homme:{time:24*H,pays:1},aega:{time:60*H,pays:.93}},
    says:{odav:.07,aus:0,krobe:-.4},wants:{base:.88,name:.24,look:.07,again:-.22}, // how likely the customer agrees: at each price; at all, by the name, for each look over two, for a second offer
    looks:4,right:[.8,.1],        // places one may look at; how often the staff find the right fault, and how much more or less for a careful one or one who forgets
    late:{pays:.7,name:-3},over:eur(24),overTo:22, // handed over late; a car the staff stay for in the evening, and till when
    keys:25*60e3,                              // how long a finished car stands before the customer comes for it
    name:{right:1.4,odav:.8,krobe:-.7,back:-2.5,refuse:-7,refund:-.3,redo:1.2,gone:-.25,shady:-1.6},fameDays:9, // what each does to what people say; odav, krobe: the price they tell others of
    back:[14*H,26*H],stays:14*H,clumsy:.14,poor:.2, // when one comes again with the same trouble, and how long they insist; what a clumsy one or a careless hand adds
    hand:{day:8,least:9e3,off:.5},              // cars a day the owner repairs with their own hands, the least it takes, how much is done when every step went wrong
    shady:{share:[.07,.65],most:.36,pays:{number:1.75,kott:1.5},varv:eur(165),risk:[.38,.7],visit:[H,5*H],fine:eur(105),half:.4,papers:.75,coffee:.5,call:3}, // how many are like that, more so for a workshop known for it; what they pay; how likely an inspector asks; what it costs, less for an honest answer
    guests:{day:8,each:2,base:12,wear:9,part:.45}}, // other players' own cars: so many a day, the price in whole euros, how much of it the parts take
  tester:{price:eur(480),looks:2,right:.1},tolv:{price:eur(620),speed:1.33},riiul:{price:eur(340),shelf:5,ahead:.68},
  masin:{price:eur(700),speed:1.4},kylm:{price:eur(550),days:1},terrass:{price:eur(650),crowd:.28},
  robot:{price:eur(800),fault:.6},basin:{price:eur(600)},hoist:{price:eur(700),speed:1.35}
}
