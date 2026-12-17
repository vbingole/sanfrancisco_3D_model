from pack_util import *
from math import dist
from collections import Counter
import shapely
names={2007933:'F Market & Wharves',1959009:'Powell–Hyde cable car',1959010:'Powell–Mason cable car',2852264:'California cable car',63223:'Muni Metro N Judah',63250:'Muni Metro T Third',2877693:'Muni Metro J Church',91022:'Muni Metro M Ocean View',63572:'Muni Metro K Ingleside',2124174:'Muni Metro L Taraval',2851725:'BART Blue Line',9605482:'Caltrain Local',14764484:'Golden Gate Ferry · Sausalito',13885468:'Treasure Island Ferry'}
names.update({9599446:'San Francisco Bay Ferry · Pier 41',2007949:'22 Fillmore · trolleybus',2978568:'1 California · trolleybus'})
ro={};restr=[];needed=set()
def load(mask):return osmium.FileProcessor('../raw/sf.osm.pbf',mask)
for r in load(osmium.osm.RELATION):
 if r.id in names:
  ro[r.id]=[(m.type,m.ref,m.role) for m in r.members];needed.update(m.ref for m in r.members)
 if r.tags.get('type')=='restriction':
  a={m.role:m.ref for m in r.members}
  if all(i in a for i in ['via','from','to']):restr.append([a['via'],a['from'],a['to'],r.tags.get('restriction','')])
stops={};ways={};ctrl={};ids={i:(n,w) for n,(w,p,i,_) in enumerate(read('r'))};parts=[];cnt=Counter()
def pt(o):return [round(k,1) for k in loc(o.lon,o.lat)]
for o in load(osmium.osm.NODE|osmium.osm.WAY).with_locations():
 t=o.tags
 if o.is_node():
  if o.id in needed:stops[o.id]=[t.get('name',''),*pt(o.location)]
  if t.get('highway') in ['traffic_signals','stop','crossing','give_way']:ctrl[o.id]=t.get('highway')
 elif o.id in needed or o.id in ids:
  ns=[n for n in o.nodes if n.location.valid()]
  if len(ns)<2:continue
  if o.id in needed:ways[o.id]=[pt(n)+[int(t.get('tunnel','no')!='no')] for n in ns]
  if o.id in ids:
   r,w=ids[o.id];one=t.get('oneway','yes' if t.get('junction')=='roundabout' else 'no')
   s=t.get('maxspeed','');m=re.search('[0-9]+',s);speed=round(float(m[0])*(.44704 if 'mph' in s else .278),1) if m else 8.9
   li=[n.ref for n in ns];cnt.update(li);parts.append([o.id,r,li,one,speed])
lines=[]
for i,name in names.items():
 ss=[stops[k] for a,k,b in ro[i] if a=='n' and b.startswith('stop') and k in stops]
 ww=[ways[k] for a,k,b in ro[i] if a=='w' and not b and k in ways]
 chains=[];path=[]
 for n,p in enumerate(ww):
  if not path and n+1<len(ww):
   nxt=ww[n+1];rev=min(dist(p[0],j) for j in [nxt[0],nxt[-1]])<min(dist(p[-1],j) for j in [nxt[0],nxt[-1]])
  else:rev=dist(path[-1],p[0])>dist(path[-1],p[-1]) if path else (ss and dist(ss[0][1:],p[-1][:2])<dist(ss[0][1:],p[0][:2]))
  if rev:p=p[::-1]
  if path and dist(path[-1],p[0])>35:chains.append(path);path=[]
  path.extend(p[1:] if path else p)
 chains.append(path)
 def length(p):return sum(dist(j,k) for j,k in zip(p,p[1:]))
 path=max(chains,key=lambda p:sum(dist(j,k) for j,k in zip(p,p[1:]) if max(map(abs,j))<8200))
 if len(path)<2:print('missing',name);continue
 if ss and dist(path[0][:2],ss[0][1:])>dist(path[-1][:2],ss[0][1:]):path.reverse()
 line=shapely.LineString([j[:2] for j in path])
 rows=[]
 for label,x,z in ss:
  q=shapely.Point(x,z)
  if line.distance(q)<95:rows.append([label or 'Stop '+str(len(rows)+1),x,z,round(line.project(q),1)])
 print(name,len(chains),int(length(path)),len(rows),rows[:1],rows[-1:],flush=True)
 lines.append([name,path,sorted(rows,key=lambda a:a[-1]),i])
edges=[];ns=set()
for i,r,li,one,speed in parts:
 start=0
 for j,v in enumerate(li):
  if j and (j==len(li)-1 or cnt[v]>1 or ctrl.get(v) in ['traffic_signals','stop','give_way']):
   a=li[start];ns.update([a,v]);edges.append([r,start,j,a,v,one,speed]);start=j
save('traffic',[edges,{k:v for k,v in ctrl.items() if k in ns},[r for r in restr if r[0] in ns]])
save('lines',lines)
print(len(edges),len(ns),Counter(ctrl[k] for k in ns if k in ctrl),len([r for r in restr if r[0] in ns]))
