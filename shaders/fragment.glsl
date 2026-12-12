#ifdef GL_ES
precision mediump float;
#endif

uniform float time;
uniform vec2 resolution;
uniform sampler2D backbuffer;

uniform float velocidad;

uniform float cantidadPetalos;

uniform float largoPetalo;
uniform float anchoPetalo;
uniform float surcos;

uniform vec3 colorBase;
uniform vec3 colorPunta;
uniform vec3 colorTallo;

uniform float cantidadColor1;
uniform float cantidadColor2;
uniform float cantidadColor3;

uniform float cantidadFilamentos;
uniform float largoFilamento;
uniform float aperturaFilamento;
uniform vec3  colorFilamento;
uniform vec3  colorAntera;

uniform vec2 orientacion;

uniform vec3 colorBrillo;
uniform vec3 colorFondo1;
uniform vec3 colorFondo2;

#define PI 3.14159265359
#define dosPI (2.0 * PI)

float det = 0.001;
float maxdist = 30.0;
const int maxsteps = 100;

// FUNCIONES DE DISTANCIA PRIMITIVAS (Inigo Quilez)

float sdVesicaSegment( in vec3 p, in vec3 a, in vec3 b, in float w )
{
  vec3  c = (a + b) * 0.5;
  float l = length(b - a);
  vec3  v = (b - a) / l;
  float y = dot(p - c, v);
  vec2  q = vec2(length(p - c - y * v), abs(y));

  float r = 0.5 * l;
  float d = 0.5 * (r * r - w * w) / w;
  vec3  h = (r * q.x < d * (q.y - r)) ? vec3(0.0, r, 0.0) : vec3(-d, 0.0, d + w);

  return length(q - h.xy) - h.z;
}

float sdEllipsoid( vec3 p, vec3 r )
{
  float k0 = length(p / r);
  float k1 = length(p / (r * r));
  return k0 * (k0 - 1.0) / k1;
}

float sdCapsule( vec3 p, vec3 a, vec3 b, float r )
{
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - r;
}

float opSmoothUnion( float a, float b, float k )
{
  k *= 4.0;
  float h = max(k - abs(a - b), 0.0);
  return min(a, b) - h * h * 0.25 / k;
}

float opSmoothSubtraction( float a, float b, float k )
{
  return -opSmoothUnion(a, -b, k);
}

float opSmoothIntersection( float a, float b, float k )
{
  return -opSmoothUnion(-a, -b, k);
}

mat2 rotate2d(float _angle)
{
  return mat2(cos(_angle), -sin(_angle),
              sin(_angle),  cos(_angle));
}

// Curva hacia adentro
vec3 opCheapBend(vec3 p, float bend)
{
  float k = bend;
  float c = cos(k * p.x);
  float s = sin(k * p.x);
  mat2  m = mat2(c, -s, s, c);
  vec2  r = m * p.xz;
  return vec3(r.x, p.y, r.y);
}

float sdRoundCone( vec3 p, vec3 a, vec3 b, float r1, float r2 )
{
  vec3  ba = b - a;
  float l2 = dot(ba, ba);
  float rr = r1 - r2;
  float a2 = l2 - rr * rr;
  float il2 = 1.0 / l2;

  vec3 pa = p - a;
  float y = dot(pa, ba);
  float z = y - l2;
  float x2 = dot(pa * l2 - ba * y, pa * l2 - ba * y);
  float y2 = y * y * l2;
  float z2 = z * z * l2;

  float k = sign(rr) * rr * rr * x2;
  if (sign(z) * a2 * z2 > k) return  sqrt(x2 + z2)          * il2 - r2;
  if (sign(y) * a2 * y2 < k) return  sqrt(x2 + y2)          * il2 - r1;
                             return (sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}

// EVALUACION DE DISTANCIA E ID DE MATERIAL (sin calcular gradientes de color por paso)
float evalScene(vec3 p, out int matId, out vec2 petalCoords)
{
  float tiempo = time * clamp(velocidad, 0.0, 1.5);

  vec3 pf = p;

  float orientx = orientacion.x;
  pf.xz *= rotate2d(-(orientx - 0.5) * 3.0);
  float orienty = orientacion.y;
  pf.yz *= rotate2d(-(orienty - 0.5) * 3.0);

  pf.xy *= rotate2d(tiempo);

  vec3 ppetal = pf;

  // Division polar del espacio para petalos (3 a 12)
  float cantp = max(floor(clamp(cantidadPetalos, 0.3, 1.2) * 10.0 + 0.5), 3.0);
  float sector = dosPI / cantp;

  float a = atan(ppetal.y, ppetal.x);
  a = mod(a + 0.5 * sector, sector) - 0.5 * sector;
  ppetal.xy = length(ppetal.xy) * vec2(cos(a), sin(a));

  ppetal.xz *= rotate2d(0.5);
  ppetal = opCheapBend(ppetal, 0.1);

  ppetal.xz *= rotate2d(0.6);
  ppetal = opCheapBend(ppetal, 0.1);
  ppetal.z += 0.17 * ppetal.y * ppetal.y;

  float chato = clamp(surcos, 0.2, 1.0) * 0.5;
  float sesgo = 0.5;
  float largo = 1.35;

  ppetal.z /= chato;
  ppetal.x /= largo;

  // Ensanchamiento cerca de la base
  vec3 pw = ppetal;
  float xc = clamp(pw.x, 0.0, 2.5);
  pw.x += sesgo * xc * (1.0 - xc / 4.5);

  // Limites seguros para que sdVesicaSegment nunca degenere (w < 0.5 * l)
  float largo2 = clamp(largoPetalo, 0.35, 1.0) * 5.0;
  float ancho2 = min(clamp(anchoPetalo, 0.2, 1.0) * 1.8, largo2 * 0.47);

  float petalo = sdVesicaSegment(pw, vec3(0.0), vec3(largo2, 0.0, 0.0), ancho2) * chato;

  // Surco central
  vec3 pr = ppetal;
  pr.z *= chato;
  float surco = sdRoundCone(pr, vec3(0.0, 0.0, -0.235), vec3(2.5, 0.0, -0.75), 0.001, 0.5);

  float petalo2 = opSmoothSubtraction(surco, petalo, 0.05);

  // Estambres (3 a 16)
  float cantf = max(floor(clamp(cantidadFilamentos, 0.3, 1.6) * 10.0 + 0.5), 3.0);
  float sf = dosPI / cantf;
  float af = atan(pf.y, pf.x);
  af = mod(af + 0.5 * sf, sf) - 0.5 * sf;
  vec3 ps = vec3(length(pf.xy) * vec2(cos(af), sin(af)), pf.z);

  float largoFil = 0.5 + clamp(largoFilamento, 0.0, 1.0) * 3.0;
  float apertFil = clamp(aperturaFilamento, 0.12, 1.6) * 0.5;
  vec3 dirF = normalize(vec3(apertFil, 0.0, -1.0));
  vec3 punta = dirF * largoFil;

  float filamento = sdCapsule(ps, vec3(0.0), punta, 0.045);
  float antera = sdCapsule(ps, punta - dirF * 0.38, punta, 0.1);

  float dEst = min(filamento, antera) * 0.7;
  float dPet = petalo2 * 0.65;

  if (dEst < dPet) {
    matId = (antera < filamento) ? 2 : 1;
  } else {
    matId = 0;
  }

  petalCoords = ppetal.xy;
  return min(dPet, dEst);
}

float de(vec3 p)
{
  int m;
  vec2 uv;
  return evalScene(p, m, uv);
}

// COLOR DEL PETALO (evaluado una sola vez al impactar)
vec3 getPetalColor(vec2 petalCoords)
{
  float ccolor1 = clamp(cantidadColor1, 0.15, 1.0);
  float t = clamp(petalCoords.x / (ccolor1 * 6.0), 0.0, 1.0);
  float ccolor2 = clamp(cantidadColor2, 0.15, 1.0);
  float s = petalCoords.y / ccolor2 * 0.8;

  // Degrade de base a punta
  vec3 col = mix(colorBase, colorPunta, smoothstep(0.13, 0.6, t));
  // Degrade verde centro
  float ccolor3 = clamp(cantidadColor3, 0.0, 1.0);
  float verde = (ccolor3 > 0.001) ? (1.0 - smoothstep(0.0, ccolor3 * 0.5, t)) : 0.0;
  col = mix(col, colorTallo, verde);
  // Nervio central mas claro
  float nervio = exp(-s * s * 50.0) * smoothstep(0.1, 0.4, t);
  col = mix(col, col + 0.16, nervio);
  // Costados
  col = mix(col, colorPunta, smoothstep(0.45, 1.3, abs(s)));

  return col;
}

// NORMAL (tetraedro de 4 muestras)
vec3 normal(vec3 p)
{
  vec2 e = vec2(1.0, -1.0) * 0.5773 * det;
  return normalize(
    e.xyy * de(p + e.xyy) +
    e.yyx * de(p + e.yyx) +
    e.yxy * de(p + e.yxy) +
    e.xxx * de(p + e.xxx)
  );
}

// SHADE
vec3 shade(vec3 p, vec3 dir)
{
  int matId;
  vec2 petalCoords;
  evalScene(p, matId, petalCoords);

  vec3 base;
  if (matId == 2) {
    base = colorAntera;
  } else if (matId == 1) {
    base = colorFilamento;
  } else {
    base = getPetalColor(petalCoords);
  }

  float mx = max(max(colorBrillo.r, colorBrillo.g), colorBrillo.b);
  vec3 cBrillo = (mx > 0.001) ? (colorBrillo / mx) : vec3(1.0);

  vec3 lightdir = normalize(vec3(1.5, 1.0, -1.0));
  vec3 n = normal(p);
  float diff = max(0.0, dot(lightdir, n));
  vec3 refl = reflect(dir, n);
  float spec = pow(max(0.0, dot(lightdir, refl)), 20.0);
  float amb = 0.1;

  return base * (amb * 2.0 + (diff * 2.0 + cBrillo) * 0.3) + cBrillo * spec * 0.7;
}

// RAYMARCHING
vec3 march(vec3 from, vec3 dir)
{
  float d = 0.0;
  float td = 0.0;
  vec3 p = from;
  vec3 col = vec3(0.0);

  for (int i = 0; i < maxsteps; i++)
  {
    p = from + td * dir;
    d = de(p);
    if (d < det || td > maxdist) break;
    td += d;
  }

  if (d < det)
  {
    p -= dir * det;
    col = shade(p, dir);
  }
  else
  {
    float r = length(dir.xy);
    col = mix(colorFondo1, colorFondo2, smoothstep(0.0, 0.55, r));
  }
  return col;
}

// MAIN
void main(void)
{
  vec2 uv = gl_FragCoord.xy / resolution.xy - 0.5;
  uv.x *= resolution.x / resolution.y;
  vec3 from = vec3(0.0, 0.0, -10.0);
  vec3 dir = normalize(vec3(uv, 1.0));
  vec3 col = march(from, dir);
  gl_FragColor = vec4(col, 1.0);
}
