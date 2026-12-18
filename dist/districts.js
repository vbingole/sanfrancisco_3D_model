import * as T from './three.js'
import { Kit, lettering } from './architecture.js'
const { sin, cos, PI: pi, hypot } = Math
const snow = 0xece5d6,
  slate = 0x454648,
  red = 0x99432e,
  verd = 0x356052
export const painted = [
  261412899, 261412879, 261412894, 261412900, 261412895, 261412896,
]
const ec = [32612520, 32612538, 32612608, 616812910, 28319370]
export function style(id, h, x, z) {
  if ([1047709621, 1047709622, 1410182008, 1410183655].includes(id)) return 2
  if (x > 3000 && z > -720 && z < 1340 && h > 19) return [4, 6, 7][id % 3]
  if (id === 128245373) return 4
  if ([445566153,72963089,260291405,611390934,693629257].includes(id)) return 2
  if ([588355355,32946526,32612484,1279505488].includes(id)) return 4
  if (ec.includes(id)) return 4
  if (id === 288511106) return 5
  if (x > 1460 && x < 2250 && z < -2420 && z > -3030 && h < 40) return 3
  if (h > 68) return [1, 2, 4, 5, 6, 7][id % 6]
  if (h < 15 && x < 1400 && z < 2700) return 8
  if (z > 0 && z < 2430 && x > 0 && x < 1550) return 9
  return h > 20 ? id % 4 : 0
}
export function details(parent, x, z, height, cells, range) {
  const kit = new Kit(parent)
  const b = kit.box.bind(kit)
  for (const [i, j, rows] of cells) {
    if (
      hypot(i * 512 + 256 - x, j * 512 + 256 - z) >
      Math.max(930, range * 0.65) + 370
    )
      continue
    for (let [h, id, ...pts] of rows) {
      if (
        [
          431972186,
          24222973,
          28824850,
          558731934,
          288371295,
          579646390,
          30675038,
          ...painted,
        ].includes(id)
      )
        continue
      let n = pts.length / 2,
        cx = 0,
        cz = 0,
        y = 1,
        area = 0,
        ps = []
      for (let j = 0; j < n; j++) {
        let a = pts[j * 2] / 10,
          d = pts[j * 2 + 1] / 10
        cx += a / n
        cz += d / n
        y = Math.max(y, height(a, d))
        ps.push([a, d])
      }
      let dist = hypot(x - cx, z - cz)
      if (dist > 1450 || (dist > 360 && h < 25)) continue
      for (let j = 0; j < n; j++) {
        let [a, d] = ps[j],
          [e, f] = ps[(j + 1) % n]
        area += a * f - d * e
      }
      let side = area > 0 ? -1 : 1
      let roof = y + h,
        kind = style(id, h, cx, cz)
      if (Math.abs(area) > 390 && h >= 6) {
        let r = Math.min(8, Math.sqrt(Math.abs(area)) * 0.094)
        let yaw = -Math.atan2(ps[1][1] - ps[0][1], ps[1][0] - ps[0][0])
        b(cx, roof + 0.16, cz, r * 1.86, 0.3, r * 1.4, 0x555758, yaw)
        b(
          cx,
          roof + r * 0.16,
          cz,
          r * 1.5,
          r * 0.36,
          r * 0.75,
          id % 3 ? 0xa69f92 : 0x484747,
          yaw,
        )
        for (let s of [-0.36, 0.36]) {
          let dx = cx + s * r * cos(yaw),
            dz = cz - s * r * sin(yaw)
          kit.col(dx, roof + r * 0.38, dz, r * 0.22, 0.25, 0x484543)
          kit.col(dx, roof + r * 0.39 + 0.08, dz, r * 0.1, 0.21, 0x959284)
        }
        if (id % 4 === 0 && h > 23)
          kit.col(cx, roof + 3.5, cz, 0.093, 7, 0x444344)
        if (id % 7 === 0) {
          for (let j = 0; j < 3; j++)
            b(
              cx + sin(yaw) * r * 0.79,
              roof + 0.3,
              cz + cos(yaw) * r * 0.79 + j * 0.97,
              r * 1.4,
              0.12,
              0.92,
              0x273548,
              yaw,
              -0.15,
            )
        }
      }
      if (dist > 250 && kind !== 4 && kind !== 5) continue
      for (let j = 0; j < n; j++) {
        let [a, d] = ps[j],
          [e, f] = ps[(j + 1) % n],
          L = hypot(a - e, d - f)
        if (L < 3.6) continue
        let A = (e - a) / L,
          D = (f - d) / L,
          ang = -Math.atan2(D, A)
        function part(u, v, w, dx, dy, dz, c) {
          b(
            a + A * u - side * D * w,
            v,
            d + D * u + side * A * w,
            dx,
            dy,
            dz,
            c,
            ang,
          )
        }
        part(L / 2, roof + 0.18, 0, L, 0.45, 0.34, 0x99978d)
        if (
          kind === 2 &&
          [1047709621, 1047709622, 1410182008, 1410183655].includes(id)
        ) {
          for (let u = 1; u < L; u += 1.72)
            part(u, y + 0.5 * h, 0.22, 0.132, h, 0.4, 0x9ca5ac)
          for (let u = 4; u < h; u += 3.95)
            part(L * 0.5, y + u, 0.19, L, 0.31, 0.54, 0x69767e)
          part(L * 0.5, y + 4.8, 1.06, L, 0.37, 2.24, 0xc7cbcc)
        }
        if (kind === 4 || kind === 5) {
          for (let t = 1; t < L; t += kind === 4 ? 3 : 2.35)
            part(
              t,
              y + h * 0.51,
              0.22,
              0.47,
              h * 0.98,
              0.73,
              kind === 4 ? 0xc5bcac : 0x785343,
            )
          if (ec.includes(id))
            for (let t = 4; t < h; t += 4)
              part(L / 2, y + t, 0.13, L, 0.7, 0.78, 0xc2b8a6)
        }
        if (dist > 165) continue
        for (let u = 1.2; u < L; u += 3.25) {
          const g = height(a + A * u, d + D * u)
          part(u, g + 2.08, 0.08, 0.14, 4.12, 0.25, 0x373531)
          part(u, g + 3.7, 0.55, 3.2, 0.15, 1.1, 0x525253)
        }
        if (kind === 3 || (kind === 0 && id % 4 === 1)) {
          for (let a = 4; a < h - 2; a += 3.28) {
            part(L / 2, y + a, 0.63, 3.1, 0.12, 1.2, slate)
            part(L / 2, y + a + 0.9, 1.2, 3.1, 0.06, 0.06, slate)
            for (let k = -6; k <= 6; k++)
              part(
                L / 2 + 0.24 * k,
                y + a + 0.45,
                1.2,
                0.038,
                0.95,
                0.04,
                slate,
              )
            for (let k = 0; k < 11; k++)
              part(
                L / 2 - 0.65,
                y + a - k * 0.29,
                0.68,
                0.48,
                0.045,
                0.055,
                slate,
              )
            for (let k of [-0.9, -0.4])
              part(L / 2 + k, y + a - 1.6, 0.68, 0.045, 3.31, 0.055, slate)
          }
        }
        if (kind === 8 && L < 12 && L > 5) {
          for (let f = 3.5; f < h - 1; f += 3.1) {
            part(L * 0.49, y + f, 0.3, 3.2, 3.1, 0.7, 0xc5c0ab)
            part(L * 0.49, y + f, 0.69, 2.9, 2.16, 0.11, 0x39474b)
            for (let k of [-1.49, -0.74, 0.74, 1.49])
              part(L * 0.49 + k, y + f, 0.79, 0.105, 2.32, 0.22, snow)
            for (let k of [-1.23, 0.13, 1.21])
              part(L * 0.49, y + f + k, 0.76, 3.24, 0.14, 0.24, snow)
          }
        }
      }
    }
  }
  kit.finish()
}
export function icons2(parent, height, geo) {
  function at(x, z, a = 0) {
    return new Kit(parent, x, height(x, z), z, a)
  }
  const palace = at(-1622, -3653)
  for (let j = 0; j < 8; j++) {
    const a = (j * pi) / 4
    for (let q of [-0.13, 0.13]) {
      let x = 17 * sin(a + q),
        z = 17 * cos(a + q)
      palace.col(x, 12.5, z, 1.36, 25, 0xd6b588)
      for (let y of [1, 3, 24, 25]) palace.col(x, y, z, 1.91, 1, 0xb48e68)
    }
  }
  for (let [y, r] of [
    [25, 20],
    [26, 21],
    [28, 19],
    [30, 19],
    [31, 18],
  ])
    palace.col(0, y, 0, r, 2, 0xc39d72)
  palace.add(
    new T.SphereGeometry(1, 36, 18, 0, pi * 2, 0, pi / 2),
    0,
    32,
    0,
    17,
    15,
    17,
    0x9c6149,
  )
  palace.finish()
  const dragon = at(2150, -2296, 0.16)
  for (let j of [-6.1, -3.5, 3.5, 6.1]) {
    dragon.col(j, 3, 0, 0.26, 6, 0x797d78)
    dragon.box(j, 0.6, 0, 0.85, 1.2, 1, slate)
  }
  for (let k of [-1, 0, 1]) {
    let z = k ? 5 : 6.5,
      x = k * 5
    for (let s of [-1, 1])
      dragon.box(x, z, 1 * s, k ? 4 : 8, 0.23, 2.3, verd, 0, 0.39 * s)
    dragon.box(x, z - 0.65, 0, k ? 3 : 7, 0.59, 0.73, red)
    dragon.box(x, z + 0.48, 0, k ? 4 : 8, 0.2, 0.22, 0xa88d5b)
  }
  dragon.finish()
  const sutro = at(...geo(-122.4528, 37.7552))
  for (let j = 0; j < 3; j++) {
    const a = (2 * pi * j) / 3
    let u = 21 * cos(a),
      v = 21 * sin(a)
    for (let k = 0; k < 14; k++)
      sutro.col(
        u,
        k * 21 + 10.5,
        v,
        k > 10 ? 1.3 : 2.12,
        21,
        k % 2 ? red : snow,
      )
    for (let h of [31, 64, 103, 148, 195, 219])
      sutro.box(u * 0.48, h, v * 0.48, 30, 4, 4, h === 219 ? red : snow, -a)
  }
  sutro.finish()
  const light = at(679, -6244)
  light.add(new T.CylinderGeometry(1.7, 3.1, 24, 8), 0, 12, 0, 1, 1, 1, snow)
  light.col(0, 24, 0, 3, 1, slate)
  light.col(0, 26, 0, 1.65, 3, slate)
  light.finish()
  const park = at(3583, -954, 0.65)
  park.col(0, 1, 0, 83, 2, 0x52633f)
  for (let j = 0; j < 36; j++) {
    let a = (j * pi) / 22
    for (let k = 0; k < 4; k++)
      park.box(
        (80 + 7 * k) * sin(a),
        5 + k * 5,
        (80 + 7 * k) * cos(a),
        15,
        5,
        8,
        k === 3 ? 0x9d6851 : 0x36464a,
        a,
      )
    if (j % 6 === 0) {
      park.col(99 * sin(a), 24, 99 * cos(a), 0.56, 46, 0x8e8d89)
      park.box(99 * sin(a), 45, 99 * cos(a), 13, 4, 1, snow, a)
    }
  }
  park.box(0, 15, -86, 43, 26, 4, 0x22302d)
  park.finish()
  let city = at(...geo(-122.41926, 37.77927), 0.157)
  for (let s of [-1, 1]) {
    city.box(0, 11, s * 43, 85, 22, 58, 0xbdbab0)
    city.box(0, 23, s * 43, 88, 2, 60, 0x989184)
  }
  city.box(0, 13, 0, 92, 26, 62, 0xc4bcaf)
  for (let j = -7; j <= 7; j++) city.col(46, 13, j * 3.5, 1.04, 25, snow)
  city.box(46, 26.6, 0, 7, 3, 56, 0xbcb29d)
  city.finish()
  for (let i = 0; i < 7; i++) {
    const x = -252 + i * 1.08,
      z = -707.4 + i * 7.12,
      g = at(x, z, -1.415),
      c = [
        0xb5a999, 0x98a996, 0xc48675, 0x8faeb4, 0xe9c387, 0xceb6a6, 0x8f9b8c,
      ][i]
    g.box(0, 5, -8, 6.89, 11, 16, c)
    for (let h of [1, 4.3, 7.7]) {
      g.box(-0.88, h + 0.95, 0.39, 3.74, 3.1, 0.91, c)
      for (let k of [-1, 0, 1]) {
        let u = -0.88 + k * 1.18
        g.box(u, h + 1, 0.87, 1.16, 2.13, 0.15, snow)
        g.box(u, h + 1, 0.98, 0.88, 1.88, 0.09, 0x293843)
        g.box(u, h + 1, 1.06, 0.94, 0.08, 0.1, snow)
      }
      g.box(-0.88, h + 2.47, 0.55, 4, 0.25, 1.45, snow)
      g.box(2, h + 1, 0.09, 1.32, 2.12, 0.24, h === 1 ? red : slate)
    }
    for (let s of [-1, 1]) {
      g.box(s * 1.8, 11.85, -7, 4.68, 0.27, 17, slate, 0, 0, -s * 0.65)
      g.box(s * 1.8, 11.84, 1.65, 4.76, 0.27, 0.42, snow, 0, 0, -s * 0.65)
    }
    for (let j = 0; j < 14; j++)
      g.box(0, 10.43 + j * 0.19, 0.15, 6.95 - j * 0.48, 0.2, 2.5, c)
    g.box(0, 11.54, 1.47, 1.1, 1.8, 0.12, slate)
    for (let k = 0; k < 6; k++)
      g.box(2, 0.99 - k * 0.17, k * 0.34 + 1, 1.79, 0.32, 0.51, 0xab9f8d)
    g.finish()
  }
}

// Hand-authored details registered to OSM ways. All surfaces are representative.
export function shoreline(parent, height) {
  const arena = new Kit(parent, 3744, height(3744, 231), 231, -1.49)
  const pewter = 0xc0c2bf,
    ash = 0x7f8887,
    dusk = 0x273741
  arena.add(new T.CylinderGeometry(80, 70, 30, 84), 0, 19, 0, 1, 1, 1, pewter)
  arena.add(new T.CylinderGeometry(70, 70, 10, 84), 0, 4, 0, 1, 1, 1, dusk)
  for (let i = 0; i < 84; i++) {
    let a = (i * 2 * pi) / 84
    arena.box(70 * sin(a), 4.5, 70 * cos(a), 0.38, 10, 0.44, ash, a)
    for (let j = 0; j < 5; j++) {
      let r = 72.5 + j * 1.63
      arena.box(
        r * sin(a),
        10.6 + 5.32 * j,
        r * cos(a),
        5.62,
        0.56,
        1.37,
        j % 2 ? 0x999e9e : 0xd9dbd7,
        a,
      )
    }
    if (Math.cos(a) > 0.76)
      arena.box(78 * sin(a), 18.9, 78 * cos(a), 5.5, 16, 0.92, dusk, a)
  }
  arena.box(0, 11, 81, 66, 1.43, 13, pewter)
  for (let i = -7; i <= 7; i++)
    arena.box(4.54 * i, 5.6, 83, 0.48, 11, 0.71, ash)
  lettering(arena.g, 'CHASE  CENTER', 0, 23.6, 79.6, 42, 4, 0, '#c2deed')
  arena.finish()
  const park = new Kit(parent, -2659, height(-2659, -287), -287, 0.074)
  const rib = 0xf1eee1
  for (let s of [-1, 1]) {
    park.box(s * 22, 3, 0, 31, 6.4, 13, rib)
    for (let k of [-1, 1])
      park.box(s * 22, 7.25, k * 3.48, 31, 0.44, 7.7, pewter, 0, k * 0.39)
    for (let x = 8; x < 38; x += 1.1) {
      park.box(s * x, 3.85, 6.55, 0.83, 4.49, 0.19, 0x849997)
      for (let k of [-1, 1])
        park.box(s * x, 7.54, k * 3.48, 0.116, 0.26, 7.78, rib, 0, k * 0.39)
    }
  }
  park.col(0, 5, 0, 9.8, 10, pewter)
  park.add(
    new T.SphereGeometry(1, 24, 12, 0, pi * 2, 0, pi * 0.5),
    0,
    10,
    0,
    9.8,
    8.1,
    9.8,
    0xb7cecd,
  )
  for (let j = 0; j < 16; j++) {
    let a = (pi * j) / 8
    park.col(sin(a) * 9.8, 5, cos(a) * 9.8, 0.174, 10.4, rib)
    for (let k = 0; k < 8; k++) {
      const t = ((k + 0.5) * pi) / 16
      park.box(
        sin(a) * 9.87 * cos(t),
        10 + 8.22 * sin(t),
        cos(a) * 9.87 * cos(t),
        0.165,
        1.96,
        0.218,
        rib,
        a,
        -t,
      )
    }
  }
  park.col(0, 18.7, 0, 2, 2.4, rib)
  park.col(0, 20.97, 0, 0.24, 3, rib)
  park.finish()
  const square = new Kit(parent, 604, height(604, -3958) + 22, -3958, 0.154)
  for (let k = -6; k <= 6; k++) {
    square.box(k * 3.6, 5, 1, 0.15, 10, 0.15, slate)
    square.box(k * 3.6, 4.12, 3, 0.12, 11, 0.15, slate, 0, -0.42)
  }
  for (let h of [3, 9.5]) square.box(0, h, 1, 47, 0.21, 0.16, slate)
  lettering(
    square.g,
    'G H I R A R D E L L I',
    0,
    6.23,
    0.76,
    47,
    6,
    pi,
    '#f4ead4',
  )
  square.finish()
  const spire = new Kit(parent, 676, height(676, -3960), -3960, 0.154)
  spire.box(0, 16, 0, 8.5, 17, 8.5, 0xa15437)
  for (let h of [12.2, 17.5, 23.8, 25.7])
    spire.box(0, h, 0, 9.6, 0.5, 9.6, 0xe3d4ba)
  for (let i = 0; i < 4; i++) {
    const a = pi * i * 0.5
    lettering(
      spire.g,
      '',
      4.38 * sin(a),
      20.64,
      4.38 * cos(a),
      4.4,
      4.4,
      a,
      '#fae9cf',
      true,
    )
  }
  spire.add(
    new T.CylinderGeometry(0.2, 6.54, 8.4, 4),
    0,
    29.4,
    0,
    1,
    1,
    1,
    verd,
    pi / 4,
  )
  spire.finish()
  const pier = new Kit(parent, 1727, 2, -4358, 0.29)
  pier.box(0, -1, -82, 75, 4, 252, 0x746b5d)
  for (let i = -1; i <= 1; i += 2) {
    for (let k = -201; k < 30; k += 6)
      pier.col(37.44 * i, 0.27, k, 0.39, 5.7, 0x514942)
    pier.box(i * 8, 5, 15, 1, 10, 1, slate)
  }
  pier.box(0, 9, 15, 17, 3.1, 0.47, 0x1b3d54)
  lettering(pier.g, 'PIER 39', 0, 9, 15.32, 14, 2.86)
  pier.finish()
}
