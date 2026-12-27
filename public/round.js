// B1982: a number rounded to a few places. +(v).toFixed(4) wrote it out as text and read it back: 190 times in every picture,
// 110 of them for the motes of dust in the air.
export const fixed4=v=>Math.round(v*1e4)/1e4,fixed3=v=>Math.round(v*1e3)/1e3
