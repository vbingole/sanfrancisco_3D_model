from geo import *
from collections import defaultdict
from shapely.geometry import Polygon
Image.MAX_IMAGE_PIXELS=None
im=Image.open('dist/sf.png');d=ImageDraw.Draw(im)
def save(name,a):
 gzip.open('dist/'+name+'.gz','wb',6).write(json.dumps(a,separators=(',',':'),ensure_ascii=False).encode())
def read(n):return json.load(open('../raw/'+n+'.json'))
cells=defaultdict(list)
for x,y,h,p,i,*_ in read('buildings'):
 if i in [237735191,432712476,432712477,432712478,432712479] or (y<-5000 and x<-3200 and h>100):continue
 if len(p)>10:p=list(Polygon(p).simplify(.36).exterior.coords)[:-1]
 if len(p)<3:continue
 pts=[(round(a/2+4096),round(b/2+4096)) for a,b in p]
 d.polygon([(a+int(h*.24),b+int(h*.17)) for a,b in pts],'#777269')
 c=179+i%38;d.polygon(pts,(c,c-4,c-10))
 k=(int(x//512),int(y//512))
 cells[k].append([round(h,1),i,*[round(j*10) for pt in p for j in pt]])
im.save('dist/city.png')
save('blocks',[[*k,sorted(v,reverse=True)] for k,v in cells.items()])
save('roads',read('r'));save('trees',read('trees'));save('doors',read('entrances'))
