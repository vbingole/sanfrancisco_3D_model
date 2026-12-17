import gzip,json,pathlib
from collections import defaultdict
tiles=defaultdict(list)
tags=json.load(open('../ref/tags.json'))
def batch(i,j):
 if 2<=i<=8 and -9<=j<=1:return 'core'
 if i<0:return 'nw' if j<0 else 'sw'
 return 'ne' if j<0 else 'se'
for i,j,bs in json.load(gzip.open('dist/blocks.gz')):
 rows=[b for b in bs if tags.get(str(b[1]),{}).get('location')!='underground']
 if rows:tiles[batch(i,j)].append([i,j,rows])
pathlib.Path('dist/tiles').mkdir(exist_ok=True)
for name,rows in tiles.items():
 with gzip.open('dist/tiles/'+name+'.gz','wb')as f:f.write(json.dumps(rows,separators=(',',':')).encode())
