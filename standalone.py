from pathlib import Path
from base64 import b64encode
import json,mimetypes
d=Path('dist')
def encode(name):return b64encode((d/name).read_bytes()).decode()
def build():
 assets={p.name:encode(p.name) for p in d.iterdir() if p.suffix in {'.png','.jpg','.gz','.json'} and p.name not in {'city.png','sf.png'}}
 html=(d/'index.html').read_text().replace('<link rel="stylesheet" href="style.css">','<style>'+(d/'style.css').read_text()+'</style>')
 main=(d/'app.js').read_text().replace("import * as T from './three.js'",'').replace('fetch(','localRead(').replace('loadAsync(name)','loadAsync(assetUrl(name))')
 inline="""
 const assets=ASSETS
 function getAsset(name){
  if(name==='city.png')name='city-small.png'
  let s=atob(assets[name]),a=new Uint8Array(s.length)
  for(let i=0;i<a.length;i++)a[i]=s.charCodeAt(i)
  return a
 }
 function assetUrl(name){return URL.createObjectURL(new Blob([getAsset(name)],{type:name.endsWith('.png')?'image/png':'image/jpeg'}))}
 async function localRead(name){return new Response(getAsset(name))}
 const T=await import(URL.createObjectURL(new Blob([getAsset("three.js")],{type:"text/javascript"})))
 """.replace('ASSETS',json.dumps(assets,separators=(',',':')))
 inline=inline.replace('const T=await','assets["three.js"]="'+encode('three.js')+'";const T=await')
 notices='<!--\n'+(d/'THREE-LICENSE.txt').read_text()+'\n'+Path('SOURCES.md').read_text().replace('--','-')+'\n-->\n'
 html=html.replace('<script type="module" src="app.js"></script>',notices+'<script type="module">'+inline+main+'</script>')
 Path('../San-Francisco-City-in-Motion.html').write_text(html)
if __name__=='__main__':build()
