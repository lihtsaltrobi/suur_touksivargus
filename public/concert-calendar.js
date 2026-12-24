// B1508: the concerts that come round by themselves, for the phone's Sündmused list (events.js) and anybody else who
// asks what is on (the start-place picker may list what plays now). Pure: each entry says where and, at server
// milliseconds ms, whether it plays (on) and when it next starts (next, server ms). A performer may be listed at
// several places at once; the list keeps them apart by id, not by who.
import {club,artist,concert,nextConcert} from './concerts.js'
import {stage as elva,acts,show as elvaShow,nextShow as elvaNext} from './plugins/hiphop/rules.js'
import {name as fireName,place as firePlace,site as fireSite,at as fireAt,upcoming as fireNext} from './kevadtuli-rules.js' // B883
import {name as stadiumName,band,middle as stadiumMiddle,evening as noepEvening,concertOn,nextShow as stadiumNext,price} from './stadium-rules.js'
import {show as evening,hall,marker as hallAt,startsAt as hallHour,showAt,nextShow as hallNext} from './plugins/rahvamaja/rules.js' // B1928

export const regulars=[
  {id:'singalong',who:evening+' · laula kaasa',where:hall,icon:'🎙',x:hallAt.x,z:hallAt.z,when:'iga linnaõhtu '+hallHour/60+'.00 · tasuta',
    on:ms=>!!showAt(ms),open:ms=>!!showAt(ms),next:ms=>hallNext(ms)},
  {id:'noep',who:band,where:stadiumName,icon:'🎤',x:stadiumMiddle.x,z:stadiumMiddle.z,when:'iga linnaõhtu 20–24 · pilet €'+price,
    on:ms=>concertOn(ms),open:ms=>!!noepEvening(ms),next:ms=>stadiumNext(ms)},
  {id:'madhouse',who:artist.name,where:club.name,icon:'🎶',x:club.x,z:club.z,when:'iga tund :45',
    on:ms=>!!concert(ms/1000)?.live,open:ms=>!!concert(ms/1000),next:ms=>nextConcert(ms/1000)*1000},
  {id:'elva',who:acts.map(a=>a.name).join(', '),where:'Elva hiphopifestival',icon:'♬',x:elva.x,z:elva.z,when:'iga veerand tund :08, :23, :38, :53',
    on:ms=>!!elvaShow(ms/1000)?.live,open:ms=>!!elvaShow(ms/1000),next:ms=>elvaNext(ms/1000)*1000},
  {id:'kevadtuli',who:fireName+' · lõke, ringtants ja vorst',where:firePlace,icon:'🔥',x:fireSite.x,z:fireSite.z,when:'iga tund :26 · too puid',
    on:ms=>fireAt(ms).phase!=='rest',open:ms=>fireAt(ms).phase!=='rest',next:ms=>fireNext(ms)},
]
// What plays at ms, for a list of "now on".
export const playing=ms=>regulars.filter(r=>r.on(ms))
// One line for the list: on now, or in how many minutes.
export function when(r,ms){
  if(r.on(ms))return 'käib praegu'
  const min=Math.max(1,Math.ceil((r.next(ms)-ms)/60e3))
  return 'algab '+(min<60?min+' min':Math.floor(min/60)+' h '+min%60+' min')+' pärast'
}
