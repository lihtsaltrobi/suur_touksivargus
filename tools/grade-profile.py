# Heights along a road or rail from Maa- ja Ruumiamet ALS point clouds (LAZ), for server/grades.json.
# Needs numpy and laspy with lazrs (pip install 'laspy[lazrs]' in a venv). Points are L-EST97 (EPSG:3301), heights EH2000.
#   python3 -I tools/grade-profile.py --line 541000,6588100 541300,6588000 --step 10 a.laz b.laz
# prints {"line": [[E, N, H], ...], "bridge": [[E, N], [E, N]] or null}: H is the median of --classes points within
# --half metres of the line (2 ground; under a bridge the deck is left out), bridge the stretch where class 17
# (bridge deck) points lie over the line.
import argparse,json,laspy,numpy as np
a=argparse.ArgumentParser()
a.add_argument('--line',nargs='+',required=True,help='E,N points along the centre line')
a.add_argument('--step',type=float,default=10)
a.add_argument('--half',type=float,default=2.5,help='half width of the sampled strip, m')
a.add_argument('--classes',default='2')
a.add_argument('files',nargs='+')
o=a.parse_args()
line=np.array([[float(v) for v in p.split(',')] for p in o.line])
lo,hi=line.min(0)-o.half-o.step,line.max(0)+o.half+o.step
xs,ys,hs,cs=[],[],[],[]
for f in o.files:
  las=laspy.read(f);x,y=np.asarray(las.x),np.asarray(las.y);m=(x>lo[0])&(x<hi[0])&(y>lo[1])&(y<hi[1])
  xs.append(x[m]);ys.append(y[m]);hs.append(np.asarray(las.z)[m]);cs.append(np.asarray(las.classification)[m])
x,y,h,c=map(np.concatenate,(xs,ys,hs,cs))
want=np.isin(c,[int(k) for k in o.classes.split(',')])
seg=np.diff(line,axis=0);length=np.hypot(*seg.T);cum=np.r_[0,np.cumsum(length)]
out,deck=[],[]
for s in np.r_[np.arange(0,cum[-1],o.step),cum[-1]]:
  k=min(np.searchsorted(cum,s,side='right')-1,len(seg)-1);d=seg[k]/length[k];p=line[k]+d*(s-cum[k])
  side=(x-p[0])*-d[1]+(y-p[1])*d[0];along=(x-p[0])*d[0]+(y-p[1])*d[1]
  near=(abs(side)<o.half)&(abs(along)<max(1,o.step/4))
  if (near&want).sum()>3:out.append([round(float(p[0]),1),round(float(p[1]),1),round(float(np.median(h[near&want])),2)])
  if (near&(c==17)).sum()>3:deck.append([round(float(p[0]),1),round(float(p[1]),1)])
print(json.dumps({'line':out,'bridge':[deck[0],deck[-1]] if deck else None}))
