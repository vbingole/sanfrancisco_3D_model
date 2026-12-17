from audit import *
import sys
date='2026-12-16'
lookup={r["uniqueid"]:r for r in rows}
# Freeze the original candidate sequence. Never relabel unrelated companies after a registry refresh.
can=[lookup.get(k) for k in json.load(open("selection-order.json"))]
initial=[1192,972,61,1445,1547,1383,1539,1479,1471,1399,1035,100,856,43,188,620,680,957,895,1429,1053,310,124,148,88,68,66,70,73,89,97,103,105,109,185,194,199,205,220,244,258,260,275,283,285,286,294,316,339,340,355,362,396,401,406,409,415,421,440,447,454,458,479,526,527,539,542,557,582,596,602,622,634,637,641,650,651,652,653,656,666,668,674,690,704,711,728,756,757,769,795,815,819,835,848,854,889,892,912,917,961,1024,1029,1047,1063,1101,1106,1129,1150,1161,1225,1246,1252,1278,1295,1319,1323,1333,1347,1458,1462,1497,1506,1527,1564]
pretty={1192:'Salesforce',972:'OpenAI',61:'Airbnb',1445:'Uber',1547:'xAI',1383:'Thinking Machines Lab',1539:'World Labs',1479:'Vercel',1471:'Vanta',1399:'Together AI',1035:'Periodic Labs',100:'Apple',856:'Microsoft',43:'Adobe',188:'Benchling',620:'Harvey',680:'Instacart',957:'Okta',895:'Mozilla',1429:'Twilio',1053:'Plaid',310:'Cloudflare',124:'Asana',148:'Atlassian',97:'AppDirect',103:'AppLovin',105:'AppsFlyer',185:'Beacons',199:'BigCommerce',244:'ByteDance',275:'Chai Discovery',316:'CodeAnt AI',362:'Credo AI',396:'Datadog',401:'DataRobot',406:'dbt Labs',409:'Decart',440:'DocuSign',539:'Five9',557:'FOSSA',596:'GoodData',622:'HashiCorp',641:'Honeycomb',650:'HumanSignal',653:'Recall.ai',656:'IBM',728:'Jasper',769:'Lattice',795:'LlamaIndex',815:'MaintainX',819:'Mapbox',848:'Mercury',854:'micro1',889:'MotherDuck',912:'NerdWallet',1024:'Particle',1029:'Pendo',1161:'Ripple',1225:'Segment',1246:'Shopify',1278:'Snorkel AI',1462:'Unsloth',1497:'Voxel'}
aka={'OpenAI':['ChatGPT','GPT','Codex'],'Salesforce':['CRM','Salesforce Tower'],'Anthropic':['Claude'],'Google':['Alphabet','GOOG','Googleplex'],'Apple':['AAPL','Apple Park'],'Microsoft':['MSFT'],'Anysphere':['Cursor'],'Y Combinator':['YC'],'GitHub':['Copilot'],'Meta':['Facebook','Instagram'],'xAI':['Grok'],'Uber':['Uber Technologies'],'ByteDance':['TikTok'],'IBM':['International Business Machines'],'Twitter':['X'],'Mozilla':['Firefox'],'DoorDash':['DASH'],'Airbnb':['ABNB']}
main={'Salesforce':'https://www.salesforce.com/company/locations/','Airbnb':'https://investors.airbnb.com/resources/default.aspx','Uber':'https://data.sec.gov/submissions/CIK0001543151.json','OpenAI':'https://cdn.openai.com/pdf/openai-letter-to-governor-newsom-20261020.pdf','Anthropic':'https://www.sfchronicle.com/realestate/article/anthropic-office-lease-22192053.php'}
off=[]
def add(r,name,kind='Registered location',category='Technology',require=True):
 j,k,d=match(r)
 x,z,h,p,i,no,street,label=B[j]
 if require and k!='Address match':return False
 if not r['location_end_date'] and name in ['Salesforce','Airbnb','Uber'] and len([o for o in off if o['name']==name])==0:kind='Headquarters'
 if name in ['OpenAI','Anthropic','Thinking Machines Lab','xAI','World Labs','Chai Discovery','Periodic Labs','Together AI','Perplexity','Harvey','Decart','Anysphere']:category='AI'
 title=r['full_business_address']
 if any(o['name']==name and addr(o['address'])==addr(title) for o in off):return False
 if k=='Address match':
  q=polys[j].representative_point();X,Y=q.x,q.y
 else:X,Y=point(r);i=None;h=0;k='Address point'
 if name=='Salesforce' and title=='415 Mission St':i=431972186;X,Y,h=2914.7,-2195,326;k='Address match'
 lon,lat=round(X/88100-122.43,7),round(37.77-Y/111000,7)
 aliases=list(dict.fromkeys([r['dba_name'],r['ownership_name']]+aka.get(name,[])))
 link='https://data.sfgov.org/resource/g8m3-pdis.json?uniqueid='+r['uniqueid']
 off.append(dict(name=name,address=title,city='San Francisco',neighborhood=r['neighborhoods_analysis_boundaries'],longitude=lon,latitude=lat,office_type=kind,category=category,aliases=aliases,source_url=link,corroboration=main.get(name,'') if not any(o['name']==name for o in off) else '',verification_date=date,building_id=i,height=h,match=k,offset_m=d if i else None,ended=r['location_end_date'][:10],record=r['uniqueid']))
 return True
def clean(r):
 return re.split(r'(?i),? (?:Inc\b|LLC|Corp\b|Corporation|Incorporated|Ltd\b)',r['dba_name'])[0].replace(' Ai',' AI')
for n in initial:
 if not can[n]:raise ValueError('Registry changed. Recheck selected records before regenerating the office index.')
 assert add(can[n],pretty.get(n,clean(can[n]))),n
 if len(off)==100:break
assert len(off)==100 and len({r['name'] for r in off})==100
assert all(r['building_id'] and r['offset_m']<125 and not r['ended'] and r['source_url'] for r in off)
print('First 100',len({r['building_id'] for r in off}),max(o['offset_m'] for o in off),[(o['name'],o['address'],o['offset_m']) for o in off if o['offset_m']>55 or o['name'] in main])
if 'first' in sys.argv:
 json.dump(off,open('../raw/first100.json','w'));quit()
more=[32,35,36,37,48,49,51,53,58,86,87,93,102,104,107,115,116,118,119,121,137,141,144,158,159,164,178,180,213,229,241,242,255,257,264,288,307,321,326,328,333,343,345,353,366,371,391,411,412,420,426,443,452,467,468,470,471,474,480,497,530,540,565,566,574,584,589,590,599,604,608,654,657,676,706,747,748,749,760,767,772,778,781,790,796,799,831,838,865,871,893,914,932,967,981,984,995,1041,1048,1049,1056,1057,1064,1114,1138,1149,1167,1169,1178,1179,1216,1222,1230,1248,1251,1259,1262,1263,1270,1273,1275,1279,1290,1299,1300,1310,1334,1338,1340,1354,1388,1390,1410,1414,1415,1417,1420,1450,1454,1456,1474,1489,1494,1496,1498,1510,1524,1530,1532,1543,1559,1561,1573]
chosen=initial+more
if 'buildings' in sys.argv:
 for n in chosen:
  if len({o['building_id'] for o in off})>=100:break
  if n>=len(can):continue
  j,k,d=match(can[n])
  if k=='Address match' and B[j][4] not in {o['building_id'] for o in off} and d<55:add(can[n],pretty.get(n,clean(can[n])))
 print(len(off),len({o['building_id'] for o in off}),max(o['offset_m'] for o in off))
 assert len({o['building_id'] for o in off})==100
 json.dump(off,open('../raw/firstbuildings.json','w'));quit()
byid={r['uniqueid']:r for r in rows+list(csv.DictReader(open('../raw/bizformer.csv')))}
for row in '''1351708-01-241-1128987|Anthropic|AI
1367379-07-241-1137639|Perplexity|AI
1416980-03-261-1169573|Anysphere|AI
1335977-06-231-1029946|Y Combinator|Accelerator
1353781-02-241-1029946|Y Combinator|Accelerator
0436557-01-001-0436557|Founders Fund|Venture capital
1256618-07-201-0478138|Benchmark|Venture capital
1145103-05-171-0390610|Kleiner Perkins|Venture capital
1143254-04-171-1040678|Initialized Capital|Venture capital
1038034-08-151-1017568|Accel|Venture capital
1246156-02-201-1079508|Google|Technology
1144261-04-171-0456831|GitHub|Technology
1086712-08-161-0472762|Pinterest|Technology
1259044-09-201-1082353|Amazon|Technology
1277124-05-211-1012430|DoorDash|Technology
1075136-06-161-0434614|LinkedIn|Technology
1342781-09-231-0480774|Reddit|Technology
1343363-09-231-0319557|Autodesk|Technology
1415224-03-261-1083476|Brex|Fintech
1189569-05-181-0462521|Lyft|Transportation
1308272-06-221-1011192|Samsara|Technology
1428003-07-261-0478696|Affirm|Fintech
1229559-07-191-0396001|Atlassian|Technology
1424095-06-261-0443665|Unity|Technology
1222562-05-191-0447370|Twilio|Technology
1289689-10-211-1078227|Scale AI|AI
0420520-01-002-0420520|Twitter|Technology
0444588-02-001-0444588|Zendesk|Technology'''.splitlines():
 code,name,cat=row.split('|');r=byid[code]
 add(r,name,'Former location' if r['location_end_date'] else 'Local office' if name=='Anthropic' else 'Registered location',cat,False)
add(byid['1430731-08-261-1014016'],'Databricks','Headquarters',require=False)
off[-1]['corroboration']='https://www.databricks.com/blog/databricks-doubles-down-ai-products-opens-new-235000-square-foot-san-francisco-headquarters'
add(byid['1428272-07-261-0422846'],'Dropbox',require=False)
for n,name in [(392,'Databricks'),(435,'Discord'),(535,'Figma'),(940,'Notion'),(1267,'Slack')]:add(can[n],name,require=False)
for n in chosen:
 if n==584:continue
 r=can[n];name=pretty.get(n,clean(r));j,k,d=match(r)
 if d<=55 and k=='Address match':add(r,name)
def sec(t):
 a=json.load(open('../raw/sec'+t));return a['addresses']['business'],'https://data.sec.gov/submissions/CIK'+a['cik']+'.json'
for t,name in zip('DASH OKTA TEAM TWLO IOT AFRM U RDDT DOCU CART PINS FIG NET DBX LYFT ASAN'.split(),'DoorDash Okta Atlassian Twilio Samsara Affirm Unity Reddit DocuSign Instacart Pinterest Figma Cloudflare Dropbox Lyft Asana'.split()):
 b,link=sec(t)
 for o in off:
  if o['name']==name and addr(b['street1'])==addr(o['address']):o.update(office_type='Principal office',corroboration=link)
for o in off:
 if o['name']=='OpenAI':o['office_type']='Local office'
 if o['name']=='Planful Headquarters':o['name']='Planful'
 if o['name']=='Unity Technologies SF':o['name']='Unity'
for l in '''AAPL|Apple|-122.011392|37.334836
GOOGL|Google|-122.081687|37.420762
META|Meta|-122.146361|37.485824
NVDA|NVIDIA|-121.967082|37.370545
AMD|AMD|-121.970376|37.382959
INTC|Intel|-121.963364|37.387831
PANW|Palo Alto Networks|-121.982746|37.383428
ADBE|Adobe|-121.893868|37.33095
NFLX|Netflix|-121.963938|37.256925
RBLX|Roblox|-122.292724|37.543552
INTU|Intuit|-122.09806|37.427225
CSCO|Cisco|-121.949658|37.408968'''.splitlines():
 t,name,x,z=l.split('|');b,link=sec(t)
 off.append(dict(name=name,address=b['street1'].title(),city=b['city'].title(),neighborhood='Bay Area',longitude=float(x),latitude=float(z),office_type='Headquarters',category='Technology',aliases=[t]+aka.get(name,[]),source_url=link,corroboration=f'https://www.openstreetmap.org/?mlat={z}&mlon={x}#map=17/{z}/{x}',verification_date=date,building_id=None,height=0,match='Campus vicinity',offset_m=None,ended='',record=t))
print('Office totals',len(off),len({o['name'] for o in off}),len({o['building_id'] for o in off if o['building_id']}),Counter(o['office_type'] for o in off))
print([(r['name'],r['address'],r['match']) for r in off[100:133]])
print([o['name'] for o in off if len(o['name'])>23])
json.dump(off,open('dist/offices.json','w'),ensure_ascii=False,indent=1)
pois=[]
for i,lon,lat,t in read('pois'):
 if not (-122.52<lon<-122.34 and 37.708<lat<37.836):continue
 code=t.get('amenity') if t.get('amenity') in ['cafe','bar','pub','restaurant'] else t.get('tourism')
 if code not in ['museum','viewpoint','cafe','bar','pub','restaurant']:continue
 pois.append([t['name'],lon,lat,'café' if code=='cafe' else code,'https://www.openstreetmap.org/'+('node/' if i>0 else 'way/')+str(abs(i))])
print(Counter(a[3] for a in pois))
save('places',pois)
