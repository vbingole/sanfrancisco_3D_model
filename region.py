from fetch import *
import json
a=json.load(open('../raw/tickers'))
wanted='AAPL GOOGL META NVDA TSLA MSFT AMZN ADBE AMD INTC CSCO AVGO NFLX PLTR PANW ORCL NOW INTU PYPL HPQ AMAT MU KLAC MRVL LRCX SNDK WDAY CRM ABNB UBER SNOW DDOG NET DASH RBLX RDDT TWLO PINS FSLY LYFT DBX DOCU CRWD ZM COIN AFRM OKTA MDB TEAM TTD HOOD EXPE INTU EA ROKU SPSC PATH CRWV SAIL TWST GILD VRTX ILMN BIIB DNA RXRX NTNX BOX CHWY ACHR JOBY FIG FLY F ISRG PCOR S STX APP DUOL DDOG WBD RKT EVLV AI ANET CVLT SYNA GFS U BMBL CFLT BILL FIVN ASAN IOT XYZ CART LULU CDNS SNPS WDC TSM SMCI VEEV RIVN RGTI QUBT RBRK'.split()
def download(item):
 k=item['ticker'];cik=str(item['cik_str']).zfill(10)
 if k in wanted:
  get(('sec'+k,'https://data.sec.gov/submissions/CIK'+cik+'.json'))
  try:
   d=json.load(open(out/('sec'+k)));b=d['addresses']['business']
   if b['stateOrCountry']=='CA':print(k,d['name'],b['street1'],b['city'],flush=True)
  except:pass
with concurrent.futures.ThreadPoolExecutor(3) as p:list(p.map(download,a.values()))
