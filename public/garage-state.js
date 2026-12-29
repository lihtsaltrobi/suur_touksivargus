// B2073: what the garage room (plugins/garaaz) needs of the phone's "Autod" (autod.js), without importing it: a plugin is
// loaded in node too (tests/plugin-loader.test.mjs), and autod.js needs the page. autod.js fills these in.
export const garage={view:()=>null,ask:()=>{},drive:()=>{}}
// B2074: the cars in the garage of a luxury home: one's own from the view, a host's as the server says them (homelock.js).
export const guests={cars:null}
export const carsIn=(id,guest)=>guest?guests.cars||[]:(garage.view()?.cars||[]).filter(c=>c.place===id&&!c.out)
