// B2299: cuts vendor/three.module.min.js in two. three.shaders.min.js: the texts of the shaders and the uniforms that go with them (ShaderChunk, UniformsLib,
// ShaderLib), which the game patches (kit/shaders.js forWebGL); what is left is the WebGL renderer. Both are loaded only where it draws (webgl.js). The game's own
// files take the small table of kit/shaders.js, with their own classes, from kit/shaded.js. Run once after a new three.js:  node dev/split-three.mjs
import {readFileSync,writeFileSync} from 'node:fs'
const at=n=>new URL('../public/vendor/'+n,import.meta.url),read=n=>readFileSync(at(n),'utf8'),text=read('three.module.min.js')
if(text.includes('three.shaders.min.js')){console.log('cut already');process.exit()}
const licence=text.slice(0,text.indexOf('*/')+3),short=n=>new RegExp('([\\w$]+) as '+n+'[,}]').exec(text)[1],names=['ShaderChunk','UniformsLib','ShaderLib'],s=names.map(short)
const from=text.indexOf('const '+s[0]+'={alphahash_fragment:'),last=text.indexOf(s[2]+'.physical={',from),to=text.indexOf('};',last)+2
if(from<0||last<0)throw Error('three.js is built otherwise now')
const part=text.slice(from,to),bare=part.replace(/"(?:[^"\\]|\\.)*"/g,'""'),words=new Set(bare.match(/(?<![\w$.])[\w$]+(?!\s*:)/g))
const first=/import\{([^}]*)\}from"\.\/three\.core\.min\.js";?/.exec(text),used=first[1].split(',').filter(q=>{const [a,b=a]=q.split(' as ');return words.has(b)})
writeFileSync(at('three.shaders.min.js'),`${licence}import{${used.join()}}from"../kit/three.js";${part}export{${names.map((n,i)=>s[i]+' as '+n)}};\n`)
const rest=text.slice(0,from)+text.slice(to),cut=first.index+first[0].length
writeFileSync(at('three.module.min.js'),`${rest.slice(0,cut)}${first[0].endsWith(';')?'':';'}import{${names.map((n,i)=>n+' as '+s[i])}}from"./three.shaders.min.js";${rest.slice(cut)}`)
console.log('from the core:',used.join(' '),'| shaders',part.length,'| the renderer',rest.length)
