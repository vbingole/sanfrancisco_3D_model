import {gate,crossing} from './gate.js'
import { reuse } from './reuse.js'
let composite
import { streetLightField, wash } from './illumination.js'
import { harbor } from './bay.js'
let bayLife
import { illuminate, modes, weatherFX, soundscape } from './weather.js'
let condition = 'clear',
  fx,
  onboard = null,
  orbiting = false,
  lastDay = 'clear'
const sound = soundscape(),
  wet = { value: 0 }
import { cars, people, orchard, fixtures } from './life.js'
let autos, crowd, canopies, localTrees
import { shoreline, icons2, details, painted, style } from './districts.js'
const detailSet = new T.Group()
let focus = [1e6, 1e6],
  aerial,
  mask
import { terminal, Kit } from './architecture.js'
import { optics } from './optics.js'
let lens
import * as T from './three.js'
const $ = (s) => document.querySelector(s),
  cvs = $('#city'),
  rad = Math.PI / 180,
  { sin, cos, hypot, min, max, abs, atan2, exp } = Math,
  clamp = T.MathUtils.clamp,
  mix = T.MathUtils.lerp,
  smooth = (t) => t * t * (3 - 2 * t)
const fingers = new Map(),
  keys = new Set(),
  scene = new T.Scene(),
  cam = new T.PerspectiveCamera(54, 1, 0.18, 105000),
  renderer = (() => {
    try {
      return new T.WebGLRenderer({
        canvas: cvs,
        antialias: true,
        logarithmicDepthBuffer: true,
        powerPreference: 'high-performance',
      })
    } catch {
      return null
    }
  })()
const v = (...a) => new T.Vector3(...a),
  geo = (lon, lat) => [(lon + 122.43) * 88100, (37.77 - lat) * 111000],
  ll = (x, z) => [x / 88100 - 122.43, 37.77 - z / 111000]
const home = [3040, -2580, 905, -118, 11],
  goal = home.slice(),
  pose = home.slice(),
  fov = 1 / Math.tan(27 * rad)
let street = false,
  night = false,
  dirty = true,
  dragMode = 'rotate',
  lastInput = 0,
  ride = false,
  CW,
  CH,
  ready = false
const world = new T.Group(),
  bridges = new T.Group(),
  structures = new T.Group(),
  streets = new T.Group()
scene.add(world, bridges, structures, streets)
const sky = new T.HemisphereLight(0xeef6ff, 0xc2b19d, 1.66),
  sun = new T.DirectionalLight(0xffedda, 2.05)
sun.position.set(-2200, 3200, 2000)
scene.add(sky, sun)
scene.fog = new T.FogExp2(0xb9cbd5, 0.00015)
const sea = new T.Mesh(
  new T.PlaneGeometry(180000, 180000, 120, 120),
  new T.MeshBasicMaterial({ color: 0x183849 }),
)
sea.rotation.x = -Math.PI / 2
scene.add(sea)
function light() {
  night = condition === 'night'
  illuminate(condition, lens, scene, sky, sun, renderer)
  wet.value = Number(condition === 'rain')
  sea.material.color.set(
    night ? 0x08142b : condition === 'sunset' ? 0x302e33 : 0x14515d,
  )
  $('#weather').title = modes[condition][0]
  $('#weather').textContent = 'Sky'
  waterStamp = ''
  $('#day').textContent = night ? '☀  Day' : '☾  Night'
  dirty = true
}
function setWeather(k) {
  if (!Object.hasOwn(modes, k)) return
  if (k !== 'night') lastDay = k
  condition = k
  light()
}
function leaveRide() {
  if (!onboard) return
  onboard = null
  ride = false
  $('#disembark').hidden = true
  routeArt.visible = true
  setStreet(false)
  goal[2] = pose[2] = 170
  goal[4] = pose[4] = 26
  dirty = true
}
function board(i, seat) {
  const line = lines[i]
  const dist = (t) => {
    let [x, z] = line.at(t.s)
    return hypot(x - pose[0], z - pose[1])
  }
  const train = trains
    .filter((t) => t.i === i)
    .sort((a, b) => dist(a) - dist(b))[0]
  if (!train) return
  endTour()
  closePopups()
  active = null
  $('#detail').hidden = true
  setStreet(seat)
  $('#walk').hidden = true
  ride = true
  routeArt.visible = false
  onboard = { train, seat }
  $('#disembark').hidden = false
  running = true
  dirty = true
}
function follow() {
  const { train: t, seat } = onboard,
    [x, z, a, underground] = t.line.at(t.s)
  const boat = isBoat(t.i),
    l = seat ? 1.8 : boat ? 135 : 72
  const [u, v] = t.line.at(min(t.s + 8, t.line.L))
  let yaw = hypot(u - x, v - z) < 0.05 ? a : atan2(u - x, v - z)
  const dir = 180 - yaw / rad
  pose.splice(0, 5, x, z, l, dir + (seat ? 0 : 29), seat ? 1 : boat ? 17 : 22)
  goal.splice(0, 5, ...pose)
  $('#disembark').textContent =
    (underground ? 'Surface proxy · ' : '') +
    'Exit ' +
    (seat ? 'ride' : 'follow')
}
function isBoat(i) {
  return i < 0 || (i >= 12 && i <= 14)
}
const resources=new Map()
function data(name,bin=false){
  if(!resources.has(name))resources.set(name,loadData(name,bin))
  return resources.get(name)
}
async function loadData(name, bin = false) {
  const r = await fetch(name + '.gz')
  if (!r.ok) throw Error(name)
  const body = await r.blob()
  const sig = new Uint8Array(await body.slice(0, 2).arrayBuffer())
  const s = new Response(
    sig[0] === 31 && sig[1] === 139
      ? body.stream().pipeThrough(new DecompressionStream('gzip'))
      : body,
  )
  return bin ? new Int16Array(await s.arrayBuffer()) : s.json()
}
const tex = async (name) => {
  const t = await new T.TextureLoader().loadAsync(name)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
let dem, regional, roads, cells, doors
function height(x, z) {
  let city = max(abs(x), abs(z)) < 8192,
    n = city ? 2049 : 705,
    off = city ? 8192 : 24576,
    step = city ? 8 : 128,
    h = city ? dem : regional
  let a = clamp((x + off) / step, 0, n - 1.001),
    b = clamp((z + off) / step, 0, n - 1.001),
    i = Math.floor(a),
    j = Math.floor(b),
    k = i + j * n,
    u = a - i,
    w = b - j
  return (
    0.1 *
    (u + w <= 1
      ? h[k] * (1 - u - w) + h[k + 1] * u + h[k + n] * w
      : h[k + n + 1] * (u + w - 1) + h[k + 1] * (1 - w) + h[k + n] * (1 - u))
  )
}
function terrain(map, city) {
  const mat = new T.MeshLambertMaterial({ map })
  mat.onBeforeCompile = (s) =>
    (s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      '#include <map_fragment>\n if(diffuseColor.b>diffuseColor.r*1.55 && diffuseColor.b>diffuseColor.g*1.4)discard;',
    ))
  // Allocate fine survey meshes only where they are visible at walking scale.
  const start = city ? -8192 : -24576, end = city ? 8192 : 65536
  const size = city ? 512 : 8192
  for(let x=start; x<end; x+=size) for(let z=start; z<end; z+=size) {
    if(!city && x>=-8192 && x<8192 && z>=-8192 && z<8192)continue
    const m=new T.Mesh(grid(x,z,city,city?32:256),mat)
    if(city)m.userData={x:x+256,z:z+256,low:m.geometry}
    world.add(m)
  }
}
function grid(x,z,city,step){
  const size=city?512:8192, n=size/step, offset=city?8192:24576, span=city?16384:90112
  const g=new T.PlaneGeometry(size,size,n,n)
  const {position,uv}=g.attributes
  for(let i=0;i<position.count;i++){
    const a=x+(i%(n+1))*step,b=z+Math.floor(i/(n+1))*step
    position.setXYZ(i,a,height(a,b),b)
    uv.setXY(i,(a+offset)/span,1-(b+offset)/span)
  }
  g.computeVertexNormals()
  return g
}
const matCache = new Map()
function mat(c) {
  if (typeof c == 'object') return c
  if (!matCache.has(c)) matCache.set(c, new T.MeshLambertMaterial({ color: c }))
  return matCache.get(c)
}
const cube = new T.BoxGeometry(),
  tube = new T.CylinderGeometry(1, 1, 1, 7)
function box(group, x, y, z, w, h, d, c, angle = 0) {
  const o = new T.Mesh(cube, mat(c))
  o.position.set(x, y, z)
  o.scale.set(w, h, d)
  o.rotation.y = angle
  group.add(o)
  return o
}
function beam(group, a, b, r, c, rect = false) {
  let u = v(...a),
    q = v(...b),
    o = new T.Mesh(rect ? cube : tube, mat(c))
  o.position.lerpVectors(u, q, 0.5)
  o.scale.set(r, u.distanceTo(q), r)
  o.quaternion.setFromUnitVectors(v(0, 1, 0), q.sub(u).normalize())
  group.add(o)
  return o
}
const decks = []
function floor(x, z) {
  for (let [a, b, h, w] of decks) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      u = x - a[0],
      v = z - a[1],
      l = hypot(dx, dz),
      t = (dx * u + dz * v) / l
    if (t > 0 && t < l && abs(u * dz - v * dx) < (w * l) / 2) return h + 2.73
  }
  return height(x, z)
}
function bridge(a, b, h, w, top, c, towers) {
  decks.push([a, b, h, w])
  const L = hypot(a[0] - b[0], a[1] - b[1]),
    g = new T.Group()
  bridges.add(g)
  g.position.set(a[0], 0, a[1])
  g.rotation.y = atan2(b[0] - a[0], b[1] - a[1])
  box(g, 0, h, L / 2, w, 5, L, c)
  box(g, 0, h + 2.6, L / 2, w - 0.8, 0.25, L, 0x68635a)
  let rail = new Kit(g),
    deckLights = new Kit(g)
  for (let k of [-1, 1]) {
    for (let i of [0.25, 0.8, 1.45])
      rail.box(k * (w / 2 - 0.38), h + 2.74 + i, L / 2, 0.15, 0.14, L, c)
    rail.box(k * (w / 2 - 1.6), h + 2.8, L / 2, 2.5, 0.15, L, 0xb5aa96)
    rail.box(k * 0.13, h + 2.74, L / 2, 0.1, 0.02, L, 0xffcb57)
    for (let j = 0; j < L; j += 7) {
      rail.box(k * (w / 2 - 0.38), h + 3.4, j, 0.16, 1.52, 0.16, c)
      for (let r of [3.4, 6.8])
        rail.box(k * r, h + 2.74, j, 0.115, 0.02, 2.9, 0xe4dec9)
      rail.box(k * (w / 2 - 0.3), h - 2.2, j, 0.4, 6, 1, c, 0, 0.94)
      if (j % 49 === 0) {
        deckLights.box(k * 8.1, h + 11.64, j, 1.53, 0.28, 0.62, 0xffffff)
        rail.col(k * 10.5, h + 7.3, j, 0.105, 9, c)
        rail.box(k * 9, h + 11.8, j, 3.2, 0.2, 0.39, c)
      }
    }
  }
  rail.finish()
  deckLights.finish(lampMat)
  for (const f of towers) {
    let z = f * L
    for (let s of [-1, 1]) box(g, s * w * 0.53, top / 2, z, 5, top, 8, c)
    for (let j = h + 22; j < top; j += 22) box(g, 0, j, z, w, 5, 5, c)
    box(g, 0, 4, z, w + 9, 9, 20, 0x938d82)
  }
  const spans = [0, ...towers, 1]
  for (let j = 1; j < spans.length; j++) {
    let A = spans[j - 1],
      B = spans[j],
      n = Math.ceil(((B - A) * L) / 32)
    for (let s of [-1, 1]) {
      let last
      for (let i = 0; i <= n; i++) {
        const t = i / n,
          z = mix(A, B, t) * L,
          x = s * w * 0.53,
          y =
            h +
            6 +
            (top - h - 8) *
              (A == 0 ? t * t : B == 1 ? (1 - t) ** 2 : (2 * t - 1) ** 2)
        if (last) beam(g, last, [x, y, z], 1.15, c)
        if (i % 2 === 0) beam(g, [x, h, z], [x, y, z], 0.42, c)
        last = [x, y, z]
      }
    }
  }
}
function spans() {
  gate(bridges,decks,lampMat)
  bridge(
    [3465, -1800],
    [5752, -4494],
    63,
    28,
    158,
    0xaab2b8,
    [0.186, 0.385, 0.6, 0.8],
  )
  bridge([6100, -4690], [7630, -5450], 51, 45, 160, 0xd9dddb, [0.2])
  bridge([7630, -5450], geo(-122.302, 37.824), 28, 42, 42, 0xb5b6ad, [])
}
class Batch {
  p = []
  uv = []
  co = []
  id = []
  ix = []
  quad(a, b, c, d, color, w, h, id = 0) {
    const j = this.p.length / 3
    this.p.push(...a, ...b, ...c, ...d)
    this.uv.push(0, 0, w, 0, w, h, 0, h)
    for (let i = 0; i < 4; i++) {
      this.co.push(...color)
      this.id.push(id)
    }
    this.ix.push(j, j + 1, j + 2, j, j + 2, j + 3)
  }
  mesh(m) {
    let g = new T.BufferGeometry()
    for (let [name, a, n] of [
      ['position', this.p, 3],
      ['uv', this.uv, 2],
      ['color', this.co, 3],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(a, n))
    g.setIndex(this.ix)
    g.computeVertexNormals()
    let o = new T.Mesh(g, m)
    o.userData.id = new Uint32Array(this.id)
    return o
  }
}
const facade = new T.MeshStandardMaterial({
    roughness: 0.78,
    envMapIntensity: 0.3,
    vertexColors: true,
    side: T.DoubleSide,
  }),
  flat = new T.MeshStandardMaterial({
    roughness: 0.85,
    envMapIntensity: 0.22,
    vertexColors: true,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
const color = (c) => new T.Color(c).toArray()
const colors = [
  0xc9b69d, 0xdeddd7, 0xd1c4b3, 0xc9c2ba, 0xb5aa98, 0xd6c4aa, 0xc2bdad,
  0xc5bcb5, 0xe5ddd4, 0xa3acaf,
].map(color)
function block(cell, lod) {
  let batch = new Batch()
  for (let [h, id, ...p] of cell[2]) {
    if (h < lod) break
    if (
      [
        1330586852,1560010163,1560010162,1560010165,1560010164,
        431972186,
        24222973,
        28824850,
        558731934,
        288371295,
        99202294,
        579646390,
        30675038,
        ...painted,
      ].includes(id)
    )
      continue
    let pts = [],
      base = 1,
      bot = 999
    for (let i = 0; i < p.length; i += 2) {
      let a = p[i] / 10,
        b = p[i + 1] / 10,
        y = height(a, b)
      base = max(y, base)
      bot = min(y, bot)
      pts.push(new T.Vector2(a, b))
    }
    let y = base + h,
      co = colors[id % colors.length].slice()
    let kind = style(id, h, pts[0].x, pts[0].y)
    if ([123559872,104599975,123559869].includes(id)) kind=4
    // The last color component carries both a procedural material and a photo slot.
    const slot = [32612608,32612520,32612538,616812910].includes(id) ? 2 :
      id===32612484?7:id===224938559?5:
      (h>45 && h<129 && id%4===0 && pts[0].y>-2400)?4:
      h>85 && kind===4?3:0
    co[2] = (kind + 1 + 10*slot) * 0.07
    if (id===132238424) {
      // Spear and Steuart rise from the same mapped podium. Approximate upper plates.
      for(const [cx,cz,w,d,roof] of [[3139.3,-2559.6,37,34,172],[3171.5,-2592,35,37,111]]){
        const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>
          [cx+(u*w-v*d)*.35355,cz+(u*w+v*d)*.35355])
        const at=(i,a)=>[corners[i][0],a,corners[i][1]]
        for(let i=0;i<4;i++){
          const j=(i+1)%4
          batch.quad(at(i,y-.2),at(j,y-.2),at(j,base+roof),at(i,base+roof),[.61,.44,2.45],i%2?d:w,roof-h,id)
        }
        batch.quad(at(0,base+roof),at(3,base+roof),at(2,base+roof),at(1,base+roof),[.34,.32,.31],-1,-1,id)
        batch.uv.fill(-1,batch.uv.length-8)
      }
    }
    for (let i = 0; i < pts.length; i++) {
      let a = pts[i],
        b = pts[(i + 1) % pts.length],
        w = a.distanceTo(b)
      if (w > 0.03)
        batch.quad(
          [a.x, bot - 0.7, a.y],
          [b.x, bot - 0.7, b.y],
          [b.x, y, b.y],
          [a.x, y, a.y],
          co,
          w,
          y - bot + 0.7,
          id,
        )
    }
    const tri = T.ShapeUtils.triangulateShape(pts, []),
      j = batch.p.length / 3
    for (let a of pts) {
      batch.p.push(a.x, y, a.y)
      batch.uv.push(-1, -1)
      batch.co.push(0.47, 0.46, 0.43)
      batch.id.push(id)
    }
    for (let t of tri) batch.ix.push(j + t[2], j + t[1], j + t[0])
  }
  const o = batch.mesh(facade)
  o.receiveShadow = o.castShadow = true
  return o
}
let roadCenter = [1e5, 1e5]
function dispose(g) {
  for (let o of g.children)
    if (o.geometry !== cube && o.geometry !== tube) o.geometry?.dispose()
  g.clear()
}
function roadView(x, z, distant=false) {
  if (hypot(roadCenter[0] - x, roadCenter[1] - z) < 100 && roadCenter[2]===distant) return
  if(!distant){
  embellish(x, z)
  streetscape(x, z)
  canopies.start()
  curbside.traverse((o) => {
    if (o.isInstancedMesh) {
      o.dispose()
      o.material.dispose()
    }
  })
  curbside.clear()
  fixtures(curbside, x, z, graph, height, canopies)
  }
  dispose(streets)
  roadCenter = [x, z, distant]
  let b = new Batch()
  const pave = color(0xb4b1a8),
    asphalt = color(0x515154),
    stripe = color(0xffd678),
    paint = color(0xd4d1bd)
  for (let [width, path] of roads)
    for (let j = 1; j < path.length; j++) {
      let [a, d] = path[j - 1],
        [e, f] = path[j],
        len = hypot(e - a, f - d)
      if (!len || hypot(a - x, d - z) > (distant?890:430) + len) continue
      let dx = (e - a) / len,
        dz = (f - d) / len,
        w = width / 2
      function pt(t, r, dy) {
        let u = a + dx * t - dz * r,
          v = d + dz * t + dx * r
        return [u, height(u, v) + dy, v]
      }
      function strip(t, u, l, r, h, c) {
        b.quad(
          pt(t, l, h),
          pt(t, r, h),
          pt(u, r, h),
          pt(u, l, h),
          c,
          r - l,
          u - t,
        )
      }
      for (let t = 0; t < len; t += distant?15:3) {
        let u = min(len, t + (distant?15:3))
        strip(t - 0.15, u + 0.15, -w, w, 0.075, asphalt)
        for (let s of [-1, 1]) {
          strip(t, u, s * w, s * (w + 2.45), 0.19, pave)
          if (hypot(a - x, d - z) < 160) {
            strip(t, u, s * w, s * (w + 0.17), 0.205, paint)
            b.quad(
              pt(t, s * w, 0.077),
              pt(t, s * w, 0.19),
              pt(u, s * w, 0.19),
              pt(u, s * w, 0.077),
              pave,
              0.14,
              u - t,
            )
          }
        }
        if (width >= 10) strip(t, u, -0.085, 0.085, 0.13, stripe)
        if (width > 13 && t % 9 == 0)
          for (let s of [-1, 1]) strip(t, u, s * 3, s * 3 + 0.13, 0.13, paint)
      }
    }
  let pavement = b.mesh(flat)
  pavement.receiveShadow = true
  streets.add(pavement)
  if(distant)return
  for (let [a, d] of doors)
    if (hypot(a - x, d - z) < 190)
      box(streets, a, height(a, d) + 1.32, d, 1.15, 2.6, 1.15, 0x473e35)
}
let lastL = ''
function updateCity() {
  const [x, z, l] = pose,
    key = [Math.round(x / 100), Math.round(z / 100), Math.round(l / 100)].join()
  streets.visible = furniture.visible = fittings.visible = l < 600
  treesNear.visible = trees.visible && streets.visible
  curbside.visible = streets.visible
  if (streets.visible) roadView(x, z)
  if (l>=600 && l<1800) {
    streets.visible=true
    roadView(x,z,true)
  }
  if (hypot(x - focus[0], z - focus[1]) > 80 || focus[2] !== l < 2600) {
    for (let c of detailSet.children)
      c.traverse((o) => {
        if (o.isInstancedMesh) {
          o.dispose()
          o.material.dispose()
        }
      })
    detailSet.clear()
    if (l < 2600) details(detailSet, x, z, height, cells, l)
    focus = [x, z, l < 2600]
  }
  if (lastL == key) return
  lastL = key
  greenery()
  for (let m of world.children) {
    let a = m.userData

    if (!a.low) continue
    const dist = hypot(a.x-x,a.z-z)
    if (dist < (l < 400 ? 790 : 1250) && l < 3600) {
      m.geometry = a.high ||= grid(a.x-256,a.z-256,true,8)
    } else {
      m.geometry = a.low
      if(a.high && dist>2450){a.high.dispose();a.high=null}
    }
  }
  for (let cell of cells) {
    let d = hypot(cell[0] * 512 + 256 - x, cell[1] * 512 + 256 - z)
    let level =
      d < 1150 && l < 5500
        ? 0
        : d < 2350 && l < 8500
          ? 13
          : d < 5000 && l < 14000
            ? 38
            : 92
    if (cell.level === level) continue
    cell.level = level
    if (cell.mesh) {
      structures.remove(cell.mesh)
      cell.mesh.geometry.dispose()
      cell.mesh = null
    }
    if (cell[2][0][0] >= level) {
      cell.mesh = block(cell, level)
      structures.add(cell.mesh)
    }
  }
}
function normalize(s) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’'‘.]/g, '')
    .replace(/&/g, ' and ')
    .replace(/(\d)\/(?=\d)/g, '$1')
    .replace(/[–—\-/,()]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\bintl\b/g, 'international')
    .replace(/\bav\b/g, 'ave')
    .replace(/\bcentre\b/g, 'center')
    .replace(/\btheater\b/g, 'theatre')
    .replace(
      /\b(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth)(?= (?:ave|av\b|st\b|street))/g,
      (w) =>
        String(
          1 +
            'first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth'
              .split(' ')
              .indexOf(w),
        ),
    )
    .replace(/\bsquare\b/g, 'sq')
    .replace(/\bsaint\b/g, 'st')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(
      /\b(street|avenue|boulevard|road|west|east|north|south|drive|parkway|place)\b/g,
      (k) =>
        ({
          street: 'st',
          avenue: 'ave',
          boulevard: 'blvd',
          road: 'rd',
          west: 'w',
          east: 'e',
          north: 'n',
          south: 's',
          drive: 'dr',
          parkway: 'pkwy',
          place: 'pl',
        })[k],
    )
    .replace(/(\d+)(th|nd|rd|st)\b/g, '$1')
    .replace(/[^\p{L}\p{N} ]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
}
function turn(yaw, pitch = 0) {
  goal[3] += yaw
  goal[4] = clamp(goal[4] + pitch, street ? -75 : 3, 89)
  lastInput = performance.now()
  dirty = true
}
function dragAs(mode) {
  dragMode = mode
  $('#rotateMode').setAttribute('aria-pressed', mode === 'rotate')
  $('#panMode').setAttribute('aria-pressed', mode === 'pan')
  cvs.dataset.mode = mode
}
function installCityControls() {
  let start = null,
    dragging = false,
    action,
    webGesture = null
  const point = (e) => [e.clientX, e.clientY]
  function pair() {
    const [[x, y], [u, v]] = [...fingers.values()]
    return [(x + u) / 2, (y + v) / 2, hypot(u - x, v - y), atan2(v - y, u - x)]
  }
  function cancel() {
    fingers.clear()
    start = null
    webGesture = null
    dragging = false
  }
  function lost(e) {
    if (fingers.delete(e.pointerId)) start = null
  }
  $('#rotateMode').onclick = () => {
    stop()
    closePopups()
    dragAs('rotate')
  }
  $('#panMode').onclick = () => {
    stop()
    closePopups()
    dragAs('pan')
  }
  dragAs('rotate')
  cvs.oncontextmenu = (e) => e.preventDefault()
  cvs.onpointerdown = (e) => {
    if (!cam || fingers.size >= 2 || e.button > 2) return
    stop()
    closePopups()
    cvs.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, point(e))
    if (fingers.size === 2) {
      start = null
      dragging = true
      return
    }
    start = [...point(e), e.button]
    dragging = false
    const alternate = e.button === 2 || e.shiftKey || e.ctrlKey
    action =
      e.button === 1 || e.altKey
        ? 'pan'
        : alternate
          ? dragMode === 'rotate'
            ? 'pan'
            : 'rotate'
          : dragMode
  }
  cvs.onpointermove = (e) => {
    if (!fingers.has(e.pointerId)) return
    const [a, b] = fingers.get(e.pointerId),
      dx = e.clientX - a,
      dy = e.clientY - b
    if (!dx && !dy) return
    if (!dragging && hypot(dx, dy) < 4) return
    const old = fingers.size === 2 ? pair() : null
    dragging = true
    start = null
    lastInput = performance.now()
    fingers.set(e.pointerId, point(e))
    if (old) {
      const g = pair(),
        angle = g[3] - old[3]
      if (min(old[2], g[2]) > 10) {
        zoom(
          old[2] / g[2],
          old[0],
          old[1],
          g[0],
          g[1],
          -atan2(sin(angle), cos(angle)) / rad,
        )
      }
    } else if (action === 'rotate') {
      // SoHo stores the eye angle. Manhattan stores the opposite bearing in degrees.
      turn((dx * 0.006) / rad, (dy * 0.005) / rad)
    } else pan(dx, dy)
  }
  cvs.onpointerup = (e) => {
    if (!fingers.has(e.pointerId)) return
    // Some trackpads coalesce the final movement into pointerup.
    cvs.onpointermove(e)
    fingers.delete(e.pointerId)
    const click = start && start[2] === 0 && !dragging
    start = null
    if (!click) return
    inspectAt(e.clientX, e.clientY)
  }
  cvs.onpointercancel = lost
  cvs.onlostpointercapture = lost
  window.addEventListener('blur', cancel)
  document.addEventListener('visibilitychange', cancel)
  cvs.ondblclick = (e) => {
    if (!ride && !dragging) {
      zoomToPoint(e.clientX, e.clientY)
    }
  }
  // Mac trackpads deliver two-finger swipes as wheel events, not touches.
  // Use the dominant axis, keeping diagonal swipes from also changing scale.
  // Labels sit over the canvas. Keep cursor zoom active over office pins.
  for (const surface of [cvs, document.getElementById('markers')]) surface.addEventListener(
    'wheel',
    (e) => {
      if (!cam) return
      e.preventDefault()
      if (webGesture) return
      stop()
      closePopups()
      const units = e.deltaMode ? 17 : 1
      const dx = e.deltaX * units,
        dy = e.deltaY * units
      if (!e.ctrlKey && (abs(dx) > abs(dy) || e.shiftKey)) {
        const delta = abs(dx) > abs(dy) ? dx : dy
        if (dragMode === 'pan' && !e.shiftKey) pan(-delta, 0)
        else turn((-delta * 0.006) / rad)
      } else if (dy)
        zoom(
          exp(clamp(dy * (e.ctrlKey ? 0.009 : 0.00155), -0.36, 0.36)),
          e.clientX,
          e.clientY,
        )
    },
    { passive: false },
  )
  // Safari has separate trackpad pinch and rotation events.
  cvs.addEventListener('gesturestart', (e) => {
    if (!cam || fingers.size > 1) return
    e.preventDefault()
    stop()
    webGesture = [e.scale || 1, e.rotation || 0]
  })
  cvs.addEventListener('gesturechange', (e) => {
    if (!webGesture || fingers.size > 1) return
    e.preventDefault()
    const scale = e.scale || 1,
      angle = e.rotation || 0
    const u = e.clientX || CW / 2,
      v = e.clientY || CH / 2
    zoom(webGesture[0] / scale, u, v, u, v, webGesture[1] - angle)
    webGesture = [scale, angle]
  })
  cvs.addEventListener('gestureend', () => {
    webGesture = null
  })
}
function zoom(ratio, u = CW / 2, v = CH / 2, nu = u, nv = v, twist = 0) {
  if (street) {
    walk(0, -Math.log(ratio) * 9)
    return
  }
  stop()
  // Map both gesture positions onto the horizontal plane through the pivot.
  // Use the target pose, since wheel events can arrive faster than frames.
  function offset(x, y) {
    const a = (2 * x - CW) / (CH * fov),
      b = (CH - 2 * y) / (CH * fov)
    const t = goal[4] * rad,
      h = goal[3] * rad,
      s = sin(t),
      den = s - b * cos(t)
    // Sky has no ground intersection. Bound travel near the horizon.
    const blend = smooth(clamp(den / 0.045, 0, 1)),
      k = goal[2] / max(den, 0.045)
    const lateral = mix(goal[2] * a, k * a * s, blend),
      forward = k * b * blend
    return [
      cos(h) * lateral + sin(h) * forward,
      sin(h) * lateral - cos(h) * forward,
    ]
  }
  const before = offset(u, v)
  goal[2] = clamp(goal[2] * ratio, 12, 80000)
  goal[3] += twist
  const after = offset(nu, nv),
    x = goal[0],
    z = goal[1]
  goal[0] += before[0] - after[0]
  goal[1] += before[1] - after[1]
  if (x !== goal[0] || z !== goal[1]) {
    constrain()
    if (x !== goal[0] || z !== goal[1]) updated()
  }
  lastInput = performance.now()
  dirty = true
}
const places = [
  ['Ferry Building', -122.3936, 37.7955, 520, -125, 17],
  ['Salesforce Tower', -122.397, 37.78977, 860, -83, 25],
  ['Golden Gate Bridge', -122.478547, 37.819369, 1180, -24, 5],
  ['Alcatraz Island', -122.423, 37.8267, 1100, 165, 22],
  ['Bay Bridge', -122.378, 37.798, 3100, -135, 20],
  ['Financial District', -122.401, 37.794, 1100, -43, 30],
  ['SoMa', -122.403, 37.779, 1200, 21, 28],
  ['Mission Bay', -122.39, 37.77, 1460, -16, 24],
  ['Mission District', -122.418, 37.7597],
  ['Chinatown', -122.406, 37.794],
  ['North Beach', -122.409, 37.8],
  ['Presidio', -122.465, 37.798],
  ['Golden Gate Park', -122.477, 37.769, 3400, 83, 34],
  ['Ocean Beach', -122.511, 37.76, 2300, 45, 22],
  ['Twin Peaks', -122.447, 37.754, 650, 48, 12],
  ['Nob Hill', -122.415, 37.793],
  ['San Francisco', -122.438, 37.769, 16300, 8, 60],
  ['Bay Area', -122.165, 37.55, 79000, -8, 83],
  ['Oakland', -122.271, 37.805, 19000],
  ['Berkeley', -122.272, 37.871, 24000],
  ['San Jose', -121.89, 37.335, 31000],
]
let extra = [],
  shown = [],
  selected = null
function jump(a) {
  go([...geo(a[1], a[2]), a[3] || 850, a[4] ?? 25, a[5] ?? 34])
}
function go(p) {
  flight = null
  leaveRide()
  orbiting = false
  active = null
  lastShadow = ''
  waterStamp = ''
  regionalMode = false
  closePopups()
  $('#detail').hidden = true
  setStreet(false)
  goal.splice(0, 5, ...p)
  pose.splice(0, 5, ...p)
  dirty = true
}
function stop() {
  flight = null
  orbiting = false
  lastInput = performance.now()
}
function updated() {
  dirty = true
}
function constrain() {
  goal[0] = clamp(goal[0], -20500, 60500)
  goal[1] = clamp(goal[1], -20000, 60000)
}
function walk(dx, dz) {
  let a = goal[3] * rad
  goal[0] += cos(a) * dx + sin(a) * dz
  goal[1] += sin(a) * dx - cos(a) * dz
  constrain()
  dirty = true
}
function pan(dx, dy) {
  let k = street ? 0.02 : (2 * goal[2]) / CH / fov
  walk(-dx * k, dy * k)
}
function zoomToPoint(x, y) {
  zoom(0.48, x, y, CW / 2, CH / 2)
}
function nearestRoad(x, z, faceBuilding = false) {
  let best = Infinity,
    pt
  for (let [w, path, , name] of roads)
    for (let i = 1; i < path.length; i++) {
      let [a, b] = path[i - 1],
        [e, f] = path[i],
        dx = e - a,
        dz = f - b,
        L = hypot(dx, dz)
      if (!L || hypot(a - x, b - z) > best + L) continue
      let t = clamp(((x - a) * dx + (z - b) * dz) / L ** 2, 0.05, 0.95),
        u = a + dx * t,
        y = b + dz * t,
        r = hypot(u - x, y - z)
      if (r < best) {
        best = r
        let k = (((x - u) * dz - (z - y) * dx > 0 ? 1 : -1) * (w / 2 + 1)) / L
        // Place office visitors on the opposite pavement to frame the frontage.
        if (faceBuilding) k = -k
        const px = u + k * dz, pz = y - k * dx
        const yaw = faceBuilding ? atan2(x - px, pz - z) : atan2(dx, -dz)
        pt = [px, pz, yaw / rad, name]
      }
    }
  return pt
}
function setStreet(on) {
  if (on) endTour()
  street = on
  $('#street').textContent = on ? 'Exit street' : 'Street view'
  $('#walk').hidden = !on
  $('#street').setAttribute('aria-pressed', on)
}
function toggleStreet(mode) {
  flight = null
  orbiting = false
  if (onboard) {
    leaveRide()
    return
  }
  if (!street && max(abs(goal[0]), abs(goal[1])) > 8150) {
    panel('Street view covers San Francisco').append(
      'Return to San Francisco to walk the mapped streets.',
    )
    return
  }
  if (!street) {
    const front = mode === 'frontage'
    let [x, z, a] = nearestRoad(goal[0], goal[1], front)
    goal.splice(0, 5, x, z, 1.8, a, front ? -13 : -3)
    dragAs('rotate')
  } else goal.splice(2, 3, 310, goal[3], 33)
  setStreet(!street)
  pose.splice(0, 5, ...goal)
  dirty = true
}
function closePopups() {
  $('#panel').hidden = $('#results').hidden = true
  $('#query').blur()
}
function btn(parent, label, fn, sub) {
  let b = document.createElement('button')
  b.textContent = label
  b.onclick = fn
  if (sub) {
    let s = document.createElement('small')
    s.textContent = sub
    b.append(s)
  }
  parent.append(b)
  return b
}
function panel(title) {
  let p = $('#panel'),
    same = p.dataset.title == title && !p.hidden
  closePopups()
  p.hidden = same
  p.dataset.title = title
  p.innerHTML = '<b>' + title + '</b>'
  return p
}
function results() {
  let p = $('#results'),
    q = normalize($('#query').value)
  p.hidden = false
  $('#panel').hidden = $('#detail').hidden = true
  p.replaceChildren()
  p.scrollTop = 0
  const weight = (a) =>
    (normalize(a[0]) === q
      ? 5
      : a.o?.aliases.some((t) => normalize(t) === q)
        ? 4
        : normalize(a.note || '') === q
          ? 3.5
          : normalize(a[0]).startsWith(q)
            ? 3
            : 0) +
    (a.o?.city === 'San Francisco' &&
    ['Principal office', 'Headquarters', 'Local office'].includes(
      a.o.office_type,
    )
      ? 0.2
      : 0)
  shown = [...offices, ...places, ...venues]
    .filter((a) => normalize(a[0] + ' ' + (a.tags || '')).includes(q))
    .sort((a, b) => (q ? weight(b) - weight(a) : 0))
    .slice(0, 60)
  for (let a of shown) btn(p, a[0], () => choose(a), a.note)
  if (!shown.length) p.textContent = 'No matching places'
}
function choose(a) {
  endTour()
  if (a.o && running) flightTo(a)
  else openPlace(a)
}

function setup() {
  installCityControls()
  const bind = (id, fn) => ($('#' + id).onclick = fn)
  bind('home', () => {
    endTour()
    selectedLine = -1
    markerStamp = ''
    dispose(routeArt)
    go(home)
  })
  bind('in', () => zoom(0.65))
  bind('out', () => zoom(1.54))
  bind('day', () => {
    setWeather(night ? lastDay : 'night')
  })
  bind('disembark', leaveRide)
  bind('weather', () => {
    const p = panel('Light & weather')
    for (let [k, [name]] of Object.entries(modes)) {
      const b = btn(p, name, () => {
        setWeather(k)
        closePopups()
      })
      b.setAttribute('aria-pressed', condition === k)
    }
    const b = btn(
      p,
      'Ambient sound',
      () => b.setAttribute('aria-pressed', String(sound.toggle())),
      'Synthesized · traffic, surf and bells',
    )
  })
  bind('reveal', () => cinematic(false))
  bind('north', () => {
    goal[3] = 0
    dirty = true
  })
  bind('street', toggleStreet)
  bind('layers', () => {
    let p = panel('Map layers')
    for (let [s, g] of [
      ['Buildings', structures],
      ['Bridges', bridges],
      ['City motion', moving],
    ]) {
      let b = btn(p, s, () => {
        g.visible = !g.visible
        b.setAttribute('aria-pressed', g.visible)
        dirty = true
      })
      b.setAttribute('aria-pressed', g.visible)
    }
    btn(
      p,
      'Cinematic orbit',
      () => {
        if (street) toggleStreet()
        leaveRide()
        orbiting = true
        cinematic(true)
      },
      'Esc or tap the corner to exit',
    )
    btn(p, 'Hide controls', () => cinematic(true))
    if (document.fullscreenEnabled)
      btn(
        p,
        document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen',
        async () => {
          closePopups()
          if (document.fullscreenElement) await document.exitFullscreen()
          else await document.documentElement.requestFullscreen()
        },
      )
    btn(p, 'Transit · simulated', () => {
      p.hidden = true
      transit()
    })
    btn(p, 'Tech offices', () => {
      p.hidden = true
      officePanel()
    })
    btn(p, 'Bay Area overview', () => jump(places[17]))
    btn(p, 'San Francisco overview', () => jump(places[16]))
  })
  bind(
    'help',
    () =>
      (panel('Explore San Francisco').innerHTML +=
        '<p>Drag to orbit and tilt. Right-drag or Shift-drag to pan. Scroll or pinch to zoom. Twist with two fingers to rotate.</p><p>Enter Street view at the closest road. Look around by dragging. Walk with WASD, arrows or the on-screen controls. Escape closes a panel.</p>'),
  )
  bind('sources', () => {
    let p = panel('Data and imagery')
    textNode(
      p,
      'p',
      '© OpenStreetMap contributors · ODbL. OpenFreeMap and OpenMapTiles. USDA, USGS The National Map · 3DEP and aerial imagery. Regional heights from Mapzen. Walk cycle © Cesium, CC BY 4.0. Three.js · MIT. Poly Haven textures · CC0.',
    )
    textNode(
      p,
      'p',
      'Photographic façade samples and representative materials. See the credits for exact matches. Simulated traffic and service. Registration alone does not confirm occupancy.',
    )
    source(p, 'SOURCES.md', 'Full credits and licenses')
    source(p, 'https://data.sfgov.org/d/g8m3-pdis', 'SF business registry')
    source(p, 'https://data.sfgov.org/d/ynuv-fyni', 'SF building data')
    source(p, 'https://www.openstreetmap.org/copyright', 'Map data licence')
  })
  let q = $('#query')
  q.oninput = q.onfocus = results
  window.onkeydown = (e) => {
    if (e.key == 'Escape') {
      leaveRide()
      orbiting = false
      document.body.classList.remove('cinema')
      closePopups()
      $('#detail').hidden = true
      return
    }
    if (e.target === q) {
      if (e.key === 'Enter' && shown[0]) choose(shown[0])
      return
    }
    if (e.key == '/') {
      e.preventDefault()
      q.focus()
      return
    }
    if (e.key.toLowerCase() === 'c') {
      cinematic(!document.body.classList.contains('cinema'))
      return
    }
    keys.add(e.key.toLowerCase())
  }
  window.onkeyup = (e) => keys.delete(e.key.toLowerCase())
  window.addEventListener('blur', () => keys.clear())
  for (let b of document.querySelectorAll('[data-key]')) {
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId)
      keys.add(b.dataset.key)
    }
    b.onlostpointercapture = b.onpointerup = () => keys.delete(b.dataset.key)
  }
  window.onresize = () => {
    CW = innerWidth
    CH = innerHeight
    cam.aspect = CW / CH
    cam.updateProjectionMatrix()
    if (!renderer) {
      cvs.width = CW
      cvs.height = CH
      dirty = true
      return
    }
    renderer.setPixelRatio(
      min(devicePixelRatio, CW < 740 ? 1.25 : 1.5) * quality.scale,
    )
    renderer.setSize(CW, CH, false)
    dirty = true
  }
  onresize()
}
function camera() {
  let [x, z, l, yaw, dip] = pose,
    h = floor(x, z),
    a = yaw * rad,
    b = dip * rad,
    u = sin(a) * cos(b),
    w = -cos(a) * cos(b)
  if (street) {
    if (onboard) h = isBoat(onboard.train.i) ? 3.4 : floor(x, z) + 0.56
    cam.position.set(x, h + 1.88, z)
    cam.lookAt(x + u, h + 1.88 - sin(b), z + w)
  } else {
    let ex = x - l * u,
      ez = z - l * w
    cam.position.set(ex, max(height(ex, ez) + 2, h + l * sin(b)), ez)
    cam.lookAt(x, h, z)
  }
  cam.updateMatrixWorld()
  $('#north svg').style.transform = 'rotate(' + -yaw + 'deg)'
  scene.fog.density = min(
    modes[condition][9],
    (condition === 'fog' ? 1.34 : 1.23) / (l + 850),
  )
  fx?.(condition, cam)
  sound.update(x, z, a, trains)
}
let last = 0,
  lastSim = 0
const quality = { frames: 0, scale: 1, rate: 0, start: 0, count: 0 }
function recordFrame(now) {
  quality.frames++
  if (!running) {
    quality.start = 0
    return
  }
  if (!quality.start) {
    quality.start = now
    quality.count = 0
    return
  }
  let interval = now - quality.start
  quality.count++
  if (interval < 1300 || quality.count < 5) return
  quality.rate = (1000 * quality.count) / interval
  let next = clamp(
    quality.scale +
      (quality.rate < 8
        ? -0.375
        : quality.rate < 27
          ? -0.125
          : quality.rate > 53 && !quality.cached
            ? 0.063
            : 0),
    0.625,
    1,
  )
  quality.count = 0
  quality.start = now
  if (next === quality.scale) return
  quality.scale = next
  onresize()
}
function animate(now) {
  requestAnimationFrame(animate)
  let dt = min(0.1, (now - last) * 0.001)
  last = now
  let key = (a, b) => Number(keys.has(a) || keys.has(b)),
    dx = key('d', 'arrowright') - key('a', 'arrowleft'),
    dz = key('w', 'arrowup') - key('s', 'arrowdown')
  if (dx || dz) {
    let k = dt * (street ? (keys.has('shift') ? 10 : 3) : goal[2] * 0.63)
    walk(dx * k, dz * k)
  }
  if (orbiting && !street && !onboard) {
    goal[3] += dt * 3.1
    dirty = true
  }
  if (running && now - lastSim > 14) {
    advance(min(0.16, (now - lastSim) * 0.001))
    lastSim = now
    dirty = true
  }
  if (!dirty) return
  dirty = false
  for (let i = 0; i < 5; i++) {
    let d = goal[i] - pose[i]
    if (abs(d) > 0.005) {
      pose[i] += d * (1 - exp(-dt * 18))
      dirty = true
    } else pose[i] = goal[i]
  }
  if (flight) {
    const { start, dest, lift, t } = flight
    const u = clamp((now - t) / 2350, 0, 1),
      p = smooth(u),
      mid = sin(Math.PI * p)
    for (let i = 0; i < 5; i++)
      pose[i] = goal[i] =
        mix(start[i], dest[i], p) +
        (i === 2 ? lift * mid : i === 4 ? 13 * mid : 0)
    if (u >= 1) flight = null
    dirty = true
  }
  if (onboard) follow()
  camera()
  if (!renderer) {
    software()
    placePins()
    return
  }
  updateCity()
  drawMotion()
  placePins()
  display()
  recordFrame(now)
}
async function start() {
  let city, bay
  for(const name of ['traffic','lines','shops','places','trees'])data(name)
  ;[dem, regional, roads, cells, doors, city, bay] = await Promise.all([
    data('relief', true),
    data('bay', true),
    data('roads'),
    data('tiles/core'),
    data('doors'),
    tex('fast/city.webp'),
    tex('fast/bay.webp'),
  ])
  $('#loading').textContent='Building the skyline…'
  if (renderer) {
    terrain(city, true)
    terrain(bay, false)
    spans()
  } else {
    setupSoftware(city.image, bay.image)
  }

  graphSetup(...(await Promise.all([data('traffic'), data('lines')])))
  if (renderer) {
    bayLife = harbor(moving, clock)
    fx = weatherFX(scene, clock)
    autos = cars(moving)
    canopies = orchard(treesNear, clock)
    localTrees = orchard(treesNear, clock)
    ;[crowd] = await Promise.all([people(moving), materials()])
    composite = reuse(
      renderer,
      scene,
      cam,
      [
        structures,
        bridges,
        world,
        furniture,
        streets,
        crossings,
        fittings,
        trees,
        curbside,
      ],
      [
        moving,
        sea,
        treesNear,
        routeArt,
        scene.userData.dome,
        ...scene.children.filter((o) => o.userData.weather),
      ],
    )
    compact(bridges)
    wash(bridges, darkness, true)
    compact(landmarks)
    shops = await data('shops')
    greenery()
  }
  setup()
  // Keep the first draw independent of the outer neighborhoods.
  async function moreDistricts(){
    for (const name of ['ne','nw','se','sw']) {
      try {
        cells.push(...await data('tiles/'+name))
        focus = [1e6,1e6]
        lastL = ''
        dirty = true
        await new Promise(r=>setTimeout(r,250))
      } catch(err){console.warn('District unavailable',name,err)}
    }
  }
  setTimeout(moreDistricts,1900)
  light()
  await discovery()
  restore()
  $('#loading').textContent='Drawing the waterfront…'
  animate(performance.now())
  requestAnimationFrame(()=>{ $('#loading').hidden=true; $('#poster')?.remove() })
  ready = true
  window.sf = {
    junction,
    rules,
    links,
    trace,
    offices,
    venues,
    byBuilding,
    openPlace,
    inspectAt,
    startTour,
    stepTour,
    lines,
    graph,
    advance,
    successors,
    showLine,
    phase,
    green,
    get vehicles() {
      return vehicles
    },
    get trains() {
      return trains
    },
    get time() {
      return simTime
    },
    quality,
    resume() {
      running = true
      dirty = true
    },
    board,
    leaveRide,
    setWeather,
    get condition() {
      return condition
    },
    pause() {
      running = false
    },
    pose,
    goal,
    go,
    geo,
    height,
    cam,
    renderer,
    scene,
    places,
    structures,
    roads,
    cells,
    nearestRoad,
    jump,
    get street() {
      return street
    },
    get night() {
      return night
    },
  }
}
start().catch((e) => {
  console.error(e)
  $('#loading').textContent = e.message
})
const darkness = { value: 0 },
  clock = { value: 0 },
  landmarks = new T.Group(),
  trees = new T.Group(),
  furniture = new T.Group()
structures.add(landmarks, detailSet)
scene.add(trees, furniture)
const reflection = new T.WebGLRenderTarget(768, 480),
  mirror = cam.clone()
let treeData,
  visualOn = true,
  lastShadow = '',
  waterStamp = ''
const materials = async () => {
  const [road, paving, plaster, brick, t, image, spillTexture, canopyTexture, fronts] = await Promise.all([
    ...'asphalt_02 concrete_pavement grey_plaster red_brick_03'
      .split(' ')
      .map((k) => tex('fast/'+k+'.webp')),
    data('trees'),
    tex('fast/ortho.webp'),
    new T.TextureLoader().loadAsync('fast/spill.webp'),
    new T.TextureLoader().loadAsync('fast/canopy.webp'),
    tex('fast/frontage.webp'),
  ])
  treeData = t
  for (let m of [road, paving, plaster, brick])
    m.wrapS = m.wrapT = T.RepeatWrapping
  aerial = image
  const can = document.createElement('canvas')
  can.width = can.height = 2048
  const ctx = can.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(world.children[0].material.map.image, 0, 0, 2048, 2048)
  mask = ctx.getImageData(0, 0, 2048, 2048).data
  const spill = {value:spillTexture}
  spill.value.flipY = false
  const canopy = { value: canopyTexture }
  canopy.value.flipY = false
  for (const o of world.children) {
    const m = o.material
    if (m.userData.baked) continue
    m.userData.baked = true
    const base = m.onBeforeCompile
    m.onBeforeCompile = (s) => {
      base(s)
      s.uniforms.spill = spill
      s.uniforms.dark = darkness
      s.uniforms.canopy = canopy
      s.uniforms.ortho = { value: aerial }
      s.vertexShader =
        'varying vec3 geoPos;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\ngeoPos=position;',
        )
      s.fragmentShader =
        'uniform sampler2D spill;uniform float dark;uniform sampler2D ortho;uniform sampler2D canopy;varying vec3 geoPos;\n' +
        s.fragmentShader
          .replace(
            '#include <color_fragment>',
            `
      vec3 oc=texture2D(canopy,geoPos.xz/16384.+.5).rgb;
      diffuseColor.rgb*=clamp(1.-oc.g*.66-oc.b*.53,.18,1.);
      vec3 photo=texture2D(ortho,vec2(geoPos.x,-geoPos.z)/16384.+.5).rgb;
      float da=distance(cameraPosition,geoPos);
      if(max(abs(geoPos.x),abs(geoPos.z))<8100.&&length(photo)>.002){
       vec3 surf=vec3(.28,.26,.229)*(.86+.12*photo.r);
       if(diffuseColor.g>diffuseColor.r*1.03||photo.g>photo.r*1.12)surf=vec3(.101,.12,.053);
       vec2 block=abs(fract(geoPos.xz*.37)-.5);
       surf*=.94+.1*texture2D(ortho,fract(geoPos.xz*.004)).r;
       if(max(block.x,block.y)>.497 && surf.r>.2)surf*=.77;
       vec3 land=mix(surf,photo*.88, (.18+.82*smoothstep(14.,90.,da)));
       diffuseColor.rgb=mix(diffuseColor.rgb,land,.94)*max(.35,1.-oc.g*.44-oc.b*.23);
      }
      if(geoPos.z<-3750.&&geoPos.x< -2600. && geoPos.y>1.5) {
        vec2 at=geoPos.xz;
        float crag=texture2D(ortho,vec2(.14,.85)+fract(at*.0018)*.066).r;
        float rough=texture2D(ortho,vec2(.18,.86)+fract(at*.0057)*.067).g;
        float cliffs=1.-smoothstep(.48,.92,abs(normalize(cross(dFdx(geoPos),dFdy(geoPos))).y));
        diffuseColor.rgb*=.72+1.15*crag+.82*rough;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.18,.143,.113)*(.34+crag*2.+rough),cliffs*.72);
      }
      float tile=fract(sin(dot(floor(geoPos.xz/2.),vec2(.518,15.42)))*100.);
      diffuseColor.rgb*=.93+.1*tile;
      `,
          )
          .replace(
            '#include <opaque_fragment>',
            `
      if(max(abs(geoPos.x),abs(geoPos.z))<8150.){
       float L=texture2D(spill,geoPos.xz/16384.+.5).x;
       outgoingLight+=dark*vec3(.226,.125,.048)*L*L;
      }
      #include <opaque_fragment>`,
          )
    }
  }
  const loadLinear = async (name) => {
    const m = await new T.TextureLoader().loadAsync('fast/' + name + '.webp')
    m.wrapS = m.wrapT = T.RepeatWrapping
    m.anisotropy = 4
    return { value: m }
  }
  const [normalRoad, normalPave, roadGrain, paveGrain] = await Promise.all(
    [
      'asphalt_02nor_gl',
      'concrete_pavementnor_gl',
      'asphalt_02rough',
      'concrete_pavementrough',
    ].map(loadLinear),
  )
  function surface(mat, vars, code, extra = '') {
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, vars, { darkness, clock, wet })
      let both = 'varying vec3 wp; varying vec2 coord; varying vec3 norm;\n'
      s.vertexShader =
        both +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nwp=(modelMatrix*vec4(position,1.)).xyz;coord=uv;norm=mat3(modelMatrix)*normal;',
        )
      s.fragmentShader =
        both +
        'uniform float darkness;uniform float clock;uniform float wet;\n' +
        Object.keys(vars)
          .map((k) => 'uniform sampler2D ' + k + ';')
          .join('\n') +
        '\nfloat rnd(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}\n' +
        s.fragmentShader
          .replace(
            '#include <color_fragment>',
            '#include <color_fragment>\n' + code,
          )
          .replace(
            '#include <opaque_fragment>',
            extra + '\n#include <opaque_fragment>',
          )
      if (mat === flat)
        s.fragmentShader = s.fragmentShader.replace(
          '#include <normal_fragment_maps>',
          `
        vec2 sq=wp.xz*(lum<.14?.14:.21);
        float nearFactor=1.-smoothstep(18.,75.,distance(cameraPosition,wp));
        vec3 grain=texture2D(normalRoad,sq).xyz;
        if(lum>=.14)grain=texture2D(normalPave,sq).xyz;
        normal=normalize(normal+mat3(viewMatrix)*vec3(grain.r-.5,0.,grain.g-.5)*nearFactor*.85);
        roughnessFactor=mix(.51,.95,lum<.14?texture2D(roadGrain,sq).r:texture2D(paveGrain,sq).r);
        roughnessFactor=mix(roughnessFactor,.087,wet*(.67+.33*smoothstep(.07,.21,texture2D(road,wp.xz*.043).r)));
      `,
        )
      if (mat === facade)
        s.fragmentShader = s.fragmentShader
          .replace(
            '#include <roughnessmap_fragment>',
            '#include <roughnessmap_fragment>\nroughnessFactor=mix(.87,.15,glass);',
          )
          .replace(
            '#include <metalnessmap_fragment>',
            '#include <metalnessmap_fragment>\nmetalnessFactor=glass*.40;',
          )
    }
    mat.customProgramCacheKey = () => code
  }
  surface(
    flat,
    {
      spill,
      canopy,
      road: { value: road },
      paving: { value: paving },
      normalRoad,
      normalPave,
      roadGrain,
      paveGrain,
    },
    `
 float lum=diffuseColor.r;
 if(lum<.14) {
  diffuseColor.rgb=.018+texture2D(road,wp.xz*.14).rgb*.42;
  float wear=texture2D(road,wp.xz*.029).g;
  diffuseColor.rgb*=.74+wear*2.1;
  vec2 p=fract(wp.xz*.29+.065*wear);
  if(min(p.x,p.y)<.005)diffuseColor.rgb*=.83;
 }
 else if(lum<.54) {
 diffuseColor.rgb=.057+texture2D(paving,wp.xz*.21).rgb*.79;
 vec2 joint=abs(fract(wp.xz*.7)-.5);
 if(max(joint.x,joint.y)>.496)diffuseColor.rgb*=.56;
 }
 vec3 oc=texture2D(canopy,wp.xz/16384.+.5).rgb;
 diffuseColor.rgb*=max(.29,1.-oc.g*.56-oc.b*.58)*(1.-.43*wet);
 `,
    `float spillLight=texture2D(spill,wp.xz/16384.+.5).x;
 outgoingLight+=darkness*vec3(.88,.53,.26)*diffuseColor.rgb*(.16+2.32*spillLight*spillLight);`,
  )
  surface(
    facade,
    {
      spill,
      canopy,
      ortho: { value: aerial },
      plaster: { value: plaster },
      brick: { value: brick },
      fronts: {value:fronts},
    },
    `
 vec2 q=coord;
 float tag=floor(vColor.b/.07+.5)-1.;
 float slot=floor(tag/10.);
 float type=mod(tag,10.);
 vec3 bounce=vec3(0.);
 float glass=0.; vec3 glow=vec3(0.);
 vec2 rn=vec2(0.);
 if(q.x<-.5){
  diffuseColor.rgb=vec3(.15,.15,.14)*(.20+texture2D(plaster,wp.xz*.16).r*.57+texture2D(ortho,vec2(wp.x,-wp.z)/16384.+.5).r*2.4);
  vec2 r=fract(wp.xz*.13);if(r.x>.77&&r.y>.77)diffuseColor.rgb*=.74;
 }else{
  bool tall=type==1.||type==2.||type==4.||type==5.||type==6.||type==7.;
  bool shop=q.y<4.65;
  vec2 sc=tall?vec2(type==4.?3.:type==5.?2.35:type==7.?1.22:1.69,type==4.?4.:3.8):vec2(2.74,3.32);
  vec2 f=vec2(q.x,(q.y-.65))/sc;
  vec2 u=fract(f);rn=floor(f)+floor(vColor.rg*140.);
  vec2 border=min(u,1.-u);
  vec2 margin=tall?vec2(.035,.088):vec2(.23,.186);
  if(shop){margin=vec2(.069,.068);border.y=min((q.y-.87)/4.,(4.36-q.y)/4.);}
  if(!shop&&tall)margin=type==5.?vec2(.165,.05):type==4.?vec2(.14,.12):type==2.?vec2(.012,.024):type==7.?vec2(.06,.042):vec2(.025,.09);
  bool red=type==0.||type==9.;
  diffuseColor.b=max(.26,vColor.g*.8);
  vec3 stone=red?texture2D(brick,q*.28).rgb*1.15:diffuseColor.rgb*(.53+texture2D(plaster,q*.24).r*.9);
  if(tall)stone=type==5.?vec3(.21,.102,.069):type==4.?vec3(.45,.435,.407):type==7.?vec3(.115,.12,.125):type==2.?vec3(.08,.092,.1):mix(vec3(.21,.23,.25),vec3(.45,.44,.41),step(.05,border.y));
  if(type==3.&&u.y>.89)stone=vec3(.42,.068,.026);
  if(type==8.)stone*=.79+.21*smoothstep(0.,.14,fract(q.y*5.2));
  if(type==9.)stone=mix(stone,vec3(.47,.36,.17),.24);
  stone*=.92+.09*sin(floor(q.x*1.5)*33.+floor(q.y*.9));
  stone*=1.-.22*(1.-smoothstep(.0,.11,abs(border.y-margin.y)));
  diffuseColor.rgb=stone;
  vec2 fw=max(fwidth(f),vec2(.001));
  vec2 coverage=smoothstep(margin-fw*.45,margin+fw*.45,border);
  float px=max(fw.x,fw.y);
  if(border.x>margin.x&&border.y>margin.y){
   glass=1.;
   if(border.x<margin.x+.022||border.y<margin.y+.018||abs(u.x-.5)<.012||abs(u.y-.70)<.014)glass=0.12;
   float rr=rnd(rn);
   vec3 view=normalize(wp-cameraPosition);
   vec3 ref=reflect(view,normalize(norm));
   vec3 tint=mix(vec3(.012,.018,.028),vec3(.25,.40,.52),smoothstep(-.38,.55,ref.y));
   vec3 streetColor=mix(vec3(.023,.029,.041),vec3(.15,.159,.16),rnd(floor(wp.xz*.17)));
   float mask=0.;
   for(int k=0;k<7;k++){
    if(q.y>115.||distance(wp,cameraPosition)>430.)break;
    float stepLength=9.*pow(1.59,float(k));
    vec3 target=wp+ref*stepLength;
    float obstacle=textureLod(canopy,target.xz/16384.+.5,0.).r*255.;
    if(obstacle>max(1.,q.y+ref.y*stepLength)){
      vec2 panel=fract(vec2(dot(target.xz,vec2(.32,.31)),target.y*.28));
      streetColor=vec3(.06,.071,.074)+vec3(.095,.087,.079)*max(step(panel.x,.27),step(panel.y,.23));
      mask=1.;break;
    }
   }
   tint=mix(tint,streetColor,mask*.77)*(.67+.41*rr);
   if(type==5.)tint*=vec3(.88,.59,.41);
   if(type==7.)tint*=vec3(.65,.81,.69);
   if(type==2.)tint*=vec3(1.27,1.44,1.58);
   if(type==4.)tint*=vec3(.54,.55,.53);
   if(!tall)tint*=.56;
   tint*=.75+.31*pow(1.-abs(dot(normalize(norm),view)),3.);
   if(shop){
    tint*=.45;
    float blinds=step(.88,fract(q.y*4.8));
    float reveal=step(.64,fract(q.x*.57+.10*view.x));
    tint+=vec3(.042,.032,.022)*reveal*(1.-blinds);
    if(q.y>3.15&&q.y<3.23)tint+=vec3(.22,.16,.11);
   }
   if(rr>.82&&u.y>.48)tint=mix(tint,vec3(.56,.54,.46),.42);
   diffuseColor.rgb=mix(vec3(.04),tint,glass);
   if((rr>.71+.12*sin(floor(f.y)*2.4+vColor.r*70.)||shop)&&glass>.9)glow=mix(vec3(1.,.52,.17),vec3(.69,.86,1.),rnd(rn+2.))*(.3+.6*rr);
  }
  if(!tall&&border.y<.026)diffuseColor.rgb*=.65;
  float farFade=smoothstep(.14,.65,px);
  vec3 distant=tall?(type==5.?vec3(.145,.083,.05):type==4.?vec3(.29,.27,.25):type==7.?vec3(.066,.102,.103):type==2.?vec3(.139,.208,.249):vec3(.101,.13,.15))+.09*vec3(sin(q.y*1.68)*.42+sin(wp.x*.14+wp.z*.15)*.23):stone*.72;
  float seed=rnd(floor(vColor.rg*80.));
  float row=rnd(vec2(floor(f.y),seed));
  float windowGroup=rnd(vec2(floor(f.x*.23),floor(f.y)));
  float band=1.-smoothstep(.01,.07+min(.1,fw.y*.38),border.y);
  vec3 pale=vec3(.43,.36,.27);
  if (tall) {
   vec3 colorway=mix(vec3(.02,.07,.115),vec3(.14,.235,.278),seed);
   if(type==4.)colorway=mix(vec3(.25,.237,.213),pale,seed);
   if(type==5.)colorway=vec3(.18,.108,.075);
   if(type==7.)colorway=vec3(.045,.104,.099);
   if(type==2.)colorway=vec3(.057,.166,.24);
   colorway*=.78+.35*smoothstep(12.,184.,wp.y)+row*.18;
   float shine=pow(1.-abs(dot(normalize(norm),normalize(cameraPosition-wp))),2.);
   colorway+=vec3(.09,.103,.12)*shine;
   distant=colorway*(.89+windowGroup*.16-.34*band);
   vec3 skyGlass=mix(colorway*.48,colorway*1.38,smoothstep(3.,158.,wp.y));
   skyGlass+=vec3(.19,.18,.15)*step(.84,windowGroup)*step(.47,row);
   diffuseColor.rgb=mix(diffuseColor.rgb,skyGlass,glass*.58);
  }
  vec3 medium=mix(stone, diffuseColor.rgb,coverage.x*coverage.y);
  float windowArea = (1.-margin.x*2.)*(1.-margin.y*2.);
  vec3 blockColor=mix(stone*.74,distant,tall?windowArea:.43);
  diffuseColor.rgb=mix(medium,blockColor,farFade);
  glass=mix(glass,tall?windowArea*.76:.13,farFade);
  glow*=(1.-farFade*.52)*(.47+.42*rnd(rn+9.));
  if(tall) {
    vec3 eye=normalize(cameraPosition-wp);
    vec3 mirrorDir=reflect(-eye,normalize(norm));
    float family=rnd(floor(vColor.rg*55.));
    float windowLight=smoothstep(.03,.51,wp.y*.0022+family*.15+mirrorDir.y*.46);
    float strip=rnd(vec2(floor(q.x/4.),floor(q.y/11.)));
    vec3 cold=mix(vec3(.012,.051,.08),vec3(.35,.51,.61),windowLight);
    cold*=.86+.09*strip+.16*row;
    if(type==4.)cold*=vec3(.87,.78,.73);
    if(type==5.)cold*=vec3(1.,.68,.44);
    if(type==7.)cold*=vec3(.64,.88,.75);
    float rib=step(.79,fract(q.x*.285));
    diffuseColor.rgb=mix(diffuseColor.rgb,cold,glass*.62*(1.-darkness));
    diffuseColor.rgb+=vec3(.068,.059,.043)*rib*step(.5,type)*step(3.5,type);
    diffuseColor.rgb*=.93+.14*strip;
  }
  // Reflected horizon changes with the eye vector. The ground-floor
  // interiors sit behind the existing mullions, with a depth offset.
  vec3 eyeRay=normalize(wp-cameraPosition);
  vec3 face=normalize(norm);
  vec3 mirror=reflect(eyeRay,face);
  vec3 sideAxis=normalize(vec3(face.z,0.,-face.x));
  float horizontal=dot(eyeRay,sideAxis);
  float distanceToWall=length(cameraPosition-wp);
  float phi=.5+atan(mirror.x,mirror.z)*.15915494;
  float waviness=(rnd(rn)-.5)*.006;
  vec2 uvSky=vec2(abs(fract(phi*2.+waviness)*2.-1.),clamp(.32+mirror.y*.56+wp.y*.00185+waviness,.012,.99));
  vec3 skyline=texture2D(fronts,(vec2(.01,2.01)+uvSky*.98)/3.).rgb;
  float strength=1.-smoothstep(300.,2100.,distanceToWall);
  if(slot>.5 && q.y>4.6){
    vec2 scale=slot==2.?vec2(43.,121.):slot==3.?vec2(34.,95.):slot==4.?vec2(62.,51.):slot==5.?vec2(34.,15.8):vec2(39.,153.);
    vec2 t=q/scale;
    if(slot==5.)t.y=(q.y-4.7)/scale.y;
    vec2 index=vec2(mod(slot,3.),2.-floor(slot/3.));
    vec2 g=vec2(.008)+fract(t)*.984;
    vec3 panel=textureGrad(fronts,(index+g)/3.,dFdx(t)*.328,dFdy(t)*.328).rgb;
    if(slot==2.)panel=panel*1.78+vec3(.038,.037,.034);
    if(slot==3.)panel=panel*1.48;
    if(slot==7.)panel=panel*1.25;
    if(slot==5.)panel*=vec3(1.4,1.24,1.05);
    float maskPhoto=1.-smoothstep(.07,.39,panel.r);
    diffuseColor.rgb=mix(diffuseColor.rgb,panel,(.80+.16*strength)*(1.-darkness*.88));
    glass=mix(glass,maskPhoto*.78,.83);
  }
  if(shop&&q.y>.78&&distanceToWall<320.){
    float office=tall?1.:0.;
    vec2 interior=vec2(q.x+horizontal*2.42,q.y+eyeRay.y*1.6-.64);
    vec2 uu=vec2(abs(fract(interior.x*.055)*2.-1.),clamp(interior.y/4.32,.02,.98));
    vec3 photo=texture2D(fronts,(mix(vec2(2.,0.),vec2(1.,2.),office)+.016+uu*.968)/3.).rgb;
    float through=glass*(1.-smoothstep(90.,320.,distanceToWall));
    diffuseColor.rgb=mix(diffuseColor.rgb,photo*.50,through*.89);
    glow=mix(glow,photo*vec3(1.54,1.08,.78)+vec3(.012,.009,.006),through);
    bounce+=through*photo*.31;
  }
  float fresnel=pow(1.-abs(dot(eyeRay,face)),3.);
  float lightGlass=glass*(tall?.86:.54)*(.44+.56*strength);
  bounce+=skyline*lightGlass*(.59+.47*fresnel);
  if(tall && slot<.5) {
    diffuseColor.rgb*=.73;
    float spandrel=1.-smoothstep(.018,.056+min(fw.y,.27),border.y);
    diffuseColor.rgb*=1.-spandrel*.24;
  }
  // Terminate façades with a recessed base and a continuous sill.
  float baseBand=1.-smoothstep(.025,.072+fw.y,abs(q.y-4.57));
  float baseShadow=smoothstep(3.9,4.53,q.y)*step(q.y,4.56);
  diffuseColor.rgb*=1.-baseBand*.6-.25*baseShadow;
  bounce*=1.-.58*baseBand;
  vec3 ao=texture2D(canopy,wp.xz/16384.+.5).rgb;
  diffuseColor.rgb*=mix(.42,1.,smoothstep(.5,7.,q.y))*(1.-.68*ao.b*exp(-q.y*.028));
 }
 `,
    `outgoingLight+=bounce*(1.-darkness)+darkness*diffuseColor.rgb*(.042+vec3(.39,.22,.12)*texture2D(spill,wp.xz/16384.+.5).x*exp(-max(q.y,0.)*.164))+glow*darkness*darkness*1.28+glass*vec3(.02,.04,.06)*(1.-darkness);`,
  )
  const waves=new Uint8Array(256*256)
  let state=73951
  for(let i=0;i<waves.length;i++){
    state=(Math.imul(state,1664525)+1013904223)>>>0
    waves[i]=state>>>24
  }
  const noise=new T.DataTexture(waves,256,256,T.RedFormat)
  noise.wrapS=noise.wrapT=T.RepeatWrapping
  noise.magFilter=T.LinearFilter
  noise.minFilter=T.LinearMipmapLinearFilter
  noise.generateMipmaps=true
  noise.needsUpdate=true
  surface(
    sea.material,
    {
      seaNoise:{value:noise},
      normalRoad,
      reflection: { value: reflection.texture },
      coast: { value: world.children[0].material.map },
    },
    `
 vec2 st=gl_FragCoord.xy/vec2(VIEW_W,VIEW_H);
 vec2 p=wp.xz;vec3 vdir=normalize(cameraPosition-wp);
 float range=length(wp-cameraPosition);
 vec2 wind=vec2(dot(p,vec2(.81,-.59)),dot(p,vec2(.59,.81)));
 vec2 swell=texture2D(normalRoad,wind*vec2(.0025,.005)+clock*vec2(.004,.007)).rg-.5;
 vec2 over=texture2D(normalRoad,p.yx*vec2(.012,.0047)+clock*vec2(.011,.004)+swell*.04).rg-.5;
 vec2 grain=texture2D(normalRoad,wind*vec2(.021,.067)-clock*.012).rg-.5;
 float s=clamp((swell.x+over.y+grain.y)*4.,-1.4,1.4);
 float fine=rnd(gl_FragCoord.xy)-.5;
 float amp=.65+.35*exp(-range*.0017);
 vec2 ripple=clamp((swell+over*.69+grain)*6.5,vec2(-1.),vec2(1.))*amp;
 vec3 N=normalize(vec3(ripple.x*.14,1.,ripple.y*.125));
 vec3 mir=texture2D(reflection,clamp(vec2(1.-st.x,st.y)+vec2(.019,.059)*ripple,0.,1.)).rgb;
 float fres=pow(1.-max(0.,dot(vdir,N)),3.5);
 float spec=pow(max(0.,dot(reflect(-vdir,N),solar)),210.);
 vec2 uv=vec2(p.x,-p.y)/16384.+.5;
 vec3 sampleCoast=textureLod(coast,uv,4.).rgb;
 float shallow=step(abs(uv.x-.5),.498)*step(abs(uv.y-.5),.498)*smoothstep(.31,.89,sampleCoast.r/max(.001,sampleCoast.b));
 float foam=shallow*smoothstep(.58,1.64,s+fine*1.4);
 float gust=texture2D(normalRoad,p*.00051+clock*.0008).r-.5;
 float w=clamp((grain.r+swell.g+over.y)*4.,-1.,1.);
 vec2 drift=wind*vec2(.00135,.0028)+clock*.00055;
 float n1=texture2D(seaNoise,drift).x;
 float n2=texture2D(seaNoise,drift*vec2(2.1,4.2)+n1*.05+clock*.004).x;
 float n3=texture2D(seaNoise,drift*vec2(4.8,10.6)-n2*.031-clock*.005).x;
 float n4=texture2D(seaNoise,p*.00018).x;
 w=clamp(.23*w+.86*(n2+n3-1.)+.46*(n1-.5),-1.,1.);
 gust=n4-.5;
 mir*=.89+.44*(n3-.5);
 vec3 under=diffuseColor.rgb*(.95+shallow*.46+.49*gust+.52*w+.47*s*amp+.20*fine);
 float chop=texture2D(seaNoise,p*vec2(.048,.17)+swell*.21-clock*.007).x;
 under+=vec3(.036,.055,.063)*(.35+chop)*(.25+fres)*(1.-darkness);
 float spark=pow(max(0.,w),3.)*max(.0,2.*fine)*(.102+.035*max(.0,gust));
 under+=vec3(.65,.87,1.)*spark*(1.-darkness);
 diffuseColor.rgb=mix(under,mir,.10+fres*.32+darkness*.17)+vec3(.91,.75,.52)*spec*(1.-darkness)*(1.-cover)*.55+vec3(.58,.68,.64)*foam*(1.-.9*darkness);
 `.replace('vec2(VIEW_W,VIEW_H)', 'screenSize'),
  )
  let old = sea.material.onBeforeCompile
  sea.material.onBeforeCompile = (s) => {
    old(s)
    s.uniforms.screenSize = { value: screen }
    s.uniforms.solar = lens.uniforms.direction
    s.uniforms.cover = lens.uniforms.cloud
    s.fragmentShader =
      'uniform vec3 solar;uniform float cover;uniform vec2 screenSize;\n' +
      s.fragmentShader
  }
  lens = await optics(renderer, scene, cam, sun, sky, clock, darkness)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.type = T.PCFSoftShadowMap
  for (let o of world.children) o.receiveShadow = true
  icons(fronts)
}
const screen = new T.Vector2()
function icons(fronts) {
  function column(g, x, z, y, a, b, h, c, n = 32) {
    let m = new T.Mesh(new T.CylinderGeometry(a, b, h, n), mat(c))
    m.position.set(x, y + h / 2, z)
    g.add(m)
    return m
  }
  const white = 0xe6dfd0,
    slate = 0x425660
  let x = 2914.7,
    z = -2195,
    y = height(x, z),
    blue = 0x6093ae
  const tower = new T.InstancedMesh(new T.CylinderGeometry(1,1,1,60),new T.MeshStandardMaterial({metalness:.36,roughness:.22,envMapIntensity:.65}),162)
  const matrix=new T.Matrix4()
  for(let j=0;j<81;j++){
    const r=33-9*(j/81)**3.4
    tower.setMatrixAt(2*j,matrix.makeScale(r,4,r).setPosition(x,y+4*j+2,z))
    tower.setMatrixAt(2*j+1,matrix.makeScale(r+.45,.54,r+.45).setPosition(x,y+4*j+.27,z))
    tower.setColorAt(2*j,new T.Color(j>73?0x97b7c4:0x326278).multiplyScalar(.88+j*.002))
    tower.setColorAt(2*j+1,new T.Color(0x99a8af))
  }
  tower.castShadow=tower.receiveShadow=true
  landmarks.add(tower)
  column(landmarks, x, z, y + 324, 21, 24, 2, white)
  x = 2397.5
  z = -2793.2
  y = height(x, z)
  let pyramid = column(landmarks, x, z, y, 0.45, 39, 260, 0xe9e7db, 4)
  pyramid.rotation.y = Math.PI / 4 + 0.155
  for (let j = 5; j < 46; j++) {
    let r = 39 * (1 - (j * 4.12) / 260)
    column(
      landmarks,
      x,
      z,
      y + j * 4.12,
      r,
      r + 0.36,
      1.65,
      0x636b70,
      4,
    ).rotation.y = Math.PI / 4 + 0.155
  }
  for (let s of [-1, 1])
    box(landmarks, x + 14 * s, y + 122, z - 2 * s, 6, 98, 9, 0xd3d1c8, 0.155)
  x = 2129
  z = -3594
  y = height(x, z)
  column(landmarks, x, z, y, 6, 9, 53, white)
  column(landmarks, x, z, y + 53, 8, 8, 10, white)
  for (let j = 0; j < 12; j++)
    box(
      landmarks,
      x + 8 * sin(j * 0.524),
      y + 58,
      z + 8 * cos(j * 0.524),
      1.8,
      5.2,
      0.5,
      slate,
      j * 0.524,
    )
  // Narrow structural bays along the Embarcadero, with bands of pale concrete.
  const waterfront=new Kit(landmarks)
  const facades=new Set([32612608,32612520,32612538,616812910,445566153,588355355])
  for(const [, , towers] of cells) for(const [h,id,...pts] of towers){
    if(!facades.has(id)) continue
    let base=0
    for(let j=0;j<pts.length;j+=2) base=max(base,height(pts[j]/10,pts[j+1]/10))
    for(let j=0;j<pts.length;j+=2){
      const xx=pts[j]/10, zz=pts[j+1]/10,dx=pts[(j+2)%pts.length]/10-xx,dz=pts[(j+3)%pts.length]/10-zz,
        a=-atan2(dz,dx),len=hypot(dx,dz),braces=id===445566153
      if(len<3)continue
      const n=Math.max(1,Math.round(len/(braces?4:3.6)))
      const c=braces?0x99b8be:0xc9c0af
      for(let k=0;k<n;k++)waterfront.box(xx+dx*k/n,base+h/2,zz+dz*k/n,.46,h,.94,c,a)
      for(let k=0;k<=h;k+=braces?40:11.8)waterfront.box(xx+dx/2,base+k,zz+dz/2,len+.6,.72,1.2,c,a)
      waterfront.box(xx+dx/2,base+h-.66,zz+dz/2,len+.8,1.5,1.58,c,a)
      if(braces && len>13) for(let m=0;m<4;m++){
        const rise=h/4
        waterfront.box(xx+dx/2,base+rise*(m+.5),zz+dz/2,hypot(len,rise),1.78,1.68,0xd7d9ce,a,0,(m%2?1:-1)*atan2(rise,len))
      }
    }
  }
  // Approximate pitched metal roofs and pier pilings at the ferry landings.
  for(const [px,pz,w,d,a,h] of [[3334,-2678,42,49,.624,15],[3364,-2866,42,29,.512,16]]){
    const pier=new Kit(landmarks,px,height(px,pz),pz,a)
    for(const side of [-1,1]){
      pier.box(0,h+1.6,side*d*.25,w+1,1,d*.54,0x8a9391,0,side*.24)
      for(let i=-5;i<=5;i++)pier.col(i*w/10,-1,side*(d/2+1),.55,5,0x51453b)
      pier.box(0,0,side*(d/2+1),w+2,1.4,3.6,0xb7ab94)
    }
    pier.finish()
  }
  waterfront.finish()
  terminal(landmarks, height, darkness, fronts)
  const trimKit=new Kit(landmarks)
  for (const [cx,cz,w,d,h] of [[3139.3,-2559.6,37,34,172],[3171.5,-2592,35,37,111]]){
    const detail=new Kit(trimKit.g,cx,height(cx,cz),cz,-Math.PI/4)
    const color=0xcfcfc9
    for(let side of [-1,1]){
      for(let i=0;i<=6;i++){
        detail.box(w*(i/6-.5),h/2+14,side*d*.5,.83,h-28,1.48,color)
        detail.box(side*w*.5,h/2+14,d*(i/6-.5),1.48,h-28,.83,color)
      }
      for(let y=29;y<=h;y+=4.1){
        detail.box(0,y,side*d*.5,w,.38,1.2,0xa9aca9)
        detail.box(side*w*.5,y,0,1.2,.38,d,0xa9aca9)
      }
    }
    detail.box(0,h,0,w+1.44,2.5,d+1.44,color)
    detail.box(0,h+2,0,w*.68,3,d*.49,0x7b7d7b)
    detail.finish()
  }
  const districtLandmarks = new T.Group()
  landmarks.add(districtLandmarks)
  icons2(districtLandmarks, height, geo)
  shoreline(districtLandmarks, height)
  wash(districtLandmarks, darkness, false)
  x = 3751
  z = 232
  y = height(x, z)
  column(landmarks, x, z, y + 34, 80, 77, 6, 0xf3f3ed)
  column(landmarks, x, z, y + 40, 59, 64, 4, 0xb1b6bb)
  x = 2580
  z = -1776
  y = height(x, z)
  column(landmarks, x, z, y + 19, 19, 19, 14, slate)
  for (let j = 0; j < 6; j++)
    column(landmarks, x, z, y + 20 + j * 2, 19.4, 19.4, 0.92, white)
  const [cx, cz] = geo(-122.41926, 37.77927)
  y = height(cx, cz)
  column(landmarks, cx, cz, y + 23, 19, 22, 28, white)
  const dome = new T.Mesh(new T.SphereGeometry(19, 32, 20), mat(0x6c8780))
  dome.position.set(cx, y + 51, cz)
  dome.scale.y = 1.42
  landmarks.add(dome)
  column(landmarks, cx, cz, y + 75, 4, 5, 10, white)
  column(landmarks, cx, cz, y + 85, 0, 5, 9, 0xcfa14e)
  landmarks.traverse((o) => {
    o.castShadow = o.receiveShadow = true
  })
}
const foliage = new T.MeshLambertMaterial({ color: 0x9b9e7c })
foliage.onBeforeCompile = (s) => {
  s.vertexShader =
    'varying vec3 leafPoint;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      `
  vec3 transformed=position*(.97+.108*sin(position.y*21.+position.x*12.)+cos(position.z*27.)*.08);leafPoint=transformed;
  transformed.x+=.028*sin(position.y*19.);
 `,
    )
  s.fragmentShader =
    'varying vec3 leafPoint;\n' +
    s.fragmentShader.replace(
      '#include <color_fragment>',
      `
 #include <color_fragment>
 float a=fract(sin(dot(floor(leafPoint*24.),vec3(.48,15.,1.5)))*476.18);
 float fine=fract(sin(dot(floor(leafPoint*72.),vec3(.91,17.,1.5)))*367.43);
 float d=1.-smoothstep(20.,260.,length(vViewPosition));
 if((a*.49+fine*.51)<.28*d)discard;
 diffuseColor.rgb*=(.48+leafPoint.y*.36+a*.35+fine*.35);
 `,
    )
}
let grove = [1e6, 1e6]
function greenery() {
  if (
    hypot(grove[0] - pose[0], grove[1] - pose[1]) < 108 &&
    grove[2] < 600 === pose[2] < 600
  )
    return
  localTrees.start()
  grove = pose.slice()
  for (let o of trees.children) {
    o.dispose()
    if (o.geometry !== tube) o.geometry.dispose()
  }
  trees.clear()
  const leaf = new T.IcosahedronGeometry(1, 0),
    trunks = new T.InstancedMesh(tube, mat(0x685444), treeData.length),
    crowns = new T.InstancedMesh(leaf, foliage, treeData.length * 2)
  let d = new T.Object3D(),
    i = 0
  for (let [x, z] of treeData) {
    if (hypot(x - pose[0], z - pose[1]) > (pose[2] < 600 ? 950 : 1640)) continue
    if (max(abs(x), abs(z)) > 8150) continue
    let mi = 4 * ((1024 + Math.floor(z / 8)) * 2048 + 1024 + Math.floor(x / 8))
    if (mask[mi + 2] > mask[mi] * 1.5 || hypot(x - 3220, z + 2830) < 102)
      continue
    let y = height(x, z),
      s = 2.1 + abs(sin(z * 831.3)) * 1.45
    const leafy =
      pose[2] < 600 &&
      hypot(x - pose[0], z - pose[1]) < 162 &&
      localTrees.room()
    if (leafy) {
      localTrees.add(x, y, z, s * 3.22)
      s *= 0.79
    }
    d.position.set(x, y + s, z)
    d.scale.set(0.16, s, 0.16)
    d.updateMatrix()
    trunks.setMatrixAt(i, d.matrix)
    for (let k = 0; k < 2; k++) {
      d.position.set(x + (k - 0.5) * s * 0.66, y + s * (2 + k * 0.38), z)
      if (leafy) d.scale.setScalar(0.00001)
      else d.scale.set(0.86 * s, 1.12 * s, 0.85 * s)
      d.updateMatrix()
      crowns.setMatrixAt(i * 2 + k, d.matrix)
      crowns.setColorAt(
        i * 2 + k,
        new T.Color().setHSL(
          0.22 + 0.048 * sin(x),
          0.31,
          0.22 + 0.09 * abs(sin(x * 41)),
        ),
      )
    }
    i++
  }
  trunks.count = i
  crowns.count = i * 2
  trees.add(trunks, crowns)
  crowns.castShadow = true
}
function display() {
  darkness.value = modes[condition][8]
  clock.value = simTime
  renderer.getDrawingBufferSize(screen)
  lampMat.color.set(night ? 0xffdf9b : 0xbcc5c7)
  const [x, z, l] = pose,
    stamp = [
      Math.round(x / 100),
      Math.round(z / 100),
      Math.round(l / 180),
      condition,
    ].join()
  lens.update(pose, night, stamp)
  facade.envMapIntensity = 0.018 + 0.396 * (1 - darkness.value)
  flat.envMapIntensity = night ? 0.01 : 0.26 + wet.value * 0.72
  const ws =
    pose.map((n, i) => Math.round(n / (i >= 3 ? 2 : 40))).join() + night
  if (
    ws !== waterStamp &&
    l < 12000 &&
    (!street || pose[0] > 3000 || pose[0] < -6550 || pose[1] < -3700)
  ) {
    mirror.copy(cam)
    mirror.position.y *= -1
    mirror.up.set(0, -1, 0)
    let dir = cam.getWorldDirection(v())
    dir.y *= -1
    mirror.lookAt(dir.add(mirror.position))
    sea.visible = false
    renderer.setRenderTarget(reflection)
    renderer.render(scene, mirror)
    renderer.setRenderTarget(null)
    sea.visible = true
    waterStamp = ws
  }
  composite(
    [pose.join(), street, condition, cells.length, cam.aspect].join(),
    screen,
    quality,
    running,
  )
}
let shops = []
function embellish(x, z) {
  for (const m of furniture.children)
    if (m.material.map) {
      m.material.map.dispose()
      m.material.dispose()
      m.geometry.dispose()
    }
  furniture.clear()
  const walls = []
  for (let [i, j, bs] of cells)
    if (hypot(i * 512 + 256 - x, j * 512 + 256 - z) < 620)
      for (let [h, id, ...p] of bs) {
        for (let t = 0; t < p.length; t += 2) {
          let a = p[t] / 10,
            b = p[t + 1] / 10,
            u = p[(t + 2) % p.length] / 10 - a,
            w = p[(t + 3) % p.length] / 10 - b,
            L = hypot(u, w)
          if (L < 4 || hypot(a - x, b - z) > 200) continue
          walls.push([a, b, u / L, w / L, L])
        }
      }
  for (let [a, b, name] of shops) {
    if (hypot(a - x, b - z) > 155 || hypot(a - 3220, b + 2830) < 115) continue
    let best = 17,
      hit
    for (let [u, w, dx, dz, L] of walls) {
      let t = clamp(dx * (a - u) + dz * (b - w), 2, L - 2),
        j = u + dx * t,
        k = w + dz * t,
        d = hypot(j - a, k - b)
      if (d < best) {
        best = d
        hit = [j, k, atan2(-dz, dx), min(L - 0.3, 6)]
      }
    }
    if (!hit) continue
    let [j, k, r, len] = hit,
      y = height(j, k) + 3.48
    let canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 80
    let c = canvas.getContext('2d')
    c.fillStyle = ['#173f3b', '#332f29', '#2b3b54', '#884531'][name.length % 4]
    c.fillRect(0, 0, 512, 80)
    c.fillStyle = '#fff7df'
    c.font = 'bold 38px sans-serif'
    c.textAlign = 'center'
    c.fillText(name.toUpperCase(), 256, 54, 485)
    let map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    let m = new T.Mesh(
      new T.BoxGeometry(len, 0.75, 0.48),
      new T.MeshLambertMaterial({ map, emissiveMap: map, emissive: 0x777777 }),
    )
    m.rotation.y = r
    m.position.set(j, y, k)
    furniture.add(m)
    const cover = box(
      furniture,
      j,
      y - 0.45,
      k,
      len,
      0.16,
      2.5,
      [0x2f594c, 0x3b3532, 0x324862, 0x9b4228][name.length % 4],
      r,
    )
    cover.castShadow = true
  }
}
// Simulation. OSM ways and relation geometry are measured in local metres.
let graph = [],
  links = new Map(),
  junction = {},
  rules = new Map(),
  lines = [],
  running = true,
  vehicles = [],
  walkers = [],
  trains = [],
  simTime = 0,
  selectedLine = -1,
  trafficOrigin = [1e6, 1e6]
const moving = new T.Group(),
  routeArt = new T.Group(),
  crossings = new T.Group()
scene.add(moving, routeArt, crossings)
const fleet = new T.InstancedMesh(cube, new T.MeshLambertMaterial(), 5000),
  lamps = new T.InstancedMesh(cube, new T.MeshBasicMaterial(), 1800)
const tires = new T.InstancedMesh(
    new T.CylinderGeometry(0.5, 0.5, 1, 12).rotateZ(Math.PI / 2),
    new T.MeshLambertMaterial(),
    1300,
  ),
  spheres = new T.InstancedMesh(
    new T.SphereGeometry(0.5, 8, 6),
    new T.MeshLambertMaterial(),
    1500,
  )
for (let batch of [tires, spheres]) {
  batch.frustumCulled = false
  batch.castShadow = true
}
moving.add(fleet, lamps, tires, spheres)
fleet.frustumCulled = lamps.frustumCulled = false
fleet.castShadow = true
const dummy = new T.Object3D(),
  tempColor = new T.Color()
function instance(x, y, z, w, h, d, c, yaw = 0, pitch = 0, lamp = false) {
  let f = lamp === 2 ? tires : lamp === 3 ? spheres : lamp ? lamps : fleet
  if (f.count >= f.instanceMatrix.count) return
  dummy.position.set(x, y, z)
  dummy.scale.set(w, h, d)
  dummy.rotation.set(pitch, yaw, 0, 'YXZ')
  dummy.updateMatrix()
  f.setMatrixAt(f.count, dummy.matrix)
  f.setColorAt(f.count++, tempColor.set(c))
}
function trace(path) {
  const lengths = [0]
  for (let i = 1; i < path.length; i++)
    lengths.push(
      lengths[i - 1] +
        hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]),
    )
  function at(s, offset = 0) {
    let a = 0,
      b = path.length - 1
    while (b - a > 1) {
      let k = (a + b) >> 1
      if (lengths[k] < s) a = k
      else b = k
    }
    let [x, z, tunnel] = path[a],
      [u, w] = path[b],
      l = lengths[b] - lengths[a] || 0.001,
      dx = (u - x) / l,
      dz = (w - z) / l,
      r = clamp(s - lengths[a], 0, l)
    return [
      x + dx * r - dz * offset,
      z + dz * r + dx * offset,
      atan2(dx, dz),
      tunnel,
    ]
  }
  return { at, path, L: lengths.at(-1) }
}
function graphSetup([edges, signals, turns], routes) {
  junction = signals
  for (let [node, from, to, k] of turns) {
    let code = node + '_' + from
    if (!rules.has(code)) rules.set(code, [])
    rules.get(code).push([to, k.startsWith('only_')])
  }
  for (let [idx, a, b, n, m, one, speed] of edges) {
    let [width, pts, id, name] = roads[idx],
      p = pts.slice(a, b + 1)
    function edge(start, end, path) {
      const e = Object.assign(trace(path), {
        id,
        name,
        start,
        end,
        width,
        speed,
      })
      if (e.L < 0.5) return
      if (!links.has(start)) links.set(start, [])
      links.get(start).push(e)
      graph.push(e)
    }
    if (one != '-1') edge(n, m, p)
    if (!['yes', '1', 'true'].includes(one)) edge(m, n, p.slice().reverse())
  }
  lines = routes.map(([name, path, stops, id], i) => {
    if (isBoat(i)) stops[0][0] = 'San Francisco Ferry Building'
    const line = {
      name,
      stops,
      id,
      ...trace(path),
      speed: i < 4 ? 4.15 : i < 10 ? 11 : i < 12 ? 19 : 9,
    }
    for (let j = 0; j < (isBoat(i) ? 1 : Math.ceil(line.L / 1100)); j++)
      trains.push({
        line,
        i,
        s: isBoat(i) ? (i === 12 ? 170 : i===14 ? 75 : 1090) : j * 1100 + 35,
        wait: 0,
      })
    return line
  })
  trains.push({
    line: {
      ...trace([
        [8373, -8075],
        [6041, -6011],
        [5003, -4147],
        [4933, -1940],
        [5487, 2110],
        [7200, 4460],
      ]),
      stops: [],
      speed: 6,
    },
    i: -1,
    s: 5380,
    wait: 0,
  })
}
function successors(e) {
  if (!e.choices) {
    let limits = rules.get(e.end + '_' + e.id) || []
    e.choices = (links.get(e.end) || []).filter(
      (n) =>
        n.end !== e.start &&
        limits.every(([to, only]) => (only ? to === n.id : to !== n.id)),
    )
  }
  return e.choices
}
let seed = 45
function rand() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
function pick(e) {
  let a = successors(e)
  return a[Math.floor(rand() * a.length)]
}
function axis(a) {
  return abs(sin(a)) > abs(cos(a)) ? 1 : 0
}
function phase(id) {
  return (simTime + (id % 37)) % 42
}
function green(id, a) {
  let p = phase(id)
  return axis(a) ? p >= 17 && p < 32 : p < 15
}
function spawn() {
  let [x, z] = pose
  if (hypot(trafficOrigin[0] - x, trafficOrigin[1] - z) < 240) return
  trafficOrigin = [x, z]
  vehicles = []
  walkers = []
  dispose(crossings)
  let near = graph
    .filter((e) => {
      let p = e.path[0]
      return e.L > 22 && hypot(x - p[0], z - p[1]) < 750
    })
    .sort(
      (a, b) =>
        hypot(x - a.path[0][0], z - a.path[0][1]) -
        hypot(x - b.path[0][0], z - b.path[0][1]),
    )
  let surf = new Batch(),
    seen = new Set()
  for (let e of near.slice(0, 330)) {
    let [u, w, a] = e.at(e.L),
      ctrl = junction[e.end],
      d = hypot(x - u, z - w)
    if (vehicles.length < 235) {
      for (let i = 0; i < min(e.L / 48, 3); i++)
        if (rand() < 0.62)
          vehicles.push({
            e,
            kind: vehicles.length % 9,
            spin: 0,
            next: pick(e),
            s: min(e.L - 13, (i + 0.23 + rand() * 0.48) * 42),
            v: 2 + rand() * 3,
            paint: [0xe7e5e2, 0x31516c, 0x313638, 0xb54129, 0xf4c755, 0x858c92][
              Math.floor(rand() * 6)
            ],
            bike: rand() < 0.104,
            hold: 0,
          })
    }
    if (d < 385 && e.width < 18 && walkers.length < 180) {
      for (let i = 0; i < 2; i++)
        walkers.push({ e, s: e.L * rand(), side: rand() > 0.5 ? -1 : 1 })
      if (ctrl == 'traffic_signals' || ctrl == 'stop') {
        let point = (s, l) => {
          let [X, Z] = e.at(e.L - s, l)
          return [X, height(X, Z) + 0.255, Z]
        }
        for (let i = -e.width / 2; i < e.width / 2; i += 0.94)
          surf.quad(
            point(6.3, i),
            point(8.9, i),
            point(8.9, i + 0.48),
            point(6.3, i + 0.48),
            color(0xe5e1ce),
            0.48,
            2.6,
          )
        if (!seen.has(e.end)) {
          seen.add(e.end)
          walkers.push({ e, ctrl: true })
        }
      }
    }
  }
  crossings.add(surf.mesh(flat))
}
function advance(dt) {
  simTime += dt
  const lanes = new Map()
  for (let c of vehicles) {
    if (!lanes.has(c.e)) lanes.set(c.e, [])
    lanes.get(c.e).push(c)
  }
  for (let [e, queue] of lanes) {
    queue.sort((a, b) => b.s - a.s)
    let prev = null
    for (let c of queue) {
      let [x, z, a] = e.at(c.s),
        limit = c.bike ? 4.4 : e.speed,
        dist = e.L - c.s,
        ctl = junction[e.end],
        stopAt = min(10, e.L * 0.33)
      let shouldStop =
        (ctl == 'traffic_signals' && !green(e.end, e.at(e.L)[2])) ||
        (ctl == 'stop' && c.hold < 1.25) ||
        (ctl == 'give_way' && phase(e.end) < 9)
      if (ctl == 'stop' && dist < stopAt + 1 && c.v < 0.36) c.hold += dt
      if (ctl == 'stop' && phase(e.end) > 33) shouldStop = true
      if (ctl === 'give_way' || ctl === 'stop') {
        // Check conflicting traffic approaching on another mapped arm.
        if (dist < 24)
          for (let [other, traffic] of lanes) {
            if (other === e || other.end !== e.end) continue
            for (let lead of traffic)
              if (
                lead.v > 1 &&
                other.L - lead.s < min(20, lead.v * 1.8) &&
                other.L - lead.s < dist
              )
                shouldStop = true
          }
      }
      let gap = prev ? prev.s - c.s - 6.1 : 1e5
      if (c.next && dist < 20)
        for (let other of lanes.get(c.next) || [])
          gap = min(gap, dist + other.s - 6.1)
      if (shouldStop && dist > stopAt - 0.2) gap = min(gap, dist - stopAt)
      let grade = (height(x + sin(a) * 3, z + cos(a) * 3) - height(x, z)) / 3
      let desired = min(
        limit * (1 - clamp(grade, -0.1, 0.24)),
        Math.sqrt(5.9 * max(0, gap)),
      )
      if (dist < 10) desired = min(desired, 5)
      c.braking = desired < c.v - 0.2 || desired < 0.4
      c.v += clamp(desired - c.v, -4.6 * dt, 2.25 * dt)
      const travel = min(c.v * dt, max(0, gap))
      c.s += travel
      c.spin = ((c.spin || 0) + travel / 0.331) % (2 * Math.PI)
      if (c.s >= e.L) {
        if (c.next) {
          c.s -= e.L
          c.e = c.next
          c.next = pick(c.e)
          c.hold = 0
        } else {
          c.s = 0
          c.v = 0
          c.hold = 0
        }
      }
      prev = c
    }
  }
  for (let t of trains) {
    if (t.wait > 0) {
      t.wait -= dt
      continue
    }
    let next = t.s + t.line.speed * dt
    for (let stop of t.line.stops)
      if (t.s < stop[3] && next >= stop[3]) {
        next = stop[3]
        t.wait = isBoat(t.i) ? 18 : 6
        break
      }
    t.s = next >= t.line.L ? 0 : next
  }
}
function human(x, z, a, i, m = 1) {
  let y = floor(x, z) + 0.2
  if (
    hypot(x - cam.position.x, z - cam.position.z) < 77 &&
    cam.position.y - y < 50 &&
    crowd.draw(x, y, z, a, i, simTime, m, night)
  )
    return
  const stride = sin(simTime * 5 + i) * 0.145 * m
  instance(
    x,
    y + 1.13,
    z,
    0.49,
    0.82,
    0.335,
    [0x1c3449, 0xb65f37, 0x667563, 0x473d48, 0xd4b060][i % 5],
    a,
    0,
    3,
  )
  instance(
    x,
    y + 1.62,
    z,
    0.236,
    0.306,
    0.25,
    [0xbc906d, 0x945337, 0xf4cb9e][i % 3],
    a,
    0,
    3,
  )
  instance(x, y + 1.735, z, 0.25, 0.143, 0.265, 0x39271d, a, 0, 3)
  for (let s of [-1, 1])
    instance(
      x + cos(a) * s * 0.235,
      y + 1.08,
      z - sin(a) * s * 0.235,
      0.12,
      0.65,
      0.15,
      0x484440,
      a,
      s * stride * 1.45,
      3,
    )
  for (let sign of [-1, 1])
    instance(
      x + sign * (cos(a) * 0.1 + sin(a) * stride),
      y + 0.4,
      z + sign * (-sin(a) * 0.1 + cos(a) * stride),
      0.15,
      0.81,
      0.16,
      0x28313e,
      a,
      -sign * stride * 2.1,
    )
}
function drawMotion() {
  bayLife.update(simTime)
  autos.start(night)
  crowd.start()
  fleet.count = lamps.count = tires.count = spheres.count = 0
  const [cx, cz, l] = pose
  if(bridges.visible) crossing(simTime,pose,autos,instance,night)
  if (l < 3300) {
    spawn()
    for (let c of vehicles) {
      const e = c.e,
        off = c.bike ? e.width / 2 - 0.55 : min(2, e.width * 0.22)
      let [x, z, a] = e.at(c.s, off),
        d = e.L - c.s,
        turn = 0
      if (c.next) {
        let b = c.next.at(0)[2]
        turn = atan2(sin(b - a), cos(b - a))
        if (d < 5) {
          let u = smooth(1 - d / 5),
            n = c.next.at(0, min(off, c.next.width * 0.22))
          x = mix(x, n[0], u)
          z = mix(z, n[1], u)
          a += turn * u
        }
      }
      if (hypot(x - cx, z - cz) > (street ? 360 : 650)) continue
      let y = floor(x, z) + 0.21,
        p = -atan2(
          height(x + sin(a) * 2, z + cos(a) * 2) -
            height(x - sin(a) * 2, z - cos(a) * 2),
          4,
        )
      const part = (u, h, w, W, H, D, C, em = false) =>
        instance(
          x + u * cos(a) + w * sin(a),
          y + h - w * sin(p),
          z - u * sin(a) + w * cos(a),
          W,
          H,
          D,
          C,
          a,
          p,
          em,
        )
      if (quality.scale < 1 && l > 720) {
        if (!c.bike) {
          part(0, 0.52, 0, 1.82, 0.76, 4.39, c.paint)
          part(0, 1.1, -0.1, 1.65, 0.54, 2.33, 0x2a343f)
          if (night || c.braking)
            for (let k of [-1, 1])
              part(0.64 * k, 0.6, -2.21, 0.4, 0.15, 0.06, 0xe82c24, true)
        }
        continue
      }
      if (c.bike) {
        for (let k of [-1, 1]) {
          part(0.115 * k, 1.09, 0.251, 0.084, 0.552, 0.111, c.paint, 3)
          part(
            0.109 * k,
            0.656 + 0.13 * k * sin(c.spin),
            0.045,
            0.104,
            0.681,
            0.17,
            0x29262c,
            3,
          )
          part(
            0.128 * k,
            0.33 + 0.129 * k * sin(c.spin),
            0.1,
            0.111,
            0.123,
            0.295,
            0x29262c,
          )
        }
        part(0, 0.959, 0.52, 0.58, 0.049, 0.057, 0x212127)
        part(0, 0.65, 0.52, 0.059, 0.63, 0.061, 0x3e4741)
        part(0, 0.6, 0, 0.13, 0.22, 1.65, 0xda422a)
        part(0, 1.15, 0, 0.43, 0.7, 0.34, c.paint)
        part(0, 1.63, 0.06, 0.28, 0.3, 0.28, 0xf3ca64, 3)
        for (let s of [-1, 1])
          part(0, 0.32, 0.64 * s, 0.078, 0.6, 0.6, 0x23242a, 2)
      } else {
        autos.draw(
          c,
          x,
          y - 0.117,
          z,
          a,
          p,
          turn,
          d,
          part,
          hypot(x - cx, z - cz) < 78 && l < 160,
        )
        for (let s of [-1, 1]) {
          part(
            0.65 * s,
            0.579,
            -2.254,
            0.4,
            0.17,
            0.07,
            c.braking ? 0xff2424 : 0x901a1e,
            true,
          )
          if (night) part(0.65 * s, 0.7, 2.2, 0.43, 0.18, 0.07, 0xfff7ce, true)
        }
        if (d < 24 && abs(turn) > 0.38 && simTime % 1 < 0.55)
          part(
            -Math.sign(turn) * 0.87,
            0.69,
            -2.23,
            0.18,
            0.19,
            0.1,
            0xff9a07,
            true,
          )
      }
    }
    for (let [i, q] of walkers.entries()) {
      if (quality.scale < 1 && l > 720) break
      if (street && hypot(q.e.path[0][0] - cx, q.e.path[0][1] - cz) > 230)
        continue
      let e = q.e,
        s = q.s,
        side = q.side,
        r = e.width / 2 + 1.35
      if (q.ctrl) {
        let t = phase(e.end),
          [x, z, a] = e.at(e.L - 8, r)
        if (junction[e.end] == 'traffic_signals') {
          let y = height(x, z)
          instance(x, y + 2.2, z, 0.13, 4.4, 0.13, 0x525151)
          instance(x, y + 4.3, z, 0.54, 1.24, 0.53, 0x34353a, a)
          let g = green(e.end, a)
          instance(
            x - 0.27 * sin(a),
            y + (g ? 3.95 : 4.6),
            z - 0.27 * cos(a),
            0.32,
            0.3,
            0.14,
            g ? 0x27ff9c : 0xff3030,
            a,
            0,
            true,
          )
        }
        if (t > 25 && t < 33) human(x, z, a + Math.PI / 2, i, 0)
        if (t >= 33)
          human(
            ...e.at(e.L - 7.6, r * (1 - (2 * (t - 33)) / 9)).slice(0, 2),
            a + Math.PI / 2,
            i,
          )
      } else {
        let pace = 1.09 + 0.33 * (1 + sin(i * 51)) + (i % 11 === 0 ? 0.76 : 0),
          t = (simTime * pace + s) % (e.L * 2),
          [u, w, b] = e.at(t > e.L ? 2 * e.L - t : t, r * side)
        human(u, w, b + (t > e.L ? Math.PI : 0), i, pace / 1.34)
      }
    }
  }
  crossings.visible = l < 3300
  for (let { line, s, i, wait } of trains) {
    let [x, z, a, tunnel] = line.at(s),
      boat = isBoat(i),
      ship = i === -1,
      cable = i >= 1 && i <= 3
    if (tunnel && selectedLine !== i) continue
    if (!boat && hypot(x - cx, z - cz) > max(1350, l * 2)) continue
    if (onboard?.seat && onboard.train.line === line && onboard.train.s === s)
      continue
    let y = boat ? 0 : height(x, z) + 0.27
    let slope = boat
      ? 0
      : -atan2(
          height(x + 3 * sin(a), z + 3 * cos(a)) -
            height(x - 3 * sin(a), z - 3 * cos(a)),
          6,
        )
    const part = (u, h, w, W, H, D, C, em = false) =>
      instance(
        x + u * cos(a) + w * sin(a),
        y + h - w * sin(slope),
        z - u * sin(a) + w * cos(a),
        W,
        H,
        D,
        C,
        a,
        slope,
        em,
      )
    if (boat) {
      let L = ship ? 147 : 35,
        B = ship ? 26 : 9
      if(ship) part(0,1.3,0,B,3,L,0x394857)
      else {
        for (const side of [-1,1]){
          part(side*3.25,.84,-1,1.85,2.65,L-3,0x234859)
          part(side*3.25,1.34,15,1.46,2,4.2,0xf1f0e7)
          part(side*4.17,2.0,-.5,.24,.48,L-3,0x306983)
          part(side*3.35,7,-8,.8,2,3.5,0x2b414c)
        }
        part(0,2.32,-1,B,.94,L-4,0xe9e8dd)
        part(0,7.9,1,B*.72,1.2,3.4,0x193544)
        part(0,8.7,1,B*.88,.34,4.1,0xf3f4ea)
      }
      part(0, 4, -3, B * 0.92, 3, L * 0.7, 0x27536a)
      part(0, 6, -4, B * 0.94, 1, L * 0.76, 0xf2f2ec)
      part(0, 8, -L * 0.17, B * 0.63, 3, L * 0.36, 0xe5e4de)
      if (ship)
        for (let k = 0; k < 6; k++)
          part(
            0,
            9,
            7 + k * 10,
            22,
            9,
            9,
            [0xad4930, 0x346580, 0xad852f][k % 3],
          )
      for (let k of [-1, 1]) {
        part(
          k * B * 0.49,
          7,
          0,
          0.75,
          0.7,
          0.75,
          k > 0 ? 0xf92824 : 0x12ff83,
          true,
        )
        if (!ship)
          for (let j = -9; j < 9; j += 1.75)
            part(k * 4.2, 4, j, 0.12, 2.5, 0.16, 0xdddbcd)
      }
      bayLife.wake(i, x, z, a, L, B, wait > 0)
      part(0, 9.4, 0, 0.2, 4.2, 0.2, 0xd9d7cf)
      part(0, 10.89, 0, 2.8, 0.23, 0.34, 0xfaf8e6)
    } else {
      let D = cable ? 8 : i === 0 ? 14 : i >= 15 ? 12 : i >= 10 ? 21 : 18,
        C = cable
          ? 0x992e22
          : i === 0
            ? 0x428279
            : i === 10
              ? 0x5988c4
              : 0xcd4535
      part(0, 0.75, 0, 2.56, 1.18, D, C)
      part(0, 1.98, 0, 2.49, 1.42, D - 0.35, 0x263e4b)
      part(0, 2.92, 0, 2.68, 0.55, D, 0xf2e3bd)
      for (let k = -D / 2 + 0.4; k < D / 2; k += 1.9)
        part(0, 2, k, 2.57, 1.49, 0.12, 0xd4bea2)
      if (i >= 15) {
        for (let k of [-1, 1]) {
          for (let w of [-3.7, 3.7])
            part(k * 1.21, 0.52, w, 0.26, 0.98, 0.98, 0x191b1d, 2)
          part(k * 0.55, 4.48, -1.89, 0.065, 3.35, 0.07, 0x343737)
          part(k * 0.92, 1.01, 6, 0.31, 0.15, 0.08, 0xeee8dd, true)
        }
        part(0, 3.3, 1, 1.7, 0.38, 5, 0x989d9e)
      }
      if (cable) part(0, 3.35, 0, 1.7, 0.43, D - 1, 0x8c542a)
    }
  }
  autos.end()
  for (let m of [fleet, lamps, tires, spheres]) {
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }
}
function transit() {
  $('#detail').hidden = true
  let p = panel('Transit · simulated')
  btn(p, running ? 'Pause simulation' : 'Resume simulation', () => {
    running = !running
    p.hidden = true
    transit()
  })
  btn(p, 'Clear route', () => {
    selectedLine = -1
    markerStamp = ''
    dispose(routeArt)
    dirty = true
    p.hidden = true
  })
  lines.forEach((line, i) =>
    btn(p, line.name, () => showLine(i), line.stops.length + ' mapped stops'),
  )
}
function showLine(i) {
  endTour()
  let line = lines[i]
  markerStamp = ''
  selectedLine = i
  dispose(routeArt)
  let r = line.path.map(([x, z]) => v(x, height(x, z) + 5, z)),
    o = new T.Line(
      new T.BufferGeometry().setFromPoints(r),
      new T.LineBasicMaterial({
        color: 0xff4e19,
        fog: false,
        depthTest: false,
        transparent: true,
      }),
    )
  o.renderOrder = 40
  routeArt.add(o)
  let pts = new T.Points(
    new T.BufferGeometry().setFromPoints(
      line.stops.map(([n, x, z]) => v(x, height(x, z) + 6, z)),
    ),
    new T.PointsMaterial({
      color: 0xff5522,
      fog: false,
      depthTest: false,
      transparent: true,
      size: 7,
      sizeAttenuation: false,
    }),
  )
  pts.renderOrder = 41
  routeArt.add(pts)
  let p = $('#panel')
  p.replaceChildren()
  btn(p, 'All simulated routes', () => {
    p.hidden = true
    transit()
  })
  let b = document.createElement('b')
  b.textContent = line.name
  p.append(b)
  btn(p, 'Follow vehicle', () => board(i, false), 'Simulated service')
  btn(
    p,
    'Ride along',
    () => board(i, true),
    'Forward view · underground sections shown above ground',
  )
  let chooseStop = (x, z, d = 320) => {
    go([x, z, d, 20, 48])
    p.hidden = false
  }
  for (let [label, x, z] of line.stops) btn(p, label, () => chooseStop(x, z))
  let [a, bz] = line.at(line.L * 0.5)
  chooseStop(a, bz, max(1700, line.L * 0.93))
  p.scrollTop = 0
}
let offices = [],
  venues = [],
  tech = false,
  regionalMode = false,
  active = null,
  byBuilding = new Map(),
  tour = null,
  stage = 0,
  pins = [],
  markerStamp = ''
const featured = [
  'Salesforce',
  'OpenAI',
  'Airbnb',
  'Anthropic',
  'Uber',
  'Y Combinator',
  'Figma',
  'Perplexity',
  'Google',
  'GitHub',
  'Reddit',
  'Databricks',
  'LinkedIn',
  'Anysphere',
  'Vercel',
  'Notion',
  'Cloudflare',
  'Pinterest',
  'Benchling',
  'DocuSign',
]
async function discovery() {
  let [records, locations] = await Promise.all([
    fetch('offices.json').then((r) => r.json()),
    data('places'),
  ])
  offices = records.map((r) => {
    let area = r.neighborhood
      .replace('South of Market', 'South of Market SoMa')
      .replace('Financial District', 'Financial District FiDi')
    let a = [
      r.name,
      r.longitude,
      r.latitude,
      r.city === 'San Francisco' ? max(240, r.height * 2.6) : 4000,
      -36,
      42,
    ]
    a.o = r
    a.tags = [
      r.city,
      area,
      r.office_type,
      r.category,
      r.address,
      ...r.aliases,
    ].join(' ')
    a.note = r.office_type + ' · ' + r.address + ', ' + r.city
    a.pos = geo(a[1], a[2])
    if (r.building_id) {
      let g = byBuilding.get(r.building_id) || []
      g.push(a)
      byBuilding.set(r.building_id, g)
    }
    return a
  })
  venues = locations.map(([n, x, z, t, url]) =>
    Object.assign([n, x, z, 245, 20, 48], {
      pos: geo(x, z),
      note: t,
      tags: t,
      url,
    }),
  )
  places.push(
    ['Dolores Park', -122.4269, 37.7596, 680],
    ['Alamo Square', -122.4346, 37.7764],
    ['Crissy Field', -122.464, 37.804],
    ['Coit Tower', -122.4058, 37.8024, 345],
    ['Transamerica Pyramid', -122.4028, 37.7952, 690],
    ['City Hall', -122.41926, 37.77927, 520],
    ['Palace of Fine Arts', -122.4484, 37.8028, 520],
    ['Lands End', -122.507, 37.787],
    ['Baker Beach', -122.484, 37.794],
    ['Oracle Park', -122.3893, 37.7786],
    ['Chase Center', -122.3875, 37.7679, 380, 78, 21],
    ['Ghirardelli Square', -122.4231, 37.8057, 260, 171, 21],
    ['Pier 39', -122.4105, 37.80999, 420, -15, 31],
    ['Painted Ladies', -122.43284, 37.7762, 129, 75, 20],
    ['Lombard Street', -122.41865, 37.8021, 382, -80, 39],
    ['Dragon Gate', -122.4056, 37.79067, 127, 11, 26],
    ['Sutro Tower', -122.4528, 37.7552, 811, -57, 21],
    ['Conservatory of Flowers', -122.46018, 37.77258, 162, 1, 19],
    ['Exploratorium', -122.3973, 37.8015],
    ['SFMOMA', -122.401, 37.7857, 425],
  )
  extra = [...offices, ...venues]
  for (let a of [...offices].sort((a, b) => rank(a) - rank(b))) {
    const b = btn($('#markers'), a[0], () => openPlace(a))
    b.className = 'pin'
    b.hidden = true
    pins.push([a, b])
  }
  $('#tech').setAttribute('aria-pressed', tech)
  $('#tech').onclick = () => {
    tech = !tech
    $('#tech').setAttribute('aria-pressed', tech)
    dirty = true
    markerStamp = ''
    closePopups()
    if (tech) officePanel()
    else {
      sector = ''
      recordType = ''
    }
  }
  $('#transit').onclick = transit
  $('#explore').onclick = explore
  $('#share').onclick = share
}
function rank(a) {
  let j = featured.indexOf(a[0])
  return j < 0 ? 100 : j
}
function placePins() {
  const [x, z, l] = pose
  const stamp =
    pose.map((n, i) => Math.round(n * 10)).join() +
    tech +
    street +
    active?.o?.record +
    CW +
    CH +
    regionalMode
  if (markerStamp === stamp) return
  markerStamp = stamp
  const limit = CW < 740 ? 3 : 6,
    seen = []
  for (let [a, b] of pins) b.hidden = true
  if (!tech || street || selectedLine !== -1) return
  const expanded = l > 14500 || regionalMode
  for (let [a, b] of active?.o
    ? [pins.find((k) => k[0] === active), ...pins]
    : pins) {
    const r = a.o,
      [u, w] = a.pos,
      focus = active === a
    if (
      !focus &&
      (!matchesOffice(a) ||
        (active?.o && l < 1200) ||
        (!expanded && r.city != 'San Francisco') ||
        (r.ended && recordType !== 'Former location') ||
        (l > 14500 && r.city == 'San Francisco' && rank(a) > 0) ||
        hypot(u - x, w - z) > l * 1.55)
    )
      continue
    let pt = v(u, height(u, w) + r.height + 4, w).project(cam)
    if (pt.z > 1 || pt.z < -1) continue
    let X = ((pt.x + 1) * CW) / 2,
      Y = ((1 - pt.y) * CH) / 2 - 13,
      width = 32 + a[0].length * 6.5
    if (
      Y < 38 ||
      Y > CH - 94 ||
      X < width / 2 ||
      X > CW - width / 2 ||
      (Y < (CW < 740 ? 198 : 190) && X < (CW < 740 ? CW : 376 + width / 2)) ||
      (Y < 113 && X > CW - 300) ||
      seen.some(
        ([i, j, k]) => abs(X - i) < (width + k) / 2 + 18 && abs(Y - j) < 54,
      )
    )
      continue
    seen.push([X, Y, width])
    b.style.left = X + 'px'
    b.style.top = Y + 'px'
    b.className = 'pin' + (focus ? ' focus' : r.ended ? ' former' : '')
    b.hidden = false
    if (seen.length >= limit) break
  }
}
let sector = '',
  recordType = '',
  flight = null
function chooseFilter(p, label, key, value, fn) {
  const s = document.createElement('select')
  s.setAttribute('aria-label', label)
  s.add(new Option(label, ''))
  for (let k of [...new Set(offices.map((a) => a.o[key]))].sort())
    s.add(new Option(k, k))
  s.value = value
  s.onchange = () => {
    fn(s.value)
    markerStamp = ''
    dirty = true
  }
  p.append(s)
}
function matchesOffice(a) {
  return (
    (!sector || a.o.category === sector) &&
    (!recordType || a.o.office_type === recordType)
  )
}
function directoryList(p, rows, from) {
  p.replaceChildren()
  const d = (a) => hypot(a.pos[0] - from[0], a.pos[1] - from[1])
  textNode(p, 'small', rows.length + ' records')
  for (let a of rows) {
    const m = d(a)
    btn(
      p,
      a[0],
      () => openPlace(a),
      a.o.office_type +
        ' · ' +
        (m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(1) + ' km') +
        ' · ' +
        a.o.address,
    )
  }
}
function nearbyOffices(from = pose) {
  $('#detail').hidden = true
  $('#panel').hidden = true
  const p = panel('Nearby tech & investors')
  const d = (a) => hypot(a.pos[0] - from[0], a.pos[1] - from[1])
  const rows = offices
    .filter((a) => !a.o.ended && a !== active && d(a) < 5000)
    .sort((a, b) => d(a) - d(b))
  let r = textNode(p, 'div', '')
  function refresh(k) {
    directoryList(
      r,
      rows.filter((a) => !k || a.o.category === k).slice(0, 35),
      from,
    )
  }
  chooseFilter(p, 'All industries', 'category', '', refresh)
  p.append(r)
  refresh('')
}
function officePanel() {
  $('#detail').hidden = true
  const p = panel('Tech offices')
  tech = true
  $('#tech').setAttribute('aria-pressed', true)
  dirty = true
  markerStamp = ''
  textNode(
    p,
    'p',
    'Includes registrations. Check each listing for address evidence.',
  )
  const r = document.createElement('div')
  function refresh() {
    directoryList(
      r,
      offices
        .filter(matchesOffice)
        .sort((a, b) => rank(a) - rank(b) || a[0].localeCompare(b[0])),
      pose,
    )
  }
  chooseFilter(p, 'All industries', 'category', sector, (v) => {
    sector = v
    refresh()
  })
  chooseFilter(p, 'All office types', 'office_type', recordType, (v) => {
    recordType = v
    refresh()
  })
  btn(p, 'Nearby tech & investors', () => nearbyOffices())
  btn(p, 'Bay Area overview', () => {
    jump(places[17])
    regionalMode = true
  })
  p.append(r)
  refresh()
  p.scrollTop = 0
}
function flightTo(a) {
  let start = pose.slice()
  openPlace(a)
  if (
    !renderer ||
    matchMedia('(prefers-reduced-motion: reduce)').matches ||
    start[2] < 5
  )
    return
  let dest = pose.slice()
  dest[3] = start[3] + ((((dest[3] - start[3]) % 360) + 540) % 360) - 180
  const distance = hypot(dest[0] - start[0], dest[1] - start[1])
  flight = {
    start,
    dest,
    lift: min(13000, distance * 0.44),
    t: performance.now(),
  }
  pose.splice(0, 5, ...start)
  goal.splice(0, 5, ...start)
}
function cinematic(on) {
  closePopups()
  document.body.classList.toggle('cinema', on)
  if (!on) orbiting = false
  dirty = true
}
function textNode(p, t, s) {
  let v = document.createElement(t)
  v.textContent = s
  p.append(v)
  return v
}
function source(p, url, s) {
  let a = textNode(p, 'a', s)
  a.href = url
  a.target = '_blank'
  a.rel = 'noopener'
}
function card(name) {
  let p = $('#detail')
  p.replaceChildren()
  p.hidden = false
  btn(p, '×', () => {
    p.hidden = true
    active = null
    dirty = true
  }).className = 'close'
  textNode(p, 'b', name)
  p.scrollTop = 0
  return p
}
function openPlace(a, move = true) {
  if (move) {
    selectedLine = -1
    markerStamp = ''
    dispose(routeArt)
    jump(a)
  }
  active = a
  $('#query').value = ''
  closePopups()
  dirty = true
  markerStamp = ''
  if (a.o) {
    tech = true
    $('#tech').setAttribute('aria-pressed', 'true')
    const r = a.o
    regionalMode = r.city != 'San Francisco'
    let p = card(r.name)
    textNode(p, 'small', r.office_type + ' · ' + r.category)
    textNode(p, 'p', r.address + ', ' + r.city)
    textNode(p, 'small', r.neighborhood + ' · ' + r.match)
    if (r.ended) textNode(p, 'p', 'Location ended ' + r.ended)
    if (r.evidence) textNode(p, 'p', r.evidence)
    else if (r.office_type === 'Registered location')
      textNode(
        p,
        'p',
        'City registration verified. Current occupancy unconfirmed.',
      )
    source(
      p,
      r.source_url,
      r.source_url.includes('data.sfgov')
        ? 'City record'
        : r.source_url.includes('sec.gov')
          ? 'SEC filing data'
          : 'Address source',
    )
    if (r.corroboration) source(p, r.corroboration, 'Second source')
    textNode(p, 'small', 'Checked ' + r.verification_date)
    if (!regionalMode) {
      if (r.building_id)
        btn(p, 'Open building', () => tenants(r.building_id, a)).className =
          'action'
      btn(p, 'Street view', () => enter(a))
      btn(p, 'Nearby cafés', () => nearby('café', a.pos))
      btn(p, 'Nearby tech & investors', () => nearbyOffices(a.pos))
    } else btn(p, 'View Bay Area', () => jump(places[17])).className = 'action'
  } else if (a.url) {
    let p = card(a[0])
    textNode(p, 'small', a.note)
    source(p, a.url, 'OpenStreetMap')
    btn(p, 'Street view', () => enter(a)).className = 'action'
    btn(p, 'Discover nearby', () => nearby('', a.pos))
  }
}
function enter(a) {
  if (street) setStreet(false)
  if (a?.pos) {
    goal[0] = a.pos[0]
    goal[1] = a.pos[1]
  }
  toggleStreet(a?.o?.building_id ? 'frontage' : undefined)
  $('#detail').hidden = true
  closePopups()
  endTour()
}
function tenants(id, focus) {
  let list = byBuilding.get(id)
  if (!list) return
  const a = focus || list[0]
  active = a
  let p = card(a.o.address.split(/ #| Ste | Fl | Unit /i)[0])
  textNode(
    p,
    'small',
    list.length +
      ' company record' +
      (list.length === 1 ? '' : 's') +
      ' · linked by street address',
  )
  btn(p, 'Street view', () => enter(a)).className = 'action'
  btn(p, 'Nearby cafés', () => nearby('café', a.pos))
  for (let r of list) btn(p, r[0], () => openPlace(r, false), r.o.office_type)
}
function inspectAt(x, y) {
  closePopups()
  $('#detail').hidden = true
  if (!renderer) {
    for (let [path, id] of selectable.slice().reverse()) {
      if (cvs.getContext('2d').isPointInPath(path, x, y)) {
        tenants(id)
        return
      }
    }
    return
  }
  let ray = new T.Raycaster()
  ray.setFromCamera({ x: (x / CW) * 2 - 1, y: 1 - (y / CH) * 2 }, cam)
  const hit = ray.intersectObjects(
    structures.children.filter((o) => o !== detailSet),
    true,
  )[0]
  if (!hit || !structures.visible) return
  let id = hit.object.userData.id?.[hit.face.a]
  if (
    typeof id !== 'number' &&
    hypot(hit.point.x - 2915, hit.point.z + 2195) < 39
  )
    id = 431972186
  if (byBuilding.has(id)) {
    tenants(id)
    return
  }
  let p = card('Building')
  textNode(p, 'p', 'No matched tech records at this footprint.')
  const pos = [hit.point.x, hit.point.z]
  btn(p, 'Street view', () => enter({ pos }))
  btn(p, 'Nearby cafés', () => nearby('café', pos))
}
function nearby(kind = '', p0 = pose) {
  $('#detail').hidden = true
  $('#panel').hidden = true
  let p = panel(kind === 'café' ? 'Nearby cafés' : 'Nearby places')
  let distance = (a) => hypot(a.pos[0] - p0[0], a.pos[1] - p0[1])
  let rows = venues
    .filter((a) => (!kind || a.note === kind) && distance(a) < 3000)
    .sort((a, b) => distance(a) - distance(b))
    .slice(0, 24)
  if (!rows.length) textNode(p, 'p', 'No mapped places within 3 km.')
  for (let a of rows)
    btn(
      p,
      a[0],
      () => openPlace(a),
      a.note + ' · ' + Math.round(distance(a)) + ' m',
    )
  p.scrollTop = 0
}
function explore() {
  endTour()
  $('#detail').hidden = true
  let p = panel('Explore the city')
  btn(p, 'Nearby cafés', () => nearby('café'))
  btn(p, 'Nearby tech & investors', () => nearbyOffices())
  btn(p, 'Nearby restaurants', () => nearby('restaurant'))
  btn(p, 'Bars', () => nearby('bar'))
  btn(p, 'Museums', () => nearby('museum'))
  btn(p, 'Viewpoints', () => nearby('viewpoint'))
  btn(p, 'Tech offices', () => {
    tech = true
    $('#tech').setAttribute('aria-pressed', true)
    p.hidden = true
    officePanel()
    dirty = true
  })
  btn(p, 'Tech tour', () => startTour(true), '7 stops · SoMa to Mission Bay')
  btn(
    p,
    'Scenic tour',
    () => startTour(false),
    '8 stops · Waterfront to the Pacific',
  )
  for (let a of places) btn(p, a[0], () => jump(a))
  p.scrollTop = 0
}
function endTour() {
  tour = null
  $('#tour').hidden = true
}
function startTour(isTech) {
  tour = isTech
    ? [
        'Salesforce',
        'Anthropic',
        'Figma',
        'Airbnb',
        'Y Combinator',
        'Uber',
        'OpenAI',
      ].map((n) => offices.find((a) => a[0] === n))
    : [0, 24, 3, 2, 11, 12, 14, 13].map((i) => places[i])
  stage = 0
  stepTour(0)
}
function stepTour(dir) {
  stage += dir
  if (stage >= tour.length) {
    endTour()
    return
  }
  let a = tour[stage]
  openPlace(a)
  let p = $('#tour')
  p.hidden = false
  p.replaceChildren()
  btn(p, 'Back', () => stepTour(-1)).disabled = !stage
  textNode(p, 'span', stage + 1 + ' / ' + tour.length + '   ' + a[0])
  btn(p, stage === tour.length - 1 ? 'Finish' : 'Next', () => stepTour(1))
  btn(p, '×', endTour)
}
function share() {
  const state = [
    ...pose.map((n) => +n.toFixed(4)),
    +street,
    +night,
    +tech,
    active?.o?.record || '',
    condition,
  ]
  const url = location.href.split('#')[0] + '#' + state.join(',')
  history.replaceState(null, '', url)
  let p = panel('Share this view')
  let i = document.createElement('input')
  i.value = url
  i.readOnly = true
  p.append(i)
  i.select()
  btn(p, 'Copy link', async (e) => {
    try {
      await navigator.clipboard.writeText(url)
      e.target.textContent = 'Copied'
    } catch {
      i.select()
    }
  })
  textNode(
    p,
    'p',
    location.protocol === 'file:'
      ? 'This link restores your view in this local file.'
      : location.protocol === 'https:'
        ? 'Anyone with this link can open this view of San Francisco.'
        : 'Local links require the same build and server address.',
  )
}
function restore() {
  let f = location.hash.slice(1).split(','),
    a = f.slice(0, 5).map(Number)
  if (f.length < 8 || a.some((n) => !isFinite(n))) return
  go(a)
  setStreet(f[5] === '1')
  condition = Object.hasOwn(modes, f[9])
    ? f[9]
    : f[6] === '1'
      ? 'night'
      : 'clear'
  if (condition !== 'night') lastDay = condition
  tech = f[7] === '1'
  light()
  $('#tech').setAttribute('aria-pressed', tech)
  let o = offices.find((t) => t.o.record === f[8])
  if (o && !street) openPlace(o, false)
}
// Merge repeated bridge and tower elements without changing landmark picking.
function compact(group) {
  let items = new Map()
  group.updateMatrixWorld(true)
  group.traverse((m) => {
    if (!m.isMesh || m.isInstancedMesh) return
    const g = m.geometry,
      key =
        g === cube
          ? 'cube'
          : g === tube
            ? 'tube'
            : g.type === 'CylinderGeometry'
              ? g.uuid
              : null
    if (!key || (g !== cube && g !== tube)) return
    if (!items.has(key)) items.set(key, [])
    items.get(key).push(m)
  })
  for (let objects of items.values()) {
    const joined = new T.InstancedMesh(
      objects[0].geometry,
      mat(0xffffff),
      objects.length,
    )
    objects.forEach((m, i) => {
      joined.setMatrixAt(i, m.matrixWorld)
      joined.setColorAt(i, m.material.color)
      m.removeFromParent()
    })
    joined.castShadow = joined.receiveShadow = true
    group.add(joined)
  }
}
const treesNear = new T.Group(),
  curbside = new T.Group()
scene.add(treesNear, curbside)
const fittings = new T.Group()
scene.add(fittings)
const lampMat = new T.MeshBasicMaterial({ color: 0xfff3c9 })
function streetscape(x, z) {
  for (let m of fittings.children) {
    if (m.isInstancedMesh) m.dispose()
    if (m.material.map) {
      m.material.map.dispose()
      m.material.dispose()
      m.geometry.dispose()
    }
  }
  fittings.clear()
  const signs = new Set(),
    poles = []
  for (let e of graph) {
    if (
      e.L < 28 ||
      e.width > 19 ||
      e.name === '' ||
      hypot(e.path[0][0] - x, e.path[0][1] - z) > 225
    )
      continue
    for (let t = 14; t < e.L - 8; t += 35) {
      let [a, b, yaw] = e.at(t, e.width / 2 + 0.48),
        y = height(a, b)
      if (
        hypot(a - x, b - z) > 210 ||
        poles.some(([j, k]) => hypot(j - a, k - b) < 15)
      )
        continue
      poles.push([a, b])
      let dx = cos(yaw),
        dz = -sin(yaw)
      box(fittings, a, y + 3.59, b, 0.125, 7.18, 0.125, 0x424644)
      box(fittings, a, y + 0.6, b, 0.24, 1.2, 0.24, 0x454c4b)
      box(
        fittings,
        a + dx * 0.78,
        y + 7.15,
        b + dz * 0.78,
        1.68,
        0.09,
        0.12,
        0x687574,
        yaw,
      )
      box(
        fittings,
        a + dx * 1.51,
        y + 7.09,
        b + dz * 1.51,
        0.84,
        0.16,
        0.35,
        0x41474c,
        yaw,
      )
      box(
        fittings,
        a + dx * 1.51,
        y + 6.98,
        b + dz * 1.51,
        0.73,
        0.08,
        0.26,
        lampMat,
        yaw,
      ).userData.light = true
      if (t === 14 && hypot(a - x, b - z) < 98 && !signs.has(e.name)) {
        signs.add(e.name)
        let c = document.createElement('canvas')
        c.width = 512
        c.height = 108
        let g = c.getContext('2d')
        g.fillStyle = '#202831'
        g.fillRect(0, 0, 512, 108)
        g.fillStyle = '#fdfcf7'
        g.fillRect(5, 5, 502, 98)
        g.fillStyle = '#22282a'
        g.font = 'bold 52px sans-serif'
        g.textAlign = 'center'
        g.fillText(
          e.name.replace('Street', 'St').replace('Avenue', 'Ave').toUpperCase(),
          256,
          73,
          481,
        )
        let m = new T.CanvasTexture(c)
        m.colorSpace = T.SRGBColorSpace
        let o = new T.Mesh(
          new T.BoxGeometry(2.05, 0.435, 0.06),
          new T.MeshBasicMaterial({ map: m }),
        )
        o.rotation.y = yaw + Math.PI / 2
        o.position.set(a, y + 3.65, b)
        fittings.add(o)
      }
    }
  }
  const groups = [[], []]
  for (let m of [...fittings.children])
    if (m.geometry === cube) {
      groups[+!!m.userData.light].push(m)
      m.removeFromParent()
    }
  for (let [i, group] of groups.entries())
    if (group.length) {
      let o = new T.InstancedMesh(
        cube,
        i ? lampMat : mat(0xffffff),
        group.length,
      )
      group.forEach((m, j) => {
        m.updateMatrix()
        o.setMatrixAt(j, m.matrix)
        if (!i) o.setColorAt(j, m.material.color)
      })
      o.castShadow = !i
      fittings.add(o)
    }
}

// Reduced-detail 3D projection for browsers without WebGL.
let software,
  selectable = []
function setupSoftware(city, bay) {
  const ctx = cvs.getContext('2d'),
    image = document.createElement('canvas'),
    c = image.getContext('2d')
  $('#credits').prepend('Lightweight 3D · ')
  let stamp = ''
  const map = (im) => {
    const a = document.createElement('canvas')
    a.width = a.height = im.width
    let g = a.getContext('2d')
    g.drawImage(im, 0, 0)
    return g.getImageData(0, 0, a.width, a.height).data
  }
  const local = map(city),
    far = map(bay)
  function line(points, col, w, canvas = c) {
    canvas.strokeStyle = col
    canvas.lineWidth = w
    canvas.beginPath()
    let pen = false
    for (let p of points) {
      if (!p) {
        pen = false
        continue
      }
      if (pen) canvas.lineTo(...p)
      else canvas.moveTo(...p)
      pen = true
    }
    canvas.stroke()
  }
  software = () => {
    const [x, z, l, yaw, dip] = pose,
      eye = cam.position,
      pitch = dip * rad,
      cs = cos(pitch),
      sn = sin(pitch),
      a = yaw * rad,
      ca = cos(a),
      sa = sin(a),
      k = (CH * fov) / 2
    const proj = (X, Y, Z) => {
      const u = X - eye.x,
        v = Z - eye.z,
        h = Y - eye.y,
        t = u * sa - v * ca,
        d = t * cs - h * sn
      if (d < 0.2) return null
      return [
        CW / 2 + (k * (u * ca + v * sa)) / d,
        CH / 2 - (k * (h * cs + t * sn)) / d,
      ]
    }
    const project = (u, v, h = 0) => proj(u, height(u, v) + h, v)
    const key =
      pose.join() +
      [CW, CH, night, structures.visible, bridges.visible, street].join()
    if (key !== stamp) {
      stamp = key
      selectable = []
      image.width = CW
      image.height = CH
      const bg = c.createLinearGradient(0, 0, 0, CH)
      bg.addColorStop(0, night ? '#132743' : '#84b8d7')
      bg.addColorStop(0.55, night ? '#354563' : '#e7edf1')
      bg.addColorStop(1, night ? '#353641' : '#a6a69e')
      c.fillStyle = bg
      c.fillRect(0, 0, CW, CH)
      const ground = c.getImageData(0, 0, CW, CH),
        pix = ground.data,
        y0 = height(x, z)
      for (let i = 0; i < CH; i++) {
        const h = (i - CH / 2) / k,
          dy = sn + h * cs
        if (dy <= 0) continue
        let d = (eye.y - y0) / dy
        if (d <= 0 || d > 95000) continue
        const along = d * (cs - h * sn),
          side = d / k
        let X = eye.x + along * sa - CW * 0.5 * side * ca,
          Z = eye.z - along * ca - CW * 0.5 * side * sa
        const fog = clamp(d / (l * 4 + 8700), 0, 0.97),
          m = (1 - fog) * (night ? 0.23 : 1)
        for (let j = 0; j < CW; j++, X += side * ca, Z += side * sa) {
          const inner = abs(X) < 8192 && abs(Z) < 8192,
            buf = inner ? local : far
          const span=inner?city.width:bay.width
          const U=(inner?(8192+X)/16384:(24576+X)/90112)*span,
            V=(inner?(8192+Z)/16384:(24576+Z)/90112)*span
          const p = ((U | 0) + (V | 0) * span) * 4,
            r = buf[p],
            g = buf[p + 1],
            b = buf[p + 2],
            q = (i * CW + j) * 4
          const water =
            U < 0 ||
            U >= span ||
            V < 0 ||
            V >= span ||
            (b > r * 1.5 && b > g * 1.4)
          pix[q] = (water ? 42 : r) * m + fog * (night ? 22 : 194)
          pix[q + 1] = (water ? 112 : g) * m + fog * (night ? 36 : 215)
          pix[q + 2] = (water ? 143 : b) * m + fog * (night ? 57 : 227)
        }
      }
      c.putImageData(ground, 0, 0)
      if (bridges.visible) {
        for (let [p, q, col] of [
          [geo(-122.47404, 37.807), geo(-122.479, 37.829), '#cb452a'],
          [[3465, -1800], [5752, -4494], '#607985'],
          [[6100, -4690], [10150, -6000], '#8396a1'],
        ]) {
          let point = (t, h) => proj(mix(p[0], q[0], t), h, mix(p[1], q[1], t))
          let w = clamp(19000 / l, 2, 12)
          line([point(0, 65), point(1, 65)], col, w)
          for (let t of [0.24, 0.76])
            line([point(t, 0), point(t, 211)], col, w * 0.78)
          line(
            Array.from({ length: 41 }, (_, j) =>
              point(0.24 + (0.52 * j) / 40, 80 + 131 * ((j - 20) / 20) ** 2),
            ),
            col,
            w * 0.3,
          )
        }
      }
      let list = []
      if (structures.visible && l < 15000)
        for (let [i, j, bs] of cells) {
          let dist = hypot(i * 512 + 256 - x, j * 512 + 256 - z)
          if (dist > max(l * 2, street ? 940 : 2700)) continue
          for (let r of bs) {
            const h = r[0],
              u = r[2] / 10,
              v = r[3] / 10
            if (h < (street ? 3 : dist < 950 ? l / 150 : dist < 2100 ? 18 : 54))
              break
            let depth = (u - eye.x) * sa - (v - eye.z) * ca
            if (depth < 1 && l > 20 && dip < 70) continue
            let q = project(u, v, h * 0.45)
            if (
              !q ||
              q[0] < -250 ||
              q[0] > CW + 250 ||
              q[1] < -350 ||
              q[1] > CH + 350
            )
              continue
            list.push([r, depth])
          }
        }
      list.sort((p, q) => q[1] - p[1])
      for (let [r, d] of list) {
        const [h, id] = r,
          base = height(r[2] / 10, r[3] / 10),
          roof = [],
          feet = [],
          path = new Path2D()
        for (let j = 2; j < r.length; j += 2) {
          let u = r[j] / 10,
            v = r[j + 1] / 10
          feet.push(proj(u, base - 0.6, v))
          if (id === 24222973) {
            u = mix(u, 2397, 0.98)
            v = mix(v, -2794, 0.98)
          }
          roof.push(proj(u, base + h, v))
        }
        if (roof.includes(null) || feet.includes(null)) continue
        let shade =
          h > 55
            ? ['#547589', '#7092a3', '#8ba8b2']
            : ['#91857a', '#c3b3a1', '#e1d9cc']
        let edges = []
        for (let j = 0; j < roof.length; j++) {
          let b = (j + 1) % roof.length
          edges.push([j, b, feet[j][1] + feet[b][1]])
        }
        edges.sort((a, b) => a[2] - b[2])
        for (let [j, b] of edges) {
          const A = feet[j],
            B = feet[b],
            C = roof[b],
            D = roof[j],
            w = hypot(B[0] - A[0], B[1] - A[1])
          if (w < 0.3) continue
          let p = new Path2D()
          p.moveTo(...A)
          for (let u of [B, C, D]) p.lineTo(...u)
          p.closePath()
          c.fillStyle = night
            ? ['#202e3c', '#2d3d50', '#344659'][j % 3]
            : shade[abs(B[1] - A[1]) > w * 0.4 ? 0 : (id % 2) + 1]
          c.fill(p)
          if (byBuilding.has(id)) path.addPath(p)
          const floors = min(84, Math.floor(h / 3.5)),
            fh = abs(A[1] - D[1]) / floors
          if (w > 5 && fh > 1.6 && w < 7000) {
            c.strokeStyle = night ? '#ffc57e' : h > 55 ? '#435e6e' : '#586674'
            c.lineWidth = min(25, fh * 0.57)
            c.setLineDash([min(42, fh * 0.6), min(24, fh * 0.37)])
            c.beginPath()
            for (let t = 0; t < floors; t++) {
              if (night && (t + id) % 3 === 0) continue
              let f = (t + 0.52) / floors
              c.moveTo(mix(A[0], D[0], f), mix(A[1], D[1], f))
              c.lineTo(mix(B[0], C[0], f), mix(B[1], C[1], f))
            }
            c.stroke()
            c.setLineDash([])
          }
        }
        let p = new Path2D()
        p.moveTo(...roof[0])
        for (let u of roof.slice(1)) p.lineTo(...u)
        p.closePath()
        c.fillStyle = night ? '#475369' : h > 55 ? '#a9bdc6' : '#d2cec5'
        c.fill(p)
        if (byBuilding.has(id)) {
          path.addPath(p)
          selectable.push([path, id])
        }
      }
    }
    ctx.drawImage(image, 0, 0)
    if (selectedLine >= 0)
      line(
        lines[selectedLine].path.map(([u, v]) => project(u, v, 5)),
        '#f25428',
        3,
        ctx,
      )
    if (moving.visible) {
      if (l < 3300) spawn()
      for (let car of vehicles) {
        if (l >= 3300) break
        let u = car.e.at(car.s, 2),
          b = car.e.at(car.s + 4, 2)
        line(
          [project(u[0], u[1], 1), project(b[0], b[1], 1)],
          car.braking ? '#bd4531' : '#344452',
          clamp(1100 / l, 1.3, 5),
          ctx,
        )
      }
      for (let t of trains) {
        let [u, b, , under] = t.line.at(t.s)
        if (under && selectedLine !== t.i) continue
        let p = project(u, b, 2)
        if (!p) continue
        ctx.fillStyle = t.i >= 12 ? 'white' : '#db5e32'
        ctx.beginPath()
        ctx.arc(...p, t.i >= 12 ? 4 : 2, 0, 7)
        ctx.fill()
      }
    }
  }
}
