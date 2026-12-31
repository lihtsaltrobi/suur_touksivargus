// node tuum-phys/build.mjs [browser] [here] [xbox]: builds the game's physics (docs/physics-core.md) for the named places (browser when none is named).
//   browser  public/tuum/phys.wasm (kept in the repo: the server has no Rust) and phys.json with the fingerprint of its source
//   here     tuum-phys/target/phys-here.node, this computer's own machine code for Node
//   xbox     tuum-phys/target/phys-xbox.node, for the app on the Xbox
// Needs what tuum/build.mjs needs.
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {copyFileSync,mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
const own=new URL('./',import.meta.url),dir=fileURLToPath(own)
// Line ends do not count: git may turn them. The lock counts: most of what is built is the library.
export function fingerprint(){
  const h=createHash('sha256')
  for(const f of ['Cargo.lock','Cargo.toml',...readdirSync(new URL('src/',own)).sort().map(f=>'src/'+f)])h.update(f+'\n'+readFileSync(new URL(f,own),'utf8').replaceAll('\r',''))
  return h.digest('hex').slice(0,16)
}
const ways={
  browser:{target:'wasm32-unknown-unknown',std:'std,panic_abort',flags:'-C target-feature=+simd128,+bulk-memory',from:'tuum_phys.wasm'},
  xbox:{target:'x86_64-uwp-windows-msvc',std:'std,panic_abort',flags:'-C target-cpu=znver2',from:'tuum_phys.dll',to:'target/phys-xbox.node'},
  here:{target:'',std:'',flags:'',from:{win32:'tuum_phys.dll',darwin:'libtuum_phys.dylib'}[process.platform]||'libtuum_phys.so',to:'target/phys-here.node'}
}
export function build(place){
  const w=ways[place];if(!w)throw Error('no such place: '+place)
  const args=['+'+(process.env.TOOLCHAIN||'nightly'+(process.platform==='win32'?'-x86_64-pc-windows-msvc':'')),'build','--release','--lib']
  if(w.target)args.push('--target',w.target,'-Z','build-std='+w.std)
  const r=spawnSync('cargo',args,{cwd:dir,stdio:'inherit',env:{...process.env,RUSTFLAGS:w.flags}})
  if(r.status)throw Error('cargo failed for '+place)
  const from=new URL(`target/${w.target?w.target+'/':''}release/${w.from}`,own)
  if(place!=='browser'){copyFileSync(from,new URL(w.to,own));return}
  const to=new URL('../public/tuum/',own);mkdirSync(to,{recursive:true})
  copyFileSync(from,new URL('phys.wasm',to));writeFileSync(new URL('phys.json',to),JSON.stringify({source:fingerprint()})+'\n')
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href)for(const p of process.argv.length>2?process.argv.slice(2):['browser'])build(p)
