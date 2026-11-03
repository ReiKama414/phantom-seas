import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { U, W } from '../shared'
import { noiseGLSL, waveGLSL } from '../glsl'
import { QUALITY, useStore } from '../store'

const common = /* glsl */ `
${noiseGLSL}
${waveGLSL}
attribute vec4 aSeed;
uniform float uScale;
varying float vA; varying vec3 vCol;
`

/** Water sparkles hugging the surface + rising soul lights. Everything is a pure function of time/travel => no popping. */
const driftVert = (kind: 'spark' | 'soul') => /* glsl */ `
${common}
uniform float uMode;
void main(){
  float R=${kind === 'spark' ? '70.' : '26.'};
  vec3 p;
  p.x=(aSeed.x-.5)*2.*R;
  p.z=mod(aSeed.y*2.*R+uTravel,2.*R)-R;
  float edge=(1.-smoothstep(.7,1.,abs(p.z)/R))*(1.-smoothstep(.7,1.,abs(p.x)/R));
  float fl=.5+.5*sin(uTime*(2.+aSeed.w*3.)+aSeed.z*40.);
  ${
    kind === 'spark'
      ? `p.y=waveEval(p.xz).x+.12+.08*sin(uTime*2.+aSeed.w*30.);
  vA=edge*fl*(.35+.65*uMode);
  vCol=mix(vec3(.5,1.,.85),vec3(.35,1.,.9),uMode)*1.7;
  float sz=.11+.1*aSeed.w;`
      : `float rise=fract(aSeed.z*7.+uTime*(.03+.035*aSeed.w));
  p.y=waveEval(p.xz).x+.6+rise*(7.+aSeed.w*6.);
  p.x+=sin(uTime*.4+aSeed.w*20.)*1.4; p.z+=cos(uTime*.35+aSeed.z*20.)*1.4;
  vA=edge*sin(rise*3.14159)*fl*(.06+.94*uMode);
  vCol=vec3(.45,1.,.88)*2.6;
  float sz=.25+.3*aSeed.w;`
  }
  vec4 mv=viewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=clamp(sz*uScale/-mv.z,1.,40.);
}`

const sprayVert = /* glsl */ `
${common}
uniform vec3 uFoamColor; uniform float uSpeedN,uMode; uniform float uBowCount;
attribute float aKind;
void main(){
  float age=fract(uTime*(.5+.4*aSeed.z)+aSeed.x);
  vec3 p; float sz;
  if(aKind<.5){
    float side=aSeed.y<.5?-1.:1.;
    vec3 o=vec3(side*.9,0.,-12.2);
    vec3 v=vec3(side*(1.5+3.5*aSeed.w),3.+4.5*aSeed.z,1.5+2.*aSeed.w);
    p=o+v*age; p.y+=-5.5*age*age;
    p.y+=waveEval(vec2(o.x,o.z)).x;
    vA=(1.-age)*smoothstep(0.,.08,age)*.9*uSpeedN; sz=.18+.25*age;
  } else {
    float side=aSeed.y<.5?-1.:1.;
    vec3 o=vec3((aSeed.w-.5)*3.,0.,12.6);
    float life=age*3.2;
    p=o+vec3(side*life*(.4+aSeed.z)*1.2, .5*sin(age*3.14159), life*6.*uSpeedN);
    p.y+=waveEval(p.xz).x;
    vA=(1.-age)*smoothstep(0.,.1,age)*.55*uSpeedN; sz=.6+1.8*age;
  }
  vCol=uFoamColor*(.8+.4*(1.-uMode));
  vec4 mv=viewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=clamp(sz*uScale/-mv.z,1.,80.);
}`

const pointFrag = /* glsl */ `
varying float vA; varying vec3 vCol;
void main(){
  vec2 c=gl_PointCoord-.5; float d=dot(c,c)*4.;
  float a=exp(-d*3.5)*(1.-smoothstep(.8,1.,d))*vA;
  if(a<.004) discard;
  gl_FragColor=vec4(vCol,a);
}`

function makeGeo(n: number, kind = false) {
  const g = new THREE.BufferGeometry()
  const seed = new Float32Array(n * 4).map(() => Math.random())
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4))
  if (kind) g.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(n).map((_, i) => (i < n * 0.55 ? 0 : 1)), 1))
  return g
}

function mat(vert: string, additive: boolean) {
  return new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: pointFrag,
    transparent: true,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { ...U, ...W, uScale: { value: 800 }, uBowCount: { value: 0 } },
  })
}

export function Particles() {
  const q = useStore((s) => s.quality)
  const cfg = QUALITY[q]
  const sys = useMemo(
    () => ({
      spark: { g: makeGeo(cfg.sparks), m: mat(driftVert('spark'), true) },
      soul: { g: makeGeo(cfg.souls), m: mat(driftVert('soul'), true) },
      spray: { g: makeGeo(cfg.spray, true), m: mat(sprayVert, false) },
    }),
    [cfg.sparks, cfg.souls, cfg.spray],
  )
  useFrame(({ gl, camera }) => {
    const fov = (camera as THREE.PerspectiveCamera).fov
    const s = (gl.domElement.height * 0.5) / Math.tan((fov * Math.PI) / 360)
    for (const k of Object.values(sys)) k.m.uniforms.uScale.value = s
  })
  return (
    <>
      <points geometry={sys.spark.g} material={sys.spark.m} frustumCulled={false} renderOrder={3} />
      <points geometry={sys.soul.g} material={sys.soul.m} frustumCulled={false} renderOrder={4} />
      <points geometry={sys.spray.g} material={sys.spray.m} frustumCulled={false} renderOrder={4} />
    </>
  )
}
