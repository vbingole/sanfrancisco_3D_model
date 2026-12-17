import gzip,json,math
from shapely.geometry import Point,Polygon
from collections import Counter
def unpack(name):return json.load(gzip.open('dist/'+name+'.gz'))
a=json.load(open('dist/offices.json'))
ids={r['building_id']:r for r in a if r['building_id']}
buildings={};total=0
for i,j,rows in unpack('blocks'):
 for h,k,*p in rows:
  total+=1
  if k in ids:buildings[k]=Polygon([(x/10,z/10) for x,z in zip(p[::2],p[1::2])])
assert set(ids)==set(buildings)
for r in a:
 assert all(r[k] for k in ['name','address','longitude','latitude','office_type','source_url','aliases','verification_date','city'])
 x,z=(r['longitude']+122.43)*88100,(37.77-r['latitude'])*111000
 if r['building_id']:
  assert buildings[r['building_id']].distance(Point(x,z))<1.5,r['name']
print('Offices:',len(a),'Unique names:',len(set(r['name'] for r in a)),Counter(r['office_type'] for r in a))
print('Buildings:',total,'Matched:',len(ids),'Pins:',Counter(r['match'] for r in a),'Max address offset (m):',max(r['offset_m'] or 0 for r in a))
print('POIs:',len(unpack('places')))
lines=unpack('lines')
from shapely.geometry import LineString
for n,p,st,i in lines:
 t=LineString([k[:2] for k in p]);m=max(t.distance(Point(x,z)) for _,x,z,s in st)
 assert m<95 and len(st)>=2 and t.length>1000
 print(n,len(st),round(t.length),round(m,1))
roads=unpack('roads');edges,ctl,turn=unpack('traffic')
assert all(len(roads[i][1])>j>k for i,k,j,*_ in edges)
print(len(edges),'segments',len(turn),'restrictions',Counter(ctl.values()),'stop records',sum(len(l[2]) for l in lines))
