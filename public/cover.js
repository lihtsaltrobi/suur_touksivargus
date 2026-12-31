import {T} from './art.js'
import {coverTime,covered,attacks} from './cover-rules.js'
import {away} from './away-rules.js'

// B878: the protection bubble after joining or waking up. The rules are in cover-rules.js.
// host: p, net, toast, w and resumed (a reload continues without protection).
export function covers({p,net,toast,w,resumed}){
  const knockouts=[],geometry=new T.SphereGeometry(1.02,20,14)
  // A glint around the edge leaves the player's outfit visible through the shield.
  const shield=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying float rim;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        rim=1.-clamp(dot(normalize(normalMatrix*normal),normalize(-v.xyz)),0.,1.);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`varying float rim;
      void main(){
        gl_FragColor=vec4(.25,.82,1.,.022+.58*rim*rim*rim);
        #include <colorspace_fragment>
      }`
  })
  let joined=resumed
  const send=net.send
  net.send=m=>{
    if(p.safe&&!w.game&&attacks(m)){p.safe=undefined;toast('Kaitse lõppes')}
    send(m)
  }
  return {
    get on(){return !w.game&&(!!p.away||covered(p,net.now()))},
    // B915: stats.js sets repeated when the same player has knocked this one out again and again.
    repeated:false,
    // knockedOut: woken up after a knockout, which counts towards a longer one.
    start(knockedOut){
      const now=net.now()
      if(knockedOut)knockouts.push(now)
      p.safe=Math.round(now+coverTime(knockouts,now,knockedOut&&this.repeated));this.repeated=false;net.update()
    },
    update(){
      if(!joined&&net.online){joined=true;this.start()}
      if(p.safe&&p.safe<=net.now())p.safe=undefined
    },
    // A light blue bubble around the protected player. It blinks before it ends.
    draw(o,q){
      const left=w.game||q.room!=='city'?0:q.away?away.shield:(q.safe||0)-net.now()
      if(left<=0){if(o.bubble)o.bubble.visible=false;return}
      if(!o.bubble){
        o.bubble=new T.Mesh(geometry,shield)
        o.bubble.position.y=1;o.bubble.scale.set(.85,1.18,.85);o.add(o.bubble)
      }
      o.bubble.visible=left>2000||left%400>170
    },
    status(){return p.away&&!w.game?w.wanted>0?'Eemal · teised mängijad ei saa sulle viga teha, politsei otsib edasi':'Eemal · keegi ei saa sulle viga teha, kuni jälle mängid':this.on?'Kaitse · '+Math.ceil((p.safe-net.now())/1000)+' s · sinu rünnak lõpetab selle':''}
  }
}
