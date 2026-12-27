{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const M = window.MARCA, raiz = document.documentElement;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const paso = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const segm = (a, b, v) => clamp((v - a) / (b - a));
const ventana = (a, b, c, d, v) => paso(a, b, v) * (1 - paso(c, d, v));

// ---------- contenido desde marca.js ----------
if (M.demo && M.aviso) { $("#demo").textContent = M.aviso; $("#demo").hidden = false; }
let COL, G;
function paleta(i) {
  const P = M.paletas[i]; Object.assign(M, { acento: P.acento, tono: P.tono });
  for (const k of ["acento", "fondo", "papel"]) raiz.style.setProperty("--" + k, P[k]);
  COL = [1, 3, 5].map(n => parseInt(P.acento.slice(n, n + 2), 16) / 255 * .8 + .14);
  if (G) { gl.deleteTexture(G.titulo.t); G.titulo = titulo(); }
  $$("#paletas button").forEach((b, n) => b.setAttribute("aria-pressed", n === i));
}
if (M.verPaletas) {
  M.paletas.forEach((P, i) => { const b = document.createElement("button"); b.type = "button"; b.textContent = P.nombre; b.style.setProperty("--c", P.acento); b.addEventListener("click", () => paleta(i)); $("#paletas").append(b); });
  $("#paletas").hidden = false;
}
paleta(0);
for (const e of $$("[data-t]")) e.textContent = e.dataset.t.split(".").reduce((o, k) => o[k], M);
const areas = M.areas.slice(0, 5);
areas.forEach((a, i) => {
  const s = document.createElement("section"), h = document.createElement("h3"), u = document.createElement("ul");
  s.className = "area"; s.id = "area-" + (i + 1);
  s.dataset.de = PLANOS[6 + i].p - .012; s.dataset.a = PLANOS[6 + i].p + .012;
  h.textContent = a.nombre; if (a.nombre === a.palabra) h.className = "rep";
  u.append(...a.destacados.map(t => Object.assign(document.createElement("li"), { textContent: t })));
  const b = Object.assign(document.createElement("a"), { className: "boton", href: "#frase", textContent: a.ensayos.length > 1 ? `Ver los ${a.ensayos.length} ensayos` : "Cotizar" });
  b.dataset.area = i; s.append(h, u, b); $("#areas").append(s);
});

// ---------- dibujos de medición (cuadro 4) ----------
const linea = (x1, y1, x2, y2, c = "") => `<path class="${c}" pathLength="1" d="M${x1} ${y1}L${x2} ${y2}"/>`;
{
  let m = "";
  for (let i = 0; i < 5; i++) { const v = 50 + i * 75; m += linea(v, -20, v, 420) + linea(-20, v, 420, v); }
  for (const [x, y, a, b] of [[50, 50, 1, 1], [350, 50, -1, 1], [50, 350, 1, -1], [350, 350, -1, -1]])
    m += `<path class="b" pathLength="1" d="M${x + a * 42} ${y}H${x}V${y + b * 42}"/><path class="b" pathLength="1" d="M${200 + (x - 200) * .36 + a * 18} ${200 + (y - 200) * .36}h${-a * 18}v${b * 18}"/>`;
  $("#mira").innerHTML = m + `<path class="s" d="M-20 0H420"/>`;
  $("#mira").querySelectorAll("path:not(.b):not(.s)").forEach(e => e.style.strokeOpacity = .35);
  let d = `<circle r="100" pathLength="1"/><circle r="84" pathLength="1"/><circle r="46" pathLength="1"/>`;
  for (let i = 0; i < 90; i++) { const a = i * Math.PI / 45, r = i % 5 ? 79 : 74; d += linea(84 * Math.cos(a), 84 * Math.sin(a), r * Math.cos(a), r * Math.sin(a)); }
  $("#dial").innerHTML = d + `<g class="ag"><path d="M0 16V-72"/><circle r="4"/></g>`;
}
const trazos = $$("#mira path:not(.s),#dial circle[pathLength],#dial>path");
trazos.forEach(e => e.style.strokeDasharray = 1);

// ---------- matrices ----------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], largo = a => Math.hypot(...a);
const norm = a => { const l = largo(a) || 1; return a.map(v => v / l); };
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const por = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const modelo = (x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) => { const c = Math.cos(ry), s = Math.sin(ry); return new Float32Array([c * sx, 0, -s * sx, 0, 0, sy, 0, 0, s * sz, 0, c * sz, 0, x, y, z, 1]); };
const ladear = (m, x, y, r) => { const c = Math.cos(r), s = Math.sin(r); return por(new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, x - c * x + s * y, y - s * x - c * y, 0, 1]), m); };
const FOV = Math.tan(17.5 * Math.PI / 180);

// ---------- cámara: curva suave que pasa por todos los planos ----------
function camara(p) {
  const K = PLANOS, vertical = innerWidth <= 760 || innerWidth < innerHeight;
  let i = 0; while (i < K.length - 2 && p > K[i + 1].p) i++;
  const h = K[i + 1].p - K[i].p, t = clamp((p - K[i].p) / h), t2 = t * t, t3 = t2 * t;
  const val = f => {
    const v = j => f(K[clamp(j, 0, K.length - 1)]), P = j => K[clamp(j, 0, K.length - 1)].p;
    const pend = j => {                                  // tangente monótona: nunca se pasa de largo
      if (j <= 0 || j >= K.length - 1) return 0;
      const a = (v(j) - v(j - 1)) / (P(j) - P(j - 1)), b = (v(j + 1) - v(j)) / (P(j + 1) - P(j));
      return a * b <= 0 ? 0 : 2 * a * b / (a + b);
    };
    return (2 * t3 - 3 * t2 + 1) * v(i) + (t3 - 2 * t2 + t) * h * pend(i) + (3 * t2 - 2 * t3) * v(i + 1) + (t3 - t2) * h * pend(i + 1);
  };
  const v3 = n => [0, 1, 2].map(k => val(o => o[n][k]));
  const pos = v3("pos"), ver = v3("ver"), enc = [0, 1].map(k => val(o => (vertical ? o.encM : o.enc)[k]));
  const asp = innerWidth / alto(), falta = val(o => o.ancho) / (2 * FOV * asp), d = largo(sub(pos, ver));
  if (falta > d) { const u = norm(sub(pos, ver)); for (let k = 0; k < 3; k++) pos[k] = ver[k] + u[k] * falta; }
  return { pos, ver, enc, asp, cuadro: K[t > .5 ? i + 1 : i].cuadro };
}
const lienzo = $("#escena"), alto = () => lienzo.clientHeight || innerHeight;

// ---------- WebGL ----------
const gl = window.MEDIA && lienzo.getContext("webgl2", { antialias: true, alpha: false, preserveDrawingBuffer: false });
const COMUN = `#version 300 es
precision highp float;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ruido(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return ruido(p)*.5+ruido(p*2.1)*.25+ruido(p*4.3)*.125+ruido(p*8.7)*.0625;}
`;
function programa(vs, fs) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const o = gl.createShader(t); gl.shaderSource(o, COMUN + s); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o));
    gl.attachShader(p, o);
  }
  ["a", "b", "c"].forEach((n, i) => gl.bindAttribLocation(p, i, n));
  gl.linkProgram(p);
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
  return { p, u };
}
function malla(...listas) {                              // cada lista: [datos, componentes]
  const v = gl.createVertexArray(); gl.bindVertexArray(v);
  listas.forEach(([d, n], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); });
  return { v, n: listas[0][0].length / listas[0][1] };
}
function textura(src, repetir) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
  const af = gl.getExtension("EXT_texture_filter_anisotropic"); if (af) gl.texParameterf(gl.TEXTURE_2D, af.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  for (const e of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, e, repetir ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE);
  return t;
}
function letrero(lineas) {                               // tipografía dentro de la escena
  const c = document.createElement("canvas"), x = c.getContext("2d"), T = 220;
  const fuente = l => l.cursiva ? `italic 400 ${T * 1.14}px "Instrument Serif", Georgia, serif` : `800 ${T}px "Archivo", "Arial Black", sans-serif`;
  const poner = l => { x.font = fuente(l); if ("fontStretch" in x) x.fontStretch = l.cursiva ? "normal" : "expanded"; if ("letterSpacing" in x) x.letterSpacing = l.cursiva ? "-4px" : "-8px"; };
  const w = Math.max(...lineas.map(l => { poner(l); return x.measureText(l.texto).width; }));
  c.width = Math.ceil(w) + 40; c.height = Math.ceil(T * (1.18 + (lineas.length - 1) * .95) + 20);
  lineas.forEach((l, i) => { poner(l); x.fillStyle = l.cursiva ? M.acento : "#f3f0e7"; x.fillText(l.texto, 12, T * (.9 + i * .95)); });
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); const t = textura(c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  return { t, asp: c.width / c.height };
}

const titulo = () => letrero([{ texto: M.titulo[0] }, { texto: M.titulo[1], cursiva: true }]);
const SUELO = -.735, OBRA = [6, -3.2];
async function preparar() {
  const img = async n => { const i = new Image(); i.src = MEDIA[n]; await i.decode(); return i; };
  const [r1, r2, ra, mu, ma, mc, ho] = await Promise.all(["roca-1", "roca-2", "roca-aux", "muestras", "muestras-aux", "macro", "hormigon"].map(img));
  await Promise.race([Promise.all([document.fonts.load(`800 40px "Archivo"`), document.fonts.load(`italic 40px "Instrument Serif"`)]).catch(() => 0), new Promise(r => setTimeout(r, 2500))]);

  const rej = [], N = 110;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) rej.push((x + a) / N, (y + b) / N);
  // obra: cajas de hormigón y armadura
  const cajas = [[0, .16, 0, 1.75, .32, 1.75], [0, .9, 0, .42, 1.16, .42], [0, 1.28, 0, 2.1, .26, .3], [0, 1.28, 0, .3, .26, 2.1]];
  const cp = [], cn = [];
  for (const [x, y, z, w, h, d] of cajas) for (const [e, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
    const n = [0, 0, 0]; n[e] = s; const u = (e + 1) % 3, v = (e + 2) % 3;
    for (const [a, b] of s > 0 ? [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]] : [[-1, -1], [1, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]]) {
      const q = [0, 0, 0]; q[e] = s; q[u] = a; q[v] = b;
      cp.push(x + q[0] * w / 2, y + q[1] * h / 2, z + q[2] * d / 2); cn.push(...n);
    }
  }
  const seg = [], S = (...s) => seg.push(s), k = .155;
  for (let i = -4; i <= 4; i++) { const v = i * .2; S(v, .08, -.8, v, .08, .8); S(-.8, .1, v, .8, .1, v); S(v, .1, .8, v, .27, .8); S(v, .1, -.8, v, .27, -.8); S(.8, .1, v, .8, .27, v); }
  for (const x of [-k, 0, k]) for (const z of [-k, 0, k]) if (x || z) S(x, .08, z, x, 1.72, z);
  for (let y = .4; y < 1.62; y += .11) { S(-k, y, -k, k, y, -k); S(k, y, -k, k, y, k); S(k, y, k, -k, y, k); S(-k, y, k, -k, y, -k); }
  for (const y of [1.19, 1.37]) for (const v of [-.1, .1]) { S(-1.16, y, v, 1.16, y, v); S(v, y, -1.16, v, y, 1.16); }
  for (let i = -6; i <= 6; i++) if (Math.abs(i) > 1) { const v = i * .16; for (const [a, b, c, d] of [[1.19, -.1, 1.37, -.1], [1.37, -.1, 1.37, .1], [1.37, .1, 1.19, .1], [1.19, .1, 1.19, -.1]]) { S(v, a, b, v, c, d); S(b, a, v, d, c, v); } }
  const la = [], lb = [], lc = [];
  for (const [a, b, c, d, e, f] of seg) for (const [s, l] of [[0, -1], [1, -1], [1, 1], [0, -1], [1, 1], [0, 1]]) { la.push(a, b, c); lb.push(d, e, f); lc.push(s, l, Math.min(b, e) / 1.72); }
  const polvo = []; let az = 7; const rnd = () => (az = az * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 520; i++) polvo.push(rnd() * 11 - 2.6, rnd() * 2.6 - .72, rnd() * 9 - 5);

  // interior de la fractura: una pared rugosa que nace en el borde de cada mitad y entra en la roca
  const lz = document.createElement("canvas"); lz.width = 650; lz.height = 525;
  const lx = lz.getContext("2d", { willReadFrequently: true }); lx.drawImage(ra, 0, 0);
  const px = lx.getImageData(0, 0, 650, 525).data, en = (x, y, c) => px[(y * 650 + x) * 4 + c];
  const borde = lado => {
    const o = [];
    for (let y = lado ? 128 : 112; y <= (lado ? 462 : 456); y += 2) {
      let x = -1;
      if (lado) { for (let i = 200; i < 400; i++) if (en(i, y, 1) > 128) { x = i; break; } } else for (let i = 330; i > 100; i--) if (en(i, y, 2) > 215) { x = i; break; }
      if (x < 0) continue;
      let h = 0; for (let k = 0; k < 9; k++) h += en(clamp(x + (lado ? 3 : -3) * k, 0, 649), y, 0) / 9;
      o.push([x / 650, y / 525, h / 255]);
    }
    return o;
  };
  const pared = lado => {
    const B = borde(lado), a = [], b = [], c = [], F = 26, n = B.length - 1;
    const liso = B.map((_, i) => [0, 2, 1].map(e => { let s = 0, w = 0; for (let k = -16; k <= 16; k++) { const q = B[clamp(i + k, 0, n)], g = Math.exp(-k * k / 90); s += q[e] * g; w += g; } return s / w; }));
    for (let i = 0; i < n; i++) for (let k = 0; k < F; k++) for (const [u, v] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) { const q = B[i + u], l = liso[i + u]; a.push(...q); b.push((k + v) / F, (i + u) / n, lado ? 1 : -1); c.push(l[0], l[1], l[2]); }
    return malla([a, 3], [b, 3], [c, 3]);
  };
  const grietaD = borde(1), esq = [[], [], []], bocanada = [];
  for (let i = 0; i < 80; i++) {                         // esquirlas: tetraedros irregulares
    const q = grietaD[Math.floor(rnd() * grietaD.length)], t = Math.pow(rnd(), 4) * .017 + .003, s = rnd() * 100, espera = Math.max(0, (q[1] - .24) * .3 + rnd() * .3);
    const V = [[1, .2, .1], [-.8, .7, .3], [-.3, -.9, .5], [.1, .1, -1]].map(p => p.map((c, e) => (c + (rnd() - .5) * 1.3) * t * [1.2, .75, 1][e]));
    for (const f of [[0, 1, 2], [0, 2, 3], [0, 3, 1], [1, 3, 2]]) for (const k of f) { esq[0].push(...V[k]); esq[1].push(...q); esq[2].push(s, espera, t); }
  }
  for (let i = 0; i < 150; i++) { const q = grietaD[Math.floor(rnd() * grietaD.length)]; bocanada.push(q[0] + (rnd() - .5) * .02, q[1], rnd()); }

  const luz = `uniform vec2 raton;vec3 luzDe(float z){return normalize(vec3(-.55+raton.x*.9,.6+raton.y*.7,z));}`;
  G = {
    cuad: malla([[0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1], 2]), rej: malla([rej, 2]), cajas: malla([cp, 3], [cn, 3]), lin: malla([la, 3], [lb, 3], [lc, 3]), polvo: malla([polvo, 3]), paredes: [pared(0), pared(1)], esq: malla(...esq.map(e => [e, 3])), boc: malla([bocanada, 3]),
    t: { r1: textura(r1), r2: textura(r2), ra: textura(ra), mu: textura(mu), ma: textura(ma), mc: textura(mc), ho: textura(ho, true) },
    titulo: titulo(), palabras: areas.map(a => letrero([{ texto: a.palabra }])),
    // fondo + piso en una sola pasada, por rayo de cámara
    fondo: programa(`in vec2 a;out vec2 q;void main(){q=a*2.-1.;gl_Position=vec4(q,1,1);}`, `in vec2 q;out vec4 o;
      uniform vec3 cam,dx,dy,dz;uniform vec2 enc;uniform float asp,tv,hondo;uniform vec3 tono;uniform vec4 som[8];
      void main(){vec3 r=normalize(dz+dx*(q.x-enc.x)*asp*tv+dy*(q.y-enc.y)*tv);
      vec3 c=mix(vec3(.168,.170,.180),vec3(.086,.088,.096),smoothstep(-.14,.4,r.y));
      c*=1.-.35*smoothstep(.0,.9,abs(r.x));
      if(r.y<-.001){float t=(${SUELO.toFixed(3)}-cam.y)/r.y;vec3 p=cam+r*t;float n=fbm(p.xz*7.)+.35*fbm(p.xz*46.);
        vec3 s=vec3(.272,.274,.285)*(.72+.42*n);s*=mix(.62,1.18,mix(smoothstep(3.6,-1.2,p.x-p.z*.25),.8,smoothstep(2.5,5.5,p.x)));
        for(int i=0;i<8;i++){vec2 d=(p.xz-som[i].xy);d.x=d.x>0.?d.x/1.75:d.x;d/=vec2(som[i].z,som[i].z*(i<2?.36:.62));s*=1.-som[i].w*.9*exp(-dot(d,d)*1.5);}
        c=mix(s,c,smoothstep(2.5,9.5,t));}
      c*=(1.-hondo*.86)*tono;o=vec4(c+(hash(gl_FragCoord.xy)-.5)*.012,1);}`),
    // foto con relieve: roca, muestras y macro
    relieve: programa(`in vec2 a;out vec2 uv;out vec3 nn;uniform mat4 vp,m;uniform sampler2D aux;uniform vec4 rc;uniform float prof,conAux,modo;
      float H(vec2 p){return textureLod(aux,rc.xy+clamp(p,.002,.998)*rc.zw,modo<.5?3.:1.).r;}
      void main(){uv=a;float h=conAux>.5?H(a):0.;float e=.016;nn=conAux>.5?vec3(H(a-vec2(e,0))-H(a+vec2(e,0)),H(a+vec2(0,e))-H(a-vec2(0,e)),.1):vec3(0,0,1);
      gl_Position=vp*m*vec4(a.x-.5,.5-a.y,h*prof,1);}`, `in vec2 uv;in vec3 nn;out vec4 o;uniform sampler2D c1,c2,aux;uniform vec4 rc;uniform float lado,grieta,vis,modo,brillo;${luz}
      float L(vec2 p){return dot(textureLod(c1,p,1.2).rgb,vec3(.33));}
      void main(){vec2 t=rc.xy+uv*rc.zw;vec4 x=texture(aux,t);vec3 c=texture(c1,t).rgb;float al=1.;
      if(modo<.5){float f=grieta*1.5-.25-uv.y;float k=smoothstep(-.03,.03,f+(ruido(uv*40.)-.5)*.1);c=mix(c,texture(c2,t).rgb,k);
        al=lado>.5?x.g:mix(smoothstep(.12,.45,x.b),smoothstep(.76,.93,x.b),k);}
      else if(modo<1.5)al=x.g*smoothstep(-.12,.12,vis*1.24-.12-ruido(uv*vec2(34.,28.))*.999+.0);
      else{vec2 b=abs(uv-.5)*2.;al=vis*smoothstep(1.04,.5,length(b*vec2(1.,.96))+(fbm(uv*9.)-.45)*.3)*smoothstep(1.,.8,b.x)*smoothstep(1.,.8,b.y)*(1.-lado*smoothstep(.62,.86,uv.x));}
      vec2 px=vec2(.0016);vec3 n=normalize(normalize(nn)+vec3(L(t-vec2(px.x,0))-L(t+vec2(px.x,0)),L(t+vec2(0,px.y))-L(t-vec2(0,px.y)),0)*3.2);
      float d=max(dot(n,luzDe(.62)),0.),s=pow(max(dot(n,normalize(luzDe(.5)+vec3(0,0,1))),0.),26.);
      c*=mix(1.,.5+d*.95,modo<1.5&&modo>.5?.45:.72);c+=s*.1*vec3(1.,.92,.78)*smoothstep(.12,.5,c.g);
      if(modo<1.5&&modo>.5)al*=min(1.,vis*4.);
      if(al<.02)discard;o=vec4(c*brillo*al,al);}`),
    pared: programa(`in vec3 a,b,c;out vec3 nn;out vec2 t,u;uniform mat4 vp,m;uniform float prof;
      // relieve continuo en unidades de la roca; la normal sale de su pendiente, así no se ven láminas
      float R(vec2 p){return (ruido(p*4.)-.5)*.085+(ruido(p*9.+7.)-.5)*.036+(ruido(p*21.+3.)-.5)*.011;}
      void main(){float d=b.x,l=smoothstep(0.,.07,d),y=mix(a.y,c.z,l);vec2 k=vec2(y,d*.55);float e=.012,n=R(k),v=smoothstep(0.,.14,d);
      vec3 p=vec3(mix(a.x,c.x,l)-.5,.5-y,mix(a.z,c.y,l)*prof-.004);
      p.x+=d*.022+n*v*.6; // misma superficie en ambas mitades: lo que sale en una entra en la otra
      p.y=mix(p.y,-.05+(p.y+.05)*.74,d*d);p.z-=d*.5;
      vec3 g=vec3(1.,(R(k+vec2(e,0))-R(k-vec2(e,0)))/(2.*e)*v,(R(k+vec2(0,e))-R(k-vec2(0,e)))/(2.*e)*v+.35);
      nn=mat3(m)*(-b.z*vec3(1.,g.y*.6,-(g.z-.35)*.6)+vec3(0,0,.3));t=vec2(d,b.y);u=vec2(.4+p.x*.75-b.z*d*.16,.12+y*.76);gl_Position=vp*m*vec4(p,1);}`, `in vec3 nn;in vec2 t,u;out vec4 o;uniform sampler2D c1;uniform float abre,brillo;${luz}
      float L(vec2 p){return dot(textureLod(c1,p,1.).rgb,vec3(.33));}
      void main(){float e=.0022;vec3 n=normalize(normalize(nn)+vec3(L(u-vec2(e,0))-L(u+vec2(e,0)),L(u+vec2(0,e))-L(u-vec2(0,e)),0.)*2.6);
      vec3 c=texture(c1,u).rgb;c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.14,.99,.8),.45)*1.6;
      float l=.4+.85*max(dot(n,luzDe(.75)),0.)+.22*max(n.y,0.);float ao=mix(1.,.2,smoothstep(.15,1.,t.x))*mix(.3,1.,smoothstep(0.,.24,abre));
      o=vec4(c*l*ao*brillo,1);}`),
    esquirla: programa(`in vec3 a,b,c;out vec3 q;out float s;uniform mat4 vp;uniform float cae;
      vec3 gira(vec3 v,vec3 e,float r){return v*cos(r)+cross(e,v)*sin(r)+e*dot(e,v)*(1.-cos(r));}
      void main(){s=c.x;float h1=hash(vec2(c.x,1.3)),h2=hash(vec2(c.x,4.1)),h3=hash(vec2(c.x,7.7));float k=clamp((cae-c.y)/.42,0.,1.6);
      vec3 p=vec3(.405+(b.x-.5)*1.7196,-.157+(.5-b.y)*1.3889,b.z*.42+.02);float y0=p.y,piso=${SUELO.toFixed(3)}+c.z*.45;
      float vy=.25+h2*.5,y=y0+vy*k-2.6*k*k;float T=(vy+sqrt(vy*vy+10.4*max(y0-piso,0.)))/5.2,f=min(k,T)+max(k-T,0.)*.12;
      p.y=max(y,piso);p.x+=(h1-.5)*.85*f;p.z+=(.12+h3*.75)*f;
      vec3 v=gira(a,normalize(vec3(h1-.5,h2-.5,h3-.4)),min(k,T)*(7.+h1*16.))*smoothstep(0.,.05,k);
      q=p+v;gl_Position=vp*vec4(q,1);}`, `in vec3 q;in float s;out vec4 o;uniform sampler2D c1;uniform float vis,brillo;${luz}
      void main(){vec3 n=normalize(cross(dFdx(q),dFdy(q)));if(n.z<0.)n=-n;vec3 c=texture(c1,fract(vec2(s*.37,s*.71))*.6+.2+q.xy*.25).rgb;
      c*=(.3+1.05*max(dot(n,luzDe(.7)),0.))*brillo;o=vec4(c*vis,vis);}`),
    bocanada: programa(`in vec3 a;out float al;uniform mat4 vp;uniform float abre,esc;void main(){float r=a.z,u=fract(r*17.3),w=fract(r*51.7);
      vec3 p=vec3(.405+(a.x-.5)*1.7196,-.157+(.5-a.y)*1.3889,.3);float k=clamp(abre*1.5-r*.35,0.,1.);
      p+=vec3((u-.5)*.75,(w-.55)*.35-.18*k,.1+.5*r)*sqrt(k);p.y=max(p.y,${SUELO.toFixed(3)}+.04);gl_Position=vp*vec4(p,1);gl_PointSize=min(esc*(.05+.24*k)/gl_Position.w,220.);al=smoothstep(0.,.08,k)*pow(1.-k,1.6);}`,
      `in float al;out vec4 o;void main(){vec2 c=gl_PointCoord-.5;float d=length(c)*2.;float k=smoothstep(1.,0.,d);k*=k*al*.085;o=vec4(vec3(.62,.56,.47)*k,k);}`),
    letra: programa(`in vec2 a;out vec2 uv;uniform mat4 vp,m;void main(){uv=vec2(a.x,1.-a.y);gl_Position=vp*m*vec4(a,0,1);}`,
      `in vec2 uv;out vec4 o;uniform sampler2D c1;uniform float vis;void main(){float k=smoothstep(0.,.25,vis*1.25-uv.x);o=texture(c1,uv,-.6)*k;}`),
    caja: programa(`in vec3 a,b;out vec3 q,n;uniform mat4 vp,m;void main(){q=a;n=b;gl_Position=vp*m*vec4(a,1);}`,
      `in vec3 q,n;out vec4 o;uniform sampler2D c1;uniform float nivel,det;${luz}
      void main(){if(q.y>nivel+(ruido(q.xz*14.)-.5)*.03)discard;vec3 w=abs(n);vec2 t=w.x>.5?q.zy:w.y>.5?q.xz:q.xy;vec3 c=texture(c1,t*vec2(.62,1.24)*1.15+vec2(.31,-.49)).rgb;
      if(!gl_FrontFacing)c=mix(vec3(.30,.29,.27),vec3(.4,.385,.355),fbm(q.xz*22.));
      else{float g=(.25+det)*dot(texture(c1,t*vec2(.62,1.24)*1.15+vec2(.312,-.488)).rgb-c,vec3(.6));c=mix(vec3(.50,.485,.45),c,.34+.66*det);c*=.24+.95*max(dot(n,normalize(vec3(-.5+raton.x*.5,.62,.78))),0.)-g*.75;c*=mix(.72,1.,smoothstep(.0,.3,q.y));}
      o=vec4(c,1);}`),
    linea: programa(`in vec3 a,b,c;out float al;uniform mat4 vp,m;uniform vec2 px;uniform float av,gr;
      void main(){float t=clamp((av*1.6-c.z)*1.8,0.,1.);vec4 A=vp*m*vec4(a,1),B=vp*m*vec4(mix(a,b,t),1);vec2 d=(B.xy/B.w-A.xy/A.w)*px;float l=length(d);d=l>.0001?d/l:vec2(1,0);
      vec4 p=c.x<.5?A:B;p.xy+=vec2(-d.y,d.x)*c.y*gr/px*p.w;al=t>0.?1.:0.;gl_Position=p;}`, `in float al;out vec4 o;uniform vec3 col;uniform float vis;void main(){float k=al*vis;o=vec4(col*k,k);}`),
    mota: programa(`in vec3 a;out float al;uniform mat4 vp;uniform float T,esc;void main(){vec3 p=a+vec3(sin(T*.11+a.z*3.)*.12,sin(T*.16+a.x*5.)*.08,cos(T*.1+a.y*4.)*.1);gl_Position=vp*vec4(p,1);float w=gl_Position.w;gl_PointSize=clamp(esc*.0042/w,1.,11.);al=smoothstep(.12,.7,w)*smoothstep(7.,2.,w)*(.25+.5*fract(a.x*13.));}`,
      `in float al;out vec4 o;uniform float vis;void main(){float d=length(gl_PointCoord-.5)*2.;float k=smoothstep(1.,.0,d)*al*vis;o=vec4(vec3(1.,.9,.74)*k,k);}`)
  };
}

const raton = { x: 0, y: 0, tx: 0, ty: 0 };
function dibujar(p, T, W, H) {
  const C = camara(p), acercar = 1 - paso(.7, .76, p) * .6;
  const pos = [C.pos[0] + raton.x * .1 * acercar, C.pos[1] + raton.y * .06 * acercar, C.pos[2]];
  const dz = norm(sub(C.ver, pos)), dx = norm(cruz(dz, [0, 1, 0])), dy = cruz(dx, dz), a = W / H, n = .04, f = 40;
  const V = new Float32Array([dx[0], dy[0], -dz[0], 0, dx[1], dy[1], -dz[1], 0, dx[2], dy[2], -dz[2], 0, -punto(dx, pos), -punto(dy, pos), punto(dz, pos), 1]);
  const P = new Float32Array([1 / (FOV * a), 0, 0, 0, 0, 1 / FOV, 0, 0, -C.enc[0], -C.enc[1], (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]);
  const vp = por(P, V), t = G.t, rat = [raton.x, raton.y];
  gl.viewport(0, 0, W, H); gl.clearDepth(1); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE);
  let U; const usar = g => { gl.useProgram(g.p); U = g.u; if (U.vp) gl.uniformMatrix4fv(U.vp, false, vp); if (U.raton) gl.uniform2fv(U.raton, rat); };
  const tex = (n, k, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, k); gl.uniform1i(U[n], i); };
  const u1 = (n, v) => gl.uniform1f(U[n], v), pinta = g => { gl.bindVertexArray(g.v); gl.drawArrays(gl.TRIANGLES, 0, g.n); };

  // estados de la historia
  const grieta = paso(.09, .175, p), abre = paso(.17, .3, p) * .26 + paso(.62, .725, p) * .74;
  const salen = i => paso(.262 + i * .013, .315 + i * .013, p) * (1 - paso(.655, .69, p));
  const macro = ventana(.655, .74, .835, .872, p), av = paso(.845, .9, p), nivel = paso(.89, .985, p) * 1.45 - .02, haySitio = p > .83;

  // fondo
  gl.disable(gl.DEPTH_TEST); usar(G.fondo);
  gl.uniform3fv(U.cam, pos); gl.uniform3fv(U.dx, dx); gl.uniform3fv(U.dy, dy); gl.uniform3fv(U.dz, dz); gl.uniform2fv(U.enc, C.enc); u1("asp", a); u1("tv", FOV); u1("hondo", macro); gl.uniform3fv(U.tono, M.tono || [1, 1, 1]);
  const roca = 1 - paso(.74, .8, p);
  const som = [[.06 - abre * .78, -.05, .46, roca], [.72 + abre * .78, -.05, .54, roca]];
  for (let i = 0; i < 5; i++) som.push([X[i], 1.14, .37, salen(i)]);
  som.push([OBRA[0], OBRA[1], 1.1, haySitio ? paso(.02, .3, nivel) : 0]);
  gl.uniform4fv(U["som[0]"], som.flat()); pinta(G.cuad);

  // cuadro 4: el interior de la roca
  const relieve = (o) => {
    usar(G.relieve); gl.uniformMatrix4fv(U.m, false, o.m); tex("c1", o.c1, 0); tex("c2", o.c2 || o.c1, 1); tex("aux", o.aux || t.ra, 2);
    gl.uniform4fv(U.rc, o.rc || [0, 0, 1, 1]); u1("prof", o.prof || 0); u1("conAux", o.aux ? 1 : 0); u1("lado", o.lado || 0); u1("grieta", grieta); u1("vis", o.vis ?? 1); u1("modo", o.modo || 0); u1("brillo", o.brillo ?? 1); pinta(G.rej);
  };
  if (macro > 0) relieve({ m: modelo(.29, 0, -3.2, 2.6, 2.6 * 1294 / 1196, 1), c1: t.mc, vis: macro, modo: 2, lado: a > 1 ? paso(.735, .775, p) : 0, brillo: .8 + .25 * paso(.7, .78, p) });

  gl.enable(gl.DEPTH_TEST);
  // cuadro 5: la fundación se arma y se llena
  if (haySitio) {
    const m = modelo(OBRA[0], SUELO, OBRA[1]);
    if (nivel > 0) { usar(G.caja); gl.uniformMatrix4fv(U.m, false, m); tex("c1", t.ho, 0); u1("nivel", nivel); u1("det", paso(.95, .985, p)); pinta(G.cajas); }
    usar(G.linea); gl.uniformMatrix4fv(U.m, false, m); gl.uniform2f(U.px, W / 2, H / 2); u1("av", av); u1("gr", Math.max(1, H / 900) * .8); gl.uniform3fv(U.col, COL); u1("vis", .9); pinta(G.lin);
  }
  // cuadro 1: título detrás de la roca
  gl.depthMask(false);
  const tv = 1 - paso(.075, .125, p);
  if (tv > 0) {
    const ver = innerWidth <= 760 || innerWidth < innerHeight, g = G.titulo, w = ver ? 1.62 : Math.min(2.55, 1.42 * a, .8 * g.asp), h = w / g.asp;
    usar(G.letra); tex("c1", g.t, 0); u1("vis", tv * (window.__intro ?? 1));
    gl.uniformMatrix4fv(U.m, false, ver ? modelo(-.4, .6, -.5, w, h) : modelo(.4 - 2.27 * Math.min(1, a / 1.78), .0, -.5, w, h)); pinta(G.cuad);
  }
  gl.depthMask(true);
  const travelling = ventana(.375, .42, .64, .68, p), foco = 1 - .66 * travelling;
  // roca en dos piezas
  if (roca > 0 && pos[2] > -.9) {
    const an = 1.7196, al = 1.3889, e = abre, prof = .42 * (1 - .3 * e), br = foco * .95;
    // cada mitad se asienta distinto: la chica se vuelca más y pivota sobre su base
    const cae = paso(.15, .31, p), lados = [
      ladear(modelo(.405 - e * .78, -.172, -e * .10, an, al, 1, e * .10), -.12 - e * .78, -.66, cae * .085),
      ladear(modelo(.405 + e * .78, -.172, -e * .05 + .002, an, al, 1, -e * .06), .82 + e * .78, -.72, -cae * .035)];
    for (const l of [0, 1]) {
      if (e > .001) { usar(G.pared); gl.uniformMatrix4fv(U.m, false, lados[l]); tex("c1", t.mc, 0); u1("prof", prof); u1("abre", e); u1("brillo", br); pinta(G.paredes[l]); }
      relieve({ m: lados[l], c1: t.r1, c2: t.r2, aux: t.ra, prof, lado: l, brillo: br });
    }
    const caida = segm(.115, .31, p) * 1.7;
    if (caida > 0) { usar(G.esquirla); tex("c1", t.mc, 0); u1("cae", caida); u1("vis", 1); u1("brillo", br); pinta(G.esq); }
    const nube = segm(.13, .33, p);
    if (nube > 0 && nube < 1) { gl.depthMask(false); usar(G.bocanada); u1("abre", nube); u1("esc", H); gl.bindVertexArray(G.boc.v); gl.drawArrays(gl.POINTS, 0, G.boc.n); gl.depthMask(true); }
  }
  const cerca = i => ventana(PLANOS[6 + i].p - .05, PLANOS[6 + i].p - .02, PLANOS[6 + i].p + .02, PLANOS[6 + i].p + .05, p);
  // cuadro 3: palabras y muestras
  for (let i = 0; i < areas.length; i++) {
    const s = salen(i); if (!s) continue;
    const c = PLANOS[6 + i].p, pv = ventana(c - .029, c - .01, c + .012, c + .028, p), g = G.palabras[i], alt = .27, w = Math.min(a > 1 ? 1.5 : 1.05, alt * g.asp);
    if (pv > 0) { gl.depthMask(false); usar(G.letra); tex("c1", g.t, 0); u1("vis", pv); gl.uniformMatrix4fv(U.m, false, modelo(X[i] - w * .5 - (a > 1 ? .12 : .1), -.42, .74, w, w / g.asp)); pinta(G.cuad); gl.depthMask(true); }
    const k = .7, y0 = SUELO + k * .8 * (.5 - (1 - 346 / 400));
    relieve({ m: modelo(X[i], y0 - (1 - s) * .1, 1.0, k, k * .8, 1, 0), c1: t.mu, aux: t.ma, rc: [(i % 3) / 3, Math.floor(i / 3) / 2, 1 / 3, .5], prof: .26, modo: 1, vis: s, brillo: [.98, .9, .8, 1.25, 1.25][i] * (1 - travelling * .74 * (1 - cerca(i))) });
  }
  gl.depthMask(false); usar(G.mota); u1("T", T); u1("esc", H); u1("vis", .75); gl.bindVertexArray(G.polvo.v); gl.drawArrays(gl.POINTS, 0, G.polvo.n);
  gl.depthMask(true);
  return { C, vp };
}

// ---------- interfaz sincronizada ----------
const secciones = $$("main section"), navs = $$("nav a"), agujas = $("#dial .ag"), mira = $("#mira"), dial = $("#dial"), barrido = $("#mira .s");
let miniaturas = [];
function interfaz(p, r) {
  for (const s of secciones) {
    const d = +s.dataset.de, a = +s.dataset.a, v = ventana(d - .014, d + .006, a - .006, a + .014, p);
    s.style.visibility = v > .01 ? "visible" : "hidden"; s.style.opacity = v; s.style.transform = `translateY(${(1 - v) * (p < (d + a) / 2 ? 26 : -26)}px)`;
  }
  const salida = clamp((scrollY - recorrido()) / (innerHeight * .3));   // el cierre se disuelve en la cotización
  if (salida > 0) { const c = $("#contacto"); c.style.opacity = 1 - salida; c.style.visibility = salida < 1 ? "visible" : "hidden"; }
  const v = ventana(.75, .775, .825, .845, p), k = paso(.75, .8, p);
  mira.style.opacity = v; dial.style.opacity = v;
  if (v > 0) {
    const q = (x, y) => { const c = [0, 1, 2, 3].map(i => r.vp[i] * x + r.vp[4 + i] * y + r.vp[8 + i] * -3.2 + r.vp[12 + i]); return [(c[0] / c[3] * .5 + .5) * innerWidth, (.5 - c[1] / c[3] * .5) * alto()]; };
    const [x0, y0] = q(.29 - .72, .72), [x1, y1] = q(.29 + .72, -.72);
    Object.assign(mira.style, { left: x0 + "px", top: y0 + "px", width: x1 - x0 + "px", height: y1 - y0 + "px" });
    for (const e of trazos) e.style.strokeDashoffset = 1 - k;
    barrido.setAttribute("transform", `translate(0 ${paso(.77, .83, p) * 400})`);
    agujas.setAttribute("transform", `rotate(${-110 + 158 * paso(.76, .82, p)})`);
  }
  $("#barra i").style.transform = `scaleX(${p})`; $("#pista").style.opacity = 1 - paso(.01, .04, p);
  miniaturas.forEach((b, i) => i + 1 === r.C.cuadro ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"));
}

const medir = () => { const d = Math.min(devicePixelRatio || 1, 1.75), W = Math.round(innerWidth * d), H = Math.round(alto() * d); if (lienzo.width !== W || lienzo.height !== H) { lienzo.width = W; lienzo.height = H; } return [W, H]; };
const recorrido = () => $("#recorrido").offsetHeight - innerHeight;
const ir = p => scrollTo({ top: p * recorrido(), behavior: "smooth" });

function vivo() {
  raiz.classList.add("vivo");
  let p = null, antes = 0, inicio = 0;
  document.addEventListener("click", e => { const a = e.target.closest("[data-ir]"); if (a) { e.preventDefault(); ir(+a.dataset.ir); } });
  addEventListener("pointermove", e => { if (e.pointerType === "mouse") { raton.tx = e.clientX / innerWidth * 2 - 1; raton.ty = 1 - e.clientY / innerHeight * 2; } });
  if (M.verStoryboard) {
    const caja = $("#sb"), bot = $("#verSb");
    miniaturas = [0, .2, .35, .8, .92, 1].map((q, i) => { const b = document.createElement("button"); b.type = "button"; b.dataset.ir = q; b.setAttribute("aria-label", "Ir al cuadro " + (i + 1)); const im = new Image(); im.src = MEDIA["sb-" + (i + 1)]; im.alt = ""; b.append(im); caja.append(b); return b; });
    bot.addEventListener("click", () => { caja.hidden = !caja.hidden; bot.setAttribute("aria-expanded", !caja.hidden); raiz.classList.toggle("conSb", !caja.hidden); });
  } else $("#verSb").remove();
  const cuadro = ms => {
    if (scrollY > $("#recorrido").offsetHeight + 40) { antes = ms; requestAnimationFrame(cuadro); return; }   // la escena ya no se ve
    const dt = Math.min(.05, (ms - antes) / 1000 || .016), meta = clamp(scrollY / Math.max(1, recorrido())); antes = ms;
    inicio = inicio || ms; window.__intro = paso(150, 1300, ms - inicio);
    p = p === null ? meta : p + (meta - p) * (1 - Math.exp(-dt * 6.5)); if (Math.abs(meta - p) < 1e-5) p = meta;
    raton.x += (raton.tx - raton.x) * (1 - Math.exp(-dt * 4)); raton.y += (raton.ty - raton.y) * (1 - Math.exp(-dt * 4));
    interfaz(p, dibujar(p, ms / 1000, ...medir()));
    if (!window.__pausa) requestAnimationFrame(cuadro);
  };
  window.__ver = (q, T = 3) => { window.__pausa = true; window.__intro = 1; interfaz(q, dibujar(q, T, ...medir())); };
  requestAnimationFrame(cuadro);
}
function quieto() {                                      // movimiento reducido: un fotograma por escena, en orden
  lienzo.style.cssText = "display:block;position:absolute;visibility:hidden;width:100%;height:56.25vw";
  const [W, H] = medir(), en = { inicio: 0, apertura: .2, muestras: .35, analisis: .8, obra: .93, contacto: 1 };
  areas.forEach((_, i) => en["area-" + (i + 1)] = PLANOS[6 + i].p);
  for (const s of secciones) { dibujar(en[s.id], 3, W, H); const i = new Image(); i.alt = ""; i.src = lienzo.toDataURL("image/jpeg", .85); s.prepend(i); }
  lienzo.style.cssText = "";
}
if (gl) preparar().then(matchMedia("(prefers-reduced-motion: reduce)").matches ? quieto : vivo).catch(e => { console.error(e); raiz.classList.remove("vivo"); });
}
