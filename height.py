from fetch import *
import shapely,csv
def pull(i):
 url='https://data.sfgov.org/resource/ynuv-fyni.csv?$select=shape,hgt_median_m&$order=sf16_bldgid&$limit=25000&$offset='+str(i*25000)
 get(('h'+str(i),url))
with concurrent.futures.ThreadPoolExecutor(4) as pool:list(pool.map(pull,range(8)))
with open('../raw/heights','w') as f:
 w=csv.writer(f)
 for i in range(8):
  for row in csv.reader(open('../raw/h'+str(i))):
   if row[0].startswith('MULTI'):w.writerow([shapely.from_wkt(row[0]).centroid.wkt,row[1]])
