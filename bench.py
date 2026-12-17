page.evaluate('sf.pause()')
results=page.evaluate("""async()=>{
 let gl=sf.renderer.getContext(),dbg=gl.getExtension('WEBGL_debug_renderer_info')
 const gpu=dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
 let sample=[],last
 const frame=()=>new Promise(r=>requestAnimationFrame(r))
 let px=new Uint8Array(4)
 function fence(){gl.readPixels(5,5,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)}
 sf.resume()
 for(let j=0;j<24;j++){
 let n=sf.quality.frames
 do{await frame()}while(n===sf.quality.frames)
 fence()
 let now=performance.now()
 if(j>=4)sample.push(now-last)
 last=now
 }
 sf.pause()
 return {gpu,cache:sf.quality.cached,scale:sf.quality.scale,css:[innerWidth,innerHeight],pixels:[gl.drawingBufferWidth,gl.drawingBufferHeight],...sf.renderer.info.render,sample,fps:8000/sample.slice(0,8).reduce((s,v)=>s+v),settled:12000/sample.slice(8).reduce((s,v)=>s+v)}
}""")
print('BENCH',results,flush=True)
page.screenshot(path='/tmp/cache-'+str(page.viewport_size['width'])+'.jpg',quality=92,timeout=90000)
