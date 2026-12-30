// node tuum-gl/build.mjs: builds the translator of our programs for WebGL2 (docs/own-gl.md) into public/tuum/tuum-gl.wasm, which is kept in the repo as
// the server has no Rust, and tuum-gl.json with the fingerprint of its source. Needs what tuum/build.mjs needs.
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {copyFileSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
const own=new URL('./',import.meta.url),TARGET='wasm32-unknown-unknown'
// Line ends do not count: git may turn them. The lock counts too: naga is most of what is built.
export function fingerprint(){
  const h=createHash('sha256')
  for(const f of ['Cargo.lock','Cargo.toml',...readdirSync(new URL('src/',own)).sort().map(f=>'src/'+f)])h.update(f+'\n'+readFileSync(new URL(f,own),'utf8').replaceAll('\r',''))
  return h.digest('hex').slice(0,16)
}
export function build(){
  // (No SIMD, unlike the core: this is for the older browsers too.)
  const args=['+'+(process.env.TOOLCHAIN||'nightly'+(process.platform==='win32'?'-x86_64-pc-windows-msvc':'')),'build','--release','--lib','--target',TARGET,'-Z','build-std=std,panic_abort','-Z','build-std-features=optimize_for_size']
  const r=spawnSync('cargo',args,{cwd:fileURLToPath(own),stdio:'inherit',env:{...process.env,RUSTFLAGS:'-Zlocation-detail=none'}})
  if(r.status)throw Error('cargo failed')
  const to=new URL('../public/tuum/',own)
  copyFileSync(new URL(`target/${TARGET}/release/tuum_gl.wasm`,own),new URL('tuum-gl.wasm',to));writeFileSync(new URL('tuum-gl.json',to),JSON.stringify({source:fingerprint()})+'\n')
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href)build()
