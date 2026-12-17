"""Single-file visual review. Byte-for-byte embeds the Playwright JPEGs."""
from pathlib import Path
from base64 import b64encode
import json
def url(f):
 return 'data:image/jpeg;base64,'+b64encode(Path(f).read_bytes()).decode('ascii')
items=[
 ('ferry','Ferry Building',3224,-2834,'The generic waterfront shell is gone. Look for the arches, clock, port lettering and floodlighting. The berth pattern is representative.'),
 ('market','Market Street',2550,-2190,'The underground station no longer covers the road. Glass, cars, painted lines and paving gained detail. Actual ground-floor tenants are incomplete.'),
 ('gate','Golden Gate Bridge',-4098,-5328,'The walking camera now follows the deck. Railings and lights improve scale. Both approaches and the tower trusses need more geometry.'),
 ('financial','Financial District',2360,-2720,'The street view faces along California Street. The new trees and trim break up the canyon. Distant towers still share a small material palette.'),
 ('soma','SoMa',2320,-1340,'Street camera on Minna. Converted warehouses and retail glass are approximations. Fire escapes and HVAC are inferred.'),
 ('missionbay','Mission Bay',3700,170,'Third Street now has glazed office fronts and a distinct arena. Surrounding blocks still share generic walls.'),
 ('chinatown','Chinatown',2070,-2685,'The Grant Avenue gate has its own geometry. More site-specific signs and awnings are needed.'),
 ('lombard','Lombard Street',1000,-3570,'Inspect the uphill grade from Leavenworth. The bends are mapped. The walls, steps, hedge planting and brick are incomplete.'),
 ('painted','Painted Ladies',-251,-689,'The houses now have individual gables, windows, steps and colors. The row is a reconstruction. The trim and landscape need better references.'),
 ('peaks','Twin Peaks',-1520,1780,'The new heightfield brings out the relief. Look toward downtown from the slope. Paths and close grass still lack detail.')]
frames={}
def pair(k,a,b):frames[k]=[url(a),url(b)]
for k,*_ in items:
 for view in ('air','walk'):
  for time in ('','-night'):
   n=k+'-'+view+time
   after='night' if time else 'final'
   pair(n,'captures/legacy/'+n+'.jpg','captures/'+after+'/'+n+'.jpg')
for k in ('roof','street','market','skyline','ferry'):
 if Path('captures/hero/'+k+'.jpg').exists(): pair(k,'captures/before/'+k+'.jpg','captures/hero/'+k+'.jpg')
html="""<!doctype html>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>SF · Field review</title>
<style>
*{box-sizing:border-box}body{background:#111b22;color:#ecf2f4;font:16px/1.5 Arial,sans-serif;margin:0 auto;max-width:1520px;padding:4vw}
h1{font:500 clamp(32px,4vw,54px)/1.2 Georgia;margin:.25em 0 .55em}small,figcaption{color:#abc0ca;font-size:11px;text-transform:uppercase;font-weight:650;letter-spacing:.14em}small{color:#fc9679}
select,button{font:500 14px Arial,sans-serif;padding:12px;border-radius:7px;background:#22323c;color:#f1f4f7;border:1px solid #425461;cursor:pointer}
nav{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:24px}
main{display:grid;grid-template-columns:1fr 1fr;gap:16px}
figure{margin:0;min-width:0}img{width:100%;display:block;margin-top:8px;border-radius:4px}
article{display:grid;grid-template-columns:minmax(0,1fr) minmax(230px,33%);gap:4vw;align-items:start;margin-top:26px;border-top:1px solid #3d505d;padding-top:22px}
h2{font-size:21px;margin:0}p{max-width:620px;color:#cfdbe0;margin-top:9px}
#geo{height:176px;background-size:4096px 4096px;background-repeat:no-repeat;margin-top:8px;border-radius:5px}
footer{color:#93a9b7;font-size:12px;margin-top:25px}a{color:inherit}
@media(max-width:760px){main,article{grid-template-columns:1fr}body{padding:22px 15px}}
</style>
<small>San Francisco &nbsp; / &nbsp; City in Motion &nbsp; / &nbsp; Local study</small>
<h1>Before &amp; after</h1>
<nav><select id="place" aria-label="Location"></select><select id="camera" aria-label="Camera"><option value="walk">Street</option><option value="air">Aerial</option></select>
<select id="light" aria-label="Lighting"><option value="">Daylight</option><option value="-night">Night</option></select><button id="next">Next location →</button></nav>
<main><figure><figcaption>01 &nbsp; Original · a69240a</figcaption><img id="old" alt="Original rendering"></figure><figure><figcaption>02 &nbsp; Local upgrade</figcaption><img id="after" alt="New rendering"></figure></main>
<article><section><h2 id="title"></h2><p id="note"></p><p>Unretouched browser captures at 680 × 396. Both use the same horizontal coordinates, viewing angles, range and mode. Terrain, street elevation and moving objects can differ. The old bridge camera was below the roadway.</p></section>
<figure><figcaption>USDA / USGS · North up · 4 m per pixel</figcaption><div id="geo"></div></figure></article>
<footer>40 paired views · Chromium WebGL 2 / SwiftShader. Aerial context comes from The National Map and is centered on each district, not the camera. No verified photographic façades. © OpenStreetMap contributors · OpenFreeMap · OpenMapTiles. See the project credits for asset and dataset licenses.</footer>
<script>
const items=ITEMS, frames=FRAMES, $=id=>document.getElementById(id)
$('geo').style.backgroundImage='url(ORTHO)'
items.forEach(([k,title],i)=>$('place').add(new Option(title,i)))
function show(){
 const [key,title,x,z,note]=items[$('place').selectedIndex], pair=frames[key+'-'+$('camera').value+$('light').value]
 $('old').src=pair[0];$('after').src=pair[1];$('title').textContent=title;$('note').textContent=note
 $('geo').style.backgroundPosition='calc(50% - '+x/4+'px) calc(50% - '+z/4+'px)'
}
document.querySelectorAll('select').forEach(s=>s.onchange=show)
$('next').onclick=()=>{$('place').selectedIndex=($('place').selectedIndex+1)%items.length;show()}
show()
</script>"""
Path('../SF-Render-Review.html').write_text(html.replace('ITEMS',json.dumps(items)).replace('FRAMES',json.dumps(frames)).replace('ORTHO',url('dist/ortho-mobile.jpg')))
