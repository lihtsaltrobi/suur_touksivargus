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
  ouch:['Ai! Nina!','Oeh…','No seda ma ei oodanud.']
}
// The n-th of a kind for the person with this number.
export const said=(kind,n,k=0)=>{const l=lines[kind]||lines.angry;return l[(Math.abs(Math.floor(n))+k)%l.length]}
