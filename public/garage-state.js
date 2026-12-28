// B2073: what the garage room (plugins/garaaz) needs of the phone's "Autod" (autod.js), without importing it: a plugin is
// loaded in node too (tests/plugin-loader.test.mjs), and autod.js needs the page. autod.js fills these in.
export const garage={view:()=>null,ask:()=>{},drive:()=>{}}
