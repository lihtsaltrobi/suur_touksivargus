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
    lateMost:6,drop:.1,fameDays:14,famePay:.2, // days of fines at most; the cost of giving an order up; how slowly people forget; what a good name adds
    weld:{units:.8,day:8,finds:.3}},          // a seam welded by the owner in the hall, so many a day
  robot:{price:eur(800),fault:.6},basin:{price:eur(600)},hoist:{price:eur(700),speed:1.35}
}
