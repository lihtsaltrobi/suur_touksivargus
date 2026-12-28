// B2154: whether the city's middle level (middle.js) is on, and the picture that says which pixels are its own (middle-rules.js aims): what the
// skyline (skyline.js) has to know of it, which the middle level itself is made after.
// ?middle=1, or for good in one browser: localStorage middle = 1.
export const middleOn=(()=>{try{return /[?&]middle=1\b/.test(location.search)||localStorage.getItem('middle')==='1'}catch{return false}})()
export const shares={value:null}
