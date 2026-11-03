import { useMemo } from 'react'
import * as THREE from 'three'
import { U } from '../shared'
import { QUALITY, useStore } from '../store'

const vert = /* glsl */ `
attribute vec4 aP; // radius, angular speed, phase, height
uniform float uTime;
varying float vShade;
void main(){
  float ang=aP.z+uTime*aP.y;
  vec3 c=vec3(cos(ang)*aP.x,aP.w+sin(uTime*.3+aP.z*5.)*2.,sin(ang)*aP.x*.8);
  vec3 vel=vec3(-sin(ang),0.,cos(ang)*.8);
  float yaw=atan(vel.x,vel.z)+3.14159;
  float cy=cos(yaw), sy=sin(yaw);
  vec3 p=position*1.4;
  float flap=sin(uTime*(5.+aP.z*2.)+aP.z*9.)*.7;
  p.y+=flap*abs(position.x)*.6;
  float bank=.25;
  p=vec3(p.x*cy+p.z*sy,p.y+p.x*bank*sign(aP.y),-p.x*sy+p.z*cy);
  vShade=.5+.5*position.z;
  gl_Position=projectionMatrix*viewMatrix*vec4(c+p,1.);
}`
const frag = /* glsl */ `
uniform float uMode; varying float vShade;
void main(){ vec3 col=mix(vec3(.06,.025,.08),vec3(.01,.03,.04),uMode); gl_FragColor=vec4(col,1.); }`

export function Birds() {
  const q = useStore((s) => s.quality)
  const n = QUALITY[q].birds
  const { geo, mat } = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.4, 0, 0, 0.4, -1.3, 0, 0.1, 0, 0, -0.4, 1.3, 0, 0.1, 0, 0, 0.4], 3))
    const ip = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)
    for (let i = 0; i < n; i++) {
      const dir = i % 2 ? 1 : -1
      ip.setXYZW(i, 70 + Math.random() * 190, dir * (0.5 + Math.random() * 0.8) * 0.12, Math.random() * 6.28, 26 + Math.random() * 60)
    }
    g.setAttribute('aP', ip)
    const ig = new THREE.InstancedBufferGeometry().copy(g as unknown as THREE.InstancedBufferGeometry)
    ig.instanceCount = n
    return {
      geo: ig,
      mat: new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, side: THREE.DoubleSide, uniforms: { ...U } }),
    }
  }, [n])
  return <mesh geometry={geo} material={mat} frustumCulled={false} />
}
