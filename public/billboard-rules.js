// B1982: many glows turned to the camera in one picture. turn(q) works out the camera's turn once, put() writes glow i, s metres
// across at x,y,z, into an instanced mesh's matrices: the numbers Matrix4.compose and setMatrixAt leave there, which worked out
// the same turn for each. Pure, for the node tests.
export function billboards(){
  const r=new Float64Array(9)
  return {
    turn({x,y,z,w}){
      const x2=x+x,y2=y+y,z2=z+z,xx=x*x2,xy=x*y2,xz=x*z2,yy=y*y2,yz=y*z2,zz=z*z2,wx=w*x2,wy=w*y2,wz=w*z2
      r[0]=1-(yy+zz);r[1]=xy+wz;r[2]=xz-wy;r[3]=xy-wz;r[4]=1-(xx+zz);r[5]=yz+wx;r[6]=xz+wy;r[7]=yz-wx;r[8]=1-(xx+yy)
    },
    put(a,i,x,y,z,s){
      const k=i*16
      a[k]=r[0]*s;a[k+1]=r[1]*s;a[k+2]=r[2]*s;a[k+3]=0
      a[k+4]=r[3]*s;a[k+5]=r[4]*s;a[k+6]=r[5]*s;a[k+7]=0
      a[k+8]=r[6]*s;a[k+9]=r[7]*s;a[k+10]=r[8]*s;a[k+11]=0
      a[k+12]=x;a[k+13]=y;a[k+14]=z;a[k+15]=1
    }
  }
}
