import * as T from './three.js'
import { GLTFLoader } from './GLTFLoader.js'
import { clone } from './SkeletonUtils.js'
import { Kit } from './architecture.js'
const { cos, sin, abs, hypot, PI } = Math
// Cesium Man © Cesium, CC BY 4.0. Replaces the logo suit with position-based clothing.
export async function people(parent) {
  const model = await new GLTFLoader().loadAsync('commuter.glb')
  const pool = [],
    wardrobe = []
  const coat = [
    0x435352, 0xa7462e, 0x2d3d57, 0x694955, 0xe8d2aa, 0x383b40, 0x2d3935,
    0xb4986b,
  ]
  const skin = [0xcc9775, 0x955731, 0x6c422a, 0xe4b492, 0xc7926c]
  const dye = new T.Color(),
    fabric = new T.MeshStandardMaterial({
      roughness: 0.83,
      vertexColors: true,
      envMapIntensity: 0.32,
    })
  model.scene.traverse((m) => {
    if (!m.isSkinnedMesh) return
    m.material.map?.dispose()
    m.material.dispose()
    m.material = fabric
    for (let i = 0; i < 16; i++) {
      const g = m.geometry.clone(),
        p = g.attributes.position,
        colors = []
      for (let j = 0; j < p.count; j++) {
        const z = p.getZ(j),
          x = p.getX(j),
          y = abs(p.getY(j))
        const c =
          z < 0.09
            ? i % 3 === 1
              ? 0xece8d9
              : 0x221e1b
            : z < 0.784
              ? [0x263848, 0x242325, 0x635c50][i % 3]
              : z > 1.45 || (z > 1.355 && x < -0.038)
                ? i % 3 === 0
                  ? 0x443322
                  : 0x201d1d
                : z > 1.31 || y > 0.493
                  ? skin[i % 5]
                  : coat[i % 8]
        dye.set(c)
        colors.push(...dye.toArray())
      }
      g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      wardrobe.push(g)
    }
  })
  let count = 0,
    occupied = []
  function start() {
    count = 0
    occupied = []
    for (let o of pool) o.root.visible = false
  }
  function draw(x, y, z, a, i, t, ratio, night) {
    if (occupied.some((p) => hypot(p[0] - x, p[1] - z) < 0.56)) return true
    if (count >= 18) return false
    occupied.push([x, z])
    if (!pool[count]) {
      const root = clone(model.scene),
        mix = new T.AnimationMixer(root)
      let mesh
      root.traverse((o) => {
        if (o.isSkinnedMesh) {
          mesh = o
          o.castShadow = true
          o.receiveShadow = true
          o.frustumCulled = false
        }
      })
      mix.clipAction(model.animations[0]).play()
      const bag = new T.Mesh(
        new T.SphereGeometry(1, 10, 8),
        new T.MeshLambertMaterial({ color: 0x383329 }),
      )
      bag.scale.set(0.145, 0.211, 0.106)
      root.add(bag)
      pool.push({ root, mix, mesh, bag })
      parent.add(root)
    }
    const { root, mix, mesh, bag } = pool[count++]
    root.visible = true
    mesh.geometry = wardrobe[i % 16]
    fabric.envMapIntensity = night ? 0.03 : 0.36
    root.position.set(x, y, z)
    root.rotation.y = a
    root.scale.setScalar(1.075 + 0.115 * (0.5 + 0.5 * cos(i * 9)))
    mix.setTime(ratio ? t * ratio + i * 0.339 : 0.24)
    bag.visible = i % 3 === 1
    bag.position.set(0, 1.065 + 0.016 * sin(t * ratio * 12.57), -0.148)
    return true
  }
  return { start, draw }
}
// Cross-sections in metres from trunk to hood. Wheel spin and steering are independent.
function loft(rows) {
  const pos = [],
    idx = []
  rows.forEach(([z, w, y, h], j) => {
    const r = [
      [-0.85, 0],
      [0.85, 0],
      [1, 0.19],
      [1, 0.68],
      [0.9, 0.94],
      [0.69, 1],
      [-0.69, 1],
      [-0.9, 0.94],
      [-1, 0.68],
      [-1, 0.19],
    ]
    r.forEach(([x, v], k) => {
      pos.push(x * w, y + h * v, z)
      const a = 10 * j + k,
        b = 10 * j + ((k + 1) % 10)
      if (j) idx.push(a - 10, b - 10, a, b - 10, b, a)
    })
  })
  for (let k = 1; k < 9; k++) {
    const m = 10 * (rows.length - 1)
    idx.push(0, k + 1, k, m, m + k, m + k + 1)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
export function cars(parent) {
  const all = [],
    metal = new T.MeshStandardMaterial({ metalness: 0.46, roughness: 0.26 }),
    glass = new T.MeshStandardMaterial({ metalness: 0.6, roughness: 0.14 }),
    rubber = new T.MeshLambertMaterial()
  const tmp = new T.Object3D(),
    color = new T.Color(),
    axle = new T.Matrix4()
  function batch(geo, mat, count) {
    const b = new T.InstancedMesh(geo, mat, count)
    b.castShadow = b.receiveShadow = true
    b.frustumCulled = false
    parent.add(b)
    all.push(b)
    return (x, y, z, w, h, d, c, steer = 0, spin = 0) => {
      if (b.count >= count) return
      tmp.position.set(x, y, z)
      tmp.rotation.set(spin, steer, 0, 'YXZ')
      tmp.scale.set(w, h, d)
      tmp.updateMatrix()
      b.setMatrixAt(b.count, tmp.matrix.premultiply(axle))
      b.setColorAt(b.count++, color.set(c))
    }
  }
  const base = batch(
    loft([
      [-2.26, 0.74, 0.29, 0.55],
      [-2.09, 0.91, 0.18, 0.77],
      [-1.42, 0.94, 0.18, 0.83],
      [0.82, 0.934, 0.18, 0.76],
      [1.9, 0.908, 0.18, 0.67],
      [2.21, 0.82, 0.25, 0.49],
      [2.24, 0.67, 0.29, 0.38],
    ]),
    metal,
    250,
  )
  const windows = [
    [-1.84, -1.1, 0.37, 1.32, 0.58],
    [-2.13, -1.76, 0.53, 1.27, 0.83],
    [-2.14, -2.05, 0.76, 1.58, 1.23],
    [-0.78, -0.58, 0.63, 1.21, 0.77],
  ].map(([b, m, n, f, v]) =>
    batch(
      loft([
        [b, 0.807, 0.85, 0.136],
        [m, 0.828, 0.84, v],
        [n, 0.802, 0.817, v],
        [f, 0.785, 0.768, 0.137],
      ]),
      glass,
      250,
    ),
  )
  const wheel = batch(
      new T.CylinderGeometry(0.331, 0.331, 0.237, 20).rotateZ(PI / 2),
      rubber,
      1000,
    ),
    trim = batch(new T.BoxGeometry(), metal, 5000)
  const hub = batch(
    new T.CylinderGeometry(0.214, 0.214, 0.25, 16).rotateZ(PI / 2),
    metal,
    550,
  )
  function start(night) {
    for (let m of all) m.count = 0
    metal.envMapIntensity = night ? 0.03 : 0.68
    glass.envMapIntensity = night ? 0.08 : 1.05
  }
  function draw(c, x, y, z, a, p, turn, d, part, near) {
    const k = c.kind % 4,
      roof = [1.42, 1.675, 2.063, 1.6][k]
    tmp.position.set(x, y, z)
    tmp.rotation.set(p + (c.braking ? 0.009 : 0), a, 0, 'YXZ')
    tmp.scale.setScalar(1)
    tmp.updateMatrix()
    axle.copy(tmp.matrix)
    base(0, 0, 0, 1, 1, 1, c.paint)
    windows[k](0, 0, 0, 1, 1, 1, 0x25313b)
    trim(
      0,
      roof - 0.026,
      [-0.34, -0.61, -0.645, 0.014][k],
      [1.36, 1.48, 1.5, 1.42][k],
      0.068,
      [1.52, 2.32, 2.86, 1.22][k],
      c.paint,
    )
    for (let s of [-1, 1]) {
      for (let j of [-1, 1]) {
        let steer = j > 0 ? turn * 0.41 * Math.max(0, 1 - d / 10) : 0
        wheel(s * 0.863, 0.335, j * 1.406, 1, 1, 1, 0x17171a, steer)
        if (near) {
          hub(s * 0.865, 0.335, j * 1.406, 1, 1, 1, 0x85868d, steer)
          for (let r = 0; r < 3; r++)
            trim(
              s * 0.996,
              0.335,
              j * 1.406,
              0.025,
              0.38,
              0.037,
              0xc4c6c5,
              steer,
              c.spin + (r * PI) / 3,
            )
        }
      }
      if (!near) continue
      trim(0.803 * s, 1.12, -0.26, 0.065, roof - 0.92, 0.107, 0x171a1f)
      trim(0.959 * s, 1.016, 0.716, 0.234, 0.101, 0.144, c.paint)
      trim(0.938 * s, 0.258, 0, 0.041, 0.096, 2.16, 0x303136)
      for (let j of [-1.22, -0.12])
        trim(0.938 * s, 0.794, j, 0.035, 0.048, 0.23, 0xbcbaba)
      part(0.638 * s, 0.627, 2.193, 0.346, 0.111, 0.079, 0xe8e9e3, true)
    }
    if (near) {
      trim(0, 0.446, 2.235, 1.17, 0.218, 0.045, 0x16191a)
      trim(0, 0.526, -2.263, 0.427, 0.19, 0.024, 0xe4e1d4)
      if (c.kind === 4) {
        trim(0, roof + 0.113, 0, 0.4, 0.21, 0.41, 0xe3e4df)
        trim(0, roof + 0.217, 0, 0.42, 0.093, 0.42, 0x202e37)
      }
    }
  }
  function end() {
    for (let b of all) {
      b.instanceMatrix.needsUpdate = true
      if (b.instanceColor) b.instanceColor.needsUpdate = true
    }
  }
  return { start, draw, end }
}
// Canopy cards with branching stems and clustered leaflets, generated once per context.
export function orchard(parent, clock) {
  let seed = 37
  const r = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d')
  function stem(x, y, a, l, i) {
    let u = x + sin(a) * l,
      v = y - cos(a) * l
    g.lineWidth = i * 1.45 + 0.75
    g.strokeStyle = '#5e5043'
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(u, v)
    g.stroke()
    if (i > 0) {
      for (let j = -1; j <= 1; j++)
        stem(
          u,
          v,
          a + j * 0.49 + r() * 0.51 - 0.255,
          l * (0.63 + r() * 0.13),
          i - 1,
        )
    } else
      for (let j = 0; j < 85; j++) {
        const t = r() * 6.28,
          d = r() ** 0.5 * 29
        g.fillStyle =
          'hsl(' +
          (63 + r() * 34) +
          ' 31% ' +
          (18 + r() * 28 + (350 - v) * 0.047) +
          '%)'
        g.beginPath()
        g.ellipse(
          u + d * sin(t),
          v + d * cos(t),
          1.6 + r() * 2.9,
          1.1 + r() * 1.4,
          t,
          0,
          6.29,
        )
        g.fill()
      }
  }
  for (let j of [-1, 0, 1]) stem(256, 416, j * 0.68, 102, 4)
  let map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  const mat = new T.MeshLambertMaterial({
    map,
    side: T.DoubleSide,
    alphaTest: 0.33,
  })
  mat.onBeforeCompile = (s) => {
    s.uniforms.wind = clock
    s.vertexShader =
      'uniform float wind;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed.x+=sin(wind*1.6+instanceMatrix[3].x+position.y*4.)*.008*(position.y+.5);',
      )
  }
  const leaves = new T.InstancedMesh(new T.PlaneGeometry(), mat, 1500)
  leaves.castShadow = leaves.receiveShadow = true
  leaves.count = 0
  parent.add(leaves)
  let o = new T.Object3D()
  return {
    room() {
      return leaves.count < 1496
    },
    start() {
      leaves.count = 0
      leaves.boundingSphere = null
    },
    add(x, y, z, h) {
      for (let k = 0; k < 4 && leaves.count < 1500; k++) {
        o.position.set(x, y + h * 0.65, z)
        o.scale.set(h * 0.89, h * 0.88, 1)
        o.rotation.set(0.36 * sin(k * 4), k * 0.7854 + x, 0.17 * cos(z))
        o.updateMatrix()
        leaves.setMatrixAt(leaves.count++, o.matrix)
        leaves.instanceMatrix.needsUpdate = true
      }
    },
  }
}
export function fixtures(parent, x, z, graph, height, canopy) {
  const kit = new Kit(parent),
    black = 0x3b403f,
    steel = 0x96948d,
    white = 0xdad5c3
  const used = new Set()
  for (let e of graph) {
    if (
      e.L < 17 ||
      !e.name ||
      e.width > 19 ||
      hypot(e.path[0][0] - x, e.path[0][1] - z) > 250
    )
      continue
    let wire =
      /^(Market Street|3rd Street|Mission Street|Van Ness Avenue|The Embarcadero)$/.test(
        e.name,
      )
    for (let j = 0; j + 1 < e.path.length && wire; j++) {
      let [a, b] = e.path[j],
        [u, v] = e.path[j + 1],
        L = hypot(a - u, b - v),
        A = height(a, b),
        B = height(u, v),
        yaw = Math.atan2(u - a, v - b)
      if (used.has('w' + a + b + u + v) || !L) continue
      used.add('w' + a + b + u + v)
      for (let s of [-1, 1])
        kit.box(
          (a + u) * 0.5 + s * cos(yaw),
          6 + (A + B) * 0.5,
          (b + v) * 0.5 - s * sin(yaw),
          0.045,
          0.046,
          hypot(L, B - A),
          black,
          yaw,
          -Math.atan2(B - A, L),
        )
    }
    for (let j = 10; j < e.L - 6; j += 19) {
      const [a, b, yaw] = e.at(j, e.width / 2 + 0.51),
        id = Math.round(a / 4) + ',' + Math.round(b / 4)
      if (hypot(a - x, b - z) > 160 || used.has(id)) continue
      used.add(id)
      const y = height(a, b) + 0.18,
        kind = Math.abs(Math.floor(a + b)) % 7
      const box = (u, h, v, w, H, d, c) =>
        kit.box(
          a + u * cos(yaw) + v * sin(yaw),
          y + h,
          b - u * sin(yaw) + v * cos(yaw),
          w,
          H,
          d,
          c,
          yaw,
        )
      const col = (h, r, H, c) => kit.col(a, y + h, b, r, H, c)
      if (wire) {
        col(3.37, 0.074, 6.74, black)
        box(-e.width * 0.25, 6.35, 0, e.width * 0.53, 0.051, 0.05, black)
      }
      if (kind === 0) {
        col(0.45, 0.134, 0.79, white)
        col(0.86, 0.16, 0.11, 0x9e3a29)
        col(0.96, 0.064, 0.11, steel)
        box(0, 0.58, 0, 0.424, 0.178, 0.19, white)
      } else if (kind === 1) {
        col(0.48, 0.32, 0.96, black)
        col(0.98, 0.35, 0.05, steel)
        col(1.02, 0.241, 0.06, 0x151512)
      } else if (kind === 2) {
        for (let j of [-0.71, 0.71]) box(0, 0.32, j, 0.46, 0.59, 0.076, black)
        for (let j = -2; j <= 2; j++)
          box(j * 0.1, 0.58, 0, 0.085, 0.066, 1.86, 0x96664b)
        for (let j = 0; j < 3; j++)
          box(0.24, 0.75 + j * 0.105, 0, 0.054, 0.09, 1.86, 0x815938)
      } else if (kind === 3) {
        col(0.56, 0.042, 1.13, steel)
        box(0, 1.189, 0, 0.196, 0.384, 0.23, black)
        box(-0.11, 1.264, 0, 0.038, 0.127, 0.185, steel)
      } else if (!wire || kind === 6) {
        const H = 6 + abs(sin(a)) * 2
        col(H * 0.155, 0.16, H * 0.36, 0x544b40)
        canopy.add(a, y, b, H)
      }
      if (kind === 2 || kind === 4) {
        const [u, v] = e.at(j, -0.51)
        kit.col(u, height(u, v) + 0.086, v, 0.341, 0.021, 0x393837)
        kit.col(u, height(u, v) + 0.1, v, 0.298, 0.011, 0x595654)
      }
    }
  }
  kit.finish()
}
