// B2426: what is said when somebody is taken out of their car. Short, in their own voice; nobody is called names.
export const lines={
  scared:['Võta auto, võta auto!','Ära tee mulle haiget!','Ma lähen, ma juba lähen!','Appi! Keegi!','Ma ei vaadanudki sulle otsa!'],
  angry:['Hei! See on MINU auto!','Kas sa oled peast põrunud?!','Too kohe tagasi!','Selle eest sa veel vastad!','Liisingut maksad siis ka sina?!','Mul on seal lõunasöök!'],
  pleading:['Palun, ainult mitte autot…','Kuus makset on veel jäänud!','Räägime rahulikult, eks?','Laste tooliga koos? Palun…','Jäta vähemalt toidukott!'],
  holds:['Lase uksest lahti!','Ei anna!','Näpud eemale!','Uks jääb kinni!'],
  fights:['Ah sina tahad minu autot?!','Tule aga siia!','Vale auto valisid, sõber!','Kohe näitan sulle ust!'],
  officer:['Käed autost eemale!','Seis! Politsei autot ei võeta!','Nüüd sa küll eksisid autoga!'],
  cabbie:['Takso on tellitud, mitte kingitud!','Taksomeeter käib edasi, tea seda!'],
  trucker:['See koorem peab kell neli kohal olema!','Kaheksateist tonni ja sina siin!'],
  fare:['Ma maksin selle sõidu eest!','Kas see on nüüd see otsetee?','Ma jäin niigi hiljaks!','Üks täht! Kõigile!'],
  rider:['Mis siin toimub?!','Ma olin ainult kaasas!','Ma astun siis maha…'],
  gone:['Hoidke autovarast!','Ma jätsin number meelde!','Tagasi! Kohe!'],
  call:['Halloo, politsei? Mu auto läks just ära. Ilma minuta.','Politsei? Mul varastati auto. Jah, praegu. Jah, minu alt.'],
  free:['Ja ära rohkem tule!','Kao minema!','Seda ma arvasin.'],
  tired:['Aitab küll… Mul on tööpäev.','Hea küll. Mõlemad läheme nüüd koju.'],
  // B2443: on a bus: the driver, those who ride in it, and who waits at the stop.
  busScared:['Võta buss, mina ei tea midagi!','Rahulikult, rahulikult… ma lähen!','Võtmed on ees! Kõik on ees!'],
  busAngry:['See on LIINIbuss! Sellel on sõiduplaan!','Sul pole isegi kutsetunnistust!','Kes nüüd Mustamäele viib?!'],
  busGrip:['Roolist eemale!','Juhiga sõidu ajal ei räägita!','Siit ma ei tule!'],
  busPlead:['Ma lõpetan kell neli, palun…','Mul on graafik! Ainult graafik!','Palun, mitte see buss, see on puhas!'],
  busCall:['Dispetšer? Mul pole enam bussi.','Halloo, dispetšer? Jah, terve buss. Ei, mitte rikkis. Ära.'],
  ridersOut:['Appi, välja, välja!','Mu kott! Ei, las jääda!','Ma valideerisin ju!'],
  ridersCross:['Ma maksin selle sõidu eest!','Ja trammiga oleks nüüd kohal…','Kaebus läheb. Kirjalikult.'],
  films:['See läheb otse internetti.','Naerata, sa oled otse-eetris!','Ootame, ootame… niii, hea kaader.'],
  scolds:['Minu ajal varastati ainult õunu!','Kas su ema teab, mis sa teed?!','Häbi! Terve peatus vaatab!','Noor inimene, mina pean apteeki jõudma!'],
  stays:['Mina väljun järgmises.','Ma ei liigu. Minu peatus on järgmine.'],
  stayed:['Aitäh, just siin oligi vaja.','Näed, jõudsimegi. Head päeva!'],
  waits:['Kas see läheb ikka Mustamäele?','No tore. Jälle jääb ära.','Ja mina just ostsin pileti.'],
  ouch:['Ai! Nina!','Oeh…','No seda ma ei oodanud.']
}
// The n-th of a kind for the person with this number.
export const said=(kind,n,k=0)=>{const l=lines[kind]||lines.angry;return l[(Math.abs(Math.floor(n))+k)%l.length]}
