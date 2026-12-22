// B1326, B1328, B1333: how loud the wind, the tyres and the rain are and how they sound. Pure rules for whoosh.js.
// Each layer is noise through one filter: {gain, hz}. A layer that is not heard has gain 0.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const shade=(g,open,shut)=>open+(shut-open)*g
// Wheels: how much rubber meets the road, and whether the rider sits behind glass.
export const rides={Bolt:[.3,false],Moto:[.6,false],Bike:[.35,false],Cargo:[.5,false],Quad:[1.1,false],Skate:[.95,false],Solo:[.4,false],Car:[1,true],Sport:[1.15,true],Coupe:[1.15,true],Crossover:[1.2,true],SUV:[1.2,true],Estate:[1,true],Wagon:[1.05,true],Saloon:[1.05,true],Pemm:[1.08,true],Laada:[.95,true],Aiksamm:[.7,true],Aukude:[1.05,true],Toidujota:[1.12,true],Tosla:[1,true],Hiiluks:[1.25,true],Fantoom:[1.1,true],Van:[1.25,true],Truck:[1.4,true],Rig:[1.5,true],Timber:[1.5,true],Dozer:[1.55,true],Tank:[1.6,true],Tractor:[1.45,true]}
// B1887: skis and a snowboard hiss over the snow the same way.
const glides={Ski:[.42,false],Board:[.55,false]}
// What the tyres do on each surface (surface-rules.js): pitch of the rumble in Hz, its loudness, and the hiss over it.
export const roads={
  asphalt:[230,1,0,0],wet:[250,.9,2900,.55],slush:[360,.95,1900,.6],snow:[300,1.15,1200,.34],
  ice:[520,.5,3400,.12],grass:[150,1.35,700,.16],floor:[260,.9,0,0],
  // B1411: cobbles drum low and loud, gravel crunches with a rattle of grit, dirt rolls dull.
  cobbles:[120,1.6,900,.2],gravel:[280,1.3,2400,.5],dirt:[170,1.2,800,.14],
}
// speed in m/s as really travelled. blow: the wind of the weather, 0 to about 2. outside: under the open sky.
// cabin: how much of the cabin mix applies (cabin-rules.js, B1330), by default all of it behind glass.
export function hear({ride='',speed=0,kind='asphalt',rain=0,snow=false,blow=0,outside=true,ground=true,wreck=false,cabin,skid=0}={}){
  const [rubber,glass]=rides[ride]||glides[ride]||[0,false],v=Math.min(70,Math.abs(speed)||0),g=glass?clamp(cabin??1,0,1):0
  const air=outside?clamp(v/34,0,1.3)**1.6:0,open=ride?shade(g,1,.42):.85
  const roll=rubber&&ground&&!wreck?clamp(v/26,0,1.15)**.85*rubber:0,[hz,loud,hissHz,hiss]=roads[kind]||roads.asphalt
  const drops=outside&&!snow?clamp(rain,0,1):0
  return {
    // A walker hears the weather, a driver mostly the speed; behind glass both are dull.
    wind:{gain:outside?open*(.9*air+.11*blow*shade(g,1,.5)):0,hz:shade(g,330,210)+v*shade(g,15,7)+60*blow},
    tyre:{gain:.58*roll*loud*shade(g,.7,1),hz:hz*(1+v/70)},
    hiss:{gain:.42*roll*hiss*(1+2.5*skid),hz:hissHz||2000}, // B1887: skis across the way they go scrape
    // Rain rustles on the street and drums on a roof.
    rain:{gain:drops*shade(g,.34,.5),hz:2600*(640/2600)**g},
  }
}
export const layers={wind:['bandpass',.7],tyre:['bandpass',.8],hiss:['bandpass',.6],rain:['bandpass',.5]}
