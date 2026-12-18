"""Build the no-server edition. Bundles Three modules and embeds local assets behind blob URLs."""
from pathlib import Path
from base64 import b64encode
import mimetypes,re,json
root=Path(__file__).resolve().parent
d=root/'dist'
def build():
 html=(d/'index.html').read_text()
 html=html.replace('src="opening.jpg"','src="data:image/jpeg;base64,'+b64encode((d/'opening.jpg').read_bytes()).decode('ascii')+'"')
 html=re.sub('<link rel="stylesheet"[^>]+>',lambda _:'<style>'+(d/'style.css').read_text()+'</style>',html)
 packaged={};skip={'sf.png','sf.gz','blocks.gz','preview.jpg','city.png','ortho.part0','ortho.part1'}
 for p in d.rglob('*'):
  if not p.is_file() or p.name in skip or p.suffix in {'.html','.css'}:continue
  if p.parent==d and p.suffix in {'.jpg','.hdr','.png'}:continue
  blob=p.read_bytes()
  mime=mimetypes.guess_type(p.name)[0] or 'application/octet-stream'
  if p.suffix in ['.md','.txt']:mime='text/plain;charset=utf-8'
  if p.suffix=='.js':
   mime='text/javascript'
   code=re.sub(r"from (['\"])\./(\w+.js)\1",r"from 'sf/\2'",blob.decode())
   if p.name in ['app.js','life.js','optics.js']:
    code=re.sub(r"\.loadAsync\(([^)]+)\)",r".loadAsync(window.localAsset(\1))",code)
    code=code.replace("fetch(name + '.gz')","fetch(window.localAsset(name + '.gz'))").replace("fetch('offices.json')","fetch(window.localAsset('offices.json'))").replace("source(p, 'SOURCES.md',","source(p, window.localAsset('SOURCES.md'),")
   blob=code.encode()
  packaged[p.relative_to(d).as_posix()]=[mime,b64encode(blob).decode()]
 inline='''<script>
 const table=TABLE, blobs={}, imports={}
 window.localAsset=function(name){
  if(blobs[name])return blobs[name]
  const [mime,b64]=table[name],data=atob(b64),a=new Uint8Array(data.length)
  for(let j=0;j<data.length;j++)a[j]=data.charCodeAt(j)
  delete table[name]
  return blobs[name]=URL.createObjectURL(new Blob([a],{type:mime}))
 }
 for(const k of Object.keys(table))if(k.endsWith('.js'))imports['sf/'+k]=localAsset(k)
 const config=document.createElement('script');config.type='importmap'
 config.textContent=JSON.stringify({imports});document.head.append(config)
 import('sf/app.js').catch(e=>{document.getElementById('loading').textContent=e.message;console.error(e)})
 </script>'''.replace('TABLE',json.dumps(packaged))
 html=html.replace('<script type="module" src="app.js"></script>',inline)
 target=root.parent/'SF-Waterfront.html'
 target.write_text(html)
 print(target,target.stat().st_size)
if __name__=='__main__':build()
