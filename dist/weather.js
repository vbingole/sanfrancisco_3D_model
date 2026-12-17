import * as T from './three.js'
import { sunAt } from './optics.js'
// Local solar hour, key and fill scales, fog, key tint, amber, cloud, darkness, extinction, exposure.
export const modes = {
  clear: [
    'Clear daylight',
    15.4,
    3.55,
    1.02,
    0xb9cbd5,
    0xffedda,
    0,
    0,
    0,
    0.00027,
    1.02,
  ],
  morning: [
    'Early morning',
    7.5,
    2.33,
    1.2,
    0xc1c9d1,
    0xffdbb2,
    0.19,
    0.07,
    0,
    0.00044,
    1.03,
  ],
  gold: [
    'Golden hour',
    17.1,
    2.8,
    0.91,
    0xdbbb98,
    0xffc278,
    0.53,
    0,
    0,
    0.00036,
    1.08,
  ],
  sunset: [
    'Sunset',
    17.95,
    1.91,
    0.7,
    0xd99680,
    0xff9060,
    0.92,
    0.06,
    0.14,
    0.0004,
    1.03,
  ],
  blue: [
    'Blue hour',
    18.3,
    0.24,
    0.52,
    0x586880,
    0xd9d5fa,
    0.23,
    0.11,
    0.68,
    0.00038,
    0.97,
  ],
  night: ['Night', 21, 0.18, 0.34, 0x111c38, 0x8da8da, 0, 0, 1, 0.00034, 0.93],
  gray: [
    'Overcast',
    12,
    0.48,
    1.62,
    0xbac1c5,
    0xfffcfa,
    0,
    0.93,
    0,
    0.00052,
    0.94,
  ],
  fog: [
    'Coastal fog',
    10,
    0.32,
    1.5,
    0xc2c7c9,
    0xffffff,
    0,
    0.99,
    0,
    0.00114,
    0.93,
  ],
  rain: [
    'Light rain',
    14,
    0.31,
    1.34,
    0x828d94,
    0xdfebff,
    0,
    0.96,
    0.18,
    0.00076,
    0.83,
  ],
}
export function illuminate(mode, lens, scene, sky, sun, renderer) {
  const [, hour, key, fill, haze, tint, warm, cloud, dark, , exposure] =
    modes[mode]
  scene.fog.color.set(haze)
  scene.background = new T.Color(haze)
  sun.intensity = key
  sky.intensity = fill
  sun.color.set(tint)
  sky.color.set(dark > 0.5 ? 0x8ea5d9 : 0xe6f0ff)
  if (!lens) return
  const u = lens.uniforms
  u.direction.value.copy(sunAt(hour > 18 ? 15 : hour))
  u.direction.value.y = Math.max(0.055, u.direction.value.y)
  u.direction.value.normalize()
  renderer.toneMappingExposure = exposure
  u.cloud.value = cloud
  u.amber.value = warm
  u.darkness.value = dark
  u.haze.value.copy(scene.fog.color)
}
export function weatherFX(scene, clock) {
  const geo = new T.BufferGeometry(),
    pts = []
  for (let i = 0; i < 1600; i++) {
    const a = Math.random() * 42 - 21,
      b = Math.random() * 24,
      c = Math.random() * 42 - 21
    pts.push(a, b, c, a + 0.027, b + 0.22, c + 0.038)
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  const rain = new T.LineSegments(
    geo,
    new T.LineBasicMaterial({
      color: 0xb5ced7,
      transparent: true,
      opacity: 0.31,
      depthWrite: false,
    }),
  )
  rain.material.onBeforeCompile = (s) => {
    s.uniforms.clock = clock
    s.vertexShader =
      'uniform float clock;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed.y=mod(position.y-clock*13.,24.)-12.;transformed.x+=transformed.y*.12;',
      )
  }
  rain.frustumCulled = false
  const fog = new T.Group()
  rain.userData.weather = fog.userData.weather = true
  scene.add(rain, fog)
  const m = new T.ShaderMaterial({
    uniforms: { clock },
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    vertexShader:
      'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 v;uniform float clock;
 float h(vec2 p){return fract(sin(dot(p,vec2(11.57,44.17)))*4321.46);}
 float n(vec2 p){vec2 g=floor(p),u=smoothstep(0.,1.,fract(p));return mix(mix(h(g),h(g+vec2(1,0)),u.x),mix(h(g+vec2(0,1)),h(g+1.),u.x),u.y);}
 void main(){
 vec2 p=v*vec2(12.,2.)-vec2(clock*.029,0.);
 float f=n(p)*.54+n(p*2.52)*.3+n(p*5.44)*.16;
 float a=1.-smoothstep(.25,.5,length(v-.5));
 gl_FragColor=vec4(vec3(.59,.622,.636),a*smoothstep(.22,.68,f)*.38);
 #include <colorspace_fragment>
 }`,
  })
  for (let i = 0; i < 13; i++) {
    const sheet = new T.Mesh(new T.PlaneGeometry(4100, 280), m)
    sheet.position.set(
      -4660 + Math.sin(83 * i) * 620,
      92 + Math.sin(i * 3) * 55,
      -7600 + i * 356,
    )
    sheet.rotation.y = 0.56 * Math.sin(i * 7)
    fog.add(sheet)
  }
  return (mode, cam) => {
    rain.visible = mode === 'rain'
    rain.position.copy(cam.position)
    fog.visible = mode === 'fog'
  }
}
// Synthesized ambience only. The audio context is created on an explicit click.
export function soundscape() {
  let ctx,
    master,
    road,
    surf,
    pan,
    next = 0
  function toggle() {
    if (!ctx) {
      ctx = new AudioContext()
      master = ctx.createGain()
      master.gain.value = 0.23
      master.connect(ctx.destination)
      const buf = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate),
        arr = buf.getChannelData(0)
      for (let i = 0; i < arr.length; i++) arr[i] = Math.random() * 2 - 1
      function noise(freq) {
        let s = ctx.createBufferSource(),
          g = ctx.createGain(),
          f = ctx.createBiquadFilter()
        s.buffer = buf
        s.loop = true
        f.frequency.value = freq
        s.connect(f).connect(g).connect(master)
        s.start()
        return g.gain
      }
      road = noise(186)
      surf = noise(1040)
      pan = ctx.createStereoPanner()
      pan.connect(master)
    } else if (ctx.state === 'running') {
      ctx.suspend()
      return false
    }
    ctx.resume()
    return true
  }
  function update(x, z, yaw, trains) {
    if (ctx?.state !== 'running') return
    const t = ctx.currentTime,
      w = Math.max(
        0,
        1 -
          Math.min(
            Math.hypot(x - 3224, z + 2834),
            Math.abs(x + 6900),
            Math.hypot(x + 4120, z + 5220),
          ) /
            900,
      )
    surf.setTargetAtTime(w * (0.28 + 0.11 * Math.sin(t * 1.39)), t, 0.44)
    road.setTargetAtTime((1 - w) * (0.51 + 0.15 * Math.sin(t * 1.9)), t, 0.43)
    if (t < next) return
    for (let q of trains)
      if (q.i <= 3) {
        let [a, b] = q.line.at(q.s),
          d = Math.hypot(x - a, z - b)
        if (d > 75) continue
        pan.pan.value = Math.sin(Math.atan2(a - x, z - b) - yaw)
        for (let f of [880, 1517, 2030]) {
          const o = ctx.createOscillator(),
            g = ctx.createGain()
          o.frequency.value = f
          g.gain.value = 0.135 * (1 - d / 75)
          g.gain.exponentialRampToValueAtTime(0.00001, t + 1.7)
          o.connect(g).connect(pan)
          o.start()
          o.stop(t + 1.8)
        }
        next = t + 7
        break
      }
  }
  return { toggle, update }
}
