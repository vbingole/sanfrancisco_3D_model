# USGS 3DEP CA_SanFrancisco_B23. Reproject bare earth onto the local plane.
import numpy as np,json,gzip,rasterio,glob,pyproj
from scipy.ndimage import gaussian_filter,map_coordinates
xy=pyproj.Transformer.from_crs(4326,26910,always_xy=True)
a=np.arange(-8192,8193,8)
lon,lat=np.meshgrid(a/88100-122.43,37.77-a/111000)
x,y=xy.transform(lon,lat)
old=np.frombuffer(gzip.open('dist/sf.gz','rb').read(),'<i2').reshape(1025,1025)
h=map_coordinates(old.astype('f'),np.indices(x.shape)*.5,order=1)*.1
valid=np.zeros(h.shape,bool)
for name in glob.glob('../ref/x*.tif'):
 with rasterio.open(name)as d:
  i,j=d.index(0,0)
  I=(d.bounds.top-y).astype(int);J=(x-d.bounds.left).astype(int)
  ok=(I>=0)&(J>=0)&(I<d.height)&(J<d.width)
  z=d.read(1)[I[ok],J[ok]]
  use=(z>-.5)&(z<450)
  valid[ok]=use|valid[ok]
  h[ok]=np.where(use,z,h[ok]);print(name,use.sum(),flush=True)
h=gaussian_filter(np.maximum(h,1.25),.66)
print('LiDAR %',valid.mean()*100,'max',h.max(),flush=True)
gzip.open('dist/relief.gz','wb',7).write(np.rint(h*10).astype('<i2').tobytes())
