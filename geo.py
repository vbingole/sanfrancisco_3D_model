from fetch import *
import numpy as np,osmium
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter,map_coordinates
import json,struct,gzip,math,csv,re
def loc(a,b):return ((a+122.43)*88100,(37.77-b)*111000)
def dem(z,bounds,start,end,step,name):
 tileset=list(tiles(z,*bounds))
 xs,ys=zip(*[t[1:] for t in tileset])
 m=np.zeros(((max(ys)-min(ys)+1)*256,(max(xs)-min(xs)+1)*256),np.float32)
 for _,x,y in tileset:
  a=np.array(Image.open(out/f'd{z}_{x}_{y}'),np.float32)
  i=(x-min(xs))*256;j=(y-min(ys))*256
  m[j:j+256,i:i+256]=a[:,:,0]*256+a[:,:,1]+a[:,:,2]/256-32768
 p=np.arange(start,end+1,step)
 xx=((p/88100-122.43+180)/360*2**z-min(xs))*256-.5
 yy=(((1-np.arcsinh(np.tan(np.radians(37.77-p/111000)))/np.pi)*2**(z-1))-min(ys))*256-.5
 a=map_coordinates(m,np.meshgrid(yy,xx,indexing='ij'),order=1,mode='nearest')
 a=gaussian_filter(np.clip(a,1.2,1400),.95 if z==13 else .45)
 print(name,a.shape,a.min(),a.max())
 gzip.open('dist/'+name+'.gz','wb').write((a*10).astype('<i2').tobytes())
def texture(z,bounds,start,end,size,name):
 import mapbox_vector_tile as mvt
 scale=size/(end-start)
 im=Image.new('RGB',(size,size),(183,174,157) if z==12 else (151,156,118))
 d=ImageDraw.Draw(im)
 def pt(a,b):
  x,y=loc(a,b);return (round((x-start)*scale),round((y-start)*scale))
 def v(i,j):
  return pt(i/2**z*360-180,math.degrees(math.atan(math.sinh(math.pi*(1-2*j/2**z)))))
 data=[]
 for _,x,y in tiles(z,*bounds):
  t=mvt.decode((out/f'v{z}_{x}_{y}').read_bytes(),default_options={'y_coord_down':True})
  data.append((x,y,t))
 for key in ['landuse','landcover','water','transportation']:
  for x,y,t in data:
   for f in t.get(key,{}).get('features',[]):
    a=f['geometry'];k=f['properties'].get('class')
    col={'wood':'#54744c','grass':'#89a65e','park':'#749653','forest':'#54744c','sand':'#dbc693','residential':'#bdb8a9','industrial':'#b4aca2','commercial':'#aeaa9f','cemetery':'#79985e','farmland':'#adb175','recreation_ground':'#82a05e'}.get(k)
    if key=='water':col='#0000ff'
    if key=='transportation':
     if k not in ('motorway','trunk','primary','secondary','tertiary','minor') or z==12:continue
     col='#b9b4ac'
    if not col:continue
    for g in a['coordinates'] if a['type'].startswith('Multi') else [a['coordinates']]:
     if 'Polygon' in a['type']:
      for i,r in enumerate(g):
       if len(r)>2:d.polygon([v(x+p/4096,y+q/4096) for p,q in r],col if not i else '#aaa787')
     elif 'Line' in a['type']:d.line([v(x+p/4096,y+q/4096) for p,q in g],col,1)
 if z==12:
  for p in json.load(open('../raw/parks.json')):d.polygon([(round((x-start)*scale),round((y-start)*scale)) for x,y in p],'#749852')
  for road in json.load(open('../raw/r.json')):
   w,pts=road[:2]
   d.line([(round((x-start)*scale),round((y-start)*scale)) for x,y in pts],'#757574',max(1,round(w*scale)))
 im.save('dist/'+name+'.png')
def extract():
 parks=[];roads=[];buildings=[];counts=[0]*4;special=[];trees=[];pois=[];entrances=[]
 from scipy.spatial import cKDTree
 heights=[]
 for row in csv.reader(open('../raw/heights')):
  if row[0].startswith('POINT') and row[1]:heights.append([*loc(*map(float,row[0][7:-1].split())),float(row[1])])
 print('city points',len(heights),flush=True)
 if heights:tree=cKDTree([h[:2] for h in heights])
 widths=dict(motorway=12,trunk=12,primary=15,secondary=13,tertiary=12,unclassified=8,residential=9,living_street=6,motorway_link=6,primary_link=6,secondary_link=6)
 for o in osmium.FileProcessor('../raw/sf.osm.pbf',osmium.osm.NODE|osmium.osm.WAY).with_locations():
  t=o.tags
  if o.is_node():
   if t.get('natural')=='tree':trees.append([round(k,1) for k in loc(o.location.lon,o.location.lat)])
   if 'entrance' in t:entrances.append([round(k,1) for k in loc(o.location.lon,o.location.lat)])
   if 'name' in t and ('amenity' in t or 'office' in t or 'tourism' in t or 'shop' in t):pois.append([o.id,o.location.lon,o.location.lat,dict(t)])
   continue
  if not len(o.nodes) or not o.nodes[0].location.valid():continue
  x,y=loc(o.nodes[0].lon,o.nodes[0].lat)
  if max(abs(x),abs(y))>8160 or y>7350:continue
  b=t.get('building');w=widths.get(t.get('highway'));park=t.get('leisure') in ['park','garden','golf_course','pitch'] or t.get('natural')=='wood'
  if not b and not w and not park:continue
  p=[(round(u,1),round(v,1)) for n in o.nodes if n.location.valid() for u,v in [loc(n.lon,n.lat)]]
  if len(p)<2:continue
  if 'name' in t and ('office' in t or 'amenity' in t or 'tourism' in t):pois.append([-o.id,o.nodes[0].lon,o.nodes[0].lat,dict(t)])
  if park and len(p)>3 and o.is_closed():parks.append(p)
  if w and not t.get('tunnel') and not t.get('bridge') and t.get('access')!='private':
   if t.get('oneway')=='yes':w=max(5,w-2)
   if t.get('lanes','').isdigit():w=min(26,max(w-2,int(t['lanes'])*3.3+2))
   roads.append([w,p,o.id,t.get('name','')])
  if b and o.is_closed() and len(p)>3 and b not in ('no','roof'):
   p=p[:-1];n=len(p);x=sum(i for i,j in p)/n;y=sum(j for i,j in p)/n
   if max(abs(x),abs(y))>8150:continue
   h=0;kind=0
   for key in ('height','building:levels'):
    s=t.get(key,'');m=re.match(r'[\d.]+',s)
    if m:
     h=float(m[0])*(3.25 if key!='height' else .3048 if 'ft' in s or "'" in s else 1)
     if h>1:kind=1 if key=='height' else 2;break
   if not kind and heights:
    dist,idx=tree.query([x,y])
    if dist<6 and heights[idx][2]>1:h=heights[idx][2];kind=3
   if not kind:h=3 if b in ['garage','shed','garages'] else 6.5+(o.id%4)*1.4
   counts[kind]+=1
   if h>120 or t.get('name') in ['Coit Tower','San Francisco Ferry Building','Palace of Fine Arts','San Francisco City Hall','Alcatraz Lighthouse']:special.append([t.get('name'),o.id,x,y,h])
   buildings.append([x,y,min(h,330),p,o.id,t.get('addr:housenumber'),t.get('addr:street'),t.get('name')])
 print(counts,len(roads),len(parks),len(trees),len(entrances),flush=True)
 for k,a in locals().copy().items():
  if k in ['trees','parks','roads','special','buildings','pois','entrances','counts']:json.dump(a,open('../raw/'+('r' if k=='roads' else k)+'.json','w'),separators=(',',':'))
if __name__=='__main__':
 extract()
 dem(13,city,-8192,8192,16,'sf');dem(10,region,-24576,65536,128,'bay')
 texture(12,city,-8192,8192,8192,'sf');texture(10,region,-24576,65536,4096,'bay')
