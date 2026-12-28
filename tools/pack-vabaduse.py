# B1481: server/vabaduse.json, the measured ground of Vabaduse väljak, from the Land Board's ALS point cloud and OSM.
# Needs numpy and laspy with lazrs. Map sheet 588542 (tava LAZ, 2024) from
# https://geoportaal.maaruum.ee/est/ruumiandmed/korgusandmed/laadi-korgusandmed-alla-p614.html and the OSM ways of
# https://api.openstreetmap.org/api/0.6/map.json?bbox=24.7395,59.4322,24.7490,59.4352
#   python3 -I tools/pack-vabaduse.py 588542_2024_tava.laz osm-map.json
# The ground is a patch on the 3.125 m vertices of the ground mesh of tile 2,2 (city.js), so every vertex gets a measured
# height and nothing is smoothed twice. Only ground points (class 2) count; in a node the points more than 0.4 m off its
# median are dropped (a car, a bench or the column misclassified as ground), and a node that stands more than 1 m off
# all its neighbours, with no other node agreeing, is dropped and filled from round it. Pits the game cannot enter (the
# stairs down to the bastion passages, the stairwell to the car park, the car park ramp in the middle of Kaarli pst)
# are filled the same way. B2067: so is the sunken square with its steps and the two ways up from the underpass: they are
# shapes of their own (public/vabaduse-rules.js, measured from the same points), and the ground is the street over
# them. Steps are OSM flights at the heights measured past their ends; retaining walls are cut into
# 2 m pieces with the ground measured on both sides.
import sys,json,math,datetime,laspy,numpy as np

rad=math.pi/180;e=math.sqrt(0.0066943800229)
t_=lambda p:math.tan(math.pi/4-p/2)*((1+e*math.sin(p))/(1-e*math.sin(p)))**(e/2)
m_=lambda p:math.cos(p)/math.sqrt(1-(e*math.sin(p))**2)
A,B=59+20/60,58;n=math.log(m_(A*rad)/m_(B*rad))/math.log(t_(A*rad)/t_(B*rad));F=6378137*m_(A*rad)/(n*t_(A*rad)**n);r0=F*t_(57.51755393055556*rad)**n
def est(lon,lat):u=n*(lon-24)*rad;r=F*t_(lat*rad)**n;return 500000+r*math.sin(u),6375000+r0-r*math.cos(u)
E0,N0=est(24.734286,59.43847) # public/projection.js
step=300/96;X0,Z0,cols,rows=450+2*step,450+step,83,70 # x 456.25-712.5, z 453.125-668.75, all in tile 2,2
# [x0, x1, z0, z1], level: nodes under it are dropped, or over it for a negative level. The last one is the granite base
# of the Victory Column, which the scanner calls ground; victory.js builds it on the terrace.
fills=[([510,530,474,490],17.5),([498,530,500,530],17.6),([538,592,594,612],17.8),([497,507,482,494],-21.6)]
# B2067: rings whose nodes are filled whatever was measured in them, a metre past the walls: the sunken square, the stair up
# to the middle of Kaarli pst and the one up to Roosikrantsi.
sunk=[[(539.6,550.6),(579.6,533.6),(588,533.6),(588,582.4),(539.6,576.2)],[(499.4,610.3),(505.6,607),(508.6,612.6),(502.4,615.9)],[(515.4,645),(525,647),(525,655),(515.4,655)]]
def within(ring,px,pz):
  c=False
  for (a,b),(u,v) in zip(ring,ring[-1:]+ring[:-1]):
    if (b>pz)!=(v>pz) and px<(u-a)*(pz-b)/(v-b)+a:c=not c
  return c
widths={}
# The steps into the filled bastion pit; the wall behind the column (victory.js draws it); B2067: the steps and the walls of
# the sunken square and of the ways up from the underpass.
skip={95258768,95258757,136279281,68454081,68454089,68454091,70990922,952653756,95258785,836198018,
  28487875,96205328} # B2078: the wide stair and the old one (public/vabaduse-column-rules.js)

las=laspy.read(sys.argv[1]);x=np.asarray(las.x)-E0;z=N0-np.asarray(las.y);h=np.asarray(las.z);c=np.asarray(las.classification)
k=(c==2)&(x>X0-4)&(x<X0+cols*step+4)&(z>Z0-4)&(z<Z0+rows*step+4);x,z,h=x[k],z[k],h[k]
cell={}
for i,(u,v) in enumerate(zip(np.floor(x).astype(int),np.floor(z).astype(int))):cell.setdefault((u,v),[]).append(i)
def ground(px,pz,r=1.0):
  idx=[i for u in range(int(px-r)-1,int(px+r)+1) for v in range(int(pz-r)-1,int(pz+r)+1) for i in cell.get((u,v),[])]
  idx=[i for i in idx if (x[i]-px)**2+(z[i]-pz)**2<=r*r]
  if len(idx)<3:return math.nan
  q=h[idx];med=np.median(q);q=q[abs(q-med)<.4]
  return float(np.median(q)) if len(q)>=3 else math.nan
H=np.array([[ground(X0+i*step,Z0+j*step) for i in range(cols)] for j in range(rows)])
raw=H.copy();spikes=0
for j in range(rows):
  for i in range(cols):
    near=[raw[b,a] for b in range(max(0,j-1),min(rows,j+2)) for a in range(max(0,i-1),min(cols,i+2)) if (a,b)!=(i,j) and np.isfinite(raw[b,a])]
    if np.isfinite(raw[j,i]) and len(near)>=4 and min(abs(v-raw[j,i]) for v in near)>1:H[j,i]=math.nan;spikes+=1
filled=0
for (a,b,c0,d),below in fills:
  for j in range(rows):
    for i in range(cols):
      px,pz=X0+i*step,Z0+j*step
      if a<=px<=b and c0<=pz<=d and not (H[j,i]>=below if below>0 else H[j,i]<=-below):H[j,i]=math.nan;filled+=1
for j in range(rows):
  for i in range(cols):
    if np.isfinite(H[j,i]) and any(within(r,X0+i*step,Z0+j*step) for r in sunk):H[j,i]=math.nan;filled+=1
# Round the stair to the park the ground lies as measured a metre from its walls: the nodes there fell into the stair. The two by
# its top lie level with it, so that one walks out without a step.
for px,pz,level in [(503.125,609.375,19.3),(506.25,609.375,20.7),(506.25,606.25,20.6),(506.25,612.5,20.2),(503.125,612.5,19.3)]:H[round((pz-Z0)/step),round((px-X0)/step)]=level
# B2078: round the ditch, the wide stair and the old one, which are cut out of the ground (vabaduse-column-rules.js), the
# ground runs flat up to their edges: the square's level (18.0-18.1 measured) before them, the terrace's behind;
# along the slope to the car park it rises to the west (18.3-19.0 measured a metre outside).
for j in range(rows):
  for i in range(cols):
    px,pz=X0+i*step,Z0+j*step
    if 515<px<530 and 473.5<pz<517 and px>521.9-.3057*(pz-485.7) or 500<px<530 and 505<pz<531 and (px-511.8)*7.8+(pz-517.5)*12>0 and (px-502.4)*.488+(pz-530)*.873<1:
      H[j,i]=18.35+(528-px)*.028 if (px-502.4)*.488+(pz-530)*.873>-6 else 18.05 if pz>505 or px>523 or pz>485 and (px-521.9)*.9563+(pz-485.7)*.2924>3 else 21.24
for px,pz in [(515.625,503.125),(521.875,481.25),(521.875,484.375)]:H[round((pz-Z0)/step),round((px-X0)/step)]=21.24 # inside the walls at the terrace's corners
for px,pz in [(528.125,471.875),(528.125,468.75)]:H[round((pz-Z0)/step),round((px-X0)/step)]=17.95 # the foot of the old stair, level with its first step
H[round((525-Z0)/step),round((500-X0)/step)]=19.07 # inside the wall's end, the car park's level beside it
hole=np.isnan(H);gaps=int(hole.sum());H[hole]=np.nanmean(H)
for _ in range(3000): # Laplace fill from the rim
  P=np.pad(H,1,mode='edge');H[hole]=((P[:-2,1:-1]+P[2:,1:-1]+P[1:-1,:-2]+P[1:-1,2:])/4)[hole]
def at(px,pz):
  u=min(max((px-X0)/step,0),cols-1.001);v=min(max((pz-Z0)/step,0),rows-1.001);i,j=int(u),int(v);a,b=u-i,v-j
  return H[j,i]*(1-a)*(1-b)+H[j,i+1]*a*(1-b)+H[j+1,i]*(1-a)*b+H[j+1,i+1]*a*b
inside=lambda p,m=3:X0+m<p[0]<X0+(cols-1)*step-m and Z0+m<p[1]<Z0+(rows-1)*step-m

osm=json.load(open(sys.argv[2]));nodes={o['id']:o for o in osm['elements'] if o['type']=='node'}
def P(i):E,N=est(nodes[i]['lon'],nodes[i]['lat']);return [round(E-E0,2),round(N0-N,2)]
ways=[(o['id'],o.get('tags',{}),[P(i) for i in o['nodes']]) for o in osm['elements'] if o['type']=='way']
flights=[]
for id,tg,line in ways:
  if tg.get('highway')!='steps' or tg.get('tunnel') or id in skip or line[0]==line[-1] or not all(inside(p) for p in line):continue
  # Past each end by 0.6 m, so the edge of the flight itself does not count.
  def end(p,q):l=math.hypot(p[0]-q[0],p[1]-q[1]) or 1;return ground(p[0]+(p[0]-q[0])/l*.6,p[1]+(p[1]-q[1])/l*.6,.9)
  h0,h1=end(line[0],line[1]),end(line[-1],line[-2])
  if not(np.isfinite(h0) and np.isfinite(h1)):h0,h1=at(*line[0]),at(*line[-1])
  seg=[math.hypot(b[0]-a[0],b[1]-a[1]) for a,b in zip(line,line[1:])];total=sum(seg);s=0;pts=[]
  for p,d in zip(line,[0]+seg):s+=d;pts.append([*p,round(h0+(h1-h0)*s/total,2)])
  count=int(tg.get('step_count') or max(2,round(abs(h1-h0)/.15)))
  # A flight whose measured rise is no step (down into an underpass the scanner did not see, a mapping slip) is left out.
  if count<2 or not .08<abs(h1-h0)/count<.21:print('left out flight',id,count,'steps',round(h0,2),'->',round(h1,2));continue
  flights.append({'id':id,'steps':count,'width':widths.get(id,2.4),'line':pts,**({'rail':1} if tg.get('handrail')=='yes' else {})})
  print('flight',id,count,'steps',round(h0,2),'->',round(h1,2),'rise',round(abs(h1-h0)/count,3),'length',round(total,1))
walls=[]
for id,tg,line in ways:
  if tg.get('barrier') not in ('retaining_wall','wall') or id in skip:continue
  pts=[]
  for a,b in zip(line,line[1:]):
    l=math.hypot(b[0]-a[0],b[1]-a[1]);k=max(1,math.ceil(l/2));nx,nz=-(b[1]-a[1])/(l or 1),(b[0]-a[0])/(l or 1)
    for q in range(k+(b==line[-1])):
      f=q/k;px,pz=a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f
      if not inside((px,pz)):continue
      side=[at(px+nx*d,pz+nz*d) for d in (-1.6,1.6)];pts.append([round(px,2),round(pz,2),round(min(side),2),round(max(side),2)])
  # A wall round a filled pit stands on nothing now.
  if any(a<=p[0]<=b and c0<=p[1]<=d for p in pts for (a,b,c0,d),_ in fills):continue
  if len(pts)>1 and max(p[3]-p[2] for p in pts)>=.4:walls.append({'id':id,'line':pts});print('wall',id,len(pts),'pieces, drop up to',round(max(p[3]-p[2] for p in pts),2))
# Paving: the square and the column terrace (OSM pedestrian areas).
rings=[line for id,tg,line in ways if id in (8075399,96205329)]
# B2067: along the sunken square the paving ends where its steps begin (public/vabaduse-rules.js pit).
brim=[[586.8,535.5],[580,535.5],[541.3,551.7],[540.65,551.7]];cut=[k for k,p in enumerate(rings[0]) if 540<p[0]<587 and 534.5<p[1]<552]
rings[0]=rings[0][:cut[0]]+(brim if rings[0][cut[0]][0]>560 else brim[::-1])+rings[0][cut[-1]+1:]
# B2078: the square's ring begins at the foot of the old stair, the terrace's ends at the topmost step.
out_=[[521.51,485.58],[516.71,501.28]]
rings[1]=[p for p in rings[1] if not (p[0]>516.8 and p[1]>485)];k_=next(i for i,p in enumerate(rings[1]) if abs(p[0]-518.29)<.05);rings[1]=rings[1][:k_+1]+out_+rings[1][k_+1:]
source=f"Maa- ja Ruumiamet, ALS IV 2024 point cloud (tava LAZ, sheet 588542, class 2 ground), {datetime.date.today()}; © OpenStreetMap contributors"
r2=lambda v:round(float(v),2)
out={'source':source,'patch':{'x':X0,'z':Z0,'step':step,'cols':cols,'rows':rows,'h':[r2(v) for v in H.ravel()]},'flights':flights,'walls':walls,'paving':rings}
json.dump(out,open(__file__.rsplit('/tools/',1)[0]+'/server/vabaduse.json','w'),separators=(',',':'))
print('nodes',cols*rows,'spikes dropped',spikes,'filled pit and base nodes',filled,'filled in all',gaps,'range',r2(H.min()),r2(H.max()))
