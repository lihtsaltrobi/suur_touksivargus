// B2308: what the site manager Valdur says on a building site (project-site.js), by what is being built. Pure, so that tools/voice-lines.mjs can read it.
export const words={
  permit:['Joonised on linnas laual. Hea, et tulid.','Naabritega sain räägitud.'],
  pit:['Vaata, vesi seisab. Panen teise pumba ka.','Põhi on kõva. Võib edasi minna.'],
  frame:['Poldid said üle keeratud. Tuul las tuleb.','Kraana on korras, trossid vahetasin ära.'],
  facade:['Selle nurga lasen uuesti tihendada.','Hea silm! Siit oleks vesi sisse tulnud.']}
export const idle='Osanikud käivad siin ehitust üle vaatamas.'
export const voiced=[...Object.values(words).flat(),idle].map(text=>({who:'Valdur',voice:'m',text}))
