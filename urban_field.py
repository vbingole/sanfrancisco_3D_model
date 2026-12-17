"""Two-metre urban canopy in metres and multi-scale ambient contact occlusion."""
from PIL import Image,ImageDraw,ImageFilter
import numpy as np,json,gzip,glob
im=Image.new('L',(8192,8192));d=ImageDraw.Draw(im)
for file in glob.glob('dist/tiles/*.gz'):
 for _,_,rows in json.load(gzip.open(file)):
  for h,k,*p in reversed(rows):
   d.polygon([(int(4096+x/20),int(4096+z/20)) for x,z in zip(p[::2],p[1::2])],min(255,int(h)))
contact=im.point(lambda p:min(255,p*22)).filter(ImageFilter.GaussianBlur(1.9))
area=im.point(lambda p:min(255,p*5)).filter(ImageFilter.GaussianBlur(8))
Image.merge('RGB',(im,contact,area)).resize((4096,4096)).save('dist/canopy.png',compress_level=3)
