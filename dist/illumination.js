import * as T from './three.js'
// Low-frequency light spill in map space. Sampled by ground, roads and facades.
export function streetLightField(roads) {
  let c = document.createElement('canvas')
  c.width = c.height = 2048
  const g = c.getContext('2d')
  g.fillStyle = 'black'
  g.fillRect(0, 0, 2048, 2048)
  g.lineCap = 'round'
  g.lineJoin = 'round'
  for (let [w, path] of roads) {
    let d = 0
    g.beginPath()
    for (let i = 0; i < path.length; i++) {
      const [a, b] = path[i]
      g.lineTo(1024 + a / 8, 1024 + b / 8)
    }
    g.lineWidth = w / 8 + 1
    g.strokeStyle = w >= 10 ? '#595959' : '#303030'
    g.stroke()
    for (let i = 1; i < path.length; i++) {
      let [a, b] = path[i - 1],
        [e, f] = path[i],
        l = Math.hypot(a - e, b - f)
      for (; d < l; d += w >= 10 ? 34 : 43) {
        const x = 1024 + (a + ((e - a) * d) / l) / 8,
          z = 1024 + (b + ((f - b) * d) / l) / 8
        const r = w >= 10 ? 3.6 : 2.7,
          grad = g.createRadialGradient(x, z, 0, x, z, r)
        grad.addColorStop(0, w >= 10 ? '#ffffff' : '#aaaaaa')
        grad.addColorStop(1, '#88888800')
        g.fillStyle = grad
        g.fillRect(x - r, z - r, 2 * r, 2 * r)
      }
      d -= l
    }
  }
  const m = new T.CanvasTexture(c)
  m.flipY = false
  return { value: m }
}
export function wash(parent, darkness, bridge) {
  const seen = new Set()
  parent.traverse((o) => {
    if (
      !o.isInstancedMesh ||
      seen.has(o.material) ||
      o.material.isMeshBasicMaterial
    )
      return
    // Shared library materials may also be used for signs. Keep uniforms local.
    o.material = o.material.clone()
    const m = o.material
    seen.add(m)
    m.customProgramCacheKey = () => (bridge ? 'bridge-light' : 'district-light')
    m.onBeforeCompile = (s) => {
      s.uniforms.dark = darkness
      s.vertexShader =
        'varying vec3 point3;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n point3=(modelMatrix * instanceMatrix * vec4(position,1.)).xyz;',
        )
      const shade = bridge
        ? `
   float steel=smoothstep(81.,135.,point3.y);
   float pool=.45+.55*pow(abs(cos((point3.z*.985+point3.x*.176)*.064)),4.);
   outgoingLight+=dark*(diffuseColor.rgb*vec3(.77,.56,.38)*mix(pool,1.1,steel));
   `
        : `
   vec3 c=diffuseColor.rgb;
   float panes=step(c.r,.038)*step(.036,c.b)*step(1.32,c.b/max(.001,c.r));
   float light=step(.49,fract(sin(floor(point3.z*.146)*15.+floor(point3.y*.294)*2.)*378.1));
   outgoingLight+=dark*(c*vec3(.087,.071,.058)+light*panes*vec3(.31,.162,.058));
   `
      s.fragmentShader =
        'varying vec3 point3; uniform float dark;\n' +
        s.fragmentShader.replace(
          '#include <opaque_fragment>',
          shade + '\n#include <opaque_fragment>',
        )
    }
  })
}
