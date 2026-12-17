import http.server,threading,functools,os
server=http.server.ThreadingHTTPServer(('127.0.0.1',int(os.getenv("PORT","8091"))),functools.partial(http.server.SimpleHTTPRequestHandler,directory='dist'))
threading.Thread(target=server.serve_forever,daemon=True).start()
from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROME') or (os.path.abspath('../raw/chromium') if os.path.isfile('../raw/chromium') else None),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 mobile='MOBILE' in os.environ
 page=b.new_page(viewport={'width':390,'height':844} if mobile else {'width':1050,'height':660},has_touch=mobile,is_mobile=mobile,device_scale_factor=1)
 page.on('pageerror',lambda e:print('ERROR',e,flush=True))
 page.on('console',lambda m:print(m.text[:600],flush=True))
 page.goto(os.environ.get('APP_URL','http://127.0.0.1:'+os.getenv('PORT','8091')))
 page.set_default_timeout(90000)
 page.wait_for_function('!!window.sf',timeout=140000)
 def snap(k):
  page.wait_for_timeout(550)
  print(k,page.evaluate('[sf.pose,sf.renderer.info.render,sf.height(-1500,1600)]'),flush=True)
  page.screenshot(path='/tmp/'+k+'.jpg',quality=89,timeout=105000)
 if 'NOSNAP' not in os.environ:snap('home')
 if len(sys.argv)>1:exec(open(sys.argv[1]).read())
