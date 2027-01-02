// B1839: the phone's shared parts (docs/phone.md): every app is built from these and styled only by phone.css, so all
// views look and work alike. An app calls mount() for its home screen tile and its screen, fills the screen with cards,
// rows, fields and buttons from here, and the header with Back and Close comes from the phone itself (phone.js).
// Only DOM: no game imports, and nothing runs at load, so the server and the tests can import it.

// Line icons on a 24 px grid, one stroke width; a tile's icon has its app's name.
export const icons={
  // B2122: what the police know (known.js)
  otsitav:'M12 3l7.500 2.800v5.400c0 4.700-3 8-7.500 9.800-4.500-1.800-7.500-5.100-7.500-9.800V5.800zM12 8v4.500M12 15.600v.1',
  face:'M12 3.5c4 0 6.3 2.9 6.3 7.1 0 5-2.9 9.9-6.3 9.9s-6.3-4.9-6.3-9.9c0-4.2 2.3-7.1 6.3-7.1zM8.8 11h1.8M13.4 11h1.8M10 16c1.3.8 2.7.8 4 0',
  chat:'M4 5.500h16v10.500h-8.500l-4.500 3.500v-3.500H4zM8 9.500h8M8 12.500h5',
  mina:'M12 11.500a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20.500c0-4 3.300-6.500 7.500-6.500s7.500 2.500 7.500 6.500z',
  ratas:'M6 19.500a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 19.500a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 16.500l3.500-7.500h6l2.500 7.500M9.500 9l3.500 7.500 2.500-7.500M15.500 9l-.700-3.500h2.700M8 7.500h3',
  clothes:'M8.5 4L4 6.5l1.6 4 2-.8V20h8.8V9.7l2 .8 1.6-4L15.500 4c-.7 1.500-2 2.300-3.500 2.300S9.200 5.500 8.500 4z',
  car:'M4 16.500v-4l1.700-1 1.800-4.500h9l1.800 4.500 1.700 1v4zM6 11.500h12M7.800 16.500a1.700 1.700 0 1 0 0 .1M19.600 16.500a1.700 1.700 0 1 0 0 .1',
  plates:'M3 7h18v7H3zM6 9v3M8.500 9h2v3h-2zM14 12l1.500-3 1.500 3M8 18h8M10 21h4',
  plate:'M3 8h18v8H3zM6.500 10.500v3M9.500 10.500v3h2v-3zM14.500 13.500l1.500-3 1.500 3',
  weapon:'M3.500 8h16v3.500h-8l-1 2.500H8.200l-1 4.500H3.800L5.500 11.500h-2z',
  company:'M8 11a2.800 2.800 0 1 0 0-5.600A2.800 2.800 0 0 0 8 11zM16 11a2.800 2.800 0 1 0 0-5.600 2.800 2.800 0 0 0 0 5.600zM2.800 19c.3-3 2.300-5 5.200-5 1.700 0 3.100.7 4 1.900.9-1.200 2.300-1.900 4-1.900 2.900 0 4.900 2 5.200 5',
  messages:'M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-5 4v-4.05A2.5 2.5 0 0 1 4 13.5z',
  sight:'M4 5.500h16v13H4zM8 18.500v-7l2-3 2 3v7M14.500 12h2.500M14.500 15h2.500', // B2411
  camera:'M4 8.5A1.5 1.5 0 0 1 5.5 7H8l1.5-2.5h5L16 7h2.5A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5zM15.3 12.8a3.3 3.3 0 1 1-6.6 0 3.3 3.3 0 0 1 6.6 0z',
  wall:'M4 6.5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4.3 16.5l4.2-4 3.5 3.5 3-2.8 4.7 4.3M16.6 8.8a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 0 1 2.4 0z',
  math:'M4.5 7.5h6M7.5 4.5v6M14 7.5h5.5M5.3 14.3l4.4 4.4M9.7 14.3l-4.4 4.4M14 15h5.5M14 18.2h5.5',
  friends:'M9 11.5a3.25 3.25 0 1 0 0-6.5 3.25 3.25 0 0 0 0 6.5zM3.3 19c.3-3 2.7-4.8 5.7-4.8s5.4 1.8 5.7 4.8M15.5 5.3a3.1 3.1 0 0 1 0 6M17.3 14.6c1.9.7 3.1 2.2 3.4 4.4',
  alerts:'M12 4.5 20.5 19h-17zM12 10v4M12 16.5v.1',
  bankapp:'M4 9.5l8-5 8 5zM6 12.5V17M10 12.5V17M14 12.5V17M18 12.5V17M4 20h16',
  bourse:'M4 4.5v13a2 2 0 0 0 2 2h14M8 14.5l3.5-4 3 2.5L20 7M16.5 7H20v3.5',
  election:'M4.5 12.5h15V19a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1zM8 12.5v-8h8v8M10.2 8.3l1.4 1.4L14 7.1',
  events:'M4.5 7.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2zM4.5 10.5h15M8.5 3.5v4M15.5 3.5v4',
  'food-bolt':'M4.5 10.5C4.5 7 7.8 5 12 5s7.5 2 7.5 5.5zM4 14h16M5 17.5h14a2.5 2.5 0 0 1-2.5 2h-9a2.5 2.5 0 0 1-2.5-2z',
  'food-wolt':'M4 7.5c5-3 11-3 16 0L12 20.5zM5.3 9.8c4.4-2.3 9-2.3 13.4 0M10.3 13v.1M13.7 12.7v.1M12 16v.1',
  jouk:'M4.5 4.5l3.5 3.5h8l3.5-3.5v9c0 4-3.3 6.5-7.5 6.5s-7.5-2.5-7.5-6.5zM8.5 12.5h2M13.5 12.5h2M10.5 16.5h3',
  kaup:'M4.5 8.5h15v11h-15zM4.5 8.5l2-4h11l2 4M9.5 8.5v4h5v-4', // B2255
  aed:'M12 21c-4-1.500-6-4.500-6-8 0-2 1.500-3.500 3.500-3.500 1 0 1.900.4 2.500 1 .6-.6 1.500-1 2.500-1 2 0 3.500 1.500 3.500 3.500 0 3.500-2 6.500-6 8zM12 10.500V6M12 6c0-2 1.500-3 3.500-3 0 2-1.500 3-3.500 3zM12 8c0-1.700-1.300-2.700-3-2.700 0 1.700 1.300 2.700 3 2.700z',
  firma:'M4.5 20V9.5L12 5l7.5 4.5V20M9 20v-5.5h6V20M9 11h6', // B2086
  brigaad:'M6 20.5V4M6 5c4-2 7 2 12.5 0v8.5c-5.5 2-8.5-2-12.5 0',
  insure:'M12 3.8l7 2.7v5c0 4.2-2.8 7.2-7 8.8-4.2-1.6-7-4.6-7-8.8v-5zM8.8 12l2.3 2.3 4.2-4.4',
  jasper:'M19.5 7.5a4.5 4.5 0 0 1-6 5.6L7 19.6A1.9 1.9 0 0 1 4.3 16.9l6.5-6.5a4.5 4.5 0 0 1 5.6-6L13.8 7l.6 2.5 2.5.6z',
  post:'M4 7.5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4.6 7.5l7.4 6 7.4-6',
  news:'M4.5 5.5h11v12a2 2 0 0 0 2 2h-11a2 2 0 0 1-2-2zM15.5 9.5h4v8a2 2 0 0 1-4 0M7.5 9h5M7.5 12.5h5M7.5 16h5',
  // B2412: the books of nature on the page Mina
  bird:'M3 11.500l3.500-1.500A4 4 0 0 1 14 8.500c1.500 2 3.500 3.500 7 4-1.500 3.500-4.500 5-8 5-4 0-6.500-2.500-6.500-7.500M10.500 17.500V21M14 17.300V21M9.500 9v.1',
  beast:'M6 9.200a1.500 2 0 1 0 .1 0zM10 5a1.500 2 0 1 0 .1 0zM14 5a1.500 2 0 1 0 .1 0zM18 9.200a1.500 2 0 1 0 .1 0zM12 12c2.200 0 4.800 3 4.800 5.200 0 1.600-1.200 2.300-2.400 2.300-.9 0-1.500-.4-2.400-.4s-1.500.4-2.400.4c-1.200 0-2.400-.7-2.400-2.300C7.200 15 9.800 12 12 12z',
  wreck:'M5 15l3-8 3 7M3.500 14.500l15-3.500-2 6.500c-3 1.500-8 1.500-11 0zM3 21.500c1.500-1 3-1 4.500 0s3 1 4.500 0 3-1 4.500 0 3 1 4.500 0',
  fish:'M3.5 12c2.6-4 6-5.6 9-5 2.3.4 4 2 5 3.5l3-2.5v8l-3-2.5c-1 1.5-2.7 3-5 3.5-3 .6-6.4-1-9-5zM8 11.2v.1',
  medal:'M8 3.500l4 6 4-6M12 20.500a5.500 5.500 0 1 0 0-11 5.500 5.500 0 0 0 0 11zM12 13v4',
  run:'M14.500 6a1.700 1.700 0 1 0 0-3.400 1.700 1.700 0 0 0 0 3.400zM6 11l3.500-3 4 1-2.500 5 3.500 2.500v5M11 14l-2 4H4.500M13.500 9l2 2.500H19',
  ski:'M13 6.500a1.700 1.700 0 1 0 0-3.400 1.700 1.700 0 0 0 0 3.400zM7 9l5-.500 2 4-3 3 3.500 2.500M3 16.500l17 4.500M8 9l-2.500 4',
  gym:'M3 9.500v5M6 7v10M18 7v10M21 9.500v5M6 12h12',
  scores:'M8 4.5h8V10a4 4 0 0 1-8 0zM8 6H4.8c0 3 1.2 4.6 3.4 5M16 6h3.2c0 3-1.2 4.6-3.4 5M12 14v3.5M8 20h8M9.5 20c0-1.6 1-2.5 2.5-2.5s2.5.9 2.5 2.5',
  story:'M12 7c-2-1.6-4.6-2-8-2v13c3.4 0 6 .4 8 2 2-1.6 4.6-2 8-2V5c-3.4 0-6 .4-8 2zM12 7v13',
  taxi:'M5 11.5l1.6-4a2 2 0 0 1 1.9-1.3h7a2 2 0 0 1 1.9 1.3l1.6 4M4 17v-3.5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2V17zM6 17v2.2M18 17v2.2M7.5 14.2h.1M16.4 14.2h.1M10 3.5h4',
  autod:'M5 11.5l1.6-4a2 2 0 0 1 1.9-1.3h7a2 2 0 0 1 1.9 1.3l1.6 4M4 17v-3.5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2V17zM6 17v2.2M18 17v2.2M7.5 14.2h.1M16.4 14.2h.1M10 3.5h4', // B2066: cars of one's own
  kulud:'M6 3.5h12v17l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4-2 1.4zM9 8h6M9 11.5h6M9 15h3.5', // B2254: what one's things cost, a bill
  elaks:'M7 3.5h7.5L19 8v12.5H7zM14.5 3.5V8H19M9.5 12h6M9.5 15h6M9.5 18h3.5', // B2135: e-Laks, a tax form
  heli:'M4 5h14M11 5v3M6.5 15.5c-1.2-4.5 1-7.5 5-7.5 3.6 0 6 2.4 6.4 6 .1 1-.6 1.5-1.5 1.5zM6.6 12.5 2.5 10.5V8M8 18.5h10M10 15.5v3M15 15.5v3', // B2069
  boat:'M3.5 14.5h17l-2.2 4.5H6.2zM7 14.5l2-4h6l1.5 4M10.5 10.5V6h3v4.5M3 21.5c1.5-1 3-1 4.5 0s3 1 4.5 0 3-1 4.5 0 3 1 4.5 0',
  explorer:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.6 8.4l-2.1 5.1-5.1 2.1 2.1-5.1z',
  check:'M5 12.5l4.5 4.5L19 7.5',
  route:'M6 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 18h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7',
  towns:'M12 20.5c4-4.2 6.5-7.3 6.5-10.5a6.5 6.5 0 0 0-13 0c0 3.2 2.5 6.3 6.5 10.5zM14.3 10a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 0 1 4.6 0z',
  uksematt:'M6 20V4.5h12V20M3.5 20h17M14.6 12.3v.1M9 8h6',
  codriver:'M4 6.5l5-2 6 2 5-2v13l-5 2-6-2-5 2zM9 4.5v13M15 6.5v13M11 14l1.5-3 1.5 1.5',
  jobs:'M6.5 4.5h11a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 18V6a1.5 1.5 0 0 1 1.5-1.5zM8.3 9l1 1 1.8-2M8.3 14.7l1 1 1.8-2M13.3 9.2h2.7M13.3 14.9h2.7',
  work:'M4 9.5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM9 7.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v1.5M4 13h16M12 12v2',
  back:'M15 5l-7 7 7 7',next:'M9.5 6l6 6-6 6',close:'M6.5 6.5l11 11M17.5 6.5l-11 11',check:'M5 12.5l4.5 4.5L19 7.5',send:'M12 19V5.5M6 11.5l6-6 6 6',
  in:'M12 5v13M6.5 12.5l5.5 5.5 5.5-5.5',out:'M12 19V6M6.5 11.5L12 6l5.5 5.5',plus:'M12 5v14M5 12h14',
  drop:'M12 4c3.6 4 5.5 6.9 5.5 9.7a5.5 5.5 0 0 1-11 0C6.5 10.9 8.4 8 12 4z',clock:'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0zM12 7.5V12l3 2',
  coin:'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0zM12 8v8M9.5 10h5M9.5 14h5',route:'M20 4L4 11l7 2 2 7z',search:'M16.5 10.5a6 6 0 1 1-12 0 6 6 0 0 1 12 0zM15 15l5 5',
  house:'M4.5 11.5L12 5l7.5 6.5M6.5 10v9.5h11V10M10 19.5v-5h4v5',street:'M8 4L5 20M16 4l3 16M12 5v2.5M12 11v2.5M12 16.5V19',
  city:'M4 20V9h6v11M10 20V4.5h9V20M3 20h18M13 8h3M13 12h3M13 16h3M6.5 12.5h1M6.5 16h1',
  heart:'M12 19.5C6.5 15.5 4 12.7 4 9.5A4 4 0 0 1 12 8a4 4 0 0 1 8 1.5c0 3.2-2.5 6-8 10z',
  phone:'M6 4.5h3l1.5 4-2 1.5a11 11 0 0 0 5.5 5.5l1.5-2 4 1.5v3a1.5 1.5 0 0 1-1.6 1.5C10.5 19 5 13.5 4.5 6.1A1.5 1.5 0 0 1 6 4.5z',
  bulb:'M9.5 17h5M10 20h4M8.5 14a5.5 5.5 0 1 1 7 0c-.7.6-1 1.5-1 3h-5c0-1.5-.3-2.4-1-3z',play:'M8.5 5.5v13l10-6.5z',mug:'M6.5 8h9v11.5h-9zM15.5 10.5h2.2a1.8 1.8 0 0 1 1.8 1.8v2.4a1.8 1.8 0 0 1-1.8 1.8h-2.2M9.5 11.5v4.5M12.5 11.5v4.5M6.5 8c0-2 1.5-3 3-3 .8-1 3-1.2 4 .2 1.5 0 2 1.3 2 2.8',star:'M12 4.5l2.3 4.8 5.2.7-3.8 3.6.9 5.2-4.6-2.5-4.6 2.5.9-5.2L4.5 10l5.2-.7z',
  vilks:'M8 3.5h8a2.5 2.5 0 0 1 2.5 2.5v12a2.5 2.5 0 0 1-2.5 2.5H8A2.5 2.5 0 0 1 5.5 18V6A2.5 2.5 0 0 1 8 3.5zM10.3 8.7v6.6l5-3.3z',
  shop:'M5 10.5v9h14v-9M4 10.5l1.5-5.5h13L20 10.5zM10 19.5V15h4v4.5',
  veod:'M3.5 6.5h10.5v9.5H3.5zM14 9.5h3.7l2.8 3.2V16H14M6 19.5a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4zM10 19.5a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4zM17 19.5a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4z', // B2113
  maine:'M12 3.5l8.5 6.2-3.2 10H6.7l-3.2-10zM12 8.2l4.2 3-1.6 5H9.4l-1.6-5z', // B2120
  proovi:'M12 3.500l2.500 5.300 5.800.800-4.200 4 1 5.800-5.100-2.800-5.100 2.800 1-5.800-4.200-4 5.800-.800zM12 9.500v3.500M12 15.300v.1', // B2457
  kohver:'M4 8.5h16v10.5H4zM9 8.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v2.5M4 13h16M12 11.8v2.4', // B2117
  snow:'M12 3.5v17M4.6 7.7l14.8 8.6M19.4 7.7L4.6 16.3M9.8 4.8L12 7l2.2-2.2M9.8 19.2L12 17l2.2 2.2', // B2106
  bin:'M4.5 7h15M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5' // B2108
}
const NS='http://www.w3.org/2000/svg',made=new Map()
export function icon(name){
  let s=made.get(name)
  if(!s){
    s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('class','ph-i');s.setAttribute('aria-hidden','true')
    const d=document.createElementNS(NS,'path');d.setAttribute('d',icons[name]||icons.star);s.append(d);made.set(name,s)
  }
  return s.cloneNode(true)
}

// An element with classes and children (text, elements; null and false are left out).
export const el=(tag,cls,...kids)=>{const e=document.createElement(tag);if(cls)e.className=cls;e.append(...kids.filter(k=>k!=null&&k!==false&&k!==''));return e}
// Up to two letters for a person, a coin or a shop without a picture.
export const initials=s=>{const w=String(s||'').split(/[\s-]+/).filter(Boolean);return ((w[0]?[...w[0]][0]:'')+(w[1]?[...w[1]][0]:'')).toUpperCase()||'?'}

// ---- Buttons. kind: '' (secondary), 'go' (primary: one in a view or a card), 'bad' (danger), 'plain' (text only), and 'sm'.
export function button(text,fn,kind='',iconName){
  const b=el('button','ph-btn '+kind,iconName&&icon(iconName),el('span','',text));b.type='button';b.onclick=fn;return b
}
export const label=(b,text)=>{b.querySelector('span').textContent=text} // new text, the icon stays
export function iconButton(name,title,fn){const b=el('button','ph-iconbtn',icon(name));b.type='button';b.title=title;b.setAttribute('aria-label',title);b.onclick=fn;return b}
// A picture, a card or anything else that is pressed as a whole; the class gives its look.
export function press(cls,fn,...kids){const b=el('button',cls,...kids);b.type='button';b.onclick=fn;return b}
export const actions=(...kids)=>el('div','ph-actions',...kids)
// One of a few choices: items [{id,text,sub}], on: the chosen id. wrap: as many lines as they need.
export function segmented(items,on,pick,{wrap=false,label}={}){
  const box=el('div','ph-seg'+(wrap?' wrap':''));box.setAttribute('role','group');if(label)box.setAttribute('aria-label',label)
  for(const q of items){const b=el('button','',el('span','',q.text),q.sub&&el('small','',q.sub));b.type='button';b.setAttribute('aria-pressed',q.id===on);b.onclick=()=>pick(q.id);box.append(b)}
  return box
}

// One of a few pictures or colours: items [{id,name,look}], look: a colour or an element.
export function swatches(items,on,pick){
  const box=el('div','ph-swatches');box.setAttribute('role','group')
  for(const q of items){
    const b=el('button','',typeof q.look==='string'?null:q.look);b.type='button';b.title=q.name;b.setAttribute('aria-label',q.name);b.setAttribute('aria-pressed',q.id===on)
    if(typeof q.look==='string')b.style.background=q.look
    b.onclick=()=>pick(q.id);box.append(b)
  }
  return box
}

// ---- Fields. A name (label) is always given: shown above by field(), or only read out.
export function input(o={},label){const i=Object.assign(el('input','ph-input'),{autocomplete:'off'},o);if(label)i.setAttribute('aria-label',label);return i}
export function number(label,value,o={}){return input({type:'number',min:'1',step:'1',inputMode:'numeric',placeholder:label,value:value||'',...o},label)}
// A number with its unit before it: € and the amount.
export const euros=(label,value,o)=>{const i=number(label,value,{placeholder:'0',...o}),box=el('span','ph-unit',el('span','','€'),i);return {box,input:i}}
export function select(options,label){ // options: [value,text]
  const s=el('select','ph-input');if(label)s.setAttribute('aria-label',label)
  for(const [value,text] of options)s.append(Object.assign(el('option','',text),{value}))
  return s
}
export const textarea=(o={})=>Object.assign(el('textarea','ph-input'),o)
export const field=(name,...inputs)=>el('label','ph-field',el('span','',name),...inputs)
export const inline=(...kids)=>el('div','ph-inline',...kids) // an input with its buttons on one line

// ---- Content.
export const card=(...kids)=>el('div','ph-card',...kids)
export const heading=(text,extra)=>el('h4','ph-h',el('span','',text),extra&&(typeof extra==='string'?el('small','',extra):extra))
export const text=s=>el('p','ph-text',s)
export const note=(s,kind='')=>el('p','ph-note '+kind,s)
export const chip=(s,kind='')=>el('span','ph-chip '+kind,s)
// The one number of a view: what it is, how much, and a line about it.
export const figure=(name,value,sub,extra)=>el('div','ph-figure',el('small','',name),el('b','',value),extra,sub&&el('span','',sub))
// Name and value pairs, the values lined up at the right.
export const facts=(...pairs)=>el('dl','ph-facts',...pairs.filter(Boolean).flatMap(([k,v])=>[el('dt','',k),el('dd','',v)]))
export function bar(part,color){const i=el('i');i.style.width=Math.max(0,Math.min(100,part*100))+'%';if(color)i.style.background=color;return el('div','ph-bar',i)}
// B2028: a limit the server keeps: its name, how much is used of how much, and a line about it. plus: what the choice at
// hand would add. fmt writes both numbers; over: more than allowed, in the colour of a warning.
export function limit(name,used,of,{plus=0,fmt=n=>n.toLocaleString('et-EE'),sub}={}){
  const over=used+plus>of,b=bar(used/of)
  if(plus>0){const i=el('i','plus');i.style.left=Math.min(100,used/of*100)+'%';i.style.width=Math.max(0,Math.min(100-used/of*100,plus/of*100))+'%';b.append(i)}
  return el('div','ph-limit'+(over?' over':''),el('div','',el('span','',name),el('b','',fmt(used+plus)+' / '+fmt(of))),b,sub&&el('small','',sub))
}
// B2035: rows of short texts under their names, the first column at the left and the rest at the right.
export const table=(names,rows)=>{
  const line=(tag,cells)=>el('tr','',...cells.map(c=>el(tag,'',c)))
  return el('table','ph-table',el('thead','',line('th',names)),el('tbody','',...rows.map(r=>line('td',r))))
}
export const total=(name,value)=>el('div','ph-total',el('span','',name),el('b','',value)) // the last line of a sum
// A sheet that slides over the bottom of an app's view: [the veil that closes it, the sheet]. Put both last in the app's box
// with redraw(), which keeps what lies under them out of reach.
export function sheet(title,shut,...kids){
  const v=el('div','ph-veil');v.onclick=shut
  const s=el('div','ph-sheet',el('div','ph-sheethead',el('b','',title),button('Loobu',shut,'plain')),...kids);s.setAttribute('role','group');s.setAttribute('aria-label',title)
  return [v,s]
}
// New content in an app's box with the focus where it was (a gamepad and the Tab key move by it) and a field's caret.
// An element says who it is with keyed(); without one the focus stays in its place in the order.
export const keyed=(e,k)=>{e.dataset.key=k;return e}
const stops=box=>[...box.querySelectorAll('button,input,select,textarea')].filter(e=>!e.disabled&&!e.closest('[inert]'))
export function redraw(box,...kids){
  const a=document.activeElement,had=box.contains(a),key=a?.dataset?.key,at=had?stops(box).indexOf(a):-1,caret=had&&a.matches('input')?a.selectionStart:null
  const was=box.querySelector(':scope>.ph-sheet'),at0=was?.scrollTop // B2037: the same sheet drawn again stays where it was read
  box.replaceChildren(...kids.filter(Boolean))
  const top=box.querySelector(':scope>.ph-sheet')
  if(at0&&top?.getAttribute('aria-label')===was.getAttribute('aria-label'))top.scrollTop=at0
  for(const e of box.children)e.inert=!!top&&e!==top&&!e.matches('.ph-veil')
  if(!had)return
  const next=key&&stops(box).find(e=>e.dataset.key===key)||stops(box)[Math.min(at,stops(box).length-1)]
  next?.focus({preventScroll:true})
  if(caret!=null&&next?.matches('input'))try{next.setSelectionRange(caret,caret)}catch{} // a number field has none
}
export const avatar=(name,color)=>{const a=el('span','ph-ava',initials(name));if(color)a.style.setProperty('--app',color);return a}
export const lead=name=>el('span','ph-lead',icon(name))
// A list row: lead (an element or an icon's name), title, sub, value, under (below the value); fn makes it a button.
export function row({lead:l,title,sub,value,under,fn,cls=''}){
  const r=el(fn?'button':'div','ph-row '+cls,l&&(typeof l==='string'?lead(l):l),el('span','ph-main',el('b','',title),sub&&el('small','',sub)),
    (value!=null||under)&&el('span','ph-side',value!=null&&(typeof value==='object'?value:el('b','',value)),under&&el('small','',under)))
  if(fn){r.type='button';r.onclick=fn}
  return r
}
// B2457: what to do, step by step, each [text or {key}…]: a key of the device stands as a cap (no kbd: gamepad.js puts its own
// marks in those). And a choice of pictures with a word under each,
// two beside each other: items {id, icon, name, sub}.
export const steps=(...all)=>el('ol','ph-how',...all.map(s=>el('li','',el('span','',...s.map(q=>typeof q==='string'?q:el('i','ph-key',q.key))))))
export const picks=(items,pick)=>el('div','ph-picks',...items.map(q=>keyed(press('',()=>pick(q.id),lead(q.icon),el('b','',q.name),q.sub&&el('small','',q.sub)),'pick:'+q.id)))
export const list=(...rows)=>el('div','ph-list',...rows)
// B2361: says what will be here and how it gets here; do is the button that gets it here, where there is one.
export const empty=(iconName,title,sub,act)=>el('div','ph-empty',lead(iconName),el('b','',title),sub&&el('p','',sub),act)

// The app's tile on the home screen and its screen, hidden until it is opened. {tile,box}; then phoneApp.addApp(name,{title,el:box,show}).
export function mount(name,text,id=name+'App',title=text){
  const tile=el('button','',text);tile.type='button';tile.dataset.app=name;tile.setAttribute('aria-pressed','false');tile.title=title
  document.getElementById('phoneApps').append(tile)
  const box=el('div','app');box.id=id;box.lang='et';box.hidden=true
  document.getElementById('contacts').before(box)
  return {tile,box}
}
