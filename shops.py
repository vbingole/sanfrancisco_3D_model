from pack_util import *
a=[]
for i,lon,lat,t in read('pois'):
 if i>0 and (t.get('amenity') in ['restaurant','cafe','bar','pub','fast_food'] or 'shop' in t):
  x,z=loc(lon,lat)
  if max(abs(x),abs(z))<7910:a.append([round(x,1),round(z,1),t['name'][:35]])
save('shops',a)
