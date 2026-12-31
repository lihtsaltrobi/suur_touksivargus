// B2110: the family's road, 7 „Tühi tool“: Vanahärra gets up from his chair. What is decided: kasi2 (who sits beside one), kahtlus (how one looks for
// whoever talks: aloud, which quiets things for a while, or in silence, which gives a second sign).
import {at,ground} from '../waste-story-places.js'
import {some} from '../waste-story-people.js'
const A=(u,v,a)=>at('terrass',u,v,a),v='vanahaerra',l='leida',k='kenno',o='kolk',r='virve',t='tootaja',PI=Math.PI
const jaab=c=>c.virve==='jaab',all=[{who:v,at:A(-.4,-2.2,PI-.2)},{who:l,at:A(-3.3,-1.5,-PI/2),sit:true},{who:k,at:A(2.7,.9,PI-.5)},{who:o,at:A(3.9,-1.2,PI/2+.5)},{who:r,at:A(1.2,-1.7,PI/2+.3),when:jaab}]
const quiet=c=>c.kahtlus==='vaikselt'
export const mission={
  id:'istung3',side:'prygi',owner:true,friend:25,title:'Tühi tool',line:'Vanahärra tõusis püsti. Nelikümmend aastat ei ole keegi näinud, et ta seda teeks.',
  start:{...A(-.4,4.6,0),label:'Söökla Kolmas Kotlet, tagumine laud'},minutes:5,people:[1,4],pay:50,with:[t],gentle:true,hour:20,
  solid:ground('terrass'),folk:some(v,l,k,o,r),
  steps:[
    {id:'tool',text:'Laua taga on tühi tool',cp:A(-.6,3.6,0),stand:all,do:[
      {kind:'reach',text:'Mine tagumise laua juurde',at:A(-.7,.4),r:3,talk:[{who:v,text:'Mu põlved lähevad pensionile. Mina lähen koos nendega. Daaliad ootavad.'},{who:v,text:'Tool on sinu. Istu, enne kui Kenno istub.',wait:.6},{who:k,text:'Ma ei tahtnudki! Ma ainult katsusin seljatuge.',wait:.3}]},
      {kind:'use',text:'Istu Vanahärra toolile',name:'tool',thing:'taldrik',verb:'Istu',n:1,secs:4,spots:[A(-1.9,-.6)],talk:[{who:l,text:'Selg sirgu. Selles toolis ei küürutata.'}]},
      {kind:'answer',listen:true,text:'Vasta lauakaaslastele, igaüks tahab sinu kõrvale',most:3,lost:'Kolm inimest istus korraga ühele toolile. See ei pidanud vastu. Alustame uuesti.',asks:[
        {who:k,text:'Mina! Ma toon raha! Ja ma olen sinust pikem, see on parema käe puhul tähtis.',options:[{text:'Ja lärmi?',ok:true,who:k,say:'Lärm on tasuta. Lärm tuleb kaasa.'},{text:'Ja pagariäri?',ok:true,who:k,say:'Kust sa seda tead? Ära räägi emale. Ta teab.'}]},
        {who:l,text:'Mina olen seda perekonda juhtinud kolmkümmend aastat. Võiks juba palgalehel olla.',options:[{text:'Mida teie teeksite teisiti?',ok:true,who:l,say:'Vaiksemalt. Kõike vaiksemalt. Ja kell kümme magama.'},{text:'(Ole vait)',ok:true,wait:true,who:l,say:'Sa tead ise ka, eks.'}]},
        {who:o,text:'Mina olen kakskümmend aastat kahe kotiga elanud. Anna mulle üks kord võimalus.',options:[{text:'Kas sind saab usaldada?',ok:true,who:o,say:'Ei tea. Keegi ei ole proovinud.'},{text:'Mida sa oskad?',ok:true,who:o,say:'Odavam olla kui teised. See on ka amet.'}]}]},
      {kind:'choose',id:'kasi2',secs:120,text:'Kes istub sinu kõrvale?',options:[{id:'leida',text:'Leida: käsud käivad vaiksemalt'},{id:'kenno',text:'Kenno: käsud toovad rohkem, aga on kuulda'},{id:'kolk',text:'Kolk: talle antakse esimest korda võimalus'}]}
    ]},
    {id:'kes',text:'Keegi lauas räägib Sääsega',cp:A(-.6,3,0),stand:all,do:[
      {kind:'answer',listen:true,text:'Kuula, keda igaüks süüdistab',most:3,lost:'Süüdistati juba kokka ja daaliaid. Alustame uuesti.',asks:[
        {who:k,text:'See on Kolk! Ta toob saia. Kes toob saia, sellel on midagi varjata.',options:[{text:'Kas sul on tõend?',ok:true,who:k,say:'Sai! Sai ongi tõend!'},{text:'Sa ise räägid une pealt.',ok:true,who:k,say:'Aga ainult emaga!'}]},
        {who:o,text:'See on su töötaja. Vaikne inimene. Vaikne inimene kuulab, ja mis ta selle kuulatuga siis teeb?',options:[{text:'Viib prügi.',ok:true,who:o,say:'Just. Prügi seest leiab kõike.'},{text:'Aga sina?',ok:true,who:o,say:'Mina räägin kogu aeg. Mind ei kuula keegi.'}]},
        {who:t,text:'Mina ei ütle kellegi nime. Aga Kenno telefon on alati soe.',options:[{text:'Tal on ema.',ok:true,who:t,say:'Ema helistab iga kahe tunni tagant. Telefon on soe iga tund.'},{text:'(Ole vait)',ok:true,wait:true,who:t,say:'Ma tean. Me kõik kõlame praegu süüdi.'}]}],
        talk:[{who:v,text:'Nüüd kuula. Igaüks ütleb selle nime, kelle tooli ta endale tahab.'}]},
      {kind:'choose',id:'kahtlus',secs:120,text:'Kuidas sa edasi otsid?',options:[{id:'koik',text:'Löö rusikas lauale ja küsi kõigilt korraga'},{id:'vaikselt',text:'Ära ütle midagi. Küsi pärast Leidalt'}]},
      {kind:'hold',text:'Kuula, mis lauda jääb',secs:20,r:5,spots:[A(-1,1.6)],
        talk:[{who:k,when:c=>!quiet(c),text:'Ma tunnistan! Ma sõin eelmise salati ära! Rohkem ei ole midagi!'},{who:l,when:c=>!quiet(c),text:'Nüüd on ta ettevaatlik. Mõnda aega on vaikne. Aga targemaks me ei saanud.',wait:.4},
          {who:l,when:c=>quiet(c)&&c.vihje==='prillid',text:'Mu kooriõde istub politsei telefoni kõrval. Helistaja ütles: „Oota, teine kõne.“'},{who:l,when:c=>quiet(c)&&c.vihje==='sai',text:'Mu kooriõde istub politsei telefoni kõrval. Helistaja alustab: „Ma ei kaeba, aga.“'},{who:l,when:c=>quiet(c)&&c.vihje==='kinnas',text:'Mu kooriõde istub politsei telefoni kõrval. Helistaja ütles: „Head vahetust.“'},
          {who:v,text:'Sina annad nüüd käske. Üks kord päevas. Rohkem ei viitsi neist keegi.',wait:.4},{who:v,text:'Ja kui sul on jõuk, siis hoia oma rajooni. Oma rajoonis ei näe keegi midagi.',keep:true}]}
    ]}
  ]
}
