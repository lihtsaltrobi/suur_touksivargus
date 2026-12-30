// node tuum/build.mjs [browser] [here] [xbox]: builds the core for the named places (browser when none is named). docs/tuum.md
//   browser  public/tuum/tuum.wasm (kept in the repo: the server has no Rust) and tuum.json with the fingerprint of its source
//   here     tuum/target/tuum-here.node, this computer's own machine code for Node
//   xbox     tuum/target/tuum-xbox.node, for the app on the Xbox
// Needs Rust nightly with rust-src (rustup component add rust-src --toolchain nightly).
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {copyFileSync,mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
const own=new URL('./',import.meta.url),dir=fileURLToPath(own)
// Line ends do not count: git may turn them.
export function fingerprint(){
  const h=createHash('sha256')
  for(const f of ['Cargo.toml',...readdirSync(new URL('src/',own)).sort().map(f=>'src/'+f)])h.update(f+'\n'+readFileSync(new URL(f,own),'utf8').replaceAll('\r',''))
  return h.digest('hex').slice(0,16)
}
const ways={
  browser:{target:'wasm32-unknown-unknown',std:'std,panic_abort',flags:'-C target-feature=+simd128,+bulk-memory',from:'tuum.wasm'},
  xbox:{target:'x86_64-uwp-windows-msvc',std:'std,panic_abort',flags:'-C target-cpu=znver2',from:'tuum.dll',to:'target/tuum-xbox.node'},
  here:{target:'',std:'',flags:'',from:{win32:'tuum.dll',darwin:'libtuum.dylib'}[process.platform]||'libtuum.so',to:'target/tuum-here.node'}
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
  copyFileSync(from,new URL('tuum.wasm',to));writeFileSync(new URL('tuum.json',to),JSON.stringify({source:fingerprint()})+'\n')
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href)for(const p of process.argv.length>2?process.argv.slice(2):['browser'])build(p)
