import mapbox_vector_tile as mvt
from geo import *
seeds={'AAPL':(-122.009,37.335),'GOOGL':(-122.084,37.422),'META':(-122.148,37.485),'NVDA':(-121.965,37.37),'INTC':(-121.963,37.388),'ADBE':(-121.893,37.33),'NFLX':(-121.965,37.26),'AVGO':(-122.14,37.39),'CSCO':(-121.951,37.409),'AMD':(-121.976,37.38),'PANW':(-121.982,37.38),'RBLX':(-122.296,37.542),'HOOD':(-122.195,37.485),'INTU':(-122.099,37.43)}
def campus(k):
 x,y=xy(*seeds[k],14)
 name=f'campus{x}_{y}'
 get((name,f'https://tiles.openfreemap.org/planet/latest/14/{x}/{y}.pbf'))
 if not (out/name).exists():return
 t=mvt.decode((out/name).read_bytes(),default_options={'y_coord_down':True})
 for layer in ['poi','housenumber','building']:
  for f in t.get(layer,{}).get('features',[]):
   a=f['properties'];s=a.get('name','');n=a.get('housenumber','')
   if not re.search('Google|Alphabet Inc|Nvidia|NVIDIA|Meta |Facebook|Apple Park|Netflix|Palo Alto Networks|Adobe|Broadcom|Robinhood|Cisco Systems|AMD|Intel |Intuit|Roblox',s) and n not in ['1600','2788','2485','2200','345','121','170','3000','3421','2800','1']:continue
   if f['geometry']['type']!='Point':continue
   i,j=f['geometry']['coordinates'];lon=(x+i/4096)/2**14*360-180;lat=math.degrees(math.atan(math.sinh(math.pi*(1-2*(y+j/4096)/2**14))))
   if math.dist((lon,lat),seeds[k])<.007:print(k,s or n,round(lon,6),round(lat,6),flush=True)
with concurrent.futures.ThreadPoolExecutor(5) as pool:list(pool.map(campus,seeds))
