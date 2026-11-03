import { useMemo } from 'react'
import * as THREE from 'three'
import { U } from '../shared'
import { noiseGLSL } from '../glsl'
import { buildSail } from './shipGeometry'

const vert = /* glsl */ `
attribute vec2 aUv; attribute vec2 aSize; attribute float aSeed;
uniform float uTime,uWind;
varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying float vSeed; varying vec2 vSize;
float zf(vec2 uv){
  float gust=.75+.25*sin(uTime*.45+aSeed*6.);
  float b=pow(sin(3.14159*uv.x),.8)*pow(sin(3.14159*uv.y),.7);
  float w=-.2*aSize.x*b*gust*(.25+.75*uWind);
  float fl=.1*uWind*sin(uTime*1.4+uv.x*4.+uv.y*3.+aSeed*7.)*(.4+.6*(1.-uv.y))+.05*uWind*sin(uTime*3.1+uv.x*9.+aSeed*3.);
  return w+fl*b;
}
void main(){
  vec2 uv=aUv; float e=.02;
  float z=zf(uv);
  float dzu=(zf(uv+vec2(e,0.))-zf(uv-vec2(e,0.)))/(2.*e)/aSize.x;
  float dzv=(zf(uv+vec2(0.,e))-zf(uv-vec2(0.,e)))/(2.*e)/aSize.y;
  vec3 p=position; p.z+=z;
  vec3 nl=normalize(vec3(-dzu,-dzv,1.));
  vUv=uv; vSeed=aSeed; vSize=aSize;
  vN=normalize(mat3(modelMatrix)*nl);
  vec4 wp=modelMatrix*vec4(p,1.); vW=wp.xyz;
  gl_Position=projectionMatrix*viewMatrix*wp;
}`

const frag = /* glsl */ `
${noiseGLSL}
uniform float uTime,uMode;
uniform vec3 uSunDir,uSunColor,uAmbient;
uniform sampler2D uRunes;
varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying float vSeed; varying vec2 vSize;
void main(){
  vec2 suv=vUv*vSize;
  float edgeD=min(min(vUv.x,1.-vUv.x)*vSize.x,vUv.y*vSize.y);
  float n=fbm(suv*.28+vSeed*17.);
  float n2=fbm(suv*1.1+vSeed*5.);
  float tat=1.-smoothstep(0.,1.3,edgeD);
  float tearV=n+tat*.22;
  float topSafe=1.-smoothstep(.94,.99,vUv.y);
  if(tearV>.74 && topSafe>.5) discard;
  float rim=smoothstep(.69,.74,tearV);

  vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N;
  vec3 V=normalize(cameraPosition-vW);
  float ndl=dot(N,uSunDir);
  float diff=clamp(ndl,0.,1.);
  float trans=clamp(-ndl,0.,1.)*.6;
  vec2 pc=floor(suv/vec2(2.4,1.9));
  float pch=.9+.16*hash12(pc+vSeed*13.);
  float weave=.92+.08*vnoise(suv*16.);
  float seam=1.-.18*(1.-smoothstep(0.,.03,abs(fract(suv.x/2.4)-.5)-.47));
  vec3 canvas=vec3(.9,.5,.16)*pch*weave*seam;
  vec3 sunset=canvas*(uSunColor*(diff*1.2+trans)+uAmbient*.55+.08);
  sunset+=uSunColor*pow(max(1.-abs(dot(N,V)),0.),3.)*.07;
  sunset*=1.-.55*smoothstep(.55,.9,n2)*(1.-rim);

  float ridge=clamp(1.-abs(2.*fbm(suv*.45+vSeed*3.)-1.),0.,1.);
  float vein=pow(ridge,7.);
  vec3 ghostBase=vec3(.04,.2,.17)*pch*(.5+.35*diff+.3*trans);
  vec3 vc=vec3(.35,1.,.8);
  vec3 ghost=ghostBase+vc*(vein*.9+.12*pow(clamp(n2,0.,1.),3.));
  vec2 rc=floor(suv/1.7+vSeed*10.);
  float rr=hash12(rc);
  vec2 cell=vec2(mod(floor(rr*97.),4.),mod(floor(rr*53.),4.));
  float glyph=texture2D(uRunes,(cell+fract(suv/1.7))/4.).r;
  float show=step(.5,rr)*smoothstep(.1,.25,min(min(fract(suv.x/1.7),1.-fract(suv.x/1.7)),min(fract(suv.y/1.7),1.-fract(suv.y/1.7))));
  ghost+=vc*1.4*glyph*show*(.45+.55*sin(uTime*1.1+rr*20.));
  ghost+=vec3(.5,1.,.9)*1.1*rim;
  vec3 oc=mix(sunset,ghost,uMode);
  if(any(isnan(oc))||any(isinf(oc))) oc=vec3(0.);
  gl_FragColor=vec4(oc,1.);
}`

function runeTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d')!
  g.fillStyle = '#000'
  g.fillRect(0, 0, 512, 512)
  g.strokeStyle = '#fff'
  g.lineWidth = 9
  g.lineCap = 'round'
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let cy = 0; cy < 4; cy++)
    for (let cx = 0; cx < 4; cx++) {
      const x0 = cx * 128 + 30, x1 = cx * 128 + 98, y0 = cy * 128 + 22, y1 = cy * 128 + 106
      g.beginPath()
      g.moveTo((x0 + x1) / 2, y0)
      g.lineTo((x0 + x1) / 2, y1)
      const n = 2 + Math.floor(rnd() * 3)
      for (let i = 0; i < n; i++) {
        const ya = y0 + rnd() * (y1 - y0) * 0.7
        const yb = ya + 14 + rnd() * 36
        const left = rnd() > 0.5
        g.moveTo((x0 + x1) / 2, ya)
        g.lineTo(left ? x0 : x1, Math.min(yb, y1))
        if (rnd() > 0.6) {
          g.moveTo(left ? x0 : x1, Math.min(yb, y1))
          g.lineTo((x0 + x1) / 2, Math.min(yb + 22, y1))
        }
      }
      g.stroke()
    }
  const t = new THREE.CanvasTexture(c)
  t.anisotropy = 4
  return t
}

let sailMat: THREE.ShaderMaterial | null = null
export function getSailMaterial() {
  if (!sailMat)
    sailMat = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      side: THREE.DoubleSide,
      uniforms: { ...U, uRunes: { value: runeTexture() } },
    })
  return sailMat
}

export interface SailDef {
  pos: [number, number, number]
  rotY?: number
  flipY?: boolean
  w: number
  h: number
  tri?: boolean
}

export function Sail({ def, seed }: { def: SailDef; seed: number }) {
  const geo = useMemo(() => buildSail(def.w, def.h, seed, def.tri), [def.w, def.h, def.tri, seed])
  return (
    <mesh
      geometry={geo}
      material={getSailMaterial()}
      position={def.pos}
      rotation={[0, def.rotY ?? 0, 0]}
      scale={[1, def.flipY ? -1 : 1, 1]}
      frustumCulled={false}
    />
  )
}
