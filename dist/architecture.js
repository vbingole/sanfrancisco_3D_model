import * as T from './three.js'
const pi = Math.PI,
  { sin, cos } = Math
const slab = new T.BoxGeometry(),
  post = new T.CylinderGeometry(1, 1, 1, 12)
const lime = 0xccc4b1,
  cream = 0xe2dbcd,
  sand = 0xb5aa99,
  bronze = 0x282d2b,
  glass = 0x273d45,
  copper = 0x47665f,
  coal = 0x282d33
export class Kit {
  constructor(parent, x = 0, y = 0, z = 0, yaw = 0) {
    this.g = new T.Group()
    parent.add(this.g)
    this.g.position.set(x, y, z)
    this.g.rotation.y = yaw
    this.batches = new Map()
    this.obj = new T.Object3D()
  }
  add(geo, x, y, z, w, h, d, c, ry = 0, rx = 0, rz = 0) {
    const o = this.obj
    o.position.set(x, y, z)
    o.rotation.set(rx, ry, rz, 'YXZ')
    o.scale.set(w, h, d)
    o.updateMatrix()
    if (!this.batches.has(geo)) this.batches.set(geo, [])
    this.batches.get(geo).push([o.matrix.clone(), new T.Color(c)])
  }
  box(...a) {
    this.add(slab, ...a)
  }
  col(x, y, z, r, h, c) {
    this.add(post, x, y, z, r, h, r, c)
  }
  finish(mat) {
    for (const [geometry, items] of this.batches) {
      const m = new T.InstancedMesh(
        geometry,
        mat || new T.MeshLambertMaterial(),
        items.length,
      )
      items.forEach(([matrix, c], i) => {
        m.setMatrixAt(i, matrix)
        m.setColorAt(i, c)
      })
      m.castShadow = m.receiveShadow = true
      this.g.add(m)
    }
    this.batches.clear()
    return this.g
  }
}
export function lettering(
  g,
  txt,
  x,
  y,
  z,
  w,
  h,
  ry = 0,
  color = '#e7e2cf',
  face = false,
) {
  const cv = document.createElement('canvas')
  cv.width = face ? 768 : 2048
  cv.height = face ? 768 : 174
  const c = cv.getContext('2d')
  c.fillStyle = color
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  if (face) {
    c.translate(384, 384)
    c.beginPath()
    c.arc(0, 0, 381, 0, 2 * pi)
    c.fill()
    c.fillStyle = c.strokeStyle = '#242a2c'
    c.lineWidth = 16
    c.stroke()
    c.font = 'bold 74px Georgia'
    for (let j = 0; j < 60; j++) {
      c.fillRect(-3, -367, 6, j % 5 === 0 ? 37 : 15)
      if (j % 5 === 0)
        c.fillText(
          'XII I II III IV V VI VII VIII IX X XI'.split(' ')[j / 5],
          0,
          -283,
        )
      c.rotate(pi / 30)
    }
    for (let [a, l, w] of [
      [-1, 203, 26],
      [1.05, 312, 17],
    ]) {
      c.save()
      c.rotate(a)
      c.fillRect(-w / 2, -l, w, l + 55)
      c.restore()
    }
  } else {
    c.font = 'bold 160px sans-serif'
    c.fillText(txt, 1024, 90, 2036)
  }
  const map = new T.CanvasTexture(cv)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const o = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshStandardMaterial({
      map,
      alphaTest: 0.38,
      emissiveMap: map,
      emissive: face ? 0x584e39 : 0x443925,
      roughness: 0.72,
    }),
  )
  g.add(o)
  o.position.set(x, y, z)
  o.rotation.y = ry
}
function spring(r, depth) {
  const shape = new T.Shape()
  shape.moveTo(-r, 0)
  shape.absarc(0, 0, r, pi, 0, true)
  shape.lineTo(r, r + 0.5)
  shape.lineTo(-r, r + 0.5)
  shape.closePath()
  return new T.ExtrudeGeometry(shape, {
    depth,
    curveSegments: 12,
    bevelEnabled: false,
  })
}
export function terminal(parent, height, darkness, fronts) {
  const y = height(3206, -2823),
    kit = new Kit(parent, 3224.5, y, -2834.5, -0.936)
  const b = kit.box.bind(kit),
    p = kit.col.bind(kit)
  // Integrated landing, food hall, gabled clerestory and two arcades.
  b(0, -2.8, 1, 215, 5.55, 66, 0x71695f)
  b(0, -0.14, 0, 214, 0.37, 64, 0x9d988c)
  b(0, 7.1, 0, 200, 14, 36, 0x958c7c)
  b(0, 15.7, 0, 188, 4.8, 11, glass)
  for (let s of [-1, 1]) {
    b(0, 18.6, s * 3, 192, 0.45, 6.4, 0x6c5c50, 0, 0.28 * s)
    b(0, 15, s * 14, 201, 0.42, 19, 0x575452, 0, 0.119 * s)
    for (let k = -92; k <= 92; k += 2)
      b(k, 16.6, s * 5.56, 0.13, 2.8, 0.14, cream)
    for (let a of [-1, 1])
      for (let k = 0; k < 10; k++) {
        b(a * (103 + k * 0.19), -0.35, 0.7 * s * k, 1, 1, 1, bronze)
      }
  }
  // Palm crowns with individually inclined, segmented fronds in the plaza.
  for(const row of [-1,1])for(let j=0;j<7;j++){
    const x=row*(21+j*13),z=39+3*Math.sin(j*33),h=8.3+1.38*Math.cos(j*44)
    p(x,h/2,z,.33,h,0x716149)
    for(let f=0;f<18;f++){
      const a=f*2.399+j,dy=(f%4)*.31
      for(let t=0;t<4;t++){
        const r=(t+.5)*.91
        b(x+Math.sin(a)*r,h+r*(.72+dy*.56)-r*r*.29,z+Math.cos(a)*r,
          [.42,.78,.67,.32][t],.155,1.27,[0x485522,0x637133,0x394f2a][f%3],a,Math.atan(r*.58-.72-dy*.56))
      }
    }
  }
  const arch = spring(2.56, 1.7)
  for (const side of [1, -1]) {
    for (let j = -15; j <= 15; j++) {
      const x = j * 6.41,
        z = 22 * side
      b(x, 6.8, side * 18.15, 6.36, 13.55, 0.35, glass)
      b(x, 3.3, z, 6.35, 6.6, 1.64, 0x968b7b)
      b(x, 2.8, z + side * 0.833, 4.85, 5.39, 0.14, bronze)
      for (let l = -1; l <= 1; l++) {
        b(x + l * 1.52, 2.84, z + side * 0.93, 1.37, 4.72, 0.15, glass)
        b(x + l * 1.52, 8.8, side * 18.45, 0.095, 9.8, 0.2, 0x76695b)
      }
      kit.add(arch, x, 10.04, side * 21.1 - 0.85, 1, 1, 1, lime)
      for (let k = 0; k < 15; k++) {
        const a = ((k + 0.5) * pi) / 15
        b(
          x + 2.71 * cos(a),
          10.04 + 2.71 * sin(a),
          side * 22.05,
          0.37,
          0.53,
          0.32,
          k == 7 ? cream : lime,
          0,
          0,
          a,
        )
      }
      for (let a of [-1, 1]) {
        b(x + a * 2.91, 8.2, side * 21, 0.64, 3.95, 1.82, lime)
        p(x + a * 2.64, 8.2, side * 22, 0.19, 3.78, cream)
        for (let d of [6.41, 10])
          b(x + a * 2.76, d, side * 21.87, 0.86, 0.25, 1.09, cream)
      }
      b(x, 6.42, side * 20, 6.4, 0.26, 5.1, sand)
      b(x, 8.05, side * 21.93, 5.26, 0.1, 0.11, bronze)
      for (let k = -5; k <= 5; k++)
        b(x + k * 0.442, 7.34, side * 21.93, 0.059, 1.39, 0.06, bronze)
      if (j % 3 === 0) {
        p(x, 15.92, side * 21.35, 0.055, 5.85, cream)
        b(
          x + 0.76,
          18,
          side * 21.36,
          1.42,
          0.79,
          0.05,
          j % 2 ? 0x46636d : 0xb16a48,
        )
      }
    }
    for (let [h, d, c] of [
      [0.4, 0.75, 0x8a837c],
      [5.75, 0.22, cream],
      [6.28, 0.34, lime],
      [13.15, 0.42, cream],
      [13.62, 0.28, sand],
      [14.08, 0.55, lime],
    ])
      b(0, h, side * 21.76, 201, d, 2.82, c)
    for (let x of [-96, 96]) b(x, 7, side * 21, 6.5, 14.5, 4, lime)
  }
  for (let x of [-99, 99]) b(x, 7.2, 0, 2, 14.4, 44, sand)
  // Clock tower on Market axis, four glazed dials and open lantern.
  const tower = new Kit(kit.g, 0, 0, 22)
  tower.box(0, 21.4, 0, 17.3, 42.8, 17.3, lime)
  for (let i = 0; i < 4; i++) {
    const w = new Kit(tower.g, 0, 0, 0, (i * pi) / 2),
      box = w.box.bind(w)
    box(0, 6, 8.7, 12.5, 11, 0.22, coal)
    for (let a = -1; a <= 1; a++)
      box(a * 3.8, 5.4, 8.96, 0.54, 10.6, 0.65, lime)
    box(0, 13.1, 8.75, 14, 1.68, 0.7, sand)
    if (i === 0)
      lettering(w.g, 'FERRY BUILDING', 0, 13.14, 9.13, 11, 1.03, 0, '#363733')
    for (let x of [-6.96, 6.96]) {
      box(x, 22.2, 8.76, 1.61, 39.9, 0.65, cream)
      box(x, 22.2, 9.13, 0.76, 39, 0.19, sand)
    }
    for (let k = -2; k <= 2; k++) {
      box(k * 2.14, 22.8, 8.7, 1.69, 13.8, 0.16, coal)
      for (let t = 0; t < 23; t++)
        box(k * 2.14, 16.3 + t * 0.568, 8.86, 1.69, 0.11, 0.31, 0x5d5c53)
      w.col(k * 2.14 + 0.98, 23, 8.86, 0.18, 14.2, cream)
    }
    for (let j = 0; j < 24; j++) {
      let a = (j * pi) / 12
      box(
        4.02 * sin(a),
        36.4 + 4.02 * cos(a),
        8.8,
        1.05,
        0.8,
        0.48,
        cream,
        0,
        0,
        -a,
      )
    }
    lettering(w.g, '', 0, 36.4, 9.09, 7.08, 7.08, 0, '#f6efda', true)
    for (let k = -2; k <= 2; k++) {
      w.col(k * 2.68, 48.55, 5.5, 0.47, 8.5, lime)
      box(k * 2.68, 52.36, 5.5, 1.4, 0.5, 1.32, cream)
    }
    for (let k of [-1, 1]) {
      w.col(6.34 * k, 55, 6.34, 0.39, 5.8, lime)
      w.col(6.34 * k, 58.3, 6.34, 0.19, 1.7, bronze)
    }
    w.finish()
  }
  for (let h of [11.64, 14.8, 30.3, 31, 41.14, 41.8, 43.2, 44, 52.9, 53.74]) {
    let r = h > 51 ? 14.2 : h > 43 ? 16.5 : 18.8
    tower.box(0, h, 0, r, 0.56, r, cream)
    tower.box(0, h - 0.39, 0, r - 0.2, 0.19, r - 0.2, 0x696255)
  }
  tower.add(
    new T.CylinderGeometry(0.36, 9.45, 17, 4),
    0,
    62.5,
    0,
    1,
    1,
    1,
    copper,
    0.7854,
  )
  tower.col(0, 72, 0, 0.19, 5, bronze)
  tower.finish()
  // Port sign mounted on the bay side truss.
  b(0, 18.3, -20, 104, 0.2, 0.27, bronze)
  for (let k = -51; k <= 51; k += 3) b(k, 17, -20, 0.09, 6, 0.15, bronze)
  lettering(
    kit.g,
    'P O R T   O F   S A N   F R A N C I S C O',
    0,
    19,
    -20.5,
    102,
    4.75,
    pi,
  )
  for (let x of [-73, -32, 32, 73]) {
    b(x, -1.6, -47, 15, 3, 36, 0x776f62)
    b(x, 3.6, -47, 10, 0.45, 34, 0x668384)
    for (let s of [-1, 1])
      for (let k = -60; k < -28; k += 6) p(x + s * 4.5, 1.7, k, 0.16, 4, cream)
  }
  kit.finish()

  kit.g.traverse((o) => {
    if (!o.isInstancedMesh) return
    o.material.customProgramCacheKey=()=>"waterfront-arcade"
    o.material.onBeforeCompile = (s) => {
      s.uniforms.fronts = {value:fronts}
      s.uniforms.dark = darkness
      s.vertexShader =
        'varying vec3 vp;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvp=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;',
        )
      s.fragmentShader =
        'varying vec3 vp; uniform float dark; uniform sampler2D fronts;\n' +
        s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
    vec2 rel=vp.xz-vec2(3224.5,-2834.5);
    float along=dot(rel,vec2(.593,.805));
    float across=dot(rel,vec2(-.805,.593));
    float level=vp.y-${y.toFixed(3)};
    if(abs(across)>18.&&abs(across)<23.5&&abs(along)>10.&&level>5.9&&level<14.){
      vec2 st=vec2(fract((along+3.2)/89.6),(level-5.9)/8.1);
      vec3 arch=texture2D(fronts,(vec2(.008)+st*.984)/3.).rgb;
      outgoingLight*=mix(vec3(1.),vec3(.43)+arch*1.5,.75);
    }
    float d=length(vp.xz-vec2(3207.,-2821.));
    float beams=.4+.6*pow(abs(cos(dot(vp.xz,vec2(.594,.805))*.493)),4.);
    float lamp=smoothstep(2.,6.,vp.y)*(.25*beams+.65*exp(-.006*d*d));
    outgoingLight+=diffuseColor.rgb*lamp*dark*vec3(1.,.63,.30);
    #include <opaque_fragment>`,
        )
    }
  })
}
