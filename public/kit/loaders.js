// A picture file as a texture (B2299): the texture is there at once and shows the picture when it has come.
import {Texture} from './textures.js'

export class TextureLoader{
  load(url,done,progress,failed){
    const t=new Texture(),image=new Image()
    // a picture from another site may be drawn only if that site allows it
    if(!/^(data|blob):/.test(url))image.crossOrigin='anonymous'
    image.onload=()=>{t.image=image;t.needsUpdate=true;done?.(t)}
    image.onerror=e=>{if(failed)failed(e);else console.warn('The picture did not load: '+url)}
    image.src=url
    return t
  }
  loadAsync(url){return new Promise((done,failed)=>this.load(url,done,undefined,failed))}
}
