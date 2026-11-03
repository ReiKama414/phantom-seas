import { WAVES } from './waves'

export const noiseGLSL = /* glsl */ `
float hash12(vec2 p){ vec3 p3=fract(vec3(p.xyx)*.1031); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
float vnoise(vec2 p){
  vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
  return mix(mix(hash12(i),hash12(i+vec2(1,0)),u.x), mix(hash12(i+vec2(0,1)),hash12(i+vec2(1,1)),u.x), u.y);
}
float fbm(vec2 p){
  float a=.5, s=0.;
  for(int i=0;i<4;i++){ s+=a*vnoise(p); p=p*2.03+vec2(17.1,9.7); a*=.5; }
  return s/.9375;
}
`

const wv = WAVES.map((w) => `vec4(${w.dx.toFixed(5)},${w.dz.toFixed(5)},${w.k.toFixed(5)},${w.amp.toFixed(4)})`).join(',')
const ws = WAVES.map((w) => w.w.toFixed(5)).join(',')

export const waveGLSL = /* glsl */ `
uniform float uTime; uniform float uTravel; uniform float uWave;
#define NW ${WAVES.length}
const vec4 WV[NW] = vec4[NW](${wv});
const float WS[NW] = float[NW](${ws});
// returns (height, dh/dx, dh/dz) in ship frame
vec3 waveEval(vec2 p){
  vec2 q = vec2(p.x, p.y - uTravel);
  float h=0.; vec2 d=vec2(0.);
  for(int i=0;i<NW;i++){
    vec4 w=WV[i]; float th=w.z*dot(w.xy,q)-WS[i]*uTime;
    float f=exp(sin(th)-1.);
    h+=w.w*(f-0.4658); d+=w.w*w.z*f*cos(th)*w.xy;
  }
  return vec3(h,d)*uWave;
}
`

export const skyGLSL = /* glsl */ `
uniform vec3 uSunDir, uSunColor, uZenith, uMid, uHorizon, uHorizonGlow;
uniform float uSunStrength, uDiscSize;
vec3 skyBase(vec3 d){
  float h=clamp(d.y,0.,1.);
  vec3 c=mix(uHorizon,uMid,smoothstep(0.,.22,h));
  c=mix(c,uZenith,smoothstep(.12,.85,h));
  float s=clamp(dot(d,uSunDir),0.,1.);
  c+=uHorizonGlow*pow(s,4.)*exp(-h*5.);
  c+=uSunColor*(pow(s,10.)*.22+pow(s,120.)*.5)*uSunStrength;
  c+=uSunColor*smoothstep(1.-uDiscSize,1.-uDiscSize*.6,s)*5.*uSunStrength;
  return c;
}
`

export const hullGLSL = /* glsl */ `
float hullHalf(float z){
  float t=clamp((13.-z)/26.,0.,1.);
  if(t<.38) return 4.2*(.74+.26*sin(t/.38*1.5708));
  float u=(t-.38)/.62; return 4.2*pow(max(cos(u*1.5708),0.),.9);
}
`
