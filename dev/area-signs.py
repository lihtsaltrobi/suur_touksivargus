# B2225: python -X utf8 dev/area-signs.py DIR   the drawn signs (DIR/sildid.json and DIR/sildid/*.png) into public/area-signs/*.webp,
# cut to what is drawn and 1024 pixels wide at the most, and the table of them, public/area-signs-table.js. With them the plates without a name
# (kind B; DIR/sildid/pohjad.json: where the name goes, as shares of the drawing), how wide the letters are that the game writes on them, and the
# villages by the sea or Lake Peipus, from the outlines the game has (server/areas.json.gz).
import json,sys,os,gzip,math
from PIL import Image,ImageDraw,ImageFont
at=sys.argv[1];rows=json.load(open(at+'/sildid.json',encoding='utf8'));out='public/area-signs';os.makedirs(out,exist_ok=True)
SPLIT={'tartu-karlova':['Ees-Karlova','All-Karlova','Taga-Karlova'],'tartu-annelinn':['Ees-Annelinna','Kesk-Annelinna','Taga-Annelinna']}
table={};size=0;plates={};fields=json.load(open(at+'/sildid/pohjad.json',encoding='utf8'))
for q in rows:
    p=f"{at}/sildid/{q['file']}.png"
    if not os.path.exists(p):print('no picture yet:',q['file']);continue
    im=Image.open(p).convert('RGBA');W,H=im.size;box=im.getchannel('A').point(lambda a:255 if a>8 else 0).getbbox();im=im.crop(box)
    w=min(1024,im.width);h=round(im.height*w/im.width)
    if h>420:w=round(w*420/h);h=420
    im.resize((w,h),Image.LANCZOS).save(f"{out}/{q['file']}.webp",quality=86,method=6);size+=os.path.getsize(f"{out}/{q['file']}.webp")
    if q['kind']=='B':
        l,t,r,b=fields[q['file']];l,r=((v*W-box[0])/im.width for v in(l,r));t,b=((v*H-box[1])/im.height for v in(t,b))
        plates[q['file'][5:]]=[q['file'],w,h,[round(v,3) for v in(l,t,r,b)]];continue
    town=q.get('town') or '';names=SPLIT.get(q['file'],[q['map']])
    for n in names:table.setdefault(town,{})[n if q['kind']in('A1','A3') else n+' asum']=[q['file'],q['name'],w,h]

# A settlement's edge with the open water beyond it. The settlements lie side by side, so what is not in any and reaches the map's edge is the sea,
# Peipus or another country; the land borders are left out by where they run. (Võrtsjärv has land all round and does not count.)
areas=[(n,r) for n,r in json.load(gzip.open('server/areas.json.gz')) if len(n)>1 and n[1]];CELL,X,Y=100,360000,6650000
land=Image.new('L',(3900,3000),1);pen=ImageDraw.Draw(land)
for n,rings in areas:
    for p in rings:pen.polygon([((p[k]-X)/CELL,(Y-p[k+1])/CELL) for k in range(0,len(p),2)],fill=0,outline=0)
ImageDraw.floodfill(land,(0,0),2);open_=land.load()
def abroad(county,x,y):
    return county in('Viljandi maakond','Valga maakond','Võru maakond') or county=='Pärnu maakond' and y-6414800<(x-521000)*1.2 or county=='Ida-Viru maakond' and x>712000 and 6545500<y<6598000
shore={}
for n,rings in areas:
    if not n[1].endswith('küla') or n[0] in('Saare maakond','Hiiu maakond'):continue # (the islands have a plate of their own)
    for p in rings:
        for k in range(0,len(p)-2,2):
            a,b,c,d=p[k:k+4];l=math.hypot(c-a,d-b);m=max(1,round(l/50))
            for s in range(m if l else 0):
                x=a+(c-a)*(s+.5)/m;y=b+(d-b)*(s+.5)/m
                if not abroad(n[0],x,y) and any(open_[int((x+q*(d-b)/l*200-X)/CELL),int((Y-y+q*(c-a)/l*200)/CELL)]==2 for q in(1,-1)):shore[n[0],n[1]]=shore.get((n[0],n[1]),0)+l/m
coast={}
for (county,name),l in sorted(shore.items()):
    if l>=300:coast.setdefault(county,[]).append(name.removesuffix(' küla'))
# The letters of the plates: DM Sans at its heaviest, in hundredths of their height.
font=ImageFont.truetype('public/vendor/dmsans.ttf',200);font.set_variation_by_axes([24,1000])
widths={c:round(font.getlength(c)/2) for c in sorted({c for n,_ in json.load(gzip.open('server/areas.json.gz')) for x in n for c in x})}
with open('public/area-signs-table.js','w',encoding='utf8',newline='\n') as f:
    f.write('// Written by dev/area-signs.py. By town (\'\': the towns themselves) and the name on the map: the picture, what it says, its size.\nexport const table={\n')
    for t,l in table.items():
        f.write(f"  {json.dumps(t,ensure_ascii=False)}:{{\n");
        for n,v in l.items():f.write(f"    {json.dumps(n,ensure_ascii=False)}:{json.dumps(v,ensure_ascii=False,separators=(',',':'))},\n")
        f.write('  },\n')
    f.write('}\n// The plates without a name: the picture, its size, where the name goes (left, top, right, bottom, as shares of it).\nexport const plates={\n')
    for n,v in plates.items():f.write(f"  {json.dumps(n,ensure_ascii=False)}:{json.dumps(v,ensure_ascii=False,separators=(',',':'))},\n")
    f.write('}\n// How wide the letters are, in hundredths of their height.\nexport const widths='+json.dumps(widths,ensure_ascii=False,separators=(',',':'))+'\n')
    f.write('// The villages by the sea and Lake Peipus, by county.\nexport const coast={\n')
    for n,v in coast.items():f.write(f"  {json.dumps(n,ensure_ascii=False)}:{json.dumps(','.join(v),ensure_ascii=False)},\n")
    f.write('}\n')
print(sum(len(l) for l in table.values()),'names,',len(plates),'plates,',sum(len(l) for l in coast.values()),'by the water,',round(size/1e6,1),'MB')
