// B988: split into prims-art.js (shapes and shared caches), person-art.js (people) and vehicles-art.js (rides).
// Every importer keeps importing from here.
import './tuum-places.js' // B2296: before anything is made
export * from './prims-art.js'
export * from './person-art.js'
export * from './vehicles-art.js'
export * from './porsas-art.js'
export * from './varbola-cars-art.js' // B1487
export * from './estonian-cars-art.js' // B1884
