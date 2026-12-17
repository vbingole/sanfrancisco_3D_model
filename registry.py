import requests,concurrent.futures,os,csv,sys
from pathlib import Path
def get(n):
 path=Path('../raw/biz'+str(n)+'.csv')
 if path.exists():return
 select='uniqueid,dba_name,ownership_name,full_business_address,location,location_end_date,neighborhoods_analysis_boundaries,self_reported_naics_code,data_as_of'
 where="location_end_date is null and location is not null and city='San Francisco' and administratively_closed is null"
 if n=='former':where="location_end_date is not null and location is not null and city='San Francisco' and (upper(dba_name) like '%TWITTER%' or upper(dba_name) like '%ZENDESK%' or upper(dba_name) like '%GITHUB%' or upper(dba_name) like '%OPENAI%' or upper(dba_name) like '%STRIPE%')"
 r=requests.get('https://data.sfgov.org/resource/g8m3-pdis.csv',params={'$select':select,'$where':where,'$limit':25000,'$offset':0 if n=='former' else n*25000,'$order':'uniqueid'},timeout=180)
 print(n,r.status_code,len(r.content),r.text[:240],flush=True)
 if r.ok:path.write_bytes(r.content)
with concurrent.futures.ThreadPoolExecutor(5) as pool:list(pool.map(get,[0,1,2,3,4,5,'former']))
