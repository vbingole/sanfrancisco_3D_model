import os
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME') or (os.path.abspath('../raw/chromium') if os.path.isfile('../raw/chromium') else None),args=['--no-sandbox'])
 page=b.new_page(viewport={'width':1200,'height':850})
 page.goto(Path('../SF-Render-Review.html').resolve().as_uri())
 page.wait_for_function("document.getElementById('after').naturalWidth===680")
 page.screenshot(path='/tmp/comparison.jpg',quality=92)
 for k in range(10):
  for j in ['air','walk']:
   for t in ['','-night']:
    assert page.evaluate("""async([k,j,t])=>{for(let [id,val] of [['place',k],['camera',j],['light',t]])document.getElementById(id).value=val; show()
    const images=[document.getElementById('old'),document.getElementById('after')]
    await Promise.all(images.map(i=>i.decode()))
    return images.every(i=>i.naturalWidth===680&&i.naturalHeight===396)&&images[0].src!==images[1].src}""",[k,j,t])
 print('All 40 image pairs decoded.')
 b.close()
