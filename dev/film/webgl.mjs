// B1999: the film is drawn with WebGL, every chapter the same, whatever the game's default is (since B1677 WebGPU): chapter 1 was, and the
// camera lays each picture onto the others straight from the drawn canvas, which only WebGL's holds. The camera (dev/trailer.mjs) does
// not say which one it wants, so this is loaded before it:
//   node --import ./dev/film/webgl.mjs dev/trailer.mjs serve --film …
import {playwright} from '../shots.mjs'

const {chromium}=await playwright(),launch=chromium.launch.bind(chromium)
chromium.launch=async o=>{
  const browser=await launch(o),open=browser.newContext.bind(browser)
  browser.newContext=async o=>{const c=await open(o);await c.addInitScript(()=>{try{localStorage.setItem('renderer','webgl')}catch{}});return c}
  return browser
}
