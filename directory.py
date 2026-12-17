"""Merge curated address evidence into the offline index. Safe to run again."""
from shapely.geometry import Polygon
import json,gzip
from pathlib import Path
file=Path('dist/offices.json')
items=json.loads(file.read_text())
byid={i:(h,Polygon([(x/10,z/10)for x,z in zip(v[::2],v[1::2])])) for _,_,rows in json.load(gzip.open('dist/blocks.gz')) for h,i,*v in rows if i in (129176903,1171034242,288387757,136104348)}
date='2026-12-17'
def add(key,name,address,area,sector,aliases,source,evidence,target,kind='Local office',city='San Francisco',match='Address match',secondary=''):
 if any(x['record']==key for x in items):return
 if isinstance(target,int):
  h,shape=byid[target];q=shape.representative_point();lat=round(37.77-q.y/111000,7);lon=round(q.x/88100-122.43,7)
  if not secondary:secondary='https://www.openstreetmap.org/way/'+str(target)
 else:
  lat,lon=target;target=None;h=0
 items.append(dict(name=name,address=address,city=city,neighborhood=area,longitude=lon,latitude=lat,office_type=kind,category=sector,aliases=aliases.split('|'),source_url=source,corroboration=secondary,verification_date=date,building_id=target,height=h,match=match,offset_m=None,ended='',record=key,evidence=evidence))
registry='https://data.sfgov.org/resource/g8m3-pdis.json?uniqueid='
add('a16z-sf','Andreessen Horowitz','180 Townsend St','South of Market','Venture capital','a16z|AH Capital Management','https://a16z.com/offices/','Firm lists this SF office. Building address also matches the city registration.',129176903,secondary=registry+'1222600-05-191-1102224')
add('spc-brannan','South Park Commons','380 Brannan St','South of Market','Accelerator','SPC|South Park Commons Fund','https://www.southparkcommons.com/events','Community address on the organization website and a named map footprint.',1171034242,'Community campus')
add('founders-fort','Founders, Inc.','2 Marina Blvd, Building B','Marina · Fort Mason','Accelerator','Founders Inc|F.inc|Founders Incorporated','https://f.inc/space','Fort Mason campus. Building B is based on the public business listing. Other campus spaces are separate.',288387757,'Community campus',match='Campus building')
add('anthropic-400','Anthropic','400 Howard St','Financial District/South Beach','AI','Claude|Anthropic PBC','https://www.sfchronicle.com/realestate/article/anthropic-office-lease-22192053.php','Reported lease. Staff move-in has not been verified.',136104348,'Reported lease')
add('google-spear','Google','345 Spear St','Financial District/South Beach','Technology','Alphabet|Google SF|GOOG','https://about.google/company-info/locations/','Google lists this location. Point from a separate city record at the street address.',(37.789812,-122.3897715),match='Address point',secondary=registry+'0056107-41-001-0056107')
add('1405625-12-251-1116612','Waymo','588 Brannan St','South of Market','Transportation','Waymo LLC|Waymo One|Autonomous driving',registry+'1405625-12-251-1116612','City registration. The site could serve fleet operations.',(37.776821754,-122.398500213),'Registered location',match='Address point')
add('stripe-oy','Stripe','354 Oyster Point Blvd','Oyster Point','Fintech','Stripe Payments|Stripe Inc','https://stripe.com/legal/privacy-center','Company address and named campus footprint. This is one of several international locations.',(37.66179,-122.38386),'Local office','South San Francisco','Campus vicinity','https://www.openstreetmap.org/way/1011064056')
add('tesla-eng','Tesla','1501 Page Mill Rd','Stanford Research Park','Transportation','Tesla Motors|TSLA|Engineering HQ','https://www.tesla.com/contact?redirect=no','Engineering headquarters. The corporate headquarters is outside California. Pin is approximate.',(37.4142218,-122.1492233),'Engineering office','Palo Alto','Campus vicinity','https://www.coordinatesfinder.com/coordinates/1325504-1501-page-mill-rd-palo-alto')
add('sequoia-mp','Sequoia Capital','2800 Sand Hill Rd, Suite 101','Sand Hill Road','Venture capital','Sequoia|Sequoia Fund','https://www.lpmeeting.sequoiacap.com/keyinfo','Firm lists this address. The marker indicates the Sand Hill Road corridor only.',(37.42082,-122.20808),'Local office','Menlo Park','Road vicinity','https://en.wikipedia.org/wiki/Sand_Hill_Road')
groups={'AI':'Scale AI|LlamaIndex|AI21 Labs|Credo AI|DataRobot|Snorkel AI|Unsloth|Jasper|Hyperbolic Labs|HumanSignal|Continua AI|Recall.ai|CodeAnt AI|Databricks|Genmo|Dust','Fintech':'Affirm|Brex|Plaid|Mercury|NerdWallet|Ripple|Cardless|Intuit|Carta','Transportation':'Uber|Lyft|DoorDash|Motive Technologies','Infrastructure':'Cloudflare|Fastly|Redis|HashiCorp|Datadog|Akamai Technologies|Vercel|MongoDB|Airbyte|Aiven|Mapbox|Kong','Hardware':'Intel|NVIDIA|AMD|Cisco|Apple|Chef Robotics|Particle','Health & science':'Benchling|Chai Discovery|Citizen Health|Komodo Health|Included Health|Echo Neurotechnologies','Productivity':'Asana|Atlassian|Figma|Airtable|Dropbox|Notion|Box|DocuSign|Slack|Retool|Microsoft'}
for a in items:
 for group,names in groups.items():
  if a['name'] in names.split('|'):a['category']=group
 if a['name']=='Notion':
  a.update(corroboration='https://www.notion.com/trust/privacy-policy',verification_date=date,evidence='Also a company privacy contact address. Staff occupancy unconfirmed.')
 if a['name']=='OpenAI':
  a.update(corroboration='https://help.openai.com/en/articles/7232908-requesting-a-us-sales-tax-exemption',verification_date=date,evidence='Company tax correspondence and city record agree. Current staffing unconfirmed.')
 if a['name']=='Anthropic' and '500 Howard' in a['address']:
  a.update(verification_date=date,evidence='Company-confirmed lease reported for 500 Howard. Separate expansion at 400 Howard.')
 if a['name']=='Y Combinator' and '560' in a['address']:
  a.update(verification_date=date,corroboration='https://business.sfchamber.com/list/member/y-combinator-117718',evidence='Also listed by the San Francisco Chamber of Commerce. Staff occupancy unconfirmed.')
file.write_text(json.dumps(items,indent=2,ensure_ascii=False))
