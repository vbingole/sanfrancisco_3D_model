from candidates import *
from shapely import STRtree,Point
B=read('buildings')
address=defaultdict(list)
polys=[]
for j,(x,z,h,p,i,no,street,name) in enumerate(B):
 polys.append(Polygon(p))
 if no and street:address[addr(no+' '+street)].append(j)
spatial=STRtree(polys)
def point(r):return loc(*map(float,r['location'][7:-1].split()))
def match(r):
 a=addr(r['full_business_address']);q=Point(*point(r));idx=address.get(a)
 if idx:
  j=min(idx,key=lambda j:polys[j].distance(q))
  if polys[j].distance(q)<125:return (j,'Address match',round(polys[j].distance(q),1))
 j=spatial.nearest(q);return (j,'Nearby footprint',round(polys[j].distance(q),1))
if __name__=='__main__':
 print(len(address))
 with open('../raw/matched','w') as f:
  for i,r in enumerate(can):
   j,k,d=match(r)
   if k[0]=='A' and B[j][2]>8 and polys[j].area>240 and not r['dba_name'][0].isdigit() and cnt[addr(r['full_business_address'])]<130:print(i,r['dba_name'],file=f)
