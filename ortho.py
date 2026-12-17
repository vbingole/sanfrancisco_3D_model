"""Sample USGS National Map ImageryOnly orthophotos on local SF plane. Run from repository root."""
from fetch import tiles
import math,urllib.request,concurrent.futures,time
from pathlib import Path
base=Path('../ref/naip');base.mkdir(parents=True,exist_ok=True)
def fetch(t):
 z,x,y=t;p=base/f'{x}-{y}.jpg'
 if not p.exists():
  for k in range(3):
   try:
    with urllib.request.urlopen(f'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}',timeout=22) as r:
     b=r.read();assert b[:2]==b'\xff\xd8';p.write_bytes(b);return
   except Exception as e:
    if k==2:print(t,e,flush=True)
    time.sleep(1+k*2)
if __name__=='__main__':
 jobs=list(tiles(16,-122.516,37.702,-122.352,37.832))
 print(len(jobs),flush=True)
 with concurrent.futures.ThreadPoolExecutor(7) as pool:list(pool.map(fetch,jobs))

def mosaic():
 from PIL import Image
 import numpy as np
 from scipy.ndimage import map_coordinates
 ts=[(int(p.stem.split('-')[0]),int(p.stem.split('-')[1]),p)for p in base.glob('*.jpg')]
 x0=min(x for x,y,p in ts);y0=min(y for x,y,p in ts)
 m=np.zeros(((max(y for x,y,p in ts)-y0+1)*256,(max(x for x,y,p in ts)-x0+1)*256,3),dtype='uint8')
 for x,y,p in ts:
  i=(x-x0)*256;j=(y-y0)*256
  m[j:j+256,i:i+256]=np.array(Image.open(p).convert("RGB"))
 out=np.zeros((8192,8192,3),np.uint8)
 axis=np.arange(-8191,8192,2)
 xx=((axis/88100-122.43+180)/360*65536-x0)*256-.5
 yy=(((1-np.arcsinh(np.tan(np.radians(37.77-axis/111000)))/np.pi)*32768)-y0)*256-.5
 for j in range(0,8192,256):
  uv=np.meshgrid(yy[j:j+256],xx,indexing='ij')
  for i in range(3):out[j:j+256,:,i]=map_coordinates(m[:,:,i],uv,order=1)
 im=Image.fromarray(out)
 from io import BytesIO
 buf=BytesIO()
 im.save(buf,format='JPEG',quality=90)
 b=buf.getvalue()
 Path('dist/ortho.part0').write_bytes(b[:len(b)//2])
 Path('dist/ortho.part1').write_bytes(b[len(b)//2:])
 im.resize((4096,4096)).save('dist/ortho-mobile.jpg',quality=84)
 print(len(ts),'orthophoto tiles aligned')
if __name__=='__main__':mosaic()
