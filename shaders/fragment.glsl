#ifdef GL_ES
precision mediump float;
#endif

uniform float time;
uniform vec2 resolution;
uniform float pixelStyle;
uniform sampler2D backbuffer;

uniform vec2 orientacion;
uniform float cantidadFlores;

// 3 tipos instanciados de flor:
// shape = (cantidadPetalos, largoPetalo, anchoPetalo, surcos)
// colorMix = (cantidadColor1, cantidadColor2, cantidadColor3, largoFilamento)
// stamen = (cantidadFilamentos, aperturaFilamento, 0.0, 0.0)
uniform vec4 uTipo0Shape;
uniform vec4 uTipo0ColorMix;
uniform vec4 uTipo0Stamen;
uniform vec3 uTipo0Base;
uniform vec3 uTipo0Punta;
uniform vec3 uTipo0Centro;
uniform vec3 uTipo0Filamento;
uniform vec3 uTipo0Antera;

uniform vec4 uTipo1Shape;
uniform vec4 uTipo1ColorMix;
uniform vec4 uTipo1Stamen;
uniform vec3 uTipo1Base;
uniform vec3 uTipo1Punta;
uniform vec3 uTipo1Centro;
uniform vec3 uTipo1Filamento;
uniform vec3 uTipo1Antera;

uniform vec4 uTipo2Shape;
uniform vec4 uTipo2ColorMix;
uniform vec4 uTipo2Stamen;
uniform vec3 uTipo2Base;
uniform vec3 uTipo2Punta;
uniform vec3 uTipo2Centro;
uniform vec3 uTipo2Filamento;
uniform vec3 uTipo2Antera;

uniform vec3 colorTallo;
uniform vec3 colorBrillo;
uniform vec3 colorFondo1;
uniform vec3 colorFondo2;

#define PI 3.14159265359
#define dosPI (2.0 * PI)
#define MAX_FLORES 7

float det = 0.0014;
const int maxsteps = 80;

// PRIMITIVAS SDF (Inigo Quilez)

float sdVesicaSegment(in vec3 p, in vec3 a, in vec3 b, in float w)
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

float sdCapsule(vec3 p, vec3 a, vec3 b, float r)
{
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - r;
}

float sdRoundCone(vec3 p, vec3 a, vec3 b, float r1, float r2)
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

float opSmoothUnion(float a, float b, float k)
{
  k *= 4.0;
  float h = max(k - abs(a - b), 0.0);
  return min(a, b) - h * h * 0.25 / k;
}

float opSmoothSubtraction(float a, float b, float k)
{
  return -opSmoothUnion(a, -b, k);
}

mat2 rotate2d(float _angle)
{
  return mat2(cos(_angle), -sin(_angle),
              sin(_angle),  cos(_angle));
}

vec3 opCheapBend(vec3 p, float bend)
{
  float c = cos(bend * p.x);
  float s = sin(bend * p.x);
  mat2  m = mat2(c, -s, s, c);
  vec2  r = m * p.xz;
  return vec3(r.x, p.y, r.y);
}

// Interseccion rayo-esfera para saltear pixeles de fondo sin hacer raymarching
vec2 intersectSphere(vec3 ro, vec3 rd, vec3 sc, float sr)
{
  vec3 oc = ro - sc;
  float b = dot(oc, rd);
  float c = dot(oc, oc) - sr * sr;
  float h = b * b - c;
  if (h < 0.0) return vec2(-1.0);
  h = sqrt(h);
  return vec2(-b - h, -b + h);
}

// Datos de las 7 instancias del ramo:
// posScale = (x, y, z, scale), rotType = (yaw, pitch, spinOffset, typeIndex)
void getFlowerInstance(int idx, out vec4 posScale, out vec4 rotType)
{
  if (idx == 0) {
    posScale = vec4(0.0, 2.35, 0.05, 0.44);
    rotType  = vec4(0.0, -0.95, 0.0, 0.0);
  } else if (idx == 1) {
    posScale = vec4(-1.90, 1.60, -0.35, 0.38);
    rotType  = vec4(0.58, -0.80, 0.7, 1.0);
  } else if (idx == 2) {
    posScale = vec4(1.90, 1.55, -0.30, 0.37);
    rotType  = vec4(-0.58, -0.80, 1.4, 2.0);
  } else if (idx == 3) {
    posScale = vec4(-1.05, 0.58, -1.55, 0.36);
    rotType  = vec4(0.32, -0.55, 2.1, 1.0);
  } else if (idx == 4) {
    posScale = vec4(1.10, 0.62, -1.50, 0.36);
    rotType  = vec4(-0.34, -0.56, 2.8, 2.0);
  } else if (idx == 5) {
    posScale = vec4(-1.45, 1.95, 1.45, 0.37);
    rotType  = vec4(0.48, -1.20, 0.4, 0.0);
  } else {
    posScale = vec4(1.45, 1.90, 1.45, 0.36);
    rotType  = vec4(-0.48, -1.20, 1.9, 1.0);
  }
}

void getTipoParams(int tipo, out vec4 shape, out vec4 colorMix, out vec4 stamen)
{
  if (tipo == 0) {
    shape = uTipo0Shape;
    colorMix = uTipo0ColorMix;
    stamen = uTipo0Stamen;
  } else if (tipo == 1) {
    shape = uTipo1Shape;
    colorMix = uTipo1ColorMix;
    stamen = uTipo1Stamen;
  } else {
    shape = uTipo2Shape;
    colorMix = uTipo2ColorMix;
    stamen = uTipo2Stamen;
  }
}

void getTipoColors(int tipo, out vec3 cBase, out vec3 cPunta, out vec3 cCentro, out vec3 cFil, out vec3 cAnt)
{
  if (tipo == 0) {
    cBase = uTipo0Base;
    cPunta = uTipo0Punta;
    cCentro = uTipo0Centro;
    cFil = uTipo0Filamento;
    cAnt = uTipo0Antera;
  } else if (tipo == 1) {
    cBase = uTipo1Base;
    cPunta = uTipo1Punta;
    cCentro = uTipo1Centro;
    cFil = uTipo1Filamento;
    cAnt = uTipo1Antera;
  } else {
    cBase = uTipo2Base;
    cPunta = uTipo2Punta;
    cCentro = uTipo2Centro;
    cFil = uTipo2Filamento;
    cAnt = uTipo2Antera;
  }
}

// Evalua una flor en su espacio local
// matPart: 0 = petalo, 1 = filamento, 2 = antera, 3 = caliz/tallo
float evalFlor(vec3 pf, vec4 shape, vec4 colorMix, vec4 stamen, out int matPart, out vec2 petalCoords)
{
  vec3 ppetal = pf;

  float cantp = max(floor(clamp(shape.x, 0.3, 1.2) * 10.0 + 0.5), 3.0);
  float sector = dosPI / cantp;

  float a = atan(ppetal.y, ppetal.x);
  a = mod(a + 0.5 * sector, sector) - 0.5 * sector;
  ppetal.xy = length(ppetal.xy) * vec2(cos(a), sin(a));

  ppetal.xz *= rotate2d(0.5);
  ppetal = opCheapBend(ppetal, 0.1);

  ppetal.xz *= rotate2d(0.6);
  ppetal = opCheapBend(ppetal, 0.1);
  ppetal.z += 0.17 * ppetal.y * ppetal.y;

  float chato = clamp(shape.w, 0.2, 1.0) * 0.5;
  float sesgo = 0.5;
  float largo = 1.35;

  ppetal.z /= chato;
  ppetal.x /= largo;

  vec3 pw = ppetal;
  float xc = clamp(pw.x, 0.0, 2.5);
  pw.x += sesgo * xc * (1.0 - xc / 4.5);

  float largo2 = clamp(shape.y, 0.5, 0.9) * 5.0;
  float ancho2 = min(clamp(shape.z, 0.2, 1.0) * 1.8, largo2 * 0.47);

  float petalo = sdVesicaSegment(pw, vec3(0.0), vec3(largo2, 0.0, 0.0), ancho2) * chato;

  vec3 pr = ppetal;
  pr.z *= chato;
  float surco = sdRoundCone(pr, vec3(0.0, 0.0, -0.235), vec3(2.5, 0.0, -0.75), 0.001, 0.5);
  float petalo2 = opSmoothSubtraction(surco, petalo, 0.05);

  // Estambres (3 a 10)
  float cantf = max(floor(clamp(stamen.x, 0.3, 1.0) * 10.0 + 0.5), 3.0);
  float sf = dosPI / cantf;
  float af = atan(pf.y, pf.x);
  af = mod(af + 0.5 * sf, sf) - 0.5 * sf;
  vec3 ps = vec3(length(pf.xy) * vec2(cos(af), sin(af)), pf.z);

  float largoFil = 0.5 + clamp(colorMix.w, 0.0, 1.0) * 3.0;
  float apertFil = clamp(stamen.y, 0.12, 0.5) * 0.5;
  vec3 dirF = normalize(vec3(apertFil, 0.0, -1.0));
  vec3 punta = dirF * largoFil;

  float filamento = sdCapsule(ps, vec3(0.0), punta, 0.045);
  float antera = sdCapsule(ps, punta - dirF * 0.38, punta, 0.1);

  // Caliz verde detras de la flor para unir con el tallo
  float caliz = sdRoundCone(pf, vec3(0.0, 0.0, 0.85), vec3(0.0, 0.0, -0.05), 0.22, 0.46);

  float dEst = min(filamento, antera) * 0.7;
  float dPet = petalo2 * 0.65;
  float dCal = caliz * 0.8;

  float dBest = dPet;
  matPart = 0;

  if (dEst < dBest) {
    dBest = dEst;
    matPart = (antera < filamento) ? 2 : 1;
  }
  if (dCal < dBest) {
    dBest = dCal;
    matPart = 3;
  }

  petalCoords = ppetal.xy;
  return dBest;
}

// EVALUACION DE LA ESCENA EN ESPACIO LOCAL DEL RAMO (ya rotado en main)
// matId: 0=petalo, 1=filamento, 2=antera, 3=tallo/caliz
float evalScene(vec3 pb, out int matId, out int hitTipo, out vec2 localCoords)
{
  int count = int(clamp(cantidadFlores, 3.0, 7.0) + 0.5);

  float dMin = 100.0;
  matId = 0;
  hitTipo = 0;
  localCoords = vec2(0.0);

  // 1. Flores primero (con Bounding Spheres ajustadas al largo de petalo)
  for (int i = 0; i < MAX_FLORES; i++) {
    if (i >= count) break;

    vec4 posScale, rotType;
    getFlowerInstance(i, posScale, rotType);
    int tipo = int(rotType.w + 0.5);

    vec4 shape, colorMix, stamen;
    getTipoParams(tipo, shape, colorMix, stamen);

    float boundR = posScale.w * (1.15 + clamp(shape.y, 0.5, 0.9) * 4.55);
    float dBound = length(pb - posScale.xyz) - boundR;
    if (dBound < dMin) {
      vec3 pf = (pb - posScale.xyz) / posScale.w;
      pf.xz *= rotate2d(rotType.x);
      pf.yz *= rotate2d(rotType.y);
      pf.xy *= rotate2d(rotType.z);

      int partId;
      vec2 pCoords;
      float dFlor = evalFlor(pf, shape, colorMix, stamen, partId, pCoords) * posScale.w;

      if (dFlor < dMin) {
        dMin = dFlor;
        matId = partId;
        hitTipo = tipo;
        localCoords = pCoords;
      }
    }
  }

  // 2. Tallos curvos solo si el cilindro envolvente esta mas cerca que la mejor flor
  float dStemCyl = max(length(pb.xz) - 2.05, abs(pb.y + 0.675) - 2.925);
  if (dStemCyl < dMin) {
    vec3 knot = vec3(0.0, -1.85, 0.0);
    for (int i = 0; i < MAX_FLORES; i++) {
      if (i >= count) break;

      vec4 posScale, rotType;
      getFlowerInstance(i, posScale, rotType);

      float calyxDist = 0.72 * posScale.w;
      float z1 = calyxDist * cos(rotType.y);
      vec3 calyxTipOffset = vec3(z1 * sin(rotType.x), calyxDist * sin(rotType.y), z1 * cos(rotType.x));
      vec3 stemStart = posScale.xyz + calyxTipOffset;
      vec3 stemMid = mix(stemStart, knot, 0.52) + vec3(posScale.x * 0.10, -0.15, posScale.z * 0.10);
      vec3 stemEnd = vec3(posScale.x * 0.12, -3.45, posScale.z * 0.12);

      float dStemA = sdCapsule(pb, stemStart, stemMid, 0.072);
      float dStemB = sdCapsule(pb, stemMid, stemEnd, 0.062);
      float dStem = opSmoothUnion(dStemA, dStemB, 0.16);

      if (dStem < dMin) {
        dMin = dStem;
        matId = 3;
      }
    }
  }

  return dMin;
}

float de(vec3 p)
{
  int m, t;
  vec2 uv;
  return evalScene(p, m, t, uv);
}

vec3 getPetalColor(int tipo, vec2 petalCoords)
{
  vec4 shape, colorMix, stamen;
  getTipoParams(tipo, shape, colorMix, stamen);

  vec3 cBase, cPunta, cCentro, cFil, cAnt;
  getTipoColors(tipo, cBase, cPunta, cCentro, cFil, cAnt);

  float ccolor1 = clamp(colorMix.x, 0.15, 1.0);
  float t = clamp(petalCoords.x / (ccolor1 * 6.0), 0.0, 1.0);
  float ccolor2 = clamp(colorMix.y, 0.15, 1.0);
  float s = petalCoords.y / ccolor2 * 0.8;

  vec3 col = mix(cBase, cPunta, smoothstep(0.13, 0.6, t));
  float ccolor3 = clamp(colorMix.z, 0.0, 1.0);
  float centro = (ccolor3 > 0.001) ? (1.0 - smoothstep(0.0, ccolor3 * 0.5, t)) : 0.0;
  col = mix(col, cCentro, centro);

  float nervio = exp(-s * s * 50.0) * smoothstep(0.1, 0.4, t);
  col = mix(col, col + 0.16, nervio);
  col = mix(col, cPunta, smoothstep(0.45, 1.3, abs(s)));
  return col;
}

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

vec3 shade(vec3 p, vec3 dir, vec3 lightdir)
{
  int matId, hitTipo;
  vec2 localCoords;
  evalScene(p, matId, hitTipo, localCoords);

  vec3 cBase, cPunta, cCentro, cFil, cAnt;
  getTipoColors(hitTipo, cBase, cPunta, cCentro, cFil, cAnt);

  vec3 base;
  if (matId == 0) {
    base = getPetalColor(hitTipo, localCoords);
  } else if (matId == 1) {
    base = cFil;
  } else if (matId == 2) {
    base = cAnt;
  } else {
    base = colorTallo;
  }

  float mx = max(max(colorBrillo.r, colorBrillo.g), colorBrillo.b);
  vec3 cBrillo = (mx > 0.001) ? (colorBrillo / mx) : vec3(1.0);

  vec3 n = normal(p);
  float diff = max(0.0, dot(lightdir, n));
  vec3 refl = reflect(dir, n);
  float spec = pow(max(0.0, dot(lightdir, refl)), 20.0);
  float amb = 0.1;

  return base * (amb * 2.0 + (diff * 2.0 + cBrillo) * 0.3) + cBrillo * spec * 0.7;
}

vec3 march(vec3 from, vec3 dir, vec3 dirWorld, vec3 lightdir)
{
  // Esfera envolvente global del ramo: si el rayo no la toca, 0 pasos de raymarching
  vec2 bounds = intersectSphere(from, dir, vec3(0.0, 0.4, 0.0), 4.75);
  if (bounds.y < 0.0) {
    float r = length(dirWorld.xy);
    return mix(colorFondo1, colorFondo2, smoothstep(0.0, 0.55, r));
  }

  float td = max(0.0, bounds.x);
  float tMax = bounds.y;
  float d = det + 1.0;
  vec3 p = from;

  for (int i = 0; i < maxsteps; i++) {
    p = from + td * dir;
    d = de(p);
    if (d < det || td > tMax) break;
    td += d;
  }

  if (d < det) {
    p -= dir * det;
    return shade(p, dir, lightdir);
  }

  float r = length(dirWorld.xy);
  return mix(colorFondo1, colorFondo2, smoothstep(0.0, 0.55, r));
}

void main(void)
{
  vec2 uv = gl_FragCoord.xy / resolution.xy - 0.5;
  uv.x *= resolution.x / resolution.y;

  vec3 dirWorld = normalize(vec3(uv, 1.35));

  // Rotacion de camara calculada una sola vez por pixel (en vez de en cada paso del march)
  float ax = -(orientacion.x - 0.5) * 4.2;
  float ay = -(orientacion.y - 0.5) * 2.2;
  mat2 rx = rotate2d(ax);
  mat2 ry = rotate2d(ay);

  vec3 from = vec3(0.0, 0.0, -12.6);
  from.xz *= rx;
  from.yz *= ry;

  vec3 dir = dirWorld;
  dir.xz *= rx;
  dir.yz *= ry;

  vec3 lightdir = normalize(vec3(1.5, 1.0, -1.0));
  lightdir.xz *= rx;
  lightdir.yz *= ry;

  vec3 col = march(from, dir, dirWorld, lightdir);
  if (pixelStyle > 0.001) {
    float levels = mix(32.0, 6.0, pixelStyle);
    vec3 quantized = floor(clamp(col, 0.0, 1.0) * (levels - 1.0) + 0.5) / (levels - 1.0);
    col = mix(col, quantized, pixelStyle);
  }
  gl_FragColor = vec4(col, 1.0);
}
