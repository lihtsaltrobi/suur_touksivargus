# B2193: measures the towers and the town wall of public/town-wall-table.js in the Land Board's ALS point cloud. Needs numpy,
# scipy and laspy with lazrs. Map sheets 588541, 588542, 589541 and 589542 (tava LAZ, 2024) from
# https://geoportaal.maaruum.ee/est/ruumiandmed/korgusandmed/laadi-korgusandmed-alla-p614.html
#   node -e "import('./public/town-wall-table.js').then(t=>console.log(JSON.stringify(t)))" > table.json
#   python3 -I tools/measure-town-wall.py table.json 58*_2024_tava.laz [--only=kiek,vene]
# For every tower with a point: the plan, the point, the tip and the eaves that fit the points of its roof best, from the
# table's own as the first guess, and how far off the points then lie (median, and the share within 35 cm). For the others and
# for the walls: the median height in steps of half a metre outward, or across the wall every 4 m along it. It writes nothing:
# the numbers are read and put into the table by hand, for ivy, scaffolds and trees lean on some of them.
import sys,json,math,numpy as np,laspy
from scipy.optimize import minimize

only=next((a[7:].split(',') for a in sys.argv if a.startswith('--only=')),None);files=[a for a in sys.argv[1:] if not a.startswith('--')]
table=json.load(open(files[0],encoding='utf8'));E0,N0=541665.6392155458,6589187.875906626 # public/projection.js
parts=[]
for f in files[1:]:
  with laspy.open(f) as r:
    for c in r.chunk_iterator(1000000):
      x=np.asarray(c.x)-E0;z=N0-np.asarray(c.y);k=(x>120)&(x<1010)&(z>-560)&(z<540)
      if k.any():parts.append(np.column_stack([x[k],z[k],np.asarray(c.z)[k]]))
P=np.concatenate(parts)

def ring(kind,v,n=24):
  if kind=='quad':return np.array(v).reshape(-1,2)
  if kind=='round':t=np.linspace(0,2*math.pi,n,endpoint=False);return np.column_stack([v[0]+v[2]*np.cos(t),v[1]+v[2]*np.sin(t)])
  x,z,r,a,d=v;c,s=math.cos(a),math.sin(a);f=math.pi/2 if kind=='shoe' else math.acos(max(-.99,min(.99,d/r)));t=np.linspace(a+f,a+2*math.pi-f,n)
  p=np.column_stack([x+r*np.cos(t),z+r*np.sin(t)]);return np.vstack([p,[(x+d*c+r*s,z+d*s-r*c),(x+d*c-r*s,z+d*s+r*c)]]) if kind=='shoe' else p
# 0 at the point, 1 at the edge, more beyond it.
def gauge(R,a,q):
  s=np.full(len(q),-1.)
  for u,v in zip(R,np.roll(R,-1,0)):
    n=np.array([v[1]-u[1],u[0]-v[0]]);m=(u-a)@n;s=np.maximum(s,((q-a)@n)/(m if abs(m)>1e-6 else 1e-6))
  return s
def tower(t):
  kind,v=next(iter(t['plan'].items()));v=[float(c) for c in np.ravel(v)];m=ring(kind,v).mean(0);q=P[np.hypot(P[:,0]-m[0],P[:,1]-m[1])<16]
  if 'apex' not in t:
    d=np.hypot(q[:,0]-v[0],q[:,1]-v[1]);print(t['id'],'eaves',t['eaves'],'| from the middle out',*(f"{np.median(q[(d>=r)&(d<r+.5),2]):.1f}" for r in np.arange(0,v[2]+2,.5)));return
  k=len(v);q=q[q[:,2]>t['eaves']-.8]
  def off(w):s=gauge(ring(kind,w[:k]),w[k:k+2],q[:,:2]);return s,q[:,2]-(w[k+2]-(w[k+2]-w[k+3])*s)
  def loss(w):s,z=off(w);return np.where(s<=1,np.minimum(abs(z)*1.2,1),.9).sum()
  w0=np.array(v+[*t['apex'],t['tip'],t['eaves']]);step=np.array([.3]*(k+2)+[.6,.6]);best=minimize(loss,w0,method='Nelder-Mead',options=dict(maxiter=3000,xatol=.01,fatol=1e-3,initial_simplex=np.vstack([w0]+[w0+np.eye(len(w0))[i]*step[i] for i in range(len(w0))])))
  for name,w in (('table',w0),('fit',best.x)):s,z=off(w);z=z[s<=1];print(t['id'],name,kind,w.round(2).tolist(),f'off {np.median(abs(z)):.2f} m, {np.mean(abs(z)<.35):.0%} of {len(z)}')
def wall(row):
  print(row['id'],'wall',row['wall'],'top',row.get('top'),'roof',row.get('roof'))
  for a,b in zip(np.array(row['line'][:-1],float),np.array(row['line'][1:],float)):
    d=b-a;l=np.hypot(*d);d/=l;q=P[(abs(P[:,:2]-(a+b)/2)<l/2+9).all(1)];s=(q[:,:2]-a)@d;c=(q[:,:2]-a)@np.array([-d[1],d[0]]);k=max(1,round(l/4))
    for i in range(k):
      m=(s>=l*i/k)&(s<l*(i+1)/k);p=a+d*l*(i+.5)/k;hs=[q[m&(abs(c-o)<.25),2] for o in np.arange(-5,5.01,.5)]
      print(f'  {p[0]:6.1f},{p[1]:6.1f} |',' '.join(f'{np.median(h):5.1f}' if len(h) else '  .  ' for h in hs))
for t in table['towers']:
  if not only or t['id'] in only:tower(t)
for row in table['walls']:
  if not only or row['id'] in only:wall(row)
