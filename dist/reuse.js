import * as T from './three.js'
// Reuse stationary opaque geometry and its logarithmic depth on slower devices.
// Dynamic objects are still rendered against the original depth every frame.
export function reuse(renderer, scene, camera, fixed, live) {
  const supported =
    renderer.capabilities.isWebGL2 &&
    renderer.extensions.has('EXT_color_buffer_float')
  if (!supported) return () => renderer.render(scene, camera)
  const target = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  })
  target.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType)
  const material = new T.ShaderMaterial({
    uniforms: {
      base: { value: target.texture },
      depth: { value: target.depthTexture },
    },
    vertexShader:
      'varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 p;uniform sampler2D base,depth;
  void main(){
   float z=texture2D(depth,p).r; if(z>=1.)discard; gl_FragDepth=z;
   gl_FragColor=texture2D(base,p);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`,
    depthTest: true,
    depthWrite: true,
    depthFunc: T.AlwaysDepth,
  })
  const plane = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  plane.renderOrder = -990
  plane.frustumCulled = false
  plane.visible = false
  scene.add(plane)
  let previous = '',
    still = 0,
    cached = ''
  function without(objects, fn) {
    const visible = objects.filter((o) => o.visible)
    for (const o of visible) o.visible = false
    try {
      fn()
    } finally {
      for (const o of visible) o.visible = true
    }
  }
  return (key, size, quality, running) => {
    const token = [key, size.x, size.y, ...fixed.map((o) => +o.visible)].join(
      '/',
    )
    if (previous !== token) {
      previous = token
      still = 0
      cached = ''
    }
    still++
    quality.cached = false
    if (!running || quality.scale === 1 || still < 3) {
      if (!running) cached = ''
      renderer.render(scene, camera)
      return
    }
    if (cached !== token) {
      target.setSize(size.x, size.y)
      without(live, () => {
        renderer.setRenderTarget(target)
        renderer.render(scene, camera)
        renderer.setRenderTarget(null)
      })
      cached = token
    }
    plane.visible = true
    without(fixed, () => renderer.render(scene, camera))
    plane.visible = false
    quality.cached = true
  }
}
