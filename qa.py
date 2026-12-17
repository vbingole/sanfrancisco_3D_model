"""Render reproducible camera poses from the actual local site. Usage: python qa.py label [keys]."""
import http.server,threading,functools,os,sys,json,pathlib,time
from playwright.sync_api import sync_playwright
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=os.getenv('DIST','dist')))
threading.Thread(target=server.serve_forever,daemon=True).start()
out=pathlib.Path('captures')/sys.argv[1];out.mkdir(exist_ok=True,parents=True)
views={'ferry':[3218,-2825,490,-124,23],'roof':[3130,-2750,325,-130,12],'street':[3150,-2771,1.8,52,-18],'market':[2919,-2549,1.8,-135,-6],'skyline':[2825,-2490,1320,-114,12]}
views.update(dict(pier=[1727,-4442,420,-15,31],conservatory=[-2659,-287,162,1,19],square=[604,-3958,260,171,21],mission=[3630,-5,240,-36,42],arena=[3744,231,380,78,21]))
keys=sys.argv[2:] or list(views)
pairs={
'gate':([-4098,-5328,1980,68,23],[-3913,-4350,1.8,-10,-11]),
'ferry':(views['ferry'],views['street']),
'market':([2550,-2190,580,-134,31],views['market']),
'financial':([2360,-2720,950,38,27],[2545,-2555,1.8,-99,-10]),
'soma':([2320,-1340,755,-50,38],[2264,-1509,1.8,45,-8]),
'missionbay':([3700,170,1000,-65,26],[3594,141,1.8,97,-5]),
'chinatown':([2070,-2685,450,15,29],[2147,-2273,1.8,9,-5]),
'lombard':([1000,-3570,370,-80,40],[1073,-3575,1.8,-79,-10]),
'painted':([-251,-689,157,72,23],[-279,-686,1.8,82,-6]),
'peaks':([-1520,1780,810,62,21],[-1450,1623,1.8,48,6])}
for k,(a,b) in pairs.items():views[k+'-air']=a;views[k+'-walk']=b
if keys==['matrix']: keys=[k+ext+t for k in pairs for ext in ['-air','-walk']for t in ['',':night']]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROME') or (os.path.abspath('../raw/chromium') if os.path.isfile('../raw/chromium') else None),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':int(os.getenv('W','960')),'height':int(os.getenv('H','560'))},device_scale_factor=1)
 page.on('pageerror',lambda e:print('ERROR',e,flush=True))
 page.on('console',lambda m:print(m.text[:3000],flush=True) if m.type in ['error','warning'] else None)
 page.add_init_script("""let cycles=0; const raf = window.requestAnimationFrame.bind(window);window.requestAnimationFrame = cb=>raf(t=>{cb(t);cycles++});window.nframes=()=>cycles""")
 page.goto('http://127.0.0.1:'+str(server.server_port)+'/#'+','.join(map(str,views[keys[0].split(':')[0]]))+',0,0,0')
 page.wait_for_function('!!window.sf',timeout=95000)
 page.evaluate('sf.pause()')
 if not os.getenv('UI'):page.add_style_tag(content='body > :not(#city):not(#credits){display:none!important}')
 for key in keys:
  name,*args=key.split(':');pose=views[name];night='night' in args
  t=time.time()
  page.evaluate('''([p,n])=>{sf.go(p);if(p[2]<2){document.querySelector('#street').click();sf.pose.splice(0,5,...p);sf.goal.splice(0,5,...p)}if(sf.night!=n)document.querySelector('#day').click()}''',[pose,night])
  if args and args[0]!='night':page.evaluate('q=>sf.setWeather(q)',args[0])
  page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))')

  print(key,round(time.time()-t,2),page.evaluate('[sf.renderer?.info.render,sf.pose]'),flush=True)
  page.screenshot(path=str(out/(key.replace(':','-')+'.jpg')),quality=94,timeout=90000)
 if os.getenv('TRAFFIC'):
  def snap(name):page.screenshot(path=str(out/(name+'.jpg')),quality=91,timeout=90000)
  exec(open('network.py').read())
 if os.getenv('TRAVEL'):exec(open('travel.py').read())
 b.close()
