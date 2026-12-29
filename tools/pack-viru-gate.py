# B2142: server/viru-gate.json, the measured ground round the Viru Gate, from the Land Board's ALS point cloud. Needs numpy and
# laspy with lazrs. Map sheet 588542 (tava LAZ, 2024) from
# https://geoportaal.maaruum.ee/est/ruumiandmed/korgusandmed/laadi-korgusandmed-alla-p614.html
#   python3 -I tools/pack-viru-gate.py 588542_2024_tava.laz
# As tools/pack-vabaduse.py: a patch on the 3.125 m vertices of the ground mesh of tile 3,1 (city.js), the median of the
# ground points (class 2) by every node, empty nodes (houses, shade) filled from round them. The terrace of Virumagi drops 3.3 m
# straight down to the street there, more than such a grid can draw: under what public/viru-gate-rules.js builds (the kiosks'
# deck, the steps, a strip behind the wall along Valli street) the nodes keep the street's level, so that no earth comes
# through a wall, and the ground reaches the terrace's level where the deck ends.
import sys,json,math,datetime,laspy,numpy as np

rad=math.pi/180;e=math.sqrt(0.0066943800229)
t_=lambda p:math.tan(math.pi/4-p/2)*((1+e*math.sin(p))/(1-e*math.sin(p)))**(e/2)
m_=lambda p:math.cos(p)/math.sqrt(1-(e*math.sin(p))**2)
A,B=59+20/60,58;n=math.log(m_(A*rad)/m_(B*rad))/math.log(t_(A*rad)/t_(B*rad));F=6378137*m_(A*rad)/(n*t_(A*rad)**n);r0=F*t_(57.51755393055556*rad)**n
def est(lon,lat):u=n*(lon-24)*rad;r=F*t_(lat*rad)**n;return 500000+r*math.sin(u),6375000+r0-r*math.cos(u)
E0,N0=est(24.734286,59.43847) # public/projection.js
step=300/96;X0,Z0,cols,rows=750+39*step,150+12*step,42,32 # x 871.875-1000, z 187.5-284.375, all in tile 3,1

las=laspy.read(sys.argv[1]);x=np.asarray(las.x)-E0;z=N0-np.asarray(las.y);h=np.asarray(las.z)
k=(np.asarray(las.classification)==2)&(x>X0-3)&(x<X0+cols*step+3)&(z>Z0-3)&(z<Z0+rows*step+3);x,z,h=x[k],z[k],h[k]
def ground(px,pz,r=1.3):
  q=h[(np.abs(x-px)<r)&(np.abs(z-pz)<r)]
  if len(q)<3:return math.nan
  m=np.median(q);q=q[np.abs(q-m)<.4];return float(np.median(q)) if len(q) else math.nan
H=np.array([[ground(X0+i*step,Z0+j*step) for i in range(cols)] for j in range(rows)])
measured=int(np.isfinite(H).sum())

KA,KB=(913.5,214.2),(977.8,207.8);KL=math.hypot(KB[0]-KA[0],KB[1]-KA[1]);kx,kz=(KB[0]-KA[0])/KL,(KB[1]-KA[1])/KL # the kiosks' front
hill=[(904.6,224.6),(900.9,231.4),(896.2,241.1),(887.5,259),(878.8,276.9),(875.7,283.3)] # the wall along Valli street, the hill on its left
def behind(px,pz): # metres behind that wall (the street's side is negative)
  best=(1e9,0)
  for a,b in zip(hill,hill[1:]):
    u,v=b[0]-a[0],b[1]-a[1];l=math.hypot(u,v);f=min(1,max(0,((px-a[0])*u+(pz-a[1])*v)/l/l));d=math.hypot(px-a[0]-u*f,pz-a[1]-v*f)
    if d<best[0]:best=(d,(px-a[0])*-v+(pz-a[1])*u)
  return best[0]*(-1 if best[1]>0 else 1)
low=0
for j in range(rows):
  for i in range(cols):
    px,pz=X0+i*step,Z0+j*step;s=(px-KA[0])*kx+(pz-KA[1])*kz;d=-(px-KA[0])*kz+(pz-KA[1])*kx;to=None
    if -1<s<KL+2 and -2.6<d<3.5:to=6.9 # before the front the scanner took the awnings for ground
    if 904.5<px<917 and 213<pz<224:to=7.0 if px>908 else 7.35
    if 902<px<917 and 224<pz<227:to=[7.5,7.9,8.6,8.8,8.9][min(4,int((px-902)/step))]
    if 224.6<pz<280 and 0<behind(px,pz)<3.2:to=ground(px-1.5-behind(px,pz)*.9,pz-.7-behind(px,pz)*.43,1.6) # the street before the wall
    if to is not None:H[j,i]=to;low+=1
hole=np.isnan(H);gaps=int(hole.sum());H[hole]=np.nanmean(H)
for _ in range(3000): # Laplace fill from the rim
  P=np.pad(H,1,mode='edge');H[hole]=((P[:-2,1:-1]+P[2:,1:-1]+P[1:-1,:-2]+P[1:-1,2:])/4)[hole]
# The deck lies at 10.13: the first row behind it no higher, so that the ground does not come through it.
for j in range(rows):
  for i in range(cols):
    px,pz=X0+i*step,Z0+j*step;s=(px-KA[0])*kx+(pz-KA[1])*kz;d=-(px-KA[0])*kz+(pz-KA[1])*kx
    if (-1<s<KL and 3.5<=d<7 or 911<px<920 and 213<pz<229) and 10<H[j,i]<10.3:H[j,i]=10.11
source=f"Maa- ja Ruumiamet, ALS IV 2024 point cloud (tava LAZ, sheet 588542, class 2 ground), {datetime.date.today()}"
json.dump({'source':source,'patch':{'x':X0,'z':Z0,'step':step,'cols':cols,'rows':rows,'h':[round(float(v),2) for v in H.ravel()]}},open(__file__.rsplit('/tools/',1)[0]+'/server/viru-gate.json','w'),separators=(',',':'))
print('nodes',cols*rows,'measured',measured,'under what is built',low,'filled',gaps,'range',round(float(H.min()),2),round(float(H.max()),2))
print('      '+''.join('%6.0f'%(X0+i*step) for i in range(8,20)))
for j in range(rows):print('%6.1f'%(Z0+j*step)+''.join('%6.1f'%H[j,i] for i in range(4,38,2 if j<0 else 1)))
