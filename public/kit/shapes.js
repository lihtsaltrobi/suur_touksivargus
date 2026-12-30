// The shapes the game is built of (B2299), in place of three.js's: boxes, balls, pipes, plates cut to a line. Corners, order, normals, uv and groups
// are those of three.js r182 to the last bit (tests/kit-shapes.test.mjs): much in the game counts on which corner is which.
// All of one kind keep what they were made with in `parameters`. Bevelled edges, shapes pulled along a path, arcs in a line and curves of other
// kinds are not here, for nobody asks for them: asking is an error.
import {BufferGeometry,Float32BufferAttribute} from './geometry.js'
import {Matrix4,Vector2,Vector3,clamp,generateUUID} from './math.js'

const {sin,cos,sqrt,abs,floor,atan2,PI}=Math
const v=new Vector3(),w=new Vector3()

class Made extends BufferGeometry{
  constructor(type,parameters){super();this.type=type;this.parameters=parameters}
  // (Without making another first, only to throw its corners away.)
  clone(){return Reflect.construct(Made,[this.type,null],this.constructor).copy(this)}
  copy(g){super.copy(g);this.parameters={...g.parameters};return this}
}
function put(g,index,position,normal,uv){
  g.setIndex(index)
  g.setAttribute('position',new Float32BufferAttribute(position,3));g.setAttribute('normal',new Float32BufferAttribute(normal,3))
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
}
// Two triangles for every field of a net whose rows have `row` corners each.
function net(index,rows,row){
  for(let j=1;j<=rows;j++)for(let i=1;i<row;i++){
    const a=row*(j-1)+i-1,b=row*j+i-1
    index.push(a,b,a+1,b,b+1,a+1)
  }
}

// ---- flat sides ----
export class BoxGeometry extends Made{
  constructor(width=1,height=1,depth=1,widthSegments=1,heightSegments=1,depthSegments=1){
    super('BoxGeometry',{width,height,depth,widthSegments,heightSegments,depthSegments})
    const x=floor(widthSegments),y=floor(heightSegments),z=floor(depthSegments),to={g:this,index:[],position:[],normal:[],uv:[]}
    side(to,2,1,0,-1,-1,depth,height,width,z,y,0);side(to,2,1,0,1,-1,depth,height,-width,z,y,1)
    side(to,0,2,1,1,1,width,depth,height,x,z,2);side(to,0,2,1,1,-1,width,depth,-height,x,z,3)
    side(to,0,1,2,1,-1,width,height,depth,x,y,4);side(to,0,1,2,-1,-1,width,height,-depth,x,y,5)
    put(this,to.index,to.position,to.normal,to.uv)
  }
}
// One side of a box: u and v (0..2: x, y, z) run along it, n is the way it looks; deep: how far apart it and the opposite one are, less than 0 on the far side.
function side({g,index,position,normal,uv},u,v,n,du,dv,width,height,deep,nu,nv,material){
  const from=position.length/3,first=index.length,su=width/nu,sv=height/nv,p=[0,0,0],q=[0,0,0]
  p[n]=deep/2;q[n]=deep>0?1:-1
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
    p[u]=(i*su-width/2)*du;p[v]=(j*sv-height/2)*dv
    position.push(p[0],p[1],p[2]);normal.push(q[0],q[1],q[2]);uv.push(i/nu,1-j/nv)
  }
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
    const a=from+i+(nu+1)*j,b=a+nu+1
    index.push(a,b,a+1,b,b+1,a+1)
  }
  g.addGroup(first,index.length-first,material)
}
export class PlaneGeometry extends Made{
  constructor(width=1,height=1,widthSegments=1,heightSegments=1){
    super('PlaneGeometry',{width,height,widthSegments,heightSegments})
    const x=floor(widthSegments),y=floor(heightSegments),sx=width/x,sy=height/y,index=[],position=[],normal=[],uv=[]
    for(let j=0;j<=y;j++)for(let i=0;i<=x;i++){
      position.push(i*sx-width/2,-(j*sy-height/2),0);normal.push(0,0,1);uv.push(i/x,1-j/y)
    }
    net(index,y,x+1)
    put(this,index,position,normal,uv)
  }
}
export class CircleGeometry extends Made{
  constructor(radius=1,segments=32,thetaStart=0,thetaLength=PI*2){
    super('CircleGeometry',{radius,segments,thetaStart,thetaLength})
    segments=Math.max(3,segments)
    const index=[],position=[0,0,0],normal=[0,0,1],uv=[.5,.5]
    for(let i=0;i<=segments;i++){
      const a=thetaStart+i/segments*thetaLength,x=radius*cos(a),y=radius*sin(a)
      position.push(x,y,0);normal.push(0,0,1);uv.push((x/radius+1)/2,(y/radius+1)/2)
    }
    for(let i=1;i<=segments;i++)index.push(i,i+1,0)
    put(this,index,position,normal,uv)
  }
}
export class RingGeometry extends Made{
  constructor(innerRadius=.5,outerRadius=1,thetaSegments=32,phiSegments=1,thetaStart=0,thetaLength=PI*2){
    super('RingGeometry',{innerRadius,outerRadius,thetaSegments,phiSegments,thetaStart,thetaLength})
    const n=Math.max(3,thetaSegments),rings=Math.max(1,phiSegments),index=[],position=[],normal=[],uv=[],step=(outerRadius-innerRadius)/rings
    let radius=innerRadius
    for(let j=0;j<=rings;j++){
      for(let i=0;i<=n;i++){
        const a=thetaStart+i/n*thetaLength,x=radius*cos(a),y=radius*sin(a)
        position.push(x,y,0);normal.push(0,0,1);uv.push((x/outerRadius+1)/2,(y/outerRadius+1)/2)
      }
      radius+=step
    }
    net(index,rings,n+1)
    put(this,index,position,normal,uv)
  }
}

// ---- round ones ----
export class CylinderGeometry extends Made{
  constructor(radiusTop=1,radiusBottom=1,height=1,radialSegments=32,heightSegments=1,openEnded=false,thetaStart=0,thetaLength=PI*2){
    super('CylinderGeometry',{radiusTop,radiusBottom,height,radialSegments,heightSegments,openEnded,thetaStart,thetaLength})
    const n=floor(radialSegments),rows=floor(heightSegments),half=height/2,slope=(radiusBottom-radiusTop)/height,index=[],position=[],normal=[],uv=[]
    for(let j=0;j<=rows;j++){
      const down=j/rows,r=down*(radiusBottom-radiusTop)+radiusTop
      for(let i=0;i<=n;i++){
        const u=i/n,a=u*thetaLength+thetaStart,s=sin(a),c=cos(a)
        position.push(r*s,-down*height+half,r*c)
        v.set(s,slope,c).normalize()
        normal.push(v.x,v.y,v.z);uv.push(u,1-down)
      }
    }
    // (Where it runs to a point, one triangle of the two is nothing.)
    for(let i=0;i<n;i++)for(let j=0;j<rows;j++){
      const a=j*(n+1)+i,b=a+n+1
      if(radiusTop>0||j!==0)index.push(a,b,a+1)
      if(radiusBottom>0||j!==rows-1)index.push(b,b+1,a+1)
    }
    this.addGroup(0,index.length,0)
    const lid=(r,way)=>{
      const middle=position.length/3,edge=middle+n,first=index.length
      for(let i=1;i<=n;i++){position.push(0,half*way,0);normal.push(0,way,0);uv.push(.5,.5)}
      for(let i=0;i<=n;i++){
        const a=i/n*thetaLength+thetaStart,c=cos(a),s=sin(a)
        position.push(r*s,half*way,r*c);normal.push(0,way,0);uv.push(c*.5+.5,s*.5*way+.5)
      }
      for(let i=0;i<n;i++)if(way>0)index.push(edge+i,edge+i+1,middle+i);else index.push(edge+i+1,edge+i,middle+i)
      this.addGroup(first,index.length-first,way>0?1:2)
    }
    if(openEnded===false){if(radiusTop>0)lid(radiusTop,1);if(radiusBottom>0)lid(radiusBottom,-1)}
    put(this,index,position,normal,uv)
  }
}
export class ConeGeometry extends CylinderGeometry{
  constructor(radius=1,height=1,radialSegments=32,heightSegments=1,openEnded=false,thetaStart=0,thetaLength=PI*2){
    super(0,radius,height,radialSegments,heightSegments,openEnded,thetaStart,thetaLength)
    this.type='ConeGeometry'
    this.parameters={radius,height,radialSegments,heightSegments,openEnded,thetaStart,thetaLength}
  }
}
export class SphereGeometry extends Made{
  constructor(radius=1,widthSegments=32,heightSegments=16,phiStart=0,phiLength=PI*2,thetaStart=0,thetaLength=PI){
    super('SphereGeometry',{radius,widthSegments,heightSegments,phiStart,phiLength,thetaStart,thetaLength})
    const n=Math.max(3,floor(widthSegments)),rows=Math.max(2,floor(heightSegments)),end=Math.min(thetaStart+thetaLength,PI),index=[],position=[],normal=[],uv=[]
    for(let j=0;j<=rows;j++){
      // (At a pole each triangle has a corner of its own, with u in the middle of it.)
      const down=j/rows,aside=j===0&&thetaStart===0?.5/n:j===rows&&end===PI?-.5/n:0
      for(let i=0;i<=n;i++){
        const u=i/n
        v.x=-radius*cos(phiStart+u*phiLength)*sin(thetaStart+down*thetaLength)
        v.y=radius*cos(thetaStart+down*thetaLength)
        v.z=radius*sin(phiStart+u*phiLength)*sin(thetaStart+down*thetaLength)
        position.push(v.x,v.y,v.z)
        v.normalize()
        normal.push(v.x,v.y,v.z);uv.push(u+aside,1-down)
      }
    }
    for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
      const b=j*(n+1)+i,c=b+n+1
      if(j!==0||thetaStart>0)index.push(b+1,b,c+1)
      if(j!==rows-1||end<PI)index.push(b,c,c+1)
    }
    put(this,index,position,normal,uv)
  }
}
export class CapsuleGeometry extends Made{
  constructor(radius=1,height=1,capSegments=4,radialSegments=8,heightSegments=1){
    super('CapsuleGeometry',{radius,height,capSegments,radialSegments,heightSegments})
    height=Math.max(0,height)
    const caps=Math.max(1,floor(capSegments)),n=Math.max(3,floor(radialSegments)),rows=Math.max(1,floor(heightSegments)),index=[],position=[],normal=[],uv=[]
    const half=height/2,arc=PI/2*radius,whole=2*arc+height,all=2*caps+rows
    for(let j=0;j<=all;j++){
      let y,r,up,way // way: how far along the outline from below
      if(j<=caps){const f=j/caps,a=f*PI/2;y=-half-radius*cos(a);r=radius*sin(a);up=-radius*cos(a);way=f*arc}
      else if(j<=caps+rows){const f=(j-caps)/rows;y=f*height-half;r=radius;up=0;way=arc+f*height}
      else{const f=(j-caps-rows)/caps,a=f*PI/2;y=half+radius*sin(a);r=radius*cos(a);up=radius*sin(a);way=arc+height+f*arc}
      const t=Math.max(0,Math.min(1,way/whole)),aside=j===0?.5/n:j===all?-.5/n:0
      for(let i=0;i<=n;i++){
        const u=i/n,a=u*PI*2,s=sin(a),c=cos(a)
        position.push(-r*c,y,r*s)
        v.set(-r*c,up,r*s).normalize()
        normal.push(v.x,v.y,v.z);uv.push(u+aside,t)
      }
    }
    for(let j=1;j<=all;j++)for(let i=0;i<n;i++){
      const a=(j-1)*(n+1)+i,b=j*(n+1)+i
      index.push(a,a+1,b,a+1,b+1,b)
    }
    put(this,index,position,normal,uv)
  }
}
export class TorusGeometry extends Made{
  constructor(radius=1,tube=.4,radialSegments=12,tubularSegments=48,arc=PI*2){
    super('TorusGeometry',{radius,tube,radialSegments,tubularSegments,arc})
    const rows=floor(radialSegments),n=floor(tubularSegments),index=[],position=[],normal=[],uv=[]
    for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){
      const u=i/n*arc,a=j/rows*PI*2
      v.set((radius+tube*cos(a))*cos(u),(radius+tube*cos(a))*sin(u),tube*sin(a))
      position.push(v.x,v.y,v.z)
      w.set(radius*cos(u),radius*sin(u),0);v.sub(w).normalize()
      normal.push(v.x,v.y,v.z);uv.push(i/n,j/rows)
    }
    for(let j=1;j<=rows;j++)for(let i=1;i<=n;i++){
      const a=(n+1)*j+i-1,b=(n+1)*(j-1)+i-1
      index.push(a,b,a+1,b,b+1,a+1)
    }
    put(this,index,position,normal,uv)
  }
}
// A line (x: how far from the axis, y: how high) turned round the y axis.
export class LatheGeometry extends Made{
  constructor(points=[new Vector2(0,-.5),new Vector2(.5,0),new Vector2(0,.5)],segments=12,phiStart=0,phiLength=PI*2){
    super('LatheGeometry',{points,segments,phiStart,phiLength})
    segments=floor(segments);phiLength=clamp(phiLength,0,PI*2)
    const index=[],position=[],normal=[],uv=[],n=points.length,part=1/segments,nx=[],ny=[]
    // Across each piece of the line; where two meet, both together, but the ends have those of their own piece.
    let bx=0,by=0
    for(let i=0;i<n;i++){
      let x=bx,y=by
      if(i===0||i<n-1){
        const dx=points[i+1].x-points[i].x,dy=points[i+1].y-points[i].y
        v.set(dy,-dx,0)
        if(i>0){v.x+=bx;v.y+=by}
        v.normalize()
        x=v.x;y=v.y;bx=dy;by=-dx
      }
      nx.push(x);ny.push(y)
    }
    for(let j=0;j<=segments;j++){
      const a=phiStart+j*part*phiLength,s=sin(a),c=cos(a)
      for(let i=0;i<n;i++){
        position.push(points[i].x*s,points[i].y,points[i].x*c);uv.push(j/segments,i/(n-1));normal.push(nx[i]*s,ny[i],nx[i]*c)
      }
    }
    for(let j=0;j<segments;j++)for(let i=0;i<n-1;i++){
      const a=i+j*n,b=a+n
      index.push(a,b,a+1,b+1,a+1,b)
    }
    this.setIndex(index)
    this.setAttribute('position',new Float32BufferAttribute(position,3));this.setAttribute('uv',new Float32BufferAttribute(uv,2))
    this.setAttribute('normal',new Float32BufferAttribute(normal,3))
  }
}
// A pipe along a curve.
export class TubeGeometry extends Made{
  constructor(path,tubularSegments=64,radius=1,radialSegments=8,closed=false){
    super('TubeGeometry',{path,tubularSegments,radius,radialSegments,closed})
    const {normals,binormals}=path.computeFrenetFrames(tubularSegments,closed),index=[],position=[],normal=[],uv=[]
    for(let j=0;j<=tubularSegments;j++){
      const k=j===tubularSegments&&closed?0:j,at=path.getPointAt(k/tubularSegments,w),n=normals[k],b=binormals[k] // (a closed one ends where it began)
      for(let i=0;i<=radialSegments;i++){
        const a=i/radialSegments*PI*2,s=sin(a),c=-cos(a)
        v.set(c*n.x+s*b.x,c*n.y+s*b.y,c*n.z+s*b.z).normalize()
        normal.push(v.x,v.y,v.z);position.push(at.x+radius*v.x,at.y+radius*v.y,at.z+radius*v.z);uv.push(j/tubularSegments,i/radialSegments)
      }
    }
    net(index,tubularSegments,radialSegments+1)
    put(this,index,position,normal,uv)
  }
}

// ---- those of equal faces ----
// Every face is cut into (detail+1)² and the corners are put out to the ball. Each triangle has corners of its own.
function facets(g,corners,faces,radius,detail){
  const position=[],uv=[],n=detail+1,a=new Vector3(),b=new Vector3(),c=new Vector3(),grid=[]
  for(let f=0;f<faces.length;f+=3){
    a.fromArray(corners,faces[f]*3);b.fromArray(corners,faces[f+1]*3);c.fromArray(corners,faces[f+2]*3)
    for(let i=0;i<=n;i++){
      const row=grid[i]??=[],left=a.clone().lerp(c,i/n),right=b.clone().lerp(c,i/n)
      for(let j=0;j<=n-i;j++)row[j]=j===0&&i===n?left:left.clone().lerp(right,j/(n-i))
    }
    for(let i=0;i<n;i++)for(let j=0;j<2*(n-i)-1;j++){
      const k=floor(j/2)
      corner(position,grid[i][k+1],radius);corner(position,grid[i+1][j%2?k+1:k],radius);corner(position,j%2?grid[i+1][k]:grid[i][k],radius)
    }
  }
  for(let i=0;i<position.length;i+=3)uv.push(round(v.fromArray(position,i))/2/PI+.5,1-(atan2(-v.y,sqrt(v.x*v.x+v.z*v.z))/PI+.5))
  // The seam at the back: u belongs to the side its triangle lies on, and at the poles it is that of the triangle's middle.
  for(let i=0,at=0;i<position.length;i+=9,at+=6){
    a.fromArray(position,i);b.fromArray(position,i+3);c.fromArray(position,i+6)
    const middle=round(v.copy(a).add(b).add(c).divideScalar(3))
    seam(uv,at,a,middle);seam(uv,at+2,b,middle);seam(uv,at+4,c,middle)
    const most=Math.max(uv[at],uv[at+2],uv[at+4]),least=Math.min(uv[at],uv[at+2],uv[at+4])
    if(most>.9&&least<.1)for(let k=at;k<at+6;k+=2)if(uv[k]<.2)uv[k]+=1
  }
  g.setAttribute('position',new Float32BufferAttribute(position,3));g.setAttribute('normal',new Float32BufferAttribute(position,3))
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  if(detail===0)g.computeVertexNormals() // flat
  else g.normalizeNormals()
}
const corner=(position,p,radius)=>{v.copy(p).normalize().multiplyScalar(radius);position.push(v.x,v.y,v.z)}
const round=p=>atan2(p.z,-p.x) // which way from the axis
function seam(uv,at,p,middle){
  if(middle<0&&uv[at]===1)uv[at]=0
  if(p.x===0&&p.z===0)uv[at]=middle/2/PI+.5
}
const T=(1+sqrt(5))/2,R=1/T
const TWENTY=[[-1,T,0,1,T,0,-1,-T,0,1,-T,0,0,-1,T,0,1,T,0,-1,-T,0,1,-T,T,0,-1,T,0,1,-T,0,-1,-T,0,1],[
  0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,
  3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1]]
const EIGHT=[[1,0,0,-1,0,0,0,1,0,0,-1,0,0,0,1,0,0,-1],[0,2,4,0,4,3,0,3,5,0,5,2,1,2,5,1,5,3,1,3,4,1,4,2]]
const TWELVE=[[-1,-1,-1,-1,-1,1,-1,1,-1,-1,1,1,1,-1,-1,1,-1,1,1,1,-1,1,1,1,0,-R,-T,0,-R,T,0,R,-T,0,R,T,-R,-T,0,-R,T,0,R,-T,0,R,T,0,-T,0,-R,T,0,-R,-T,0,R,T,0,R],[
  3,11,7,3,7,15,3,15,13,7,19,17,7,17,6,7,6,15,17,4,8,17,8,10,17,10,6,8,0,16,8,16,2,8,2,10,0,12,1,0,1,18,0,18,16,6,10,2,6,2,13,6,13,15,
  2,16,18,2,18,3,2,3,13,18,1,9,18,9,11,18,11,3,4,14,12,4,12,0,4,0,8,11,9,5,11,5,19,11,19,7,19,5,14,19,14,4,19,4,17,1,12,14,1,14,5,1,5,9]]
export class IcosahedronGeometry extends Made{constructor(radius=1,detail=0){super('IcosahedronGeometry',{radius,detail});facets(this,...TWENTY,radius,detail)}}
export class OctahedronGeometry extends Made{constructor(radius=1,detail=0){super('OctahedronGeometry',{radius,detail});facets(this,...EIGHT,radius,detail)}}
export class DodecahedronGeometry extends Made{constructor(radius=1,detail=0){super('DodecahedronGeometry',{radius,detail});facets(this,...TWELVE,radius,detail)}}

// ---- lines ----
// t runs 0..1 over a curve as it is reckoned; u, for getPointAt, 0..1 over its length.
export class Curve{
  constructor(){this.type='Curve';this.arcLengthDivisions=200;this.needsUpdate=false;this.cacheArcLengths=null}
  getPoint(){throw new Error(this.type+' has no getPoint')}
  getPoints(divisions=5){const list=[];for(let i=0;i<=divisions;i++)list.push(this.getPoint(i/divisions));return list}
}
export class LineCurve extends Curve{
  constructor(v1=new Vector2(),v2=new Vector2()){super();this.isLineCurve=true;this.type='LineCurve';this.v1=v1;this.v2=v2}
  getPoint(t,to=new Vector2()){return t===1?to.copy(this.v2):to.copy(this.v2).sub(this.v1).multiplyScalar(t).add(this.v1)}
}
const bent=(t,a,b,c)=>{const k=1-t;return k*k*a+2*(1-t)*t*b+t*t*c}
export class QuadraticBezierCurve extends Curve{
  constructor(v0=new Vector2(),v1=new Vector2(),v2=new Vector2()){super();this.isQuadraticBezierCurve=true;this.type='QuadraticBezierCurve';this.v0=v0;this.v1=v1;this.v2=v2}
  getPoint(t,to=new Vector2()){const {v0,v1,v2}=this;return to.set(bent(t,v0.x,v1.x,v2.x),bent(t,v0.y,v1.y,v2.y))}
}
// A smooth line through all the points ('centripetal': without loops where they lie close).
export class CatmullRomCurve3 extends Curve{
  constructor(points=[],closed=false,curveType='centripetal',tension=.5){
    super()
    if(curveType!=='centripetal')throw new Error('CatmullRomCurve3: only centripetal, not '+curveType)
    this.isCatmullRomCurve3=true;this.type='CatmullRomCurve3';this.points=points;this.closed=closed;this.curveType=curveType;this.tension=tension
  }
  getPoint(t,to=new Vector3()){
    const {points,closed}=this,n=points.length,p=(n-(closed?0:1))*t
    let i=floor(p),f=p-i
    if(closed)i+=i>0?0:(floor(abs(i)/n)+1)*n
    else if(f===0&&i===n-1){i=n-2;f=1}
    // (Before the first and after the last point of an open one there is one more, straight on. Both lie in the same place, as with three.js: a line of two
    // points has only one of them.)
    const a=closed||i>0?points[(i-1)%n]:beyond.subVectors(points[0],points[1]).add(points[0]),b=points[i%n],c=points[(i+1)%n]
    const d=closed||i+2<n?points[(i+2)%n]:beyond.subVectors(points[n-1],points[n-2]).add(points[n-1])
    let da=Math.pow(a.distanceToSquared(b),.25),db=Math.pow(b.distanceToSquared(c),.25),dc=Math.pow(c.distanceToSquared(d),.25)
    if(db<1e-4)db=1
    if(da<1e-4)da=db
    if(dc<1e-4)dc=db
    return to.set(through(a.x,b.x,c.x,d.x,da,db,dc,f),through(a.y,b.y,c.y,d.y,da,db,dc,f),through(a.z,b.z,c.z,d.z,da,db,dc,f))
  }
  getPointAt(u,to){return this.getPoint(this.getUtoTmapping(u),to)}
  // How long it is up to each of so many steps.
  getLengths(divisions=this.arcLengthDivisions){
    if(this.cacheArcLengths&&this.cacheArcLengths.length===divisions+1&&!this.needsUpdate)return this.cacheArcLengths
    this.needsUpdate=false
    const list=[0]
    let last=this.getPoint(0),sum=0
    for(let i=1;i<=divisions;i++){const p=this.getPoint(i/divisions);sum+=p.distanceTo(last);list.push(sum);last=p}
    return this.cacheArcLengths=list
  }
  getUtoTmapping(u){
    const l=this.getLengths(),n=l.length,want=u*l[n-1]
    let lo=0,hi=n-1
    while(lo<=hi){
      const i=floor(lo+(hi-lo)/2),d=l[i]-want
      if(d<0)lo=i+1
      else if(d>0)hi=i-1
      else{hi=i;break}
    }
    if(l[hi]===want)return hi/(n-1)
    return (hi+(want-l[hi])/(l[hi+1]-l[hi]))/(n-1)
  }
  getTangent(t,to=new Vector3()){
    const a=this.getPoint(Math.max(0,t-1e-4)),b=this.getPoint(Math.min(1,t+1e-4))
    return to.copy(b).sub(a).normalize()
  }
  getTangentAt(u,to){return this.getTangent(this.getUtoTmapping(u),to)}
  // At each of so many steps the way it goes and two across, turned no more than the line itself turns; of a closed one the ends meet.
  computeFrenetFrames(segments,closed=false){
    const tangents=[],normals=[],binormals=[],across=new Vector3(),m=new Matrix4()
    for(let i=0;i<=segments;i++)tangents.push(this.getTangentAt(i/segments,new Vector3()))
    // The first one across: from the axis the line goes along least.
    const t=tangents[0],x=abs(t.x),y=abs(t.y),z=abs(t.z),axis=new Vector3()
    if(z<=Math.min(x,y))axis.z=1
    else if(y<=x)axis.y=1
    else axis.x=1
    across.crossVectors(t,axis).normalize()
    normals.push(new Vector3().crossVectors(t,across));binormals.push(new Vector3().crossVectors(t,normals[0]))
    for(let i=1;i<=segments;i++){
      const n=normals[i-1].clone(),t0=tangents[i-1],t1=tangents[i]
      across.crossVectors(t0,t1)
      if(across.length()>Number.EPSILON){across.normalize();n.applyMatrix4(m.makeRotationAxis(across,Math.acos(clamp(t0.dot(t1),-1,1))))}
      normals.push(n);binormals.push(new Vector3().crossVectors(t1,n))
    }
    if(closed===true){ // what is missing at the end is shared out over the whole length
      let turn=Math.acos(clamp(normals[0].dot(normals[segments]),-1,1))/segments
      if(tangents[0].dot(across.crossVectors(normals[0],normals[segments]))>0)turn=-turn
      for(let i=1;i<=segments;i++){
        normals[i].applyMatrix4(m.makeRotationAxis(tangents[i],turn*i));binormals[i].crossVectors(tangents[i],normals[i])
      }
    }
    return {tangents,normals,binormals}
  }
}
const beyond=new Vector3()
// From b (f=0) to c (f=1), in at b as a leads and out at c as d leads; da, db, dc: how far apart they are taken to be.
function through(a,b,c,d,da,db,dc,f){
  let t0=(b-a)/da-(c-a)/(da+db)+(c-b)/db,t1=(c-b)/db-(d-b)/(db+dc)+(d-c)/dc
  t0*=db;t1*=db
  const f2=f*f
  return b+t0*f+(-3*b+3*c-2*t0-t1)*f2+(2*b-2*c+t0+t1)*(f2*f)
}

// A line of pieces, drawn as with a pen.
export class Path extends Curve{
  constructor(points){
    super()
    this.type='Path';this.curves=[];this.autoClose=false;this.currentPoint=new Vector2()
    if(points)this.setFromPoints(points)
  }
  setFromPoints(points){
    this.moveTo(points[0].x,points[0].y)
    for(let i=1;i<points.length;i++)this.lineTo(points[i].x,points[i].y)
    return this
  }
  moveTo(x,y){this.currentPoint.set(x,y);return this}
  lineTo(x,y){this.curves.push(new LineCurve(this.currentPoint.clone(),new Vector2(x,y)));this.currentPoint.set(x,y);return this}
  quadraticCurveTo(cx,cy,x,y){
    this.curves.push(new QuadraticBezierCurve(this.currentPoint.clone(),new Vector2(cx,cy),new Vector2(x,y)));this.currentPoint.set(x,y)
    return this
  }
  closePath(){
    const first=this.curves[0].getPoint(0),last=this.curves.at(-1).getPoint(1)
    if(!first.equals(last))this.curves.push(new LineCurve(last,first))
    return this
  }
  // Its corners; a bent piece in so many steps. None twice in a row.
  getPoints(divisions=12){
    const list=[]
    for(const c of this.curves)for(const p of c.getPoints(c.isLineCurve?1:divisions))if(!list.length||!list.at(-1).equals(p))list.push(p)
    if(this.autoClose&&list.length>1&&!list.at(-1).equals(list[0]))list.push(list[0])
    return list
  }
}
// The same as the edge of something, which may have holes.
export class Shape extends Path{
  constructor(points){super(points);this.uuid=generateUUID();this.type='Shape';this.holes=[]}
  getPointsHoles(divisions){return this.holes.map(h=>h.getPoints(divisions))}
  extractPoints(divisions){return {shape:this.getPoints(divisions),holes:this.getPointsHoles(divisions)}}
}

// ---- plates ----
export class ShapeGeometry extends Made{
  constructor(shapes=new Shape([new Vector2(0,.5),new Vector2(-.5,-.5),new Vector2(.5,-.5)]),curveSegments=12){
    super('ShapeGeometry',{shapes,curveSegments})
    const index=[],position=[],normal=[],uv=[]
    for(const [i,shape] of (Array.isArray(shapes)?shapes:[shapes]).entries()){
      const from=position.length/3,first=index.length,{shape:edge,holes}=shape.extractPoints(curveSegments)
      wind(edge,true);for(const h of holes)wind(h,false)
      const faces=ShapeUtils.triangulateShape(edge,holes)
      for(const ring of [edge,...holes])for(const p of ring){position.push(p.x,p.y,0);normal.push(0,0,1);uv.push(p.x,p.y)}
      for(const [a,b,c] of faces)index.push(a+from,b+from,c+from)
      if(Array.isArray(shapes))this.addGroup(first,index.length-first,i)
    }
    put(this,index,position,normal,uv)
  }
}
const wind=(ring,clockwise)=>{if(ShapeUtils.isClockWise(ring)!==clockwise)ring.reverse()}
// A plate as thick as depth: its two faces (group 0) and its edges (group 1).
export class ExtrudeGeometry extends Made{
  constructor(shapes,options={}){
    super('ExtrudeGeometry',{shapes,options})
    for(const k in options)if(k!=='depth'&&k!=='curveSegments'&&k!=='bevelEnabled')throw new Error('ExtrudeGeometry: no option '+k+' here')
    if(options.bevelEnabled!==false)throw new Error('ExtrudeGeometry: no bevelled edges here, say bevelEnabled:false')
    const {depth=1,curveSegments=12}=options,position=[],uv=[]
    for(const shape of Array.isArray(shapes)?shapes:[shapes])plate(this,shape.extractPoints(curveSegments),depth,position,uv)
    this.setAttribute('position',new Float32BufferAttribute(position,3));this.setAttribute('uv',new Float32BufferAttribute(uv,2))
    this.computeVertexNormals()
  }
}
function plate(g,{shape:edge,holes},depth,position,uv){
  if(!ShapeUtils.isClockWise(edge)){edge.reverse();for(const h of holes)if(ShapeUtils.isClockWise(h))h.reverse()}
  apart(edge);holes.forEach(apart)
  const all=[edge,...holes].flat(),faces=ShapeUtils.triangulateShape(edge,holes)
  const put=(p,z,s,t)=>{position.push(p.x,p.y,z);uv.push(s,t)}
  const start=position.length/3
  for(const [a,b,c] of faces)for(const i of [c,b,a])put(all[i],0,all[i].x,all[i].y)
  for(const f of faces)for(const i of f)put(all[i],depth,all[i].x,all[i].y)
  g.addGroup(start,position.length/3-start,0)
  const sides=position.length/3
  for(const ring of [edge,...holes])for(let i=ring.length-1;i>=0;i--){
    const a=ring[i],b=ring[i?i-1:ring.length-1],along=abs(a.y-b.y)<abs(a.x-b.x)?'x':'y',s=a[along],t=b[along]
    put(a,0,s,1);put(b,0,t,1);put(a,depth,s,1-depth)
    put(b,0,t,1);put(b,depth,t,1-depth);put(a,depth,s,1-depth)
  }
  g.addGroup(sides,position.length/3-sides,1)
}
// Corners that lie in the same place as the one before, to ten digits, are taken out.
const SAME=1e-10*1e-10
function apart(ring){
  let last=ring[0]
  for(let i=1;i<=ring.length;i++){
    const k=i%ring.length,p=ring[k],dx=p.x-last.x,dy=p.y-last.y,size=Math.max(abs(p.x),abs(p.y),abs(last.x),abs(last.y))
    if(dx*dx+dy*dy<=SAME*size*size){ring.splice(k,1);i--}
    else last=p
  }
}

// ---- cut into triangles ----
export const ShapeUtils={
  // Twice round is left out: more than 0 against the clock.
  area(ring){
    let sum=0
    for(let i=0,j=ring.length-1;i<ring.length;j=i++)sum+=ring[j].x*ring[i].y-ring[i].x*ring[j].y
    return sum*.5
  },
  isClockWise(ring){return ShapeUtils.area(ring)<0},
  // [[a,b,c]]: which corners, counted through the edge and then the holes. (A last corner that is the first one again is taken out of the lists given.)
  triangulateShape(edge,holes){
    const flat=[],starts=[]
    for(const ring of [edge,...holes]){
      if(ring.length>2&&ring.at(-1).equals(ring[0]))ring.pop()
      if(ring!==edge)starts.push(flat.length/2)
      for(const p of ring)flat.push(p.x,p.y)
    }
    const list=cut(flat,starts),faces=[]
    for(let i=0;i<list.length;i+=3)faces.push(list.slice(i,i+3))
    return faces
  }
}
// Ear by ear: a corner whose triangle has no other corner in it is cut off, until nothing is left. The way is that of Mapbox's earcut 3 (ISC licence,
// Copyright (c) 2024, Mapbox), which three.js has too, step for step: other triangles would be as right, but not the same.
// The corners stand in a ring: {i: which, x, y, prev, next, z, prevZ, nextZ: the order along a curve that keeps neighbours together, alone: a hole of
// one point}.
function cut(flat,starts){
  const out=[],end=starts.length?starts[0]*2:flat.length
  let ring=chain(flat,0,end,true)
  if(!ring||ring.next===ring.prev)return out
  if(starts.length)ring=bridge(flat,starts,ring)
  let x0=0,y0=0,scale=0
  if(flat.length>160){ // many corners: only those near an ear are looked at
    x0=flat[0];y0=flat[1]
    let x1=x0,y1=y0
    for(let i=2;i<end;i+=2){
      const x=flat[i],y=flat[i+1]
      if(x<x0)x0=x
      if(y<y0)y0=y
      if(x>x1)x1=x
      if(y>y1)y1=y
    }
    scale=Math.max(x1-x0,y1-y0)
    scale=scale!==0?32767/scale:0
  }
  ears(ring,out,x0,y0,scale,0)
  return out
}
const node=(i,x,y)=>({i,x,y,prev:null,next:null,z:0,prevZ:null,nextZ:null,alone:false})
function after(last,i,x,y){
  const p=node(i,x,y)
  if(last){p.next=last.next;p.prev=last;last.next.prev=p;last.next=p}
  else{p.prev=p;p.next=p}
  return p
}
function drop(p){
  p.next.prev=p.prev;p.prev.next=p.next
  if(p.prevZ)p.prevZ.nextZ=p.nextZ
  if(p.nextZ)p.nextZ.prevZ=p.prevZ
}
const alike=(a,b)=>a.x===b.x&&a.y===b.y
const area=(p,q,r)=>(q.y-p.y)*(r.x-q.x)-(q.x-p.x)*(r.y-q.y) // less than 0: q sticks out
// A ring of the corners from..to of flat, the way round that is asked for; gives the last.
function chain(flat,from,to,way){
  let sum=0,last=null
  for(let i=from,j=to-2;i<to;j=i,i+=2)sum+=(flat[j]-flat[i])*(flat[i+1]+flat[j+1])
  if(way===(sum>0))for(let i=from;i<to;i+=2)last=after(last,i/2,flat[i],flat[i+1])
  else for(let i=to-2;i>=from;i-=2)last=after(last,i/2,flat[i],flat[i+1])
  if(last&&alike(last,last.next)){drop(last);last=last.next}
  return last
}
// Without corners that lie on one another or on a straight line.
function tidy(start,end=start){
  if(!start)return start
  let p=start,again
  do{
    again=false
    if(!p.alone&&(alike(p,p.next)||area(p.prev,p,p.next)===0)){
      drop(p);p=end=p.prev
      if(p===p.next)break
      again=true
    }else p=p.next
  }while(again||p!==end)
  return end
}
// tries: what has been done already where no ear was found: 0 nothing, 1 tidied, 2 small crossings cut off; then the ring is split in two.
function ears(ear,out,x0,y0,scale,tries){
  if(!ear)return
  if(!tries&&scale)order(ear,x0,y0,scale)
  let stop=ear
  while(ear.prev!==ear.next){
    const {prev,next}=ear
    if(scale?isEarNear(ear,x0,y0,scale):isEar(ear)){
      out.push(prev.i,ear.i,next.i)
      drop(ear)
      ear=stop=next.next // (every second one: fewer slivers)
      continue
    }
    ear=next
    if(ear===stop){
      if(!tries)ears(tidy(ear),out,x0,y0,scale,1)
      else if(tries===1)ears(uncross(tidy(ear),out),out,x0,y0,scale,2)
      else if(tries===2)split(ear,out,x0,y0,scale)
      break
    }
  }
}
// In the triangle or on its edge; within() leaves out the first corner itself.
const inside=(ax,ay,bx,by,cx,cy,x,y)=>(cx-x)*(ay-y)>=(ax-x)*(cy-y)&&(ax-x)*(by-y)>=(bx-x)*(ay-y)&&(bx-x)*(cy-y)>=(cx-x)*(by-y)
const within=(a,b,c,p)=>!(a.x===p.x&&a.y===p.y)&&inside(a.x,a.y,b.x,b.y,c.x,c.y,p.x,p.y)
function isEar(ear){
  const a=ear.prev,b=ear,c=ear.next
  if(area(a,b,c)>=0)return false
  const x0=Math.min(a.x,b.x,c.x),y0=Math.min(a.y,b.y,c.y),x1=Math.max(a.x,b.x,c.x),y1=Math.max(a.y,b.y,c.y)
  for(let p=c.next;p!==a;p=p.next)if(p.x>=x0&&p.x<=x1&&p.y>=y0&&p.y<=y1&&within(a,b,c,p)&&area(p.prev,p,p.next)>=0)return false
  return true
}
function isEarNear(ear,left,top,scale){
  const a=ear.prev,b=ear,c=ear.next
  if(area(a,b,c)>=0)return false
  const x0=Math.min(a.x,b.x,c.x),y0=Math.min(a.y,b.y,c.y),x1=Math.max(a.x,b.x,c.x),y1=Math.max(a.y,b.y,c.y)
  const lo=curve(x0,y0,left,top,scale),hi=curve(x1,y1,left,top,scale)
  const blocks=p=>p.x>=x0&&p.x<=x1&&p.y>=y0&&p.y<=y1&&p!==a&&p!==c&&within(a,b,c,p)&&area(p.prev,p,p.next)>=0
  for(let p=ear.prevZ;p&&p.z>=lo;p=p.prevZ)if(blocks(p))return false
  for(let p=ear.nextZ;p&&p.z<=hi;p=p.nextZ)if(blocks(p))return false
  return true
}
// Where two sides next but one to each other cross, the crossing is cut off.
function uncross(start,out){
  let p=start
  do{
    const a=p.prev,b=p.next.next
    if(!alike(a,b)&&cross(a,p,p.next,b)&&faces(a,b)&&faces(b,a)){
      out.push(a.i,p.i,b.i)
      drop(p);drop(p.next)
      p=start=b
    }
    p=p.next
  }while(p!==start)
  return tidy(p)
}
function split(start,out,x0,y0,scale){
  let a=start
  do{
    for(let b=a.next.next;b!==a.prev;b=b.next)if(a.i!==b.i&&joins(a,b)){
      const c=join(a,b)
      ears(tidy(a,a.next),out,x0,y0,scale,0);ears(tidy(c,c.next),out,x0,y0,scale,0)
      return
    }
    a=a.next
  }while(a!==start)
}
// Every hole is joined to the edge by a line there and back, from the left one on: then all is one ring.
function bridge(flat,starts,edge){
  const queue=starts.map((s,k)=>{
    const ring=chain(flat,s*2,k<starts.length-1?starts[k+1]*2:flat.length,false)
    if(ring===ring.next)ring.alone=true
    let left=ring,p=ring
    do{if(p.x<left.x||p.x===left.x&&p.y<left.y)left=p;p=p.next}while(p!==ring)
    return left
  })
  queue.sort((a,b)=>a.x-b.x||a.y-b.y||(a.next.y-a.y)/(a.next.x-a.x)-(b.next.y-b.y)/(b.next.x-b.x))
  for(const hole of queue){
    const at=seen(hole,edge)
    if(!at)continue
    const c=join(at,hole)
    tidy(c,c.next);edge=tidy(at,at.next)
  }
  return edge
}
// The corner of the edge that the hole's leftmost one can be joined to: an end of the side straight to the left of it or, if others stand in between,
// the one of those that lies least aside.
function seen(hole,edge){
  const {x,y}=hole
  let p=edge,near=-Infinity,m=null
  if(alike(hole,p))return p
  do{
    if(alike(hole,p.next))return p.next
    if(y<=p.y&&y>=p.next.y&&p.next.y!==p.y){
      const at=p.x+(y-p.y)*(p.next.x-p.x)/(p.next.y-p.y)
      if(at<=x&&at>near){
        near=at;m=p.x<p.next.x?p:p.next
        if(at===x)return m
      }
    }
    p=p.next
  }while(p!==edge)
  if(!m)return null
  const stop=m,mx=m.x,my=m.y
  let least=Infinity
  p=m
  do{
    if(x>=p.x&&p.x>=mx&&x!==p.x&&inside(y<my?x:near,y,mx,my,y<my?near:x,y,p.x,p.y)){
      const tan=abs(y-p.y)/(x-p.x)
      if(faces(p,hole)&&(tan<least||tan===least&&(p.x>m.x||p.x===m.x&&area(m.prev,m,p.prev)<0&&area(p.next,m,m.next)<0))){m=p;least=tan}
    }
    p=p.next
  }while(p!==stop)
  return m
}
// The corners along the curve, near ones near.
function order(start,x0,y0,scale){
  const list=[]
  let p=start
  do{if(p.z===0)p.z=curve(p.x,p.y,x0,y0,scale);list.push(p);p=p.next}while(p!==start)
  list.sort((a,b)=>a.z-b.z)
  for(let i=0;i<list.length;i++){list[i].prevZ=list[i-1]??null;list[i].nextZ=list[i+1]??null}
}
// x and y as 15 bits each, one of the one after one of the other.
function curve(x,y,x0,y0,scale){return wide((x-x0)*scale|0)|wide((y-y0)*scale|0)<<1}
function wide(n){n=(n|n<<8)&0xff00ff;n=(n|n<<4)&0xf0f0f0f;n=(n|n<<2)&0x33333333;return (n|n<<1)&0x55555555}
// Whether a line from a to b divides the ring in two.
function joins(a,b){
  if(a.next.i===b.i||a.prev.i===b.i||crossed(a,b))return false
  return faces(a,b)&&faces(b,a)&&halfway(a,b)&&(area(a.prev,a,b.prev)||area(a,b.prev,b))||
    alike(a,b)&&area(a.prev,a,a.next)>0&&area(b.prev,b,b.next)>0
}
const on=(p,q,r)=>q.x<=Math.max(p.x,r.x)&&q.x>=Math.min(p.x,r.x)&&q.y<=Math.max(p.y,r.y)&&q.y>=Math.min(p.y,r.y)
function cross(p1,q1,p2,q2){
  const a=Math.sign(area(p1,q1,p2)),b=Math.sign(area(p1,q1,q2)),c=Math.sign(area(p2,q2,p1)),d=Math.sign(area(p2,q2,q1))
  return a!==b&&c!==d||a===0&&on(p1,p2,q1)||b===0&&on(p1,q2,q1)||c===0&&on(p2,p1,q2)||d===0&&on(p2,q1,q2)
}
function crossed(a,b){
  let p=a
  do{
    const q=p.next
    if(p.i!==a.i&&q.i!==a.i&&p.i!==b.i&&q.i!==b.i&&cross(p,q,a,b))return true
    p=q
  }while(p!==a)
  return false
}
// Whether the way from a to b begins inwards.
const faces=(a,b)=>area(a.prev,a,a.next)<0?area(a,b,a.next)>=0&&area(a,a.prev,b)>=0:area(a,b,a.prev)<0||area(a,a.next,b)<0
function halfway(a,b){
  const x=(a.x+b.x)/2,y=(a.y+b.y)/2
  let p=a,is=false
  do{
    const q=p.next
    if(p.y>y!==q.y>y&&q.y!==p.y&&x<(q.x-p.x)*(y-p.y)/(q.y-p.y)+p.x)is=!is
    p=q
  }while(p!==a)
  return is
}
// A line there and back between a and b. In one ring it makes two of it, of two one; gives b's double.
function join(a,b){
  const c=node(a.i,a.x,a.y),d=node(b.i,b.x,b.y),after=a.next,before=b.prev
  a.next=b;b.prev=a;c.next=after;after.prev=c;d.next=c;c.prev=d;before.next=d;d.prev=before
  return d
}
