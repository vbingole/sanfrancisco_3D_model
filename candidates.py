from pack_util import *
import glob
from collections import Counter
def addr(s):
 s=re.sub(r'\b(\d+) *(ST|TH|RD|ND)\b',r'\1',s.upper())
 s=re.sub('THIRD','3',s);s=re.sub('SECOND','2',s);s=re.sub('FIRST','1',s)
 return re.sub(r'\b(STREET|ST|AVE|AVENUE|ROAD|RD|FLOOR|SUITE|FL|UNIT|STE|BLVD|WAY|PL|#)\b.*','',s).split('#')[0].strip()
rows=[r for k in sorted(glob.glob('../raw/biz[0-9].csv')) for r in csv.DictReader(open(k))]
cnt=Counter(addr(r['full_business_address']) for r in rows); tech=['5112','5132','5182','5191','54151','541715','3341','3342','541714','541713','51929']
def good(r):
 name=r['dba_name'];ad=r['full_business_address'];area=r['neighborhoods_analysis_boundaries'];c=addr(ad)
 return any(r['self_reported_naics_code'].startswith(x) for x in tech) and area in ['Financial District/South Beach','Mission Bay','South of Market','Potrero Hill','Mission','Chinatown','North Beach','Showplace Square','Tenderloin','Presidio'] and not re.search(r'(?i)apt|box|pmb|mail|\bRm \d{5}|#\s*\d{5}',ad) and c not in ['548 MARKET','2261 MARKET','388 MARKET','447 SUTTER','584 CASTRO','1390 MARKET','237 KEARNY','580 CALIFORNIA','1 SANSOME','201 SPEAR','75 BROADWAY','2248 MERCED'] and cnt[c]>=3 and re.search(r'(?i)inc|corp|llc| ltd|software|technol|\.ai\b',r['ownership_name']+name)
can=sorted([r for r in rows if good(r)],key=lambda r:r['dba_name'].lower())
if __name__=='__main__':
 print(len(rows),len(can),cnt.most_common(25))
 with open('../raw/list','w') as f:
  for i,r in enumerate(can):print(i,r['dba_name'],r['full_business_address'],file=f)
