import { useMemo } from 'react'
import * as THREE from 'three'
import { U, W } from '../shared'
import { hullGLSL, noiseGLSL, skyGLSL, waveGLSL } from '../glsl'
import { QUALITY, useStore } from '../store'

function buildGeometry(rings: number, seg: number) {
  const R0 = 1.5, R1 = 6000
  const pos = new Float32Array((rings + 1) * (seg + 1) * 3)
  let o = 0
  for (let i = 0; i <= rings; i++) {
    const r = R0 * Math.pow(R1 / R0, i / rings)
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * Math.PI * 2
      pos[o++] = Math.cos(a) * r
      pos[o++] = 0
      pos[o++] = Math.sin(a) * r
    }
  }
  const idx: number[] = []
  for (let i = 0; i < rings; i++)
    for (let j = 0; j < seg; j++) {
      const a = i * (seg + 1) + j, b = a + seg + 1
      idx.push(a, b, a + 1, a + 1, b, b + 1)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setIndex(idx)
  return g
}

const vert = /* glsl */ `
${waveGLSL}
varying vec3 vWorld;
void main(){
  vec3 p=position; p.y=waveEval(p.xz).x; vWorld=p;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`

const frag = /* glsl */ `
${noiseGLSL}
${waveGLSL}
${skyGLSL}
${hullGLSL}
uniform vec3 uDeep,uShallow,uFoamColor,uGlowColor;
uniform float uGlow,uMode,uFog,uFoam,uSpeedN;
varying vec3 vWorld;

float rip(vec2 q){ return vnoise(q*1.7+uTime*vec2(.3,.2))*.6+vnoise(q*4.3-uTime*vec2(.25,.4))*.4; }

void main(){
  vec3 P=vWorld; vec3 V=cameraPosition-P; float dist=length(V); V/=dist;
  vec3 w=waveEval(P.xz);
  vec3 N=normalize(vec3(-w.y,1.,-w.z));
  vec2 q=vec2(P.x,P.z-uTravel);
  float fade=1.-smoothstep(50.,350.,dist);
  float e=.12; float r0=rip(q);
  vec2 g=vec2(r0-rip(q+vec2(e,0.)),r0-rip(q+vec2(0.,e)))/e;
  N=normalize(N+vec3(g.x,0.,g.y)*.07*fade*(.45+.55*uWave));
  float cosv=clamp(dot(N,V),0.,1.);
  float F=.02+.98*pow(1.-cosv,5.);
  vec3 R=reflect(-V,N); R.y=abs(R.y); R=normalize(R);
  vec3 refl=skyBase(R);
  float crest=smoothstep(-.3,1.,w.x/(.5+.6*uWave));
  vec3 body=mix(uDeep,uShallow,crest*.4+.25*pow(1.-cosv,2.));
  float ndl=clamp(dot(N,uSunDir),0.,1.);
  body*=.45+.9*ndl*uSunStrength+.25;
  body+=uShallow*uSunColor*uSunStrength*pow(clamp(dot(-V,uSunDir)*.5+.5,0.,1.),3.)*crest*.35;
  vec3 col=mix(body,refl,F);
  float sd=clamp(dot(R,uSunDir),0.,1.);
  float spark=.55+.9*vnoise(q*5.+uTime*1.3);
  col+=uSunColor*(pow(sd,900.)*3.*spark+pow(sd,50.)*.3)*uSunStrength;

  // foam: wake, bow wave, hull wash, whitecaps (noise lives in the sea frame)
  float fn=fbm(q*.8), fn2=fbm(q*3.2+4.);
  float behind=smoothstep(8.,13.,P.z);
  float d=max(P.z-9.,0.);
  float width=2.4+d*.1;
  float core=(1.-smoothstep(width*.35,width,abs(P.x)))*exp(-d/60.)*behind;
  float foam=core*smoothstep(.2,.65,fn*.7+fn2*.5+core*.7);
  float armX=4.2+d*.22;
  float arm=(1.-smoothstep(0.,1.+d*.05,abs(abs(P.x)-armX)))*exp(-d/42.)*smoothstep(10.,16.,P.z)*smoothstep(.35,.7,fn2+fn*.3);
  foam+=arm*.8;
  float hh=hullHalf(P.z);
  float inside=smoothstep(-15.5,-12.,P.z)*(1.-smoothstep(11.,15.,P.z));
  float bowAmt=.55+.9*(1.-smoothstep(-12.,-2.,P.z));
  float hull=(1.-smoothstep(hh*.6,hh+1.1+.9*bowAmt,abs(P.x)))*inside*bowAmt;
  foam+=hull*smoothstep(.1,.6,fn2*.6+fn*.5+hull*.5);
  float bow=exp(-pow((P.z+10.5)/3.2,2.))*(1.-smoothstep(hh,hh+3.5,abs(P.x)));
  foam+=bow*smoothstep(.2,.6,fn2+fn*.4);
  foam+=smoothstep(.55,1.,w.x/(.8+.6*uWave))*.35*smoothstep(.45,.8,fn2);
  foam=clamp(foam*uFoam*(.25+.75*uSpeedN),0.,1.);
  vec3 foamCol=uFoamColor*(.3+.7*(ndl*uSunStrength+.35));
  col=mix(col,foamCol,foam*.92);

  float gd=length(P.xz);
  col+=uGlowColor*uGlow*exp(-gd*gd/400.)*(.4+.6*(1.-F))*(.7+.5*vnoise(q*.7+uTime*.4));

  vec3 fogCol=skyBase(normalize(vec3(-V.x,.02,-V.z)));
  col=mix(col,fogCol,1.-exp(-dist*uFog));
  if(any(isnan(col))||any(isinf(col))) col=fogCol;
  gl_FragColor=vec4(col,1.);
}`

export function Ocean() {
  const q = useStore((s) => s.quality)
  const geo = useMemo(() => buildGeometry(QUALITY[q].rings, QUALITY[q].seg), [q])
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        side: THREE.DoubleSide,
        uniforms: { ...U, ...W },
      }),
    [],
  )
  return <mesh geometry={geo} material={mat} frustumCulled={false} />
}
