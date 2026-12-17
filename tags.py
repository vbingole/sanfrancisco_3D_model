import osmium,json,gzip
ids={k for _,_,rows in json.load(gzip.open('dist/blocks.gz')) for h,k,*p in rows}
d={}
for o in osmium.FileProcessor('../raw/sf.osm.pbf',osmium.osm.WAY):
 if o.id in ids:d[o.id]={k:v for k,v in o.tags if k in 'name building building:colour building:material roof:shape roof:material roof:colour building:levels building:min_level layer location tunnel height min_height historic start_date building:architecture architecture'.split()}
json.dump(d,open('../ref/tags.json','w'))
