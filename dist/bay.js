import * as T from './three.js'
import { Kit } from './architecture.js'
export function harbor(parent, clock) {
  const foam = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { clock },
    vertexShader: `varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float clock;varying vec2 p;
 float h(vec2 v){return fract(sin(dot(v,vec2(1.51,3.116)))*13291.51);}
 void main(){
 float z=p.y,d=abs(p.x-.5),v=h(floor(vec2(p.x*95.,z*136.-clock*4.)));
 float edge=.096+z*.34+v*.021;
 float streak=abs(d-edge);
 float a=(1.-smoothstep(.0,.018+z*.06,streak))*.74+.26*(1.-smoothstep(.005,edge,d));
 gl_FragColor=vec4(.76,.86,.88,(.15+v)*a*(1.-z));
 }`,
  })
  const wakes = Array.from({ length: 4 }, () => {
    let o = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), foam)
    parent.add(o)
    return o
  })
  const boats = []
  const sail = new T.BufferGeometry()
  sail.setAttribute(
    'position',
    new T.Float32BufferAttribute([0, 0, 0, 0, 1, 0, 0.09, 0, 1], 3),
  )
  sail.computeVertexNormals()
  for (let i = 0; i < 14; i++) {
    let k = new Kit(parent),
      L = i === 0 ? 188 : i % 3 ? 11 : 21
    const hull = new T.SphereGeometry(0.5, 22, 12)
    k.add(
      hull,
      0,
      0.48,
      0,
      L * 0.299,
      L * 0.143,
      L,
      i % 3 ? 0xeeeae1 : 0x32485e,
    )
    k.box(0, L * 0.074, 0, L * 0.239, L * 0.031, L * 0.69, 0xe2ded1)
    if (i % 3) {
      k.col(0, 7, 0, 0.076, 14, 0xb4b8bc)
      for (let s of [-1, 1]) {
        const cloth = new T.Mesh(
          sail,
          new T.MeshLambertMaterial({
            side: T.DoubleSide,
            color: s > 0 ? 0xd6d3c5 : 0xf2e4d4,
          }),
        )
        cloth.position.y = 1.8
        cloth.scale.set(6, s > 0 ? 10 : 12, s * 4.17)
        k.g.add(cloth)
      }
    } else {
      const levels = i ? 2 : 7
      for (let l = 0; l < levels; l++) {
        k.box(
          0,
          L * 0.11 + l * 2.7,
          -1,
          L * 0.21,
          2.3,
          L * (0.61 - 0.028 * l),
          0xeee9df,
        )
        k.box(
          0,
          L * 0.11 + 0.46 + l * 2.7,
          -1,
          L * 0.216,
          0.96,
          L * (0.612 - 0.028 * l),
          0x364651,
        )
      }
      if (!i) k.box(0, 43, -27, 9, 13, 18, 0x374055)
    }
    boats.push(k.finish())
  }
  function update(t) {
    boats.forEach((o, i) => {
      const a = t * (i ? 0.003 : 0.00075) + i * 7.4
      o.position.set(
        i ? 3630 + 1500 * Math.sin(a) : 5080 + 420 * Math.sin(a),
        Math.sin(t * 1.44 + i) * 0.13,
        i ? -5300 - 750 * Math.cos(a) : -2780 + 580 * Math.cos(a),
      )
      o.rotation.y = Math.atan2(2 * Math.cos(a), Math.sin(a))
      o.rotation.z = 0.016 * Math.sin(t + i * 1.8)
    })
  }
  function wake(i, x, z, a, l, b, waiting) {
    let o = wakes[i < 0 ? 3 : i - 12],
      d = l * 1.96
    o.visible = !waiting
    o.rotation.y = a
    o.scale.set(b * 4.1, 1, d)
    o.position.set(
      x - Math.sin(a) * (d * 0.5 + l * 0.42),
      0.08,
      z - Math.cos(a) * (d * 0.5 + l * 0.42),
    )
  }
  return { update, wake }
}
