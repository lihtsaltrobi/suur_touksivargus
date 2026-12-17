// B1259: how hard the wind blows, 0 to about 2, from the shared weather (weather.js forecast).
export const strength=({cloud=0,rain=0,flash=0,name=''}={})=>.45+.45*cloud+.8*rain+(/Äike|Tuisk/.test(name)?.35:0)+.1*flash
// GLSL: how far the wind moves a point of a tree, in metres. at: where the tree stands, h: the point's height
// above its root, leaf: 0 at the trunk's foot and 1 in the crown. Keep bend() below in step with it.
export const gust=`vec2 gust(vec2 at,float h,vec3 leaf,float t,float power){
  float phase=dot(at,vec2(.061,.043)),slow=.62+.38*sin(t*.31+phase*.35);
  float high=clamp((h-1.1)/5.,0.,1.6),lean=high*high*(.085*slow+.05*sin(t*1.25+phase)+.022*sin(t*2.6+phase*2.3));
  float flutter=high*.016*sin(t*5.3+phase*4.+leaf.x*2.7+leaf.z*3.1+leaf.y*1.9);
  return power*(vec2(.94,.34)*lean+vec2(flutter,-flutter*.7));
}`
// The slow breath of the wind at a place, .24 to 1: the trees lean and the wind is heard with it.
export const blow=(x,z,t)=>.62+.38*Math.sin(t*.31+(x*.061+z*.043)*.35)
export function bend(x,z,h,t,power){
  const phase=x*.061+z*.043,slow=blow(x,z,t),high=Math.max(0,Math.min(1.6,(h-1.1)/5))
  return power*high*high*(.085*slow+.05*Math.sin(t*1.25+phase)+.022*Math.sin(t*2.6+phase*2.3))
}
