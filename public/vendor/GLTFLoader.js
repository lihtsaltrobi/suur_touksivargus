// Moved: model files are read by readGlb() of public/kit/glb.js. This name stays a while for work begun before 30.12.2026.
import {readGlb} from '../kit/glb.js'
export class GLTFLoader{async parseAsync(data){return {scene:readGlb(data)}}}
