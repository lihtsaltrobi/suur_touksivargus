// B2394: the people of „Valetuli“, the story of Hiiumaa (docs/series.md), all of them made up and grown up, and the ways it drives. Pure: the
// mission files take both from here. Ground: x,z of the game; a turns as rotation.y does.
const me=(model,o)=>({model,skin:0,hair:0,hairColor:0,gear:0,bag:3,jewel:0,tall:4,mass:6,...o})
export const cast={
  // Seventy-eight, a grey knot of hair and a cardigan: she pours the coffee at Heltermaa and decides who has earned it.
  hilja:{name:'Hilja',voice:'w2',look:1,profile:me(1,{hair:3,hairColor:6,fit:[7,8,4,2,1,2],tall:2,mass:6})},
  // An old fisherman; what he does not remember he makes up on the way.
  arved:{name:'Arved',voice:'m2',look:3,profile:me(0,{hair:0,hairColor:6,gear:3,fit:[7,7,1,2,2,2],tall:4,mass:10})},
  // A schoolteacher of sixty: she marks everything, also the weather.
  meeta:{name:'Meeta',voice:'w',look:1,profile:me(1,{hair:1,hairColor:4,fit:[9,3,1,5,1,2],jewel:1,tall:4,mass:5})},
  // Twenty-five, knows a short cut to everywhere.
  juss:{name:'Juss',voice:'m',look:2,profile:me(0,{skin:1,hair:5,hairColor:3,fit:[0,10,0,1,0,6],tall:6,mass:5})},
  // The keeper at Kõpu: practical; believes in lamp oil, not in ghosts.
  tornioie:{name:'Õie',voice:'w2',look:1,profile:me(1,{hair:2,hairColor:4,gear:0,fit:[10,3,1,3,2,2],tall:5,mass:7})},
  // The head of the volunteer rescuers: loved by everybody, first at every wreck.
  kand:{name:'Kapten Kand',voice:'m2',look:0,profile:me(0,{hair:0,hairColor:6,gear:4,fit:[10,6,1,3,2,2],tall:7,mass:12})},
  // One of his men: orange jacket, new boots, tells the time by lunch.
  poiss:{name:'Kandi poiss',voice:'m',look:2,profile:me(0,{skin:1,hair:2,hairColor:2,gear:4,fit:[10,6,1,3,2,2],tall:5,mass:8})},
  // The man of „Õudne Hiiumaa“, sights after dark for money.
  kaarel:{name:'Kaarel Pilt',voice:'m',look:2,profile:me(0,{hair:3,hairColor:1,fit:[5,7,1,2,1,2],bag:1,tall:5,mass:11})},
  // The baron of the legend; until he is seen he is a voice.
  parun:{name:'Hääl trepi alt',voice:'m2',look:0,profile:me(0,{hair:3,hairColor:6,fit:[9,2,1,2,2,2],tall:7,mass:4})}
}
// Those who come to Kaarel's dinner: everybody is called by the mask they wear (mission-mask-art.js).
export const masks=Object.fromEntries([['rebane','Rebane','m',0],['hunt','Hunt','m2',0],['kits','Kits','w2',1],['karu','Karu','m2',0],['janes','Jänes','w',1],['kurg','Kurg','w2',1],['okull','Öökull','m2',0],['ilves','Ilves','w',1],['poder','Põder','m',0],['hyljes','Hüljes','m2',0],['siil','Siil','w',1],['kukk','Kukk','m',0]]
  .map(([id,name,voice,model],i)=>[id,{name,voice,look:i%4,mask:id,profile:me(model,{skin:i%3,hair:model?1+i%3:i%4,hairColor:(i*3)%7,fit:[[9,7,10,5][i%4],[2,7,10,9][(i>>1)%4],1,i%6,1,2],tall:3+i%4,mass:5+(i*5)%7})}]))
export const some=(...ids)=>Object.fromEntries(ids.map(id=>[id,cast[id]]))

// From the quay of Heltermaa to the manor of Suuremõisa, the track that leaves it for the bog, and the last of the road to Kärdla harbour:
// the middle of the road, from the map the game is drawn by (© OpenStreetMap contributors, ODbL).
const out=[[-96633,63632],[-96705,63703],[-96769,63734],[-96796,63739],[-96840,63741],[-96893,63755],[-97060,63812],[-97152,63837],[-97238,63840],[-97280,63833],[-97318,63821],[-98400,63422],[-98478,63409],[-99343,63348],[-99454,63356],[-100298,63599],[-100353,63608],[-100441,63609],[-100514,63599],[-100559,63586],[-100651,63544],[-100717,63505]]
export const fork=[-100823,63436]
export const ways={
  quay:out.slice(0,18),
  before:[...out.slice(17),fork],
  track:[fork,[-100820,63426],[-100820,63417],[-100827,63398],[-100938,63280],[-101020,63204]],
  manor:[fork,[-101224,63169],[-101294,63116],[-101353,63060],[-101393,63061],[-101425,63046],[-101747,62839],[-101794,62814],[-101861,62790],[-101944,62777],[-102041,62778],[-102102,62781],[-102175,62795],[-102609,62950],[-102611,62959],[-102593,63001],[-102573,62998]],
  town:[[-111236,48619],[-111257,48613],[-111463,48526],[-111528,48508],[-111589,48485],[-111661,48426],[-111813,48318],[-112121,48161],[-112170,48143],[-112294,48111],[-112379,48083],[-112541,48055],[-112727,47973],[-112828,47906],[-112920,47819],[-112942,47807],[-113144,47731],[-113161,47737],[-113175,47766],[-113214,47744],[-113306,47724],[-113308,47688],[-113314,47666],[-113333,47626],[-113377,47552],[-113400,47541]]
}
