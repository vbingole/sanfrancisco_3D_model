import * as T from './three.js'
import { RGBELoader } from './RGBELoader.js'
import { CSM } from './CSM.js'

// Apparent sun vector in our east, up, south coordinate system. Local solar hours.
export function sunAt(hour, day = 255) {
  const lat = (37.79 * Math.PI) / 180,
    dec = 0.4091 * Math.sin((2 * Math.PI * (day - 81)) / 365),
    a = ((hour - 12) * Math.PI) / 12
  const x = Math.cos(dec) * Math.cos(a)
  return new T.Vector3(
    -Math.cos(dec) * Math.sin(a),
    Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * x,
    Math.sin(lat) * x - Math.cos(lat) * Math.sin(dec),
  )
}
export async function optics(renderer, scene, cam, sun, sky, clock, darkness) {
  const map = await new RGBELoader().loadAsync('fast/sky.hdr')
  map.mapping = T.EquirectangularReflectionMapping
  const probe = new T.PMREMGenerator(renderer)
  const env = probe.fromEquirectangular(map)
  probe.dispose()
  scene.environment = env.texture
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.02
  const vector = sunAt(15.4)
  const uniforms = {
    atlas: { value: map },
    direction: { value: vector },
    clock,
    darkness,
    cloud: { value: 0 },
    haze: { value: new T.Color('#c0d2db') },
    amber: { value: 0 },
  }
  const dome = new T.Mesh(
    new T.SphereGeometry(1, 40, 22),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      depthTest: false,
      uniforms,
      vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 dir;uniform sampler2D atlas;uniform vec3 direction,haze;uniform float clock,darkness,cloud,amber;
 void main(){
 vec3 d=normalize(dir);
 vec2 uv=vec2(fract(atan(d.z,d.x)*.15915494+.5+clock*.00022),.50+asin(clamp(d.y,0.,1.))*.31831);
 vec3 hdr=texture2D(atlas,uv).rgb;
 float air=exp(-max(0.,d.y)*6.),m=max(dot(d,direction),0.);
 vec3 c=mix(vec3(.028,.157,.39),haze,air);
 c=mix(c,min(hdr*1.25,vec3(1.9)),.36*(1.-air));
 c=mix(c,vec3(.48,.31,.32)*(.35+air)+vec3(.6,.16,.012)*pow(m,6.),amber);
 c+=vec3(1.,.78,.49)*(pow(m,32.)*.45+pow(m,720.)+pow(m,18000.)*14.);
 c=mix(c,vec3(.48,.53,.57)*(.73+min(1.,hdr.g)*.36),cloud);
 c=mix(c,mix(vec3(.002,.006,.022),haze+vec3(.031,.011,.004)*pow(air,4.),air),darkness);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
  )
  dome.renderOrder = -1000
  dome.frustumCulled = false
  scene.add(dome)
  scene.userData.dome = dome
  scene.remove(sun)
  const small = innerWidth < 740
  const cascades = new CSM({
    camera: cam,
    parent: scene,
    cascades: 2,
    mode: 'custom',
    customSplitsCallback: (n, a, b, breaks) =>
      breaks.push(b > 2400 ? 0.31 : 0.13, 1),
    maxFar: 1650,
    lightDirection: vector.clone().negate(),
    shadowMapSize: small ? 768 : 1536,
    shadowBias: -0.00025,
    lightFar: 12000,
    lightMargin: 1200,
  })
  const prepared = new WeakSet()
  function prepare(m) {
    if (
      !m ||
      prepared.has(m) ||
      !(
        m.isMeshStandardMaterial ||
        m.isMeshLambertMaterial ||
        m.isMeshPhongMaterial
      )
    )
      return
    const old = m.onBeforeCompile,
      key = m.customProgramCacheKey()
    cascades.setupMaterial(m)
    const shadows = m.onBeforeCompile
    m.onBeforeCompile = function (shader, r) {
      shadows(shader, r)
      old.call(this, shader, r)
    }
    m.customProgramCacheKey = () => key
    prepared.add(m)
    m.addEventListener('dispose', () => cascades.shaders.delete(m))
  }
  let last = ''
  function update(pose, night, stamp) {
    const range = pose[2],
      far = range < 500 ? 1450 : range < 1600 ? 3100 : 6300
    dome.position.copy(cam.position)
    scene.traverseVisible((o) => {
      if (o.material) prepare(o.material)
    })
    const key =
      stamp +
      ':' +
      Math.round(pose[3] / 10) +
      ':' +
      Math.round(pose[4] / 10) +
      ':' +
      cam.aspect
    if (last === key) return
    last = key
    uniforms.haze.value.copy(scene.fog.color)
    cascades.maxFar = far
    cascades.lightDirection.copy(vector).negate()
    cascades.updateFrustums()
    for (let [i, l] of cascades.lights.entries()) {
      l.intensity = sun.intensity
      l.color.copy(sun.color)
      l.shadow.normalBias = i ? 0.32 : 0.06
    }
    cascades.update()
    renderer.shadowMap.needsUpdate = true
  }
  return { uniforms, update, env, prepare }
}
