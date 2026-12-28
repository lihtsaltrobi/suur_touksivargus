// B2050: where the next choice, tab or line is. Pure (window-ui.js).
export const next=(at,by,n)=>n?((at+by)%n+n)%n:0
// Lines go round at the ends, unless there is something else to go to there (more: buttons under them): then -1.
export const step=(at,by,n,more=false)=>{const to=at+by;return to>=0&&to<n?to:more?-1:next(at,by,n)}
