// B1982: Math.hypot is a call out of the compiled code and an object for its answer, some 1700 times a picture; the root of the sum
// is neither. The last digit may differ, and a sum over 1e308, which no distance here comes near.
// First in the page (main.js) and first in a tile worker (tile-worker.js): a town whose walls a worker made and one where the
// page had to (a slow machine, no workers) are then the same to the last digit. While only the page had it, a wall whose height
// lay at the edge of a rule now and then got other parts on one computer than on the next.
const hypot=Math.hypot
Math.hypot=function(a,b,c){const n=arguments.length;return n===2?Math.sqrt(a*a+b*b):n===3?Math.sqrt(a*a+b*b+c*c):hypot.apply(Math,arguments)}
