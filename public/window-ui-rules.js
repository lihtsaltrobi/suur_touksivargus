// B2050: where the next choice, tab or line is. Pure (window-ui.js).
export const next=(at,by,n)=>n?((at+by)%n+n)%n:0
// "WebGPU-d", "WebGL-iga": the case ending stays with its word, whatever the width (B2040).
export const whole=text=>typeof text==='string'?text.replace(/([\p{L}\d])-(?=\p{Ll}{1,4}(?!\p{L}))/gu,'$1\u2060-\u2060'):text
// Lines go round at the ends, unless there is something else to go to there (more: buttons under them): then -1.
export const step=(at,by,n,more=false)=>{const to=at+by;return to>=0&&to<n?to:more?-1:next(at,by,n)}
