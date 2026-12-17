from geo import *
from collections import defaultdict
from shapely.geometry import Polygon
def save(name,a):
 gzip.open('dist/'+name+'.gz','wb',6).write(json.dumps(a,separators=(',',':'),ensure_ascii=False).encode())
def read(n):return json.load(open('../raw/'+n+'.json'))
