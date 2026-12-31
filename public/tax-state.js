// B2135 part 3: what the Amet's house (plugins/laksuamet) needs of e-Laks (elaks.js) without importing it: a plugin is loaded in node
// too (tests/plugin-loader.test.mjs), and elaks.js needs the page. elaks.js fills it in.
export const amet={open:()=>{},job:()=>{},receipt:()=>false,carrying:()=>false} // job, receipt, carrying: the officer's job (laks-job.js)
