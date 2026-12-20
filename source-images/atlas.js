// Canvas texture compiler. Run in a browser with compile.html over localhost.
// The nine atlas slots represent reflectors, interiors, curtain walls and masonry.
async function bake() {
  const S=512, sheet=document.createElement('canvas')
  sheet.width=sheet.height=S*3
  const ctx=sheet.getContext('2d'), manifest=await (await fetch('tiles.json')).json()
  for (const [i,m] of manifest.entries()){
    const img=new Image()
    img.src=m.local
    await img.decode()
    const scratch=document.createElement('canvas')
    const w=scratch.width=img.naturalWidth,h=scratch.height=img.naturalHeight
    const sc=scratch.getContext('2d')
    sc.drawImage(img,0,0)
    const raw=sc.getImageData(0,0,w,h).data
    const tile=ctx.createImageData(S,S),[W,H,x0,y0,x1,y1,x2,y2,x3,y3]=m.quad
    for(let y=0;y<S;y++)for(let x=0;x<S;x++){
      const u=(x+.5)/S,v=(y+.5)/S
      const a=(1-u)*(1-v),b=u*(1-v),c=u*v,d=(1-u)*v
      const px=Math.min(w-1.01,(a*x0+b*x1+c*x2+d*x3)*w/W)
      const py=Math.min(h-1.01,(a*y0+b*y1+c*y2+d*y3)*h/H)
      const X=px|0,Y=py|0,f=px-X,g=py-Y
      for(let k=0;k<3;k++){
        const off=4*(Y*w+X)+k
        tile.data[4*(y*S+x)+k]=(1-g)*((1-f)*raw[off]+f*raw[off+4])+g*((1-f)*raw[off+4*w]+f*raw[off+4*w+4])
      }
      tile.data[4*(y*S+x)+3]=255
    }
    ctx.putImageData(tile,(i%3)*S,Math.floor(i/3)*S)
  }
  const data=sheet.toDataURL('image/webp',.91)
  const link=document.createElement('a')
  link.download='frontage.webp'
  link.href=data
  link.innerText='Save compiled texture to dist/fast/'
  document.body.append(link,document.createElement('br'),sheet)
  return data
}
window.compilation=bake()
