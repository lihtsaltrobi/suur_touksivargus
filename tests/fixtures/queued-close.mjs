// B1429: in the test server only, hold the size-limit close frame in the
// write queue for one turn. Destroying the connection now would lose it.
import WebSocket from '../../server/ws/wrapper.mjs'

const close=WebSocket.prototype.close
WebSocket.prototype.close=function(code,...args){
  if(code===1009&&this.readyState===WebSocket.OPEN){
    const socket=this._socket
    socket.cork()
    setImmediate(()=>socket.uncork())
  }
  return close.call(this,code,...args)
}
