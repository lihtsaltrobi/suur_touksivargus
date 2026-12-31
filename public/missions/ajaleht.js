// B2111: the honest road, 3 „Ajaleht“: a journalist wants to know why proua Asta's bins are so white. One goes past the guards into the Swan's rented
// yard by the harbour, photographs three things and runs, with Väike Villem behind, who only wants to give back the lens cap. Then Kaja asks about
// oneself. What is decided: lugu.
import {at,ground} from '../waste-story-places.js'
import {some} from '../waste-story-people.js'
const Q=(u,v,a)=>at('sadam',u,v,a),k='kaja',w='villem',t='tootaja',PI=Math.PI
const car={id:'kaja',type:'Car',...Q(4.4,41,.4),color:0xf2c14e},by={who:k,at:Q(1.6,41.4,.1)}
const guards=[{way:[Q(-10,9),Q(7,9)]},{way:[Q(10,0),Q(10,8)]},{way:[Q(-13,0),Q(-13,8)]},{way:[Q(4.4,-2),Q(4.4,4)]},{way:[Q(9,11),Q(-2,11)]},{way:[Q(-8.6,4),Q(-8.6,-1)]}]
const lines={look:['Kas keegi astus klaasi peale?','Kass? Meil ei ole kassi. Kassid ei ole valged.'],chase:['Hei! Siin ei tohi pildistada! Siin on ilus!','Seis! Ma pean sulle bahillid andma!'],lost:['Läks. Ma ütlen prouale, et see oli kajakas.','Mulle ei maksta jooksmise eest.']}
export const mission={
  id:'ajaleht',side:'prygi',owner:true,friend:65,title:'Ajaleht',line:'Luige kastid on kahtlaselt valged. Ajakirjanik tahab teada, miks.',
  start:{...Q(1,38,PI),label:'Kastihoovi tee, sadam'},minutes:7,people:[1,4],pay:100,with:[t],
  solid:ground('sadam'),folk:some(k,w),
  steps:[
    {id:'kaja',text:'Kollase mantliga naine istub kollases autos',cp:Q(1,37,PI),hour:21,cars:[car],stand:[by],do:[
      {kind:'reach',text:'Mine ajakirjaniku juurde',at:Q(1.4,39),r:3,talk:[{who:k,text:'Kaja, ajaleht. Mul on hommikuks tühi lehekülg ja üks küsimus: miks on Luige kastid nii valged?'},{who:k,text:'Asta rendib nüüd Kastihoovi. Mind sealt visati välja. Viisakalt. Anti küpsis kaasa.',wait:.4}]}
    ]},
    {id:'hoov',text:'Luige hoovis on valvurid ja saladus',cp:Q(1,37,0),hour:21.3,cars:[car],do:[
      {kind:'sneak',text:'Hiili valvuritest mööda konteinerite vahele',name:'Luige valvur',to:{...Q(-4,-4.4),r:3},guards,n:[2,.6],range:14,lines,
        talk:[{who:k,text:'Kaamera on sul käes. Välku ära pane! Välk on see nupp, mis on kohe esimene.'},{who:t,text:'Mina hiilin sinu taga. Kui sa seisma jääd, siis ma ütlen „oi“.',wait:.6}]},
      {kind:'use',text:'Pildista kolm asja, mida Luik ei näita',name:'pilt',thing:'kaamera',verb:'Tee pilt',n:3,secs:4,spots:[Q(-3.4,-4.4),Q(2.6,-6.4),Q(-9.4,-4.2)],
        talk:[{who:t,text:'Tünnid. Valge värv. Nad ei pese kaste. Nad värvivad.',wait:.3}],
        quips:{done0:[{who:t,text:'„Kiirvalge, kuivab enne kui küsitakse.“ See on kirjas tünni peal.'}],done1:[{who:t,text:'Siin on kast kleebistega. „Pestud.“ „Peaaegu pestud.“'}],done2:[{who:t,text:'Raamatus on kaks veergu: „Lubasime“ ja „Heh“.'}]}}
    ]},
    {id:'valk',text:'Välk läks ikka lahti',cp:Q(1,37,0),hour:21.4,cars:[car],do:[
      {kind:'reach',text:'Võta kaamera kott konteineri juurest kaasa',at:Q(-3.4,-3.6),r:3.4,talk:[{who:t,text:'Oi. See oli see esimene nupp. Kõik nägid. Kajakad ka.'}]},
      {kind:'escape',text:'Jookse Kaja auto juurde, Villem tuleb järele',name:'Väike Villem',who:[w],from:Q(5,-3.6),n:1,speed:4.7,to:{...Q(1.4,38),r:4},
        talk:[{who:w,text:'Oota! Palun! Sul kukkus kaamera kork maha!',wait:.3},{who:t,text:'Ära vaata tagasi! Tal on midagi käes! Midagi väikest ja ümmargust!',wait:.3},{who:w,text:'See maksab kaheksa eurot! Ma nägin poes!',wait:2.5}]}
    ]},
    {id:'jutt',text:'Kajal on veel üks küsimus',cp:Q(1,37,PI),hour:21.6,cars:[car],stand:[by],do:[
      {kind:'reach',text:'Mine tagasi Kaja juurde',at:Q(1.4,39),r:3,talk:[{who:k,text:'Värv! Nad värvivad prügi valgeks! Sellest tuleb kaks lehekülge ja üks auhind.'}]},
      {kind:'choose',id:'lugu',secs:120,text:'„Ja nüüd sinust,“ ütleb Kaja. „Räägitakse, et sa istusid kunagi Vanahärra lauas.“',options:[{id:'tosi',text:'Räägi kõik ära, kast üheksa ja kotlet ka'},{id:'luik',text:'Räägi ainult Luigest'},{id:'vale',text:'Ütle, et sa ei ole teda kunagi näinud'}],
        talk:[{who:k,text:'Ma küsin kõigilt sama. Kes punastab, see räägib tõtt. Kes ei punasta, see on poliitik.'},{who:t,text:'Ta teab juba midagi. Ajakirjanikud küsivad ainult seda, mida nad teavad.',wait:.5}]},
      {kind:'use',when:c=>c.lugu==='tosi',text:'Kirjuta oma nimi loo alla',name:'leht',thing:'ringileht',verb:'Kirjuta alla',n:1,secs:5,spots:[Q(.2,39.4)],talk:[{who:k,text:'Oota. Aeglasemalt. Kotletis oli mikrofon? Ei? Kahju. Ma jätan koha.'}]},
      {kind:'hold',text:'Kuula, mis lehte läheb',secs:14,r:5,spots:[Q(1,38.6)],
        talk:[{who:k,when:c=>c.lugu==='tosi',text:'Pealkiri: „Ma vedasin kasti number üheksa.“ Sa ei jää ilusaks, aga sa jääd meelde.'},{who:k,when:c=>c.lugu==='luik',text:'Pealkiri: „Valge vale.“ Sinust on üks lause. Selles lauses on koma, mille järel ma ootasin.'},{who:k,when:c=>c.lugu==='vale',text:'Ei ole kunagi näinud. Hästi. Ma kirjutan täpselt nii, nagu sa ütlesid. Täpselt.'},
          {who:t,when:c=>c.lugu==='tosi',text:'Sa ütlesid mu nime ka. Ema lõikab selle välja ja paneb külmkapi peale.',keep:true},{who:t,when:c=>c.lugu==='luik',text:'Ta küsis sinu kohta ja sina vastasid Asta kohta. Ma märkasin. Tema ka.',keep:true},{who:t,when:c=>c.lugu==='vale',text:'Tal on kodus foto. Seal oled sina ja kotlet. Ma soovitaks helistada. Sa ei helista, eks?',keep:true}]}
    ]}
  ]
}
