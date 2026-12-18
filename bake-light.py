"""Bake the app's street lamps once when the road network changes."""
import os,http.server,threading,functools,base64
from pathlib import Path
from playwright.sync_api import sync_playwright
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory='dist'))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page()
 page.goto('http://127.0.0.1:'+str(server.server_port)+'/SOURCES.md')
 img=page.evaluate("""async()=>{
 const { streetLightField }=await import('/illumination.js')
 const r=await fetch('/roads.gz')
 const rows=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()
 return streetLightField(rows).value.image.toDataURL('image/webp',0.94)
 }""")
 assert img.startswith('data:image/webp')
 Path('dist/fast/spill.webp').write_bytes(base64.b64decode(img.split(',')[1]))
 b.close()
