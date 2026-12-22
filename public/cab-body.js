// B1819: which body a taxi is drawn with. The ride-hailing cars have theirs from their paint (bolt-rules.js bodyOf); the
// classic green TAKSO wears the family saloon's (models/saloon.glb), longer than the ordinary car, or without that
// file the ordinary car's as before. Either way it rides as a Car: rules, prices and saves know no other type.
import {bodyOf} from './bolt-rules.js'
import {blender} from './sport-model.js'

export const classicBody=()=>blender.Saloon?'Saloon':null
export const cabBody=color=>bodyOf(color)||classicBody()
// The type whose measures (hull, wheels, roof) the drawn vehicle has: a classic taxi's are the saloon's.
export const shapeType=(type,taxi,color)=>type==='Car'&&taxi&&!bodyOf(color)&&classicBody()||type
