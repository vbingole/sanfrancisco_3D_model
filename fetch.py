import requests,os,math,concurrent.futures,time
from pathlib import Path
out=Path('../raw')
out.mkdir(parents=True,exist_ok=True)
def xy(lon,lat,z):
 return int((lon+180)/360*2**z),int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)*2**(z-1))
def tiles(z,w,s,e,n):
 a,b=xy(w,n,z);c,d=xy(e,s,z)
 for x in range(a,c+1):
  for y in range(b,d+1):yield z,x,y
region=(-122.711,37.179,-121.685,37.993)
city=(-122.53,37.695,-122.336,37.845)
def get(pair):
 path,url=pair; p=out/path
 if p.exists():return
 for i in range(3):
  try:
   r=requests.get(url,timeout=55);r.raise_for_status()
   p.write_bytes(r.content);return
  except Exception as e:
   if i==2:print(path,e,flush=True)
if __name__=='__main__':
 jobs=[]
 for z,x,y in [*tiles(10,*region),*tiles(13,*city)]:
  jobs.append((f'd{z}_{x}_{y}',f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'))
 for z,x,y in [*tiles(10,*region),*tiles(12,*city)]:
  jobs.append((f'v{z}_{x}_{y}',f'https://tiles.openfreemap.org/planet/latest/{z}/{x}/{y}.pbf'))
 jobs+= [('sf.osm.pbf','https://download.bbbike.org/osm/bbbike/SanFrancisco/SanFrancisco.osm.pbf'),('three','https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js'),('three-license','https://cdn.jsdelivr.net/npm/three@0.160.0/LICENSE')]
 print(len(jobs),flush=True)
 with concurrent.futures.ThreadPoolExecutor(7) as pool:list(pool.map(get,jobs))
