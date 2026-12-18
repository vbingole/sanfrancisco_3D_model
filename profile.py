import time, json
from pathlib import Path
import os
import functools,threading,http.server
from playwright.sync_api import sync_playwright
out=Path(os.getenv('OUT','/tmp/base'))
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory='dist'))
threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':1100,'height':700})
 page.on('pageerror',lambda e:print('ERROR',e,flush=True))
 page.on('console',lambda m:print(m.text[:1500],flush=True) if m.type in ['error','warning'] else None)
 page.add_init_script("""const timer=setInterval(()=>{if(window.sf){sf.pause();clearInterval(timer);window.readyAt=performance.now();window.bytes=performance.getEntriesByType('resource').reduce((s,e)=>s+e.encodedBodySize,0)}},20)""")
 page.goto(os.getenv('URL','http://127.0.0.1:'+str(srv.server_port)))
 page.wait_for_function('!!window.readyAt',timeout=180000)
 def snap(label):
  print(label,page.evaluate('({ms:readyAt,bytes,pose:sf.pose,info:sf.renderer?.info.render,metrics:performance.getEntriesByType("mark").map(m=>[m.name,Math.round(m.startTime)])})'),flush=True)
  page.screenshot(path=str(out)+'-'+label+'.jpg',quality=95,timeout=120000)
 snap('open')
 if os.getenv('POSTER'):
  page.evaluate("document.body.classList.add('cinema')")
  page.add_style_tag(content='body > :not(#city):not(#credits){display:none!important}')
  snap('poster')
  page.evaluate("document.querySelectorAll('style')[document.querySelectorAll('style').length-1].remove();document.body.classList.remove('cinema')")
  state=page.evaluate('[...sf.pose,...sf.cam.matrixWorld.elements]')
  page.evaluate("sf.setWeather('night')")
  page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
  assert state==page.evaluate('[...sf.pose,...sf.cam.matrixWorld.elements]')
  snap('night')
 if os.getenv('TOUR'):
  for label,pose in json.loads(os.environ['TOUR']).items():
   page.evaluate('''p=>{sf.go(p);sf.pose.splice(0,5,...p);sf.goal.splice(0,5,...p)}''',pose)
   page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
   snap(label)
 b.close()
