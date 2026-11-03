import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { U } from '../shared'
import { noiseGLSL, skyGLSL } from '../glsl'

const vert = /* glsl */ `
varying vec3 vDir;
void main(){ vDir=normalize(position); gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }`

const frag = /* glsl */ `
${noiseGLSL}
${skyGLSL}
uniform float uTime,uMode;
uniform vec3 uCloudLit,uCloudShade;
varying vec3 vDir;
void main(){
  vec3 d=normalize(vDir);
  vec3 col=skyBase(d);
  float h=d.y;
  if(h>0.){
    vec2 p=d.xz/(h+.11)*.8+vec2(uTime*.006,0.);
    float c=fbm(p*vec2(1.1,2.8));
    float cover=smoothstep(.5,.82,c);
    float lit=clamp((c-fbm(p*vec2(1.1,2.8)+uSunDir.xz*.35))*4.+.5,0.,1.);
    vec3 cc=mix(uCloudShade,uCloudLit,lit)*(.7+.6*pow(clamp(dot(d,uSunDir),0.,1.),3.));
    float fade=smoothstep(.015,.2,h);
    col=mix(col,cc,cover*.85*fade);
    vec2 sp=vec2(atan(d.z,d.x)*70.,h*70.);
    vec2 cell=floor(sp); float r=hash12(cell); vec2 f=fract(sp)-.5;
    float star=step(.975,r)*exp(-dot(f,f)*70.)*(.6+.4*sin(uTime*2.+r*40.));
    col+=vec3(.8,.95,1.)*star*1.4*uMode*smoothstep(.1,.5,h)*(1.-cover);
  }
  float az=atan(d.x,d.z);
  float ridge=(fbm(vec2(az*1.6,3.7))-.5)*.1+(fbm(vec2(az*7.,9.))-.5)*.012;
  float land=smoothstep(0.,.0015,ridge-max(h,0.))*step(-.01,h)*uMode;
  col=mix(col,uHorizon*.18,land*.95);
  gl_FragColor=vec4(col,1.);
}`

const mistFrag = /* glsl */ `
${noiseGLSL}
uniform float uTime,uMode; uniform vec3 uHorizon;
varying vec3 vDir;
void main(){
  float h=vDir.y; float az=atan(vDir.x,vDir.z);
  float n=fbm(vec2(az*9.+uTime*.02,h*40.));
  float a=smoothstep(.0,.012,h)*(1.-smoothstep(.015,.07,h));
  gl_FragColor=vec4(uHorizon*1.3,a*(.25+.75*n)*uMode*.55);
}`

export function Sky() {
  const ref = useRef<THREE.Mesh>(null)
  const mistRef = useRef<THREE.Mesh>(null)
  const mats = useMemo(
    () => ({
      sky: new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { ...U } }),
      mist: new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: mistFrag, side: THREE.BackSide, depthWrite: false, transparent: true, uniforms: { ...U } }),
    }),
    [],
  )
  useFrame(({ camera }) => {
    ref.current?.position.copy(camera.position)
    mistRef.current?.position.copy(camera.position)
  })
  return (
    <>
      <mesh ref={ref} material={mats.sky} renderOrder={-10} frustumCulled={false}>
        <sphereGeometry args={[9000, 48, 24]} />
      </mesh>
      <mesh ref={mistRef} material={mats.mist} renderOrder={5} frustumCulled={false}>
        <sphereGeometry args={[8000, 48, 24]} />
      </mesh>
    </>
  )
}
