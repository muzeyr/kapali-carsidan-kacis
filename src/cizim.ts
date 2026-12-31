// Son geçiş: derinlikten mürekkep çizgisi, soluk çizgi roman renkleri, kenar kararması.
import * as THREE from 'three';

export class Ink {
  calls = 0; tris = 0;
  private target: THREE.WebGLRenderTarget;
  private quad: THREE.Mesh; private scene = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private mat: THREE.ShaderMaterial;
  constructor(private renderer: THREE.WebGLRenderer) {
    this.target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.target.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.mat = new THREE.ShaderMaterial({
      uniforms: { tex: { value: this.target.texture }, dep: { value: this.target.depthTexture }, px: { value: new THREE.Vector2() }, near: { value: .1 }, far: { value: 100 }, inv: { value: new THREE.Vector2() } },
      depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `
        varying vec2 u; uniform sampler2D tex, dep; uniform vec2 px, inv; uniform float near, far;
        float Z(vec2 p){ float d=texture2D(dep,p).x; return near*far/(far-d*(far-near)); }
        vec3 P(vec2 p){ float z=Z(p); return vec3((p*2.-1.)*inv*z,-z); }
        vec3 N(vec2 p,vec3 c,vec2 a,vec2 b){ return normalize(cross(P(p+a)-c,P(p+b)-c)); }
        void main(){
          vec3 col=texture2D(tex,u).rgb; vec3 c=P(u); float z=-c.z; vec2 a=vec2(px.x,0.), b=vec2(0.,px.y);
          // derinlik sıçraması: nesne kenarı
          float l=abs(Z(u+a)+Z(u-a)-2.*z)+abs(Z(u+b)+Z(u-b)-2.*z);
          float edge=smoothstep(.012,.035,l/(z*.55+.35));
          // yüzey kırılması: köşe çizgisi
          vec3 n1=N(u,c,a,b), n2=N(u,c,-a,-b); float crease=smoothstep(.12,.5,1.-dot(n1,n2));
          float ink=max(edge,crease*.7)*mix(1.,.12,smoothstep(8.,75.,z))*step(z,far*.9);
          col=mix(col,vec3(.018,.013,.01),ink*.88);
          float g=dot(col,vec3(.3,.58,.12)); col=mix(vec3(g),col,.8)*vec3(1.03,1.,.93);
          vec2 q=u-.5; col*=1.-dot(q,q)*.75;
          gl_FragColor=vec4(col,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.quad.frustumCulled = false; this.scene.add(this.quad);
  }
  resize() { const s = this.renderer.getDrawingBufferSize(new THREE.Vector2()); this.target.setSize(s.x, s.y); this.mat.uniforms.px.value.set(Math.max(1, s.y / 900) / s.x, Math.max(1, s.y / 900) / s.y); }
  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    const u = this.mat.uniforms, t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); u.near.value = camera.near; u.far.value = camera.far; u.inv.value.set(t * camera.aspect, t);
    this.renderer.setRenderTarget(this.target); this.renderer.render(scene, camera); this.calls = this.renderer.info.render.calls; this.tris = this.renderer.info.render.triangles;
    this.renderer.setRenderTarget(null); this.renderer.render(this.scene, this.cam);
  }
}
