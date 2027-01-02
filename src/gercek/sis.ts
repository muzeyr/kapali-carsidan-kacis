// Sis: güneşe bakınca ısınır, yere yakın yoğunlaşır. Bütün malzemeler derlenmeden önce yüklenmelidir.
import * as THREE from 'three';
export const GUNES = new THREE.Vector3(.2, .3, -.93).normalize();
const C = THREE.ShaderChunk as unknown as Record<string, string>, g = `vec3(${GUNES.toArray().map(v => v.toFixed(4)).join(', ')})`;
C.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogP;\n#endif';
C.fog_vertex = '#ifdef USE_FOG\n vFogDepth = - mvPosition.z; vFogP = mvPosition.xyz;\n#endif';
C.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogP;\n #ifdef FOG_EXP2\n uniform float fogDensity;\n #else\n uniform float fogNear; uniform float fogFar;\n #endif\n#endif';
C.fog_fragment = `#ifdef USE_FOG
  { float fL = length(vFogP); vec3 fW = transpose(mat3(viewMatrix)) * (vFogP / max(fL, .001)); float fY = cameraPosition.y + fW.y * fL, fS = max(0., dot(fW, ${g}));
  #ifdef FOG_EXP2
    float fF = 1. - exp(- fogDensity * fogDensity * vFogDepth * vFogDepth);
  #else
    float fF = smoothstep(fogNear, fogFar, vFogDepth); fF *= fF * .35 + .65;
  #endif
    fF = clamp(fF * mix(1., .72, smoothstep(6., 46., fY) * (1. - smoothstep(420., 800., fL))), 0., 1.); float yer = (1. - exp(- fL * .016)) * exp(- max(fY, 0.) * .16); fF = 1. - (1. - fF) * (1. - .3 * yer);
    vec3 fC = mix(fogColor * vec3(.86, .93, 1.06), vec3(1.5, .86, .42) * max(fogColor.r, .2), pow(fS, 5.) * .7 + pow(fS, 40.) * .25); gl_FragColor.rgb = mix(gl_FragColor.rgb, fC, fF); }
#endif`;
