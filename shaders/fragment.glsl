#ifdef GL_ES
precision mediump float;
#endif

//TODO que el fondo brille
//que se mueva para arriba y para abajo un toque
//agregar las cositas que le crecen al medio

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
#define dosPI 2.*PI

// RAYMARCHING BASICO DE UNA ESFERA

// VARIABLES GLOBALES
float det = 0.001;
float maxdist = 30.0;
const int maxsteps = 100;

vec3 objcol = vec3(0.0);
// FUNCIONES DE DISTANCIA PRIMITIVAS }

float sdVesicaSegment( in vec3 p, in vec3 a, in vec3 b, in float w )
{
  vec3  c = (a+b)*0.5;
  float l = length(b-a);
  vec3  v = (b-a)/l;
  float y = dot(p-c,v);
  vec2  q = vec2(length(p-c-y*v),abs(y));
    
  float r = 0.5*l;
  float d = 0.5*(r*r-w*w)/w;
  vec3  h = (r*q.x<d*(q.y-r)) ? vec3(0.0,r,0.0) : vec3(-d,0.0,d+w);
 
  return length(q-h.xy) - h.z;
}

float sdEllipsoid( vec3 p, vec3 r )
{
  float k0 = length(p/r);
  float k1 = length(p/(r*r));
  return k0*(k0-1.0)/k1;
}

float sdCapsule( vec3 p, vec3 a, vec3 b, float r )
{
  vec3 pa = p - a, ba = b - a;
  float h = clamp( dot(pa,ba)/dot(ba,ba), 0.0, 1.0 );
  return length( pa - ba*h ) - r;
}

float opSmoothUnion( float a, float b, float k )
{
  k *= 4.0;
  float h = max(k-abs(a-b),0.0);
  return min(a, b) - h*h*0.25/k;
}

float opSmoothSubtraction( float a, float b, float k )
{
  return -opSmoothUnion(a,-b,k);

  // k *= 4.0;
  // float h = max(k-abs(-a-b),0.0);
  // return max(-a, b) + h*h*0.25/k;
}

float opSmoothIntersection( float a, float b, float k )
{
  return -opSmoothUnion(-a,-b,k);

  // k *= 4.0;
  // float h = max(k-abs(a-b),0.0);
  // return max(a, b) + h*h*0.25/k;
}
mat2 rotate2d(float _angle){
    return mat2(cos(_angle),-sin(_angle),
                sin(_angle),cos(_angle));
}

//lo cambio para que la curva sea hacia adentro
vec3 opCheapBend(vec3 p, float bend)
{
  float k = bend; // or some other amount
  float c = cos(k*p.x);
  float s = sin(k*p.x);
  mat2  m = mat2(c,-s,s,c);
  vec2  r = m*p.xz;
  return vec3(r.x, p.y, r.y);
  //vec3 q = vec3(m*p.xy,p.z);
  //return q;
}

float sdRoundCone( vec3 p, vec3 a, vec3 b, float r1, float r2 )
{
  vec3  ba = b - a;
  float l2 = dot(ba,ba);
  float rr = r1 - r2;
  float a2 = l2 - rr*rr;
  float il2 = 1.0/l2;
    
  vec3 pa = p - a;
  float y = dot(pa,ba);
  float z = y - l2;
  //float x2 = dot2( pa*l2 - ba*y );
  float x2 = dot(pa*l2-ba*y, pa*l2-ba*y);
  float y2 = y*y*l2;
  float z2 = z*z*l2;

  // single square root!
  float k = sign(rr)*rr*rr*x2;
  if( sign(z)*a2*z2>k ) return  sqrt(x2 + z2)        *il2 - r2;
  if( sign(y)*a2*y2<k ) return  sqrt(x2 + y2)        *il2 - r1;
                        return (sqrt(x2*a2*il2)+y*rr)*il2 - r1;
}

// FUNCION DE ESTIMACION DE DISTANCIA
float de(vec3 p) 
{	
  	float tiempo = time * velocidad;
  
  	vec3 pf = p;
  
  	 //quiero intentar que el usuario rote un poco
  	float orientx = orientacion.x;
  	pf.xz *= rotate2d(-(orientx-.5)*3.);
  	float orienty = orientacion.y;
  	pf.yz *= rotate2d(-(orienty-.5)*3.);
  
	pf.xy *= rotate2d(tiempo);

	vec3 ppetal = pf;
  	//vec3 ppetal = p;
  
  	//ok lo q tengo q hacer al principio es dividir el espacio
  	float cantp = max(floor(cantidadPetalos*10.),1.);
  	float sector = dosPI / cantp;
  
  	//ppetal.z += sin(tiempo*2.)/1.5;
  	//ppetal.xy *= rotate2d(tiempo);
  
    float a = atan(ppetal.y, ppetal.x);
    a = mod(a+.5*sector, sector)-.5*sector;//se re corta hay q dividir a la mitad
    ppetal.xy = length(ppetal.xy) * vec2(cos(a), sin(a));

    ppetal.xz *= rotate2d(.5);
    ppetal = opCheapBend(ppetal, .1);
  
  	ppetal.xz *= rotate2d(.6);
  	//ppetal.y = abs(ppetal.y);
  	ppetal = opCheapBend(ppetal, .1);
  	ppetal.z += 0.17 * ppetal.y * ppetal.y; //z = 0.15*y^2, parabola
  	float chato = clamp(.1,surcos,1.) * 0.5;
  	float sesgo = 0.5;
  	float largo = 1.35;
  
  	ppetal.z /= chato;
  	ppetal.x /= largo;
  
  	//esto es para que se ensanche mas en la base
  	vec3 pw = ppetal;
	float xc = clamp(pw.x,.0,2.5);
	pw.x += sesgo*xc*(1.-xc/4.5);
  
  	float ancho2 = clamp(0., anchoPetalo, 1.) * 1.8;
  	float largo2 = clamp(0., largoPetalo, 1.) * 5.;
  
    float petalo = sdVesicaSegment(pw, vec3(.0), vec3(largo2,.0,.0), ancho2) * chato;
  
  	//surco
  	vec3 pr = ppetal;
	pr.z *= chato;
	float surco = sdRoundCone(pr, vec3(.0,.0,-.235), vec3(2.5,.0,-.75), .001, .5);

	float petalo2 = opSmoothSubtraction(surco, petalo, 0.05);
  
    //float petalo = sdVesicaSegment(ppetal, vec3(.0,.0,.0), vec3(4.,.0,.0), 1.5);
  	//float union1 = opSmoothUnion(petalo1, petalo2,0.01);
  
  	//coordenadas del petalo
  	//t va de 0 a 1 de la base a la punta
  	//s va por los costados
  
  	float ccolor1 = clamp(.0, cantidadColor1, 1.);
  	float t = clamp(ppetal.x/(ccolor1*6.),.0,1.);
  	float ccolor2 = clamp(.0, cantidadColor2, 1.);
	float s = ppetal.y/ccolor2*.8;
  
  	vec3 cBase  = colorBase;
	vec3 cPunta = colorPunta;   // rosa saturado
	vec3 cTallo = colorTallo;   // verde amarillento

  	//degrade de la base a la punta
	vec3 col = mix(cBase, cPunta, smoothstep(.13,.6, t)); 
  	//degrade verde centro
  	float ccolor3 = clamp(.0, cantidadColor3, 1.);
	float verde = (1. - smoothstep(.0,ccolor3*.5,t));
	col = mix(col, cTallo, verde);
  	//nervio central mas claro
	float nervio = exp(-s*s*50.) * smoothstep(.1,.4,t);
	col = mix(col, col+0.16, nervio);
  	//costados mas rosados
	col = mix(col, cPunta, smoothstep(.45, 1.3, abs(s)));

	//objcol = col;
  	vec3 colPetalo = col;
 
  	//filamentos siiii controlo la cantidad aca
  	float cantf = max(floor(cantidadFilamentos * 10.), 1.);
	float sf = dosPI / cantf;
	float af = atan(pf.y, pf.x);
	af = mod(af + .5*sf, sf) - .5*sf;
	vec3 ps = vec3(length(pf.xy) * vec2(cos(af), sin(af)), pf.z);

	float largoFil = 0.5 + clamp(largoFilamento,0.,1.)*3.;
  	float apertFil = aperturaFilamento * .5;
  	//normalizado para que mantenga el largo que le di
  	//maldita algebra
	vec3 dir = normalize(vec3(apertFil,0.,-1.));
	vec3 punta = dir*largoFil;
  
  	//es medio flashero pero el float que queda es tambien la distancia
	float filamento = sdCapsule(ps,vec3(0.),punta,.045);
	float antera = sdCapsule(ps, punta-dir*.38, punta, .1);
  
  	//distancia estambre
	float dEst = min(filamento, antera)*.7;
  	//distancia petalo
	float dPet = petalo2*.7;
  
  	if (dEst < dPet) { //estoy mas cerca del estambre que del petalo
    	if (antera < filamento) {
        	objcol = colorAntera; //estoy mas cerca de la antera
        } else {
        	objcol = colorFilamento; //estoy mas cerca del filamento
        }
	} else {
    	objcol = colPetalo; //es petalo je
	}
  
	return min(dPet, dEst);
    //return petalo2 * 0.5;
}

// FUNCION NORMAL
vec3 normal(vec3 p) 
{   
    vec2 d = vec2(0.0, det);
    return normalize(vec3(de(p + d.yxx), de(p + d.xyx), de(p + d.xxy)) - de(p));
}

// FUNCION SHADE
vec3 shade(vec3 p, vec3 dir) {
  
  	//el color del brillo mepa q deberia ser siempre brillante
  	float mx = max(max(colorBrillo.r, colorBrillo.g), colorBrillo.b);
  	vec3 cBrillo;
  	if (mx > .001) {
    	cBrillo = colorBrillo / mx;
	} else {
    	cBrillo = vec3(1.);
	}
    //vec3 cBrillo = (mx > .001) ? colorBrillo / mx : vec3(1.);
  
  	vec3 base = objcol;
  
    vec3 lightdir = normalize(vec3(1.5, 1.0, -1.0)); 
    vec3 col = objcol;
    vec3 n = normal(p);
    float diff = max(0.0, dot(lightdir, n));
    vec3 refl = reflect(dir, n);
    float spec = pow(max(0.0, dot(lightdir, refl)), 20.0);
    float amb = .1;
  	return base*(amb*2.+(diff*2.+cBrillo)*.3) + cBrillo*spec*.7;
    //return col*(amb + diff) + spec * 0.7;
}

// FUNCION DE RAYMARCHING
vec3 march(vec3 from, vec3 dir) 
{
    float d, td=0.0;
  	vec3 p, col = vec3(0.);
    //vec3 p, col;

    for (int i=0; i<maxsteps; i++) 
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
        col = mix(colorFondo1, colorFondo2, smoothstep(0.,.55, r));
        //col = mod(gl_FragCoord.y,10.0)*vec3(0.04,0.0,0.0);
    }
    return col;    
}

// MAIN
void main(void)
{
    vec2 uv = gl_FragCoord.xy/resolution.xy - 0.5; 
    uv.x *= resolution.x / resolution.y; 
    vec3 from = vec3(0.0, 0.0, -10.0);
    vec3 dir = normalize(vec3(uv, 1.0));
    vec3 col = march(from, dir);
    gl_FragColor = vec4(col, 1.0);
}
