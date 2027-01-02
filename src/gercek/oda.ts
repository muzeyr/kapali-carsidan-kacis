// Pencerenin arkasındaki oda: geometri yok, bakış ışını gölgelendiricide bir kutuyla kesişir. Fikir Bob'un "windows" malzemesinden.
import type * as THREE from 'three';
/** camli: tül ve güneşlik öndeki dokudan gelir. Değilse cam kırıktır, oda çıplak görünür. */
export const odaCizimi = (camli: boolean) => (s: THREE.WebGLProgramParametersWithUniforms) => {
  s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
    { vec3 n = normalize(vSg); if (abs(n.y) < .5) { vec2 h = vMapUv * 4., no = floor(h); vec2 c = (fract(h) - .016) / .968; float t = fract(sin(dot(no, vec2(12.9, 78.2))) * 43758.5), t2 = fract(t * 57.3);
      vec3 T = normalize(vec3(n.z, 0., -n.x)), d = normalize(vSw - cameraPosition); vec3 D = vec3(dot(d, T), d.y, max(.02, -dot(d, n))), p = vec3(c * vec2(1.65, 1.5), 0.), a = vec3(-.7 - t, -.85, 0.), b = vec3(2.3 + t2, 1.85, 2.6 + t * 2.);
      vec3 q = vec3(((D.x > 0. ? b.x : a.x) - p.x) / D.x, ((D.y > 0. ? b.y : a.y) - p.y) / D.y, b.z / D.z); float e = min(q.x, min(q.y, q.z)); vec3 v = p + D * e; vec3 r;
      vec3 duvar = mix(vec3(.52, .47, .36), t2 < .5 ? vec3(.34, .42, .38) : vec3(.5, .34, .27), step(.4, t)); float leke = texture2D(uGr, v.zy * .21 + v.x * .13 + no * .37).r;
      if (e == q.y) r = D.y > 0. ? vec3(.5, .48, .43) * (.5 + leke) : mix(vec3(.2, .13, .08), vec3(.14, .18, .06), smoothstep(.45, .62, texture2D(uGr, v.xz * .3 + no * .2).r)) * 1.3;
      else { r = duvar * (.45 + 1.05 * leke); r *= mix(.6, 1., step(a.y + .12, v.y));
        if (e == q.z) { float kx = .2 + t * 1.1; if (v.x > kx && v.x < kx + .85 && v.y < 1.15) r = v.x < kx + .07 || v.x > kx + .78 || v.y > 1.08 ? vec3(.3, .2, .12) : vec3(.02); else if (abs(v.x - kx - 1.5) < .3 && abs(v.y - .65) < .22) r = abs(v.x - kx - 1.5) > .26 || abs(v.y - .65) > .18 ? vec3(.22, .14, .07) : vec3(.42, .4, .33) * (.4 + leke); } }
      // masa ya da dolap: odanın ortasında ikinci kesişim
      { float z = 1.1 + t2, g = (z / D.z); vec3 m = p + D * g; float x0 = .1 + t * .6; if (g < e && m.y < (t2 < .45 ? 1. : -.05) && m.x > x0 && m.x < x0 + 1.05) { r = vec3(.2, .125, .07) * (.6 + leke); if (t2 >= .45 && m.y < -.15 && m.x > x0 + .08 && m.x < x0 + .97) r = vec3(.03, .025, .02); e = g; v = m; } }
      r *= (.1 + .95 * exp(-v.z * .62)) * .62; ${camli ? 'float perde = smoothstep(.035, .1, dot(diffuseColor.rgb, vec3(.33))); diffuseColor.rgb = mix(r, diffuseColor.rgb * .8, perde); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .19, .15), .28 * smoothstep(.42, .7, texture2D(uGr, vSw.xy * .4 + vSw.z * .4).r));' : 'diffuseColor.rgb = r;'} } }`);
};
