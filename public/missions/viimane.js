// B2111: the last evening of both roads: whoever one has met stands in one's own yard with a cup, says what they remember, and then one says how it ends.
// What is decided: ots. What may be chosen is weighed by the server (waste-clean-rules.js hints: seis). Each end is a short scene and one thing
// to do with one's own hands; what the yard shows afterwards is waste-firm-art.js.
import {inYard,yard} from '../waste-firm-places.js'
import {yardOpen} from '../waste-story-places.js'
import {some} from '../waste-story-people.js'
const own=(u,v,a)=>{const q=inYard(u,v);return {x:Math.round(q.x*100)/100,z:Math.round(q.z*100)/100,...a!==undefined&&{a:yard.a+a}}}
const v='vanahaerra',l='leida',k='kenno',o='kolk',a='asta',w='villem',s='saask',r='virve',j='kaja',b='arvo',m='mari',t='tootaja',PI=Math.PI
const fire={thing:'tynnituli',at:own(0,10.4)},clean=c=>!!c.hind,family=c=>!!c.amet,may=id=>c=>c.seis==='valik'?id!=='labidas':c.seis===id
const guests=[{who:r,at:own(-9,9.4,PI+.4)},{who:o,at:own(-4.6,12.2,PI-.2)},{who:a,at:own(4.6,12.2,PI+.2)},{who:s,at:own(9,9.4,PI/2+.6)},{who:m,at:own(8.6,-6.6,PI/2)}]
const ring=[own(-8,7.8),own(-4.2,10.4),own(4.2,10.4),own(7.6,8.4),own(7,-6.4)]
export const mission={
  id:'viimane',side:'prygi',owner:true,friend:60,title:'Viimane õhtu',line:'Kõik tulid õue. Igaühel on tass ja midagi meeles.',
  start:{...own(1,8,PI),label:'Oma õu, Silde tänav'},minutes:6,people:[1,4],pay:85,with:[t],
  bare:yardOpen,folk:some(v,l,k,o,a,w,s,r,j,b,m),
  steps:[
    {id:'ring',text:'Õues põleb tünn ja kõik on kohal',cp:own(1,6.4,PI),hour:20,show:[fire],stand:guests,do:[
      {kind:'use',text:'Räägi kõigiga, kes tulid',name:'tass',thing:'tass',verb:'Võta tass ja räägi',n:5,secs:6,spots:ring,
        talk:[{who:t,text:'Nad tulid ise. Ma ei kutsunud kedagi. Tasse on täpselt nii palju, kui vaja. See on kahtlane.'}],
        quips:{
          done0:[{who:r,when:c=>c.hind==='aus',text:'Ma lugesin täna kõik raamatud läbi. Igas on sama number. Ma nutsin teise raamatu ajal.'},{who:r,when:clean,text:'Raamat klapib. Hange ka, peaaegu. Ma panin selle „peaaegu“ eraldi kausta.'},{who:r,when:c=>c.raha==='virve',text:'Must raamat oli minu käes ja midagi ei läinud kaduma. Leida kontrollis. Kaks korda.'},{who:r,text:'Ma lugesin kõik raamatud läbi. Mõned lehed olid kapsaga koos.'}],
          done1:[{who:o,when:c=>c.streik==='ise',text:'Ma olen sinu vastu streikinud ja sinuga koos. Koos oli soojem.'},{who:o,when:c=>c.streik==='murdjad',text:'Sa tõid mulle bussitäie võõraid. Üks neist töötab nüüd minu juures. Hea poiss.'},{who:o,when:c=>c.jagu==='kolgi',text:'Sa andsid mu tänava ära. Üle minu salati. Ma tulin ikka. Ma ei tea, miks.'},{who:o,text:'Me alustasime ühe autoga. Sina läksid edasi. Mina läksin saia järele.'}],
          done2:[{who:a,when:c=>c.abi==='luik',text:'Sa tulid tormis minu juurde, enne kui enda juurde. Ma ei oska selle peale midagi halba öelda.'},{who:a,when:c=>c.villem==='palka',text:'Villem lehvitas mulle. Mustades kalossides. Ta ei ole mulle kunagi enne lehvitanud.'},{who:a,when:family,text:'Kartulisalati retsept. Ma küsin viimast korda. Ma olen nõus maksma.'},{who:a,text:'Sa võitsid. Ma ütlen seda ainult sellepärast, et siin on pime.'}],
          done3:[{who:s,when:c=>c.aeg==='hoiata',text:'Tol ööl helistas keegi. Ma vaatasin teises suunas. Seal oli ilus kuusk.'},{who:s,when:clean,text:'Mu laud on tühi. Üks daalia ja üks kruus. Ma ei tea, mida ma esmaspäeval teen.'},{who:s,when:c=>c.saatus==='saask',text:'Tädi töötab nüüd arhiivis. Ta helistab sealt ka. Harjumusest.'},{who:s,text:'Ma ei ole tööl. Ma olen lihtsalt naaber, kellel on märkmik. Head õhtut.'}],
          done4:[{who:m,when:c=>c.abi==='kool',text:'Lapse joonistus on sinust külmkapi peal. Kõrvad on nii suured, et uks ei lähe kinni.'},{who:m,when:c=>c.pidu==='rahvas',text:'Mul on see kotirull alles. Ma ei raatsi kasutada. See laulis kaasa.'},{who:m,text:'Kast tühi, tänav puhas, ja mina magan akna lahti. Rohkem ma inimeselt ei taha.'}]}}
    ]},
    {id:'kysimus',text:'Kõik jäid vait ja vaatavad sind',cp:own(1,6,PI),bring:true,hour:21,show:[fire],stand:[{who:r,at:own(-4.4,9.4,-PI/2+.3)},{who:o,at:own(-3,12,-.6)},{who:a,at:own(2.9,12.2,.6)},{who:s,at:own(4.4,9.6,PI/2-.3)},{who:m,at:own(0,13,0)}],do:[
      {kind:'choose',id:'ots',secs:150,text:'Tünn praksub. „No,“ ütleb Virve. „Mis sellest kõigest siis sai?“',options:[{id:'aukodanik',text:'Tühjad kastid ja puhas linn. Muud ei olegi vaja',when:may('aukodanik')},{id:'kuningas',text:'Minu linn. Minu kastid. Minu tünn',when:may('kuningas')},{id:'labidas',text:'Mitte midagi. Ma ehitasin selle liiva peale',when:may('labidas')}],
        talk:[{who:r,when:c=>c.seis==='labidas',text:'Ma pean sulle midagi näitama. Need on hoiatused. Me kirjutasime need üles. Neid on palju.'},{who:t,when:c=>c.seis==='labidas',text:'Me ütlesime sulle. Iga kord. Ma ei ütle seda nüüd uuesti. Näed, ei ütlegi.'},{who:a,when:c=>c.seis!=='labidas',text:'Ütle ära. Mul hakkab külm ja mul on valge mantel.'},{who:s,when:c=>c.seis!=='labidas',text:'Ma ei kirjuta seda üles. Pastakas on teises taskus.'}]}
    ]},
    {id:'pronks',text:'Hommikul on värava kõrval midagi lina all',when:c=>c.ots==='aukodanik',cp:own(-7,6.6,PI),bring:true,hour:12,show:[{thing:'linakast',at:own(-10.4,12.4,PI)}],stand:[{who:b,at:own(-8.2,11.4,PI+.3)},{who:j,at:own(-12.7,9.6,-PI/2-.5)},{who:m,at:own(-6.4,12.6,PI)},{who:r,at:own(-5,11.6,PI)}],
      scene:{at:own(-10.2,8,PI),told:'Linn kinkis sulle pronksist prügikasti ja aukodaniku paela. Abilinnapea pidas kõne ja unustas su nime.',
        cast:[{who:b,at:[-1.7,3],face:[0,-1.6]},{who:j,at:[2.4,1.9],face:[-1.7,3]},{who:m,at:[-3.4,2.6],face:[0,-1.6]}],
        shots:[{move:{from:{pos:[3.4,2.9,-2.6],look:[-.4,1.2,3.6]},to:{pos:[2.6,2.5,-.6],look:[-.6,1.3,3.6]}},dur:9},{cut:{pos:[-.3,1.75,1.3],look:[-1.9,1.55,3]},dur:12},{cut:{pos:[.6,2.2,5.6],look:[0,1.1,-1.6]},dur:9}],
        lines:[{who:b,text:'Kallid linlased! Täna austame inimest, kelle nime teab igaüks. Tema nimi on... teate küll.'},{who:m,text:'Me teame! Lase edasi!'},{who:b,text:'Ta tuli, kui kast oli täis. Ta läks, kui kast oli tühi. Kes meist oskab enamat?'},{who:j,text:'See oli hea lause. Kas te kirjutasite selle ise?'},{who:b,text:'Ei. Palun, tõmmake lina.'}]},do:[
      {kind:'use',text:'Tõmba lina maha',name:'lina',thing:'silt',verb:'Tõmba',n:1,secs:3,spots:[own(-9.4,10.2)],talk:[{who:b,text:'Trummi ei ole. Ma teen suuga. Prrrrr.'}]}
    ]},
    {id:'kast',text:'Lina on maas ja kast läigib',when:c=>c.ots==='aukodanik',cp:own(-7,6.6,PI),hour:12,show:[{thing:'pronkskast',at:own(-10.4,12.4,PI)}],stand:[{who:b,at:own(-8.2,11.4,PI+.3)},{who:j,at:own(-12.7,9.6,-PI/2-.5)},{who:m,at:own(-6.4,12.6,PI)},{who:r,at:own(-5,11.6,PI)}],do:[
      {kind:'hold',text:'Vaata oma kasti',secs:15,r:5,spots:[own(-8.6,8.8)],talk:[{who:r,text:'Pronks. Viissada kilo. Ma pean selle põhivaraks kirja panema.'},{who:t,text:'Kaas käib lahti! Keegi on sinna juba topsi visanud. Ma tühjendan ära.',wait:.3,keep:true}]}
    ]},
    {id:'kroon',text:'Kuuri ees ootab midagi läikivat',when:c=>c.ots==='kuningas',cp:own(1,-1,0),bring:true,hour:21.2,show:[{thing:'kroon',at:own(1.6,-8.6)}],stand:[{who:w,at:own(3.4,-8.2,PI-.5)},{who:a,at:own(5,-6.6,PI/2+.6)},{who:o,at:own(-1.8,-7.4,PI+.5)},{who:l,at:own(-3.6,-6.2,-PI/2-.7),when:family},{who:k,at:own(-5,-5.6,-PI/2-.6),when:family}],
      scene:{at:own(1.4,-4.6,0),told:'Villem tegi vanast tünnist krooni ja sinust sai prügikuningas. Asta ei kummardanud, aga ta parandas krooni sirgeks.',
        cast:[{who:w,at:[.7,2.2],face:[0,-1.6]},{who:a,at:[2.4,1.4],face:[0,-1.6]},{who:o,at:[-1.9,1.9],face:[0,-1.6]}],
        shots:[{move:{from:{pos:[-3.4,2.7,-2.9],look:[.4,1.2,2]},to:{pos:[-2.3,2.4,-1.7],look:[.5,1.3,2]}},dur:9},{cut:{pos:[-.6,1.8,.5],look:[1,1.7,2.2]},dur:10},{cut:{pos:[.4,2.6,4.4],look:[0,1.1,-1.6]},dur:9}],
        lines:[{who:w,text:'Ma tegin selle tünnist. Tünn oli vana. Servad ma lihvisin ära, et ei torkaks.'},{who:o,text:'Elagu kuningas! Kas kuningas maksab mulle selle tünni kinni? See oli minu tünn!'},{who:a,text:'Mina ei kummarda. Mul on selg. Aga see on sul viltu. Las ma panen.'},{who:w,text:'Nüüd on otse. Kuningas on päris otse.'}]},do:[
      {kind:'use',text:'Pane plekist kroon pähe',name:'kroon',thing:'vints',verb:'Pane kroon pähe',n:1,secs:3,spots:[own(1.2,-7)],talk:[{who:o,text:'Trummi ei ole. Ma löön kasti vastu. Põmm. Põmm.'}]},
      {kind:'hold',text:'Vaata oma linna',secs:15,r:5,spots:[own(1.4,-4.6)],talk:[{who:w,text:'Ma panen selle katusele. Sees on lamp. Kajakad näevad kaugelt.'},{who:l,when:family,text:'Leopold oleks rahul. Ta ei ütleks seda. Ta sööks ühe kotleti rohkem.',wait:.3},{who:t,text:'Kuningas. Homme kell kuus on kuningal Punase tänava ring. Ma lihtsalt meenutan.',wait:.3,keep:true}]}
    ]},
    {id:'labidas',text:'Hommikul on õu tühi ja vaikne',when:c=>c.ots==='labidas',cp:own(1,1,0),bring:true,hour:6.4,stand:[{who:o,at:own(-1,-7.2,PI)}],
      scene:{at:own(0,-3.6,0),told:'Kõik autod läksid võlgade katteks, üks jäi. Kolk tõi hommikul saia ja labida.',
        cast:[{who:o,at:[.4,2.4],face:[0,-1.6]}],
        shots:[{orbit:{center:[0,1,0],r:8,y:3.4,from:214,to:176},look:[0,.9,.6],dur:9},{cut:{pos:[-.9,1.7,.7],look:[.5,1.5,2.4]},dur:11},{cut:{pos:[1.7,2,4.4],look:[0,1,-1.6]},dur:8}],
        lines:[{who:o,text:'Tere hommikust. Ma tõin saia. Pool on sinu. Teise poole ma juba sõin.'},{who:o,text:'Autosid jäi üks. Lepinguid jäi üks. Aga labidas on hea. Tammest vars.'},{who:o,text:'Mina olen siin kohas seisnud neli korda. Siit on edasi ainult üks suund.'},{who:o,text:'Vasakule. Seal on hunnik.'}]},do:[
      {kind:'use',text:'Lükka õu puhtaks',name:'hunnik',thing:'labidas',verb:'Kaeva',n:3,secs:5,spots:[own(-6.6,-6.4),own(-9.6,-6.8),own(-8,8)],
        talk:[{who:o,text:'Selg sirgeks. Põlvedest. Nii. Sa ei ole seda unustanud.'}],quips:{done0:[{who:t,text:'Tere hommikust. Ma tulin ka. Palka ma täna ei küsi. Homme küsin.'}],done1:[{who:o,text:'Näed? Puhas nurk. Puhtast nurgast algab iga firma.'}],done2:[{who:t,text:'Telefon heliseb. Ühistu Sõbralik Trepikoda. Neil on kast täis.'}]}},
      {kind:'hold',text:'Söö sai lõpuni',secs:12,r:5,spots:[own(-.4,-5.2)],talk:[{who:o,text:'Homme on teisipäev. Teisipäev on hea päev alustamiseks. Esmaspäeval on liiga palju inimesi.'},{who:t,text:'Tuled? Ma soojendasin auto üles. Istme ka.',wait:.3,keep:true}]}
    ]}
  ]
}
