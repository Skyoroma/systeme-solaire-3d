import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ASTRES, LUNES } from './data.js';
import * as S from './shaders.js';
import { POIDS } from './poids.js';

const $ = id => document.getElementById(id), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const RAD = Math.PI / 180, UA_KM = 149597870.7, UA_RT = UA_KM / 6371, FOV = 42;
const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
const nf = (n, d = 0) => n.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lisse = x => x * x * x * (x * (x * 6 - 15) + 10);

/* ---------- Rendu ---------- */
const canvas = $('vue');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, .01, 8000);
const cible = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, cible);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .42, .75, 1.0);
composer.addPass(bloom);
const sortie = new OutputPass(), fs_ = sortie.material.fragmentShader, fin_ = fs_.lastIndexOf('}');
// Léger tramage : évite les paliers de couleur dans les dégradés sombres
sortie.material.fragmentShader = fs_.slice(0, fin_) + 'vec3 q_=fract(vec3(gl_FragCoord.xyx)*.1031);q_+=dot(q_,q_.yzx+33.33);gl_FragColor.rgb+=(fract((q_.x+q_.y)*q_.z)-.5)/255.;}';
composer.addPass(sortie);
let W = 1, H = 1, qualite = Math.max(1, Math.min(Math.max(devicePixelRatio || 1, 1.5), 2, Math.sqrt(7e6 / (innerWidth * innerHeight))));
const pxU = { value: 1 }, hU = { value: 1 };
function taille() {
  mes = null; W = innerWidth; H = innerHeight; renderer.setPixelRatio(qualite); renderer.setSize(W, H, false);
  composer.setPixelRatio(qualite); composer.setSize(W, H);
  camera.aspect = W / H; pxU.value = qualite; hU.value = H / (2 * Math.tan(FOV * RAD / 2)); placerSats(); marge(true);
}

/* ---------- Chargement ---------- */
const uni = (r, g, b, a = 255) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, a]), 1, 1); t.needsUpdate = true; return t; };
const PLAT = uni(128, 128, 255), GRIS = uni(120, 120, 120), NOIR = uni(0, 0, 0), ANNEAU = uni(190, 180, 175, 255);
const aniso = Math.min(16, renderer.capabilities.getMaxAnisotropy());
// Les cartes 8K demandent un ordinateur ; téléphones et tablettes gardent la 4K
const GRAND = renderer.capabilities.maxTextureSize >= 8192 && !matchMedia('(pointer:coarse)').matches && (navigator.deviceMemory || 8) >= 4;
const solU = { value: PLAT }, nuaU = { value: GRIS };
const poser = (b, t) => { b.mat.uniforms.tMap.value = t; if (t?.userData.l && b.mat.uniforms.uTex) b.mat.uniforms.uTex.value.set(...t.userData.l); };
const barre = (k, texte) => { document.querySelector('#charge u').style.width = Math.round(k * 1000) / 10 + '%'; $('etat').textContent = texte; };

// 1. Téléchargement : tous les fichiers sont pris d'un coup au début et gardés en mémoire
const fichiers = new Map(); let recu = 0, attendu = 1;
async function prendre(url) {
  for (let essai = 0; ; essai++) {
    let n = 0;
    try {
      const rep = await fetch(url); if (!rep.ok) throw Error(rep.status + ' ' + url);
      let blob; if (rep.body) { const lit = rep.body.getReader(), m = []; for (;;) { const { done, value } = await lit.read(); if (done) break; m.push(value); n += value.length; recu += value.length; } blob = new Blob(m); } else { blob = await rep.blob(); recu += blob.size; }
      fichiers.set(url, blob); return;
    } catch (e) { recu -= n; if (essai >= 3) { console.warn(e); recu += POIDS[url] || 0; return; } await new Promise(r => setTimeout(r, 700 * 2 ** essai)); }
  }
}
async function toutTelecharger(liste) {
  attendu = liste.reduce((t, u) => t + (POIDS[u] || 0), 0); const f = [...liste], mo = o => nf(o / 1e6);
  const aff = setInterval(() => barre(.8 * Math.min(1, recu / attendu), `Téléchargement : ${mo(Math.min(recu, attendu))} Mo sur ${mo(attendu)}`), 120);
  await Promise.all(Array.from({ length: 6 }, async () => { while (f.length) await prendre(f.shift()); })); clearInterval(aff);
}

// 2. Décodage dans des fils séparés, puis envoi à la carte graphique par petites tranches.
// Pendant la navigation, une seule tranche part par image affichée : l'animation ne s'arrête jamais.
// decouper s'exécute dans un fil séparé, ou dans la page si le navigateur refuse les fils
async function decouper(d, dire, att) {
  try {
    const bm = await createImageBitmap(d.blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), w = bm.width, h = bm.height, p = Math.max(1, Math.floor(d.octets / (w * 4)));
    dire({ id: d.id, w, h });
    for (let y = 0; y < h; y += p) { const n = Math.min(p, h - y), s = await createImageBitmap(bm, 0, y, w, n), go = new Promise(r => { att[d.id] = r; }); dire({ id: d.id, y, s, fin: y + n >= h }, [s]); await go; }
    bm.close(); delete att[d.id];
  } catch (e) { dire({ id: d.id, err: String(e) }); }
}
let enService = false, tour_ = 0, num = 0; const envois = [], suivis = new Map(), surPlace = {};
const pageSeule = { postMessage: d => { d.suite ? surPlace[d.id]?.() : decouper(d, m => suivis.get(d.id)?.(m, pageSeule), surPlace); } };
let fils = await (async () => {
  try {
    const u = URL.createObjectURL(new Blob([`const att={};${decouper};onmessage=({data:d})=>{d.test?postMessage(1):d.suite?att[d.id]?.():decouper(d,(m,t)=>postMessage(m,t),att)}`], { type: 'text/javascript' }));
    const l = Array.from({ length: GRAND ? 3 : 2 }, () => new Worker(u));
    await Promise.all(l.map(w => new Promise((ok, non) => { w.onmessage = ok; w.onerror = non; setTimeout(non, 3000); w.postMessage({ test: 1 }); })));
    for (const w of l) { w.onerror = null; w.onmessage = e => suivis.get(e.data.id)?.(e.data, w); } return l;
  } catch { return [pageSeule]; }
})();
const envoyer = () => { envois.shift()?.(); };
const regler_ = (t, srgb, wrapT) => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = wrapT === 'bord' ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; if (wrapT === true) t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.flipY = false; t.unpackAlignment = 4; return t; };
function parTranches(blob, srgb, wrapT) {
  return new Promise((ok, non) => {
    const id = ++num, w = fils[tour_++ % fils.length], pos = new THREE.Vector2(); let t;
    suivis.set(id, (m, w) => {
      if (m.err) { suivis.delete(id); t?.dispose(); non(Error(m.err)); return; }
      const faire = () => {
        if (m.w) { t = regler_(new THREE.DataTexture(null, m.w, m.h), srgb, wrapT); t.source.dataReady = false; t.userData.l = [m.w, m.h]; t.needsUpdate = true; renderer.initTexture(t); return; }
        const s = new THREE.Texture(m.s); s.flipY = false; t.generateMipmaps = m.fin; renderer.copyTextureToTexture(s, t, null, pos.set(0, m.y)); m.s.close(); w.postMessage({ id, suite: 1 });
        if (m.fin) { suivis.delete(id); ok(t); }
      };
      enService ? envois.push(faire) : faire();
    });
    w.postMessage({ id, blob, octets: enService ? 4e6 : 16e6 });
  });
}
async function image(url, srgb, wrapT) {
  let blob = fichiers.get(url); if (!blob) { await prendre(url); blob = fichiers.get(url); if (!blob) throw Error('absent : ' + url); }
  if (self.createImageBitmap) try { return await parTranches(blob, srgb, wrapT); } catch (e) { console.warn(e); }
  const u = URL.createObjectURL(blob), im = new Image(); im.src = u; await im.decode(); URL.revokeObjectURL(u);
  const t = regler_(new THREE.Texture(im), srgb, wrapT); t.flipY = true; t.userData.l = [im.width, im.height]; t.needsUpdate = true; renderer.initTexture(t); return t;
}

/* ---------- Repères ---------- */
const EPS = 23.4392911 * RAD;
const deEq = (ra, de) => { ra *= RAD; de *= RAD; const x = Math.cos(de) * Math.cos(ra), y = Math.cos(de) * Math.sin(ra), z = Math.sin(de); return V3(x, y * Math.sin(-EPS) + z * Math.cos(EPS), -(y * Math.cos(EPS) + z * Math.sin(EPS))); };
const NORD = deEq(0, 90), HAUT = V3(0, 1, 0);
const base = pole => { const Y = deEq(...pole), n = V3().crossVectors(NORD, Y); if (n.lengthSq() < 1e-9) n.copy(deEq(90, 0)); n.normalize(); return { Y, n, m: V3().crossVectors(Y, n) }; };
// Compression des distances (vue lisible) : 62 × ua^0,6. Échelle réelle : 1 unité = 1 rayon terrestre.
let ech = 0, echBut = 0;
const mel = (a, b) => Math.exp(Math.log(a) * (1 - ech) + Math.log(b) * ech);
const distU = ua => mel(62 * Math.pow(ua, .6), UA_RT * ua);
const rayon = b => { const k = b.R / 6371; return mel(b.rl || Math.max(b.id === 'soleil' ? 15 : Math.pow(k, .6), .035), k); };

/* ---------- Astres ---------- */
const sphere = new THREE.SphereGeometry(1, 128, 80), sphereFine = new THREE.SphereGeometry(1, 512, 288), corps = [], par = {};
const vec = a => V3(...(a || [1, 1, 1]));
function materiau(b) {
  const at = b.atm || { c: [0, 0, 0], s: [0, 0, 0], H: .01, k: 0 };
  return new THREE.ShaderMaterial({
    vertexShader: S.SURF_V, fragmentShader: S.SURF_F, defines: b.terre ? { TERRE: 1 } : {},
    uniforms: {
      uAx: { value: vec(b.ax) }, uCam: { value: V3(0, 0, 9) }, uSun: { value: V3(1, 0, 0) }, uTeinte: { value: vec(b.teinte) },
      uAtC: { value: vec(at.c) }, uAtS: { value: vec(at.s) }, uAtK: { value: at.k }, uNk: { value: b.nk ?? (b.simule ? .4 : 1) }, uLit: { value: 1 }, uRoche: { value: b.p && !b.gaz ? 1 : b.roche || 0 }, uGaz: { value: b.gaz || 0 },
      uDet: { value: b.det ?? (b.gaz ? .5 : 1) }, uBos: { value: b.bosse || 0 }, uTex: { value: new THREE.Vector2(1024, 512) }, tSol: solU, tNua: nuaU, tMap: { value: GRIS }, tNor: { value: PLAT }, tFx: { value: NOIR }, tRing: { value: NOIR },
      uRing: { value: b.ring ? V3(b.ring.in, b.ring.out, b.ring.k) : V3() }, uOcc: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) }
    }
  });
}
function creer(b) {
  b.pos = V3(); b.X = V3(1); b.Y = V3(0, 1); b.Z = V3(0, 0, 1); b.sun = V3(1); b.camL = V3(); b.lunes = []; b.K = new THREE.Color(b.c);
  b.repere = b.pole && base(b.pole);
  if (b.id === 'soleil') {
    b.mat = new THREE.ShaderMaterial({ vertexShader: S.SURF_V, fragmentShader: S.SOL_F, uniforms: { uAx: { value: V3(1, 1, 1) }, uCam: { value: V3() }, uT: { value: 0 }, tMap: { value: GRIS } } });
  } else b.mat = materiau(b);
  b.mesh = b.modele ? new THREE.Group() : new THREE.Mesh(sphere, b.mat); b.mesh.matrixAutoUpdate = false; scene.add(b.mesh);
  if (b.atm) {
    const ext = 1 + b.atm.H * 6;
    b.air = new THREE.Mesh(sphere, new THREE.ShaderMaterial({ vertexShader: S.SURF_V, fragmentShader: S.ATM_F, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uAx: b.mat.uniforms.uAx, uCam: b.mat.uniforms.uCam, uSun: b.mat.uniforms.uSun, uAtC: b.mat.uniforms.uAtC, uAtS: b.mat.uniforms.uAtS, uAtK: b.mat.uniforms.uAtK, uLit: b.mat.uniforms.uLit, uH: { value: b.atm.H }, uExt: { value: ext } } }));
    b.air.matrixAutoUpdate = false; b.air.renderOrder = 2; b.ext = ext; scene.add(b.air);
  }
  if (b.ring) {
    const g = new THREE.RingGeometry(b.ring.in, b.ring.out, 256, 1); g.rotateX(-Math.PI / 2);
    b.anneau = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: S.RING_V, fragmentShader: S.RING_F, side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { uAx: b.mat.uniforms.uAx, uCam: b.mat.uniforms.uCam, uSun: b.mat.uniforms.uSun, uRing: b.mat.uniforms.uRing, tRing: b.mat.uniforms.tRing } }));
    b.anneau.matrixAutoUpdate = false; b.anneau.renderOrder = 1; scene.add(b.anneau);
  }
  corps.push(b); par[b.id] = b;
}
ASTRES.forEach(creer);
LUNES.forEach(l => { creer(l); l.parent = par[l.p]; l.parent.lunes.push(l); l.L ||= [(l.a % 360), 360 / l.P]; l.R0 = l.parent.R; });
const sol = par.soleil;
const halo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: S.HALO_V, fragmentShader: S.HALO_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uS: { value: 1 }, uR: { value: .2 }, uT: { value: 0 }, uK: { value: 1 }, uE: { value: 1 } } }));
halo.frustumCulled = false; halo.renderOrder = 3; scene.add(halo);

/* ---------- Positions ---------- */
const jj = ms => ms / 86400000 + 2440587.5, J2000 = 2451545;
function kepler(b, jd, E0) {
  const [a, e, i, L, w, O, dL] = b.el;
  let E = E0;
  if (E === undefined) { const M = (((L + dL * (jd - (b.ep || J2000)) / 36525 - w) % 360 + 540) % 360 - 180) * RAD; E = M + e * Math.sin(M); for (let k = 0; k < 9; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); }
  const x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E), o = (w - O) * RAD, n = O * RAD, I = i * RAD;
  const co = Math.cos(o), so = Math.sin(o), cn = Math.cos(n), sn = Math.sin(n), ci = Math.cos(I), si = Math.sin(I);
  const X = (co * cn - so * sn * ci) * x + (-so * cn - co * sn * ci) * y, Y = (co * sn + so * cn * ci) * x + (-so * sn + co * cn * ci) * y, Z = so * si * x + co * si * y;
  return { v: V3(X, Z, -Y), E };
}
const place = (v, o) => { const r = v.length(); return o.copy(v).multiplyScalar(distU(r) / r); };
const distLune = l => { if (l.dl) return rayon(l.parent) * mel(l.dl, l.a / l.parent.R); const k = l.a / l.parent.R; return rayon(l.parent) * mel(.6 + Math.pow(k, .6), k); };
function planLune(l) {
  if (l.plan) return l.plan;
  let { Y, n, m } = l.ecl ? { Y: HAUT.clone(), n: V3(1, 0, 0), m: V3(0, 0, -1) } : l.parent.repere;
  if (l.inc) { const c = Math.cos(l.inc * RAD), s = Math.sin(l.inc * RAD), m2 = m.clone().multiplyScalar(c).addScaledVector(Y, s); Y = Y.clone().multiplyScalar(c).addScaledVector(m, -s); m = m2; }
  return l.plan = { Y, n, m };
}
let tms = Date.now(), tRot = tms, tLune = tms, tIss = 0;
let phaseIss = 0;
const tmp = V3(), tmp2 = V3(), M4 = new THREE.Matrix4();
const local = (b, v, o) => { const x = v.dot(b.X), y = v.dot(b.Y), z = v.dot(b.Z); return o.set(x, y, z); };
function positions() {
  const jd = jj(tms), jr = jj(tRot), jl = jj(tLune);
  for (const b of corps) {
    b.r = rayon(b);
    if (b.el) { const k = kepler(b, jd); b.E = k.E; b.ua = k.v.length(); b.vraie = k.v; place(k.v, b.pos); }
    if (b.parent) {
      const p = planLune(b), t = b.modele ? phaseIss + tIss / 86400000 / b.P * 2 * Math.PI : ((b.L[0] + b.L[1] * (jl - (b.ep || J2000))) % 360) * RAD; b.t = t;
      tmp.copy(p.n).multiplyScalar(Math.cos(t)).addScaledVector(p.m, Math.sin(t));
      b.X.copy(tmp).negate(); b.Y.copy(p.Y); b.Z.crossVectors(b.X, b.Y);
      b.pos.copy(b.parent.pos).addScaledVector(tmp, distLune(b));
    } else {
      const w = ((b.W[0] + b.W[1] * (jr - J2000)) % 360) * RAD, q = b.repere;
      b.X.copy(q.n).multiplyScalar(Math.cos(w)).addScaledVector(q.m, Math.sin(w)); b.Y.copy(q.Y); b.Z.crossVectors(b.X, b.Y);
    }
  }
}
function matrices(t) {
  const sys = systeme();
  for (const b of corps) {
    // Lunes et station : visibles seulement quand leur planète est choisie
    if (b.parent) { b.mesh.visible = b.parent === sys; if (b.air) b.air.visible = b.mesh.visible; }
    if (!b.modele) { const g = b.r * hU.value / Math.max(1e-9, camera.position.distanceTo(b.pos)) > 90 ? sphereFine : sphere; if (b.mesh.geometry !== g) { b.mesh.geometry = g; if (b.air) b.air.geometry = g; } }
    const u = b.mat.uniforms, a = u.uAx.value, r = b.r;
    M4.makeBasis(b.X, b.Y, b.Z).setPosition(b.pos);
    const pose = (m, x, y, z) => { m.matrix.copy(M4).scale(tmp2.set(x, y, z)); m.matrixWorldNeedsUpdate = true; };
    pose(b.mesh, r * a.x, r * a.y, r * a.z); if (b.air) pose(b.air, r * a.x * b.ext, r * a.y * b.ext, r * a.z * b.ext); if (b.anneau) pose(b.anneau, r, r, r);
    local(b, tmp.copy(camera.position).sub(b.pos), u.uCam.value).multiplyScalar(1 / r);
    if (b !== sol) {
      local(b, tmp.copy(b.pos).negate().normalize(), u.uSun.value);
      if (b.parent && b.p !== 'terre') { tmp.copy(b.parent.pos).sub(b.pos); const L = tmp2.copy(b.pos).negate().normalize(), d = tmp.dot(L); let v = 1; if (d > 0) v = clamp((Math.sqrt(Math.max(0, tmp.lengthSq() - d * d)) - b.parent.r + b.r) / (2 * b.r), .015, 1); u.uLit.value = v; }
      if (b.id === 'jupiter' || b.id === 'saturne') b.lunes.slice(-4).forEach((l, i) => { const m = b.id === 'saturne' ? par.titan : l; if (b.id === 'saturne' && i) return; local(b, tmp.copy(m.pos).sub(b.pos), tmp2).multiplyScalar(1 / r); u.uOcc.value[i].set(tmp2.x, tmp2.y, tmp2.z, m.r / r); });
    }
  }
  if (soleilL && sys === par.terre) {
    const i = par.iss, L = tmp2.copy(par.terre.pos).negate().normalize(); tmp.copy(i.pos).sub(par.terre.pos); const c = tmp.dot(L), h = Math.sqrt(Math.max(0, tmp.lengthSq() - c * c)) / par.terre.r, jour = c > 0 ? 1 : clamp((h - .985) / .04, 0, 1);
    soleilL.intensity = .3 + 3.3 * jour; clairDeTerre.position.copy(tmp).normalize(); clairDeTerre.intensity = .9 + .5 * clamp(c / tmp.length() * 1.5 + .3, 0, 1);
  } else if (soleilL) { soleilL.intensity = 3.4; clairDeTerre.intensity = 0; }
  sol.mat.uniforms.uT.value = t; const h = halo.material.uniforms, d = camera.position.length(), s = Math.max(sol.r * 6, d * .3);
  h.uT.value = t; h.uS.value = s; h.uR.value = sol.r / s; const ang = sol.r / d; h.uK.value = .5 * clamp(ang * 14, 0, 1); h.uE.value = clamp(1.25 - ang * 4.5, .0, 1);
}

/* ---------- Orbites ---------- */
const traits = [];
const matLigne = c => new THREE.ShaderMaterial({ vertexShader: S.LIG_V, fragmentShader: S.LIG_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uC: { value: c }, uP: { value: V3() }, uT: { value: 0 }, uR: { value: 1 }, uA: { value: 1 } } });
const NP = 720;
for (const b of corps) {
  if (b === sol) continue;
  const g = new THREE.BufferGeometry(), n = b.el ? NP : 256, t = new Float32Array(n + 1), p = new Float32Array(3 * (n + 1));
  for (let i = 0; i <= n; i++) { t[i] = i / n; if (!b.el) { const q = planLune(b), a = i / n * 2 * Math.PI; tmp.copy(q.n).multiplyScalar(Math.cos(a)).addScaledVector(q.m, Math.sin(a)); p.set([tmp.x, tmp.y, tmp.z], 3 * i); } }
  g.setAttribute('t', new THREE.BufferAttribute(t, 1)); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  b.trait = new THREE.Line(g, matLigne(b.K.clone().lerp(new THREE.Color('#ffffff'), .25).multiplyScalar(b.el ? .5 : .3))); b.trait.frustumCulled = false; b.trait.renderOrder = -1; scene.add(b.trait); traits.push(b);
}
function tracer() {
  for (const b of traits) if (b.el) { const a = b.trait.geometry.attributes.position; for (let i = 0; i <= NP; i++) { place(kepler(b, 0, i / NP * 2 * Math.PI).v, tmp); a.setXYZ(i, tmp.x, tmp.y, tmp.z); } a.needsUpdate = true; }
}

/* ---------- Ciel calculé : étoiles et lueurs ---------- */
function faireLueurs() {
  const z = deEq(192.85948, 27.12825), x = deEq(266.4051, -28.93617), y = V3().crossVectors(z, x);
  // Orion, Carène, Grand Nuage de Magellan, Andromède, Rho Ophiuchi : direction, couleur, étendue
  const N = [[83.8, -5.4, .05, .02, .034, .0028], [161.3, -59.7, .055, .024, .026, .0028], [80.9, -69.8, .02, .026, .042, .004], [10.7, 41.3, .026, .023, .022, .0009], [246.8, -23.5, .03, .02, .014, .006]];
  const m = new THREE.ShaderMaterial({ vertexShader: S.LUEUR_V, fragmentShader: S.LUEUR_F, side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { uG: { value: new THREE.Matrix3().set(x.x, y.x, z.x, x.y, y.y, z.y, x.z, y.z, z.z) }, uN: { value: N.map(n => deEq(n[0], n[1])) }, uK: { value: N.map(n => new THREE.Vector4(n[2], n[3], n[4], n[5])) } } });
  const s = new THREE.Scene(), boule = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), m); s.add(boule);
  const cube = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType }), oeil = new THREE.CubeCamera(.1, 10, cube), tm = renderer.toneMapping;
  renderer.toneMapping = THREE.NoToneMapping; oeil.update(renderer, s); renderer.toneMapping = tm; m.dispose();
  const ciel = new THREE.Mesh(boule.geometry, new THREE.ShaderMaterial({ vertexShader: S.CIEL_V, fragmentShader: S.CIEL_F, side: THREE.BackSide, depthWrite: false, uniforms: { tC: { value: cube.texture } } }));
  ciel.frustumCulled = false; ciel.renderOrder = -10; scene.add(ciel);
}
function faireEtoiles(j) {
  const s = atob(j.d), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  const v = new DataView(u.buffer), n = j.n, p = new Float32Array(3 * n), m = new Float32Array(n), c = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) p[3 * i + k] = v.getInt16(8 * i + 2 * k, true) / 32767;
    m[i] = u[8 * i + 6] / 255 * 9.6 - 1.5; const bv = u[8 * i + 7] / 255 * 2.4 - .4, T = 46 * (1 / (.92 * bv + 1.7) + 1 / (.92 * bv + .62));
    const rgb = [T <= 66 ? 255 : 329.7 * Math.pow(T - 60, -.1332), T <= 66 ? 99.47 * Math.log(T) - 161.1 : 288.1 * Math.pow(T - 60, -.0755), T >= 66 ? 255 : T <= 19 ? 0 : 138.5 * Math.log(T - 10) - 305];
    rgb.forEach((q, k) => c[3 * i + k] = Math.pow(clamp(q, 0, 255) / 255, 1.8));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('mag', new THREE.BufferAttribute(m, 1)); g.setAttribute('col', new THREE.BufferAttribute(c, 3));
  const e = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: S.ETO_V, fragmentShader: S.ETO_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPx: pxU } }));
  e.frustumCulled = false; e.renderOrder = -9; scene.add(e);
}

/* ---------- Ceinture d'astéroïdes (visible seulement avec Cérès) ---------- */
let rochers, soleilL, clairDeTerre;
let graine = 7; const al = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; }, gau = () => (al() + al() + al() - 1.5) / 1.5;
const echU = { value: 0 }, jourU = { value: 0 };
function ceinture(n, tir, taille, c) {
  const q = new Float32Array(4 * n); for (let i = 0; i < n; i++) q.set([tir(), al() * 2 * Math.PI, gau() * .16, taille * (.4 + Math.pow(al(), 6) * 3)], 4 * i);
  const g = new THREE.BufferGeometry(); g.setAttribute('q', new THREE.BufferAttribute(q, 4)); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * n), 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: S.CEI_V, fragmentShader: S.CEI_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uE: echU, uJ: jourU, uPx: pxU, uH: hU, uC: { value: new THREE.Color(...c) } } }));
  m.frustumCulled = false; m.visible = false; scene.add(m); return m;
}
const poussiere = ceinture(9000, () => { for (;;) { const a = 2.15 + al() * 1.15; if (![2.5, 2.825, 2.958].some(g => Math.abs(a - g) < .025)) return a; } }, .06, [.2, .18, .155]);
function faireRochers(tex) {
  rochers = new THREE.Group(); soleilL = new THREE.PointLight(0xfff4e6, 3.4, 0, 0); clairDeTerre = new THREE.HemisphereLight(0x3a4250, 0x7fb0e6, 0); scene.add(soleilL, clairDeTerre);
  for (let k = 0; k < 4; k++) {
    const g = new THREE.IcosahedronGeometry(1, 4), p = g.attributes.position, d = Array.from({ length: 16 }, () => [V3(gau(), gau(), gau()).normalize(), .35 + al() * .5, .1 + al() * .28]);
    for (let i = 0; i < p.count; i++) { tmp.fromBufferAttribute(p, i).normalize(); let r = 1; for (const [c, w, h] of d) { const q = tmp.dot(c); if (q > 1 - w * .5) r -= h * Math.pow((q - 1 + w * .5) / (w * .5), .8); } r += .05 * Math.sin(tmp.x * 11 + k) * Math.sin(tmp.y * 13) + .025 * Math.sin(tmp.z * 29 + tmp.x * 23); p.setXYZ(i, tmp.x * r * 1.25, tmp.y * r * .85, tmp.z * r); }
    g.computeVertexNormals();
    const n = 520, m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 1, color: 0xd8cfc4 }), n), Q = new THREE.Quaternion(), T = V3(), E = V3();
    for (let i = 0; i < n; i++) { const a = 62 * Math.pow(2.2 + al() * 1.05, .6), t = al() * 2 * Math.PI, s = .016 + .1 * Math.pow(al(), 5); Q.set(gau(), gau(), gau(), gau()).normalize(); m.setMatrixAt(i, M4.compose(T.set(Math.cos(t) * a, gau() * 13, Math.sin(t) * a), Q, E.set(s, s, s))); }
    m.frustumCulled = false; rochers.add(m);
  }
  scene.add(rochers);
}

/* ---------- Cartes détaillées en mémoire graphique ---------- */
// iss.json : le fichier .glb de la NASA, compressé en gzip puis codé en base64 par morceaux
async function lireModele(url) {
  const s = atob(JSON.parse(await fichiers.get(url).text()).join('')), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
async function chargerISS() {
  try {
    // Images passées par <img> plutôt que par fetch, pour rester compatible avec la page hébergée
    const g = await new GLTFLoader().register(p => { p.textureLoader = new THREE.TextureLoader(p.options.manager); return { name: 'images' }; }).parseAsync(await lireModele('iss.json'), '');
    const pivot = new THREE.Group(); g.scene.scale.setScalar(1 / 5.05); pivot.add(g.scene);
    // Truss le long de la normale d'orbite, modules vers la Terre, module Zvezda à l'arrière
    pivot.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V3(0, 0, -1), V3(-1, 0, 0), V3(0, 1, 0)));
    g.scene.traverse(o => { if (o.isMesh) { const m = o.material; m.metalness = .22; m.roughness = Math.max(.5, m.roughness); m.side = THREE.DoubleSide; for (const t of [m.map, m.normalMap]) if (t) t.anisotropy = aniso; o.frustumCulled = false; } });
    par.iss.mesh.add(pivot);
  } catch (e) { console.warn(e); }
}
// h : 4K, n : relief, f : nuages et lumières de la Terre, x et fx : 8K, s : sol caché de Vénus et Titan
const HUITK = new Set(['mercure', 'venus', 'terre', 'lune', 'mars', 'jupiter', 'saturne', 'neptune']);
const URL_ = { h: b => [`tex/${b.id}-h.webp`, true], n: b => [`tex/${b.id}-n.jpg`, false], f: () => ['tex/terre-fx-h.jpg', false], x: b => [`tex/${b.id}-x.webp`, true], fx: () => ['tex/terre-fx-x.jpg', false], s: b => [`tex/${b.sol}-h.webp`, true] };
const recents = [];
function appliquer(b) {
  const T = b.cartes, u = b.mat.uniforms; poser(b, b.vueSol ? T.s || b.basSol : T.x || T.h || b.bas || GRIS);
  if (b.nor) u.tNor.value = T.n || PLAT; if (b.terre) u.tFx.value = T.fx || T.f || b.basFx || NOIR;
}
function demander(b, k) {
  b.cartes ||= {}; b.enCours ||= {}; b.veut ||= new Set(); b.veut.add(k); if (b.cartes[k]) return; if (b.enCours[k]) return b.enCours[k];
  return b.enCours[k] = image(...URL_[k](b)).then(t => { if (!b.veut.has(k)) { t.dispose(); return; } b.cartes[k] = t; appliquer(b); }, e => console.warn(e)).finally(() => { delete b.enCours[k]; });
}
function liberer(b, ...ks) { let v = false; for (const k of ks) { b.veut?.delete(k); if (b.cartes?.[k]) { const t = b.cartes[k]; delete b.cartes[k]; appliquer(b); t.dispose(); v = true; } } return v; }
// Sur ordinateur, les cartes 4K de toutes les planètes restent prêtes ; ailleurs, seulement celles des derniers astres vus
const permanent = b => GRAND && !b.parent;
function finesPour(b) {
  if (b.modele) return finesPour(b.parent); b.fin = 1; const i = recents.indexOf(b); if (i >= 0) recents.splice(i, 1); recents.push(b);
  const p = [demander(b, 'h')]; if (b.nor) p.push(demander(b, 'n')); if (b.terre) p.push(demander(b, 'f')); if (b.vueSol) p.push(demander(b, 's'));
  if (GRAND && HUITK.has(b.id) && (b === choisi || choisi?.modele && b === choisi.parent)) { p.push(demander(b, 'x')); if (b.terre) p.push(demander(b, 'fx')); }
  const gros = recents.filter(o => o.veut?.has('x')); while (gros.length > 2) liberer(gros.shift(), 'x', 'fx');
  const autres = recents.filter(o => !permanent(o)); while (autres.length > (GRAND ? 6 : 4)) { const o = autres.shift(); recents.splice(recents.indexOf(o), 1); liberer(o, 'x', 'fx', 'h', 'n', 'f', 's'); o.fin = 0; }
  return Promise.all(p);
}
// Les lunes d'une planète se préparent pendant le vol vers elle
function preparer(b) { const p = b.parent || b; const l = GRAND ? p.lunes.filter(m => !m.modele && m !== b).map(finesPour) : []; return Promise.all([...l, finesPour(b)]); }
function basculerSol(b) {
  b.vueSol = !b.vueSol; b.cartes ||= {}; if (b.vueSol) demander(b, 's'); else liberer(b, 's'); appliquer(b);
  const u = b.mat.uniforms; u.uAtK.value = b.vueSol ? b.atm.k * .25 : b.atm.k; u.uGaz.value = b.vueSol ? 0 : 1; u.uDet.value = b.vueSol ? 1 : b.det ?? .5; if (b.vueSol) u.uTeinte.value.setScalar(1.7); else u.uTeinte.value.copy(vec(b.teinte)); ficher(b);
}

/* ---------- Caméra et vols ---------- */
const ctl = new OrbitControls(camera, canvas);
ctl.enableDamping = true; ctl.dampingFactor = .07; ctl.rotateSpeed = .55; ctl.zoomSpeed = .9; ctl.minPolarAngle = .02; ctl.maxPolarAngle = Math.PI - .02;
let suivi_ = null, vol = null, choisi = null; const dernier = V3();
let mes = null; const M = () => mes ||= { fr: $('frise').offsetHeight, haut: $('haut').offsetHeight, fw: fiche.offsetWidth, fh: fiche.offsetHeight };
const fiche = $('fiche'), court = () => H <= 560 && W > H, etroit = () => W <= 760 && !court(), hautH = () => etroit() || court() ? M().haut : 0, ouverte = () => !fiche.classList.contains('ferme');
let ox = 0, oy = 0, satH = 0;
function marge(net) {
  const fr = basH(), x = ouverte() && !etroit() ? (M().fw + 16) / 2 : 0, y = (fr - hautH()) / 2 + (ouverte() && etroit() ? M().fh / 2 : 0);
  const k = net ? 1 : .09; ox += (x - ox) * k; oy += (y - oy) * k; camera.setViewOffset(W, H, ox, oy, W, H);
}
const versSoleil = b => b === sol ? V3(.25, 0, 1).normalize() : b.pos.clone().negate().normalize();
const basH = () => M().fr + satH;
const cadreLibre = () => ({ lw: W - (!etroit() && ouverte() ? M().fw + 16 : 0), lh: H - basH() - (hautH() || 20) - (etroit() && ouverte() ? M().fh : 0) });
// Choisit l'angle d'arrivée : bien éclairé, région célèbre visible, anneaux ouverts, lunes dans le champ.
function angleArrivee(b) {
  if (b === sol) return V3(.25, .2, 1).normalize();
  if (b.modele) { // au-dessus de la station, du côté que le Soleil éclaire
    const s = versSoleil(b); return b.X.clone().multiplyScalar(-.45).addScaledVector(b.Z, .5 * (s.dot(b.Z) >= 0 ? 1 : -1)).addScaledVector(b.Y, .72 * (s.dot(b.Y) >= 0 ? 1 : -1)).normalize();
  }
  const s = versSoleil(b), hor = V3(s.x, 0, s.z).normalize(), D = distArrivee(b), { lw, lh } = cadreLibre(), best = V3(); let note = -99, f = null;
  if (b.vue) { const [la, lo] = b.vue.map(x => x * RAD); f = b.X.clone().multiplyScalar(Math.cos(la) * Math.cos(lo)).addScaledVector(b.Z, -Math.cos(la) * Math.sin(lo)).addScaledVector(b.Y, Math.sin(la)); }
  const px = b.r * (b.cadre || 1) * hU.value / D, d = V3(), dr = V3(), ht = V3(), q = V3();
  for (let el = -30; el <= 40; el += 5) for (let az = -85; az <= 85; az += 5) {
    d.copy(hor).applyAxisAngle(HAUT, az * RAD).multiplyScalar(Math.cos(el * RAD)); d.y = Math.sin(el * RAD); const e = d.dot(s);
    let n = -Math.max(0, .5 - e) * 4 - Math.max(0, e - .86) * 3 - Math.abs(el - 12) * .0015;
    if (f) n += Math.min(d.dot(f), .92) * .5;
    if (b.ring) { const c = d.dot(b.Y), l = s.dot(b.Y); n += (c * l > 0 ? 1 : 0) - 2 * Math.abs(Math.abs(c) - (b.id === 'uranus' ? .5 : .3)); }
    dr.crossVectors(HAUT, d).normalize(); ht.crossVectors(d, dr); let vus = 0;
    for (const m of b.lunes) {
      if (m.modele) continue; q.copy(m.pos).sub(b.pos).addScaledVector(d, -D); const z = -q.dot(d); if (z <= 0) continue;
      const X = q.dot(dr) / z * hU.value, Y = q.dot(ht) / z * hU.value, R = m.r / z * hU.value;
      if (z < D && Math.hypot(X, Y) < px + R && R > px * .25) n -= .8;
      else if (Math.abs(X) < lw / 2 - 90 && Y < lh / 2 - 150 && Y > 30 - lh / 2 && Math.hypot(X, Y) > px * 1.06 + R && R < px * .7) n += vus++ ? .12 : .4;
    }
    if (n > note) { note = n; best.copy(d); }
  }
  return best;
}
function distArrivee(b) {
  const { lw, lh } = cadreLibre();
  return (b.modele ? .92 : 1) * Math.max(b.r * 1.5, 2 * b.r * (b.cadre || 1) * hU.value / (.62 * Math.max(120, Math.min(lw, lh * 1.15))));
}
// Près de l'ISS, le haut de l'écran suit la verticale locale et la caméra accompagne la station autour de la Terre
let thetaIss = 0;
const verticale = b => b && b.modele ? b.X.clone().negate() : HAUT;
function orienter(v) { camera.up.copy(v); ctl._quat.setFromUnitVectors(v, HAUT); ctl._quatInverse.copy(ctl._quat).invert(); }
const RHO = 1.35;
function voler(b, opt = {}) {
  const A = ctl.target.clone(), off = camera.position.clone().sub(A), w0 = off.length(), d0 = off.divideScalar(w0);
  const B = b ? b.pos : V3(), d1 = opt.dir || angleArrivee(b), w1 = opt.dist || distArrivee(b), L = A.distanceTo(B);
  let F, D; const r2 = RHO * RHO;
  if (L < 1e-3 * Math.min(w0, w1)) { D = Math.abs(Math.log(w1 / w0)) / RHO; F = s => [1, w0 * Math.pow(w1 / w0, s)]; }
  else {
    const b0 = (w1 * w1 - w0 * w0 + r2 * r2 * L * L) / (2 * w0 * r2 * L), b1 = (w1 * w1 - w0 * w0 - r2 * r2 * L * L) / (2 * w1 * r2 * L), a0 = -Math.asinh(b0), a1 = -Math.asinh(b1); D = (a1 - a0) / RHO;
    F = s => { const q = RHO * s * D + a0; return [clamp(w0 / (r2 * L) * (Math.cosh(a0) * Math.tanh(q) - Math.sinh(a0)), 0, 1), w0 * Math.cosh(a0) / Math.cosh(q)]; };
  }
  const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion().setFromUnitVectors(d0, d1);
  vol = { b, haut: camera.up.clone(), A, d0, q0, q1, F, w1, k: 0, T: calme || opt.net ? 0 : clamp(1.1 + D * .42, 1.4, 5.2) }; suivi_ = b || null; ctl.enabled = false;
  $('avance').style.transitionDuration = vol.T + 's';
}
function avancerVol(dt) {
  vol.k = vol.T ? Math.min(1, vol.k + dt / vol.T) : 1; const s = lisse(vol.k), [u, w] = vol.F(s), B = vol.b ? vol.b.pos : tmp2.set(0, 0, 0);
  ctl.target.lerpVectors(vol.A, B, u); const q = vol.q0.clone().slerp(vol.q1, s), d = vol.d0.clone().applyQuaternion(q);
  camera.position.copy(ctl.target).addScaledVector(d, w); orienter(tmp2.copy(vol.haut).lerp(verticale(vol.b), s).normalize()); camera.lookAt(ctl.target); if (vol.b?.modele) thetaIss = vol.b.t;
  if (vol.k >= 1) { ctl.target.copy(B); dernier.copy(B); vol = null; ctl.enabled = true; }
}
function ensemble(net) {
  fermer(); choisi = null; marquer(); const r = distU(etroit() ? 7 : 11), dir = V3(.35, .42, .85).normalize();
  voler(null, { dir, dist: r * (W < H ? 2.5 : 1.85), net });
}

/* ---------- Frise ---------- */
const liste = $('liste');
const tailleV = { soleil: 60, jupiter: 50, saturne: 88, uranus: 36, neptune: 35, terre: 27, venus: 26, mars: 21, mercure: 18 };
ASTRES.forEach(b => {
  const li = document.createElement('li'), bt = document.createElement('button'), im = new Image(), n = document.createElement('b'), s = document.createElement('span');
  bt.id = 'f-' + b.id; bt.style.setProperty('--t', (tailleV[b.id] || 16) + 'px'); bt.style.setProperty('--k', b.c); if (b.id === 'saturne') im.className = 'large'; im.src = `thumb/${b.id}.webp`; im.alt = ''; n.textContent = b.nom; s.textContent = b.el ? nf(b.el[0], b.el[0] < 10 ? 2 : 0) + ' UA' : 'Centre';
  bt.title = b.el ? `${b.nom}, à ${nf(b.el[0], 2)} fois la distance Terre-Soleil en moyenne` : b.nom; bt.append(im, n, s); bt.onclick = () => choisir(b); li.append(bt); liste.append(li); b.bouton = bt;
});
function satellites(p) {
  const s = $('sats'), l = p ? p.lunes : []; document.documentElement.style.setProperty('--c', p ? p.c : '#fff');
  if (s.dataset.p !== (p ? p.id : '')) {
    s.dataset.p = p ? p.id : ''; s.replaceChildren(); s.hidden = !l.length;
    l.forEach((m, i) => { const b = document.createElement('button'), im = new Image(), n = document.createElement('span'); im.src = `thumb/${m.id}.webp`; im.alt = ''; n.textContent = m.nom; b.id = 's-' + m.id; b.style.animationDelay = i * 70 + 'ms'; b.style.setProperty('--k', m.c); b.append(im, n); b.onclick = () => choisir(m); s.append(b); });
  }
  for (const b of s.children) b.id === 's-' + choisi?.id ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current');
  satH = l.length ? s.offsetHeight : 0; document.documentElement.style.setProperty('--sat', satH + 'px'); mes = null; placerSats();
}
function placerSats() {
  const p = systeme(), s = $('sats'); if (!p || s.hidden) return; const li = p.bouton.parentElement, c = li.getBoundingClientRect(), x = c.left + c.width / 2, w = s.offsetWidth, droite = court() && ouverte() ? fiche.offsetWidth + 16 : 0, g = clamp(x - w / 2, 8, Math.max(8, innerWidth - droite - w - 8));
  s.style.left = g + 'px'; s.style.setProperty('--x', clamp(x - g, 4, w - 4) + 'px'); s.style.opacity = x < -20 || x > innerWidth + 20 ? 0 : 1;
}
$('rail').addEventListener('scroll', placerSats, { passive: true });
function marquer() {
  const p = choisi && (choisi.parent || choisi); satellites(p); ASTRES.forEach(b => b === p ? b.bouton.setAttribute('aria-current', 'true') : b.bouton.removeAttribute('aria-current'));
  if (p) { const li = p.bouton.parentElement; $('avance').style.width = li.offsetLeft + li.offsetWidth / 2 + 'px'; const r = $('rail'), cache = court() && ouverte() ? fiche.offsetWidth + 16 : 0; r.style.paddingRight = cache ? cache + 'px' : ''; r.scrollTo({ left: li.offsetLeft + li.offsetWidth / 2 - (r.clientWidth - cache) / 2, behavior: calme ? 'auto' : 'smooth' }); }
  else $('avance').style.width = 0;
}
$('rail').addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { $('rail').scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });

/* ---------- Fiche ---------- */
const el = (t, x, c) => { const e = document.createElement(t); if (x !== undefined) e.textContent = x; if (c) e.className = c; return e; };
function comparer(b) {
  const T = 6371, g = Math.max(b.R, T), R = 62, a = Math.max(.8, R * b.R / g), t = Math.max(.8, R * T / g), y = 66, svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 344 156'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', `Taille de ${b.nom} comparée à la Terre`);
  const mk = (n, o, x) => { const e = document.createElementNS('http://www.w3.org/2000/svg', n); for (const k in o) e.setAttribute(k, o[k]); if (x) e.textContent = x; svg.append(e); };
  mk('circle', { cx: 86, cy: y, r: a, fill: b.c }); mk('circle', { cx: 258, cy: y, r: t, fill: '#5f9bd6' });
  mk('text', { x: 86, y: 150, 'text-anchor': 'middle' }, b.nom); mk('text', { x: 258, y: 150, 'text-anchor': 'middle' }, 'Terre'); return svg;
}
function ficher(b) {
  const c = $('corps'); c.replaceChildren(); const f = b.parent && !b.fiche ? [['Diamètre', nf(2 * b.R, b.R < 100 ? 0 : 0) + ' km'], ['Distance à ' + (b.p === 'terre' ? 'la ' : '') + b.parent.nom, nf(b.a) + ' km'], ['Un tour en', b.P < 2 ? nf(b.P * 24, 1) + ' heures' : nf(b.P, 1) + ' jours']] : b.fiche;
  c.append(el('p', b.type ? b.type : b.parent ? `Lune de ${b.p === 'terre' ? 'la ' : ''}${b.parent.nom}` : b.type, 'type'), el('h2', b.nom), el('p', b.intro));
  if (b.sol) { const s = el('button', b.vueSol ? 'Remettre les nuages' : b.solNom); s.id = 'sol'; s.onclick = () => basculerSol(b); c.append(s); }
  if (b !== sol) { const d = el('div'); d.id = 'direct'; for (const [i, t] of [['d-sol', 'du Soleil en ce moment'], ['d-ter', b.id === 'terre' ? 'vitesse sur son orbite' : 'de la Terre en ce moment']]) { const q = el('div'), n = el('b'); n.id = i; const s = el('span', t); s.id = i + 't'; q.append(n, s); d.append(q); } c.append(d); }
  const dl = el('dl'); for (const [k, v] of f) { const r = el('div'); r.append(el('dt', k), el('dd', v)); dl.append(r); } c.append(dl);
  if (b.simule) c.append(el('p', 'Aucune photo rapprochée n’existe : la surface montrée est une simulation d’après sa couleur et sa forme mesurées.', 'note'));
  if (b.id !== 'terre' && !(b.R < 50)) { const s = el('div'); s.id = 'taille'; s.append(el('h3', 'À côté de la Terre'), comparer(b)); c.append(s); }
  c.append(el('h3', 'À savoir')); const ul = el('ul'); b.savoir.forEach(t => ul.append(el('li', t))); c.append(ul);
  if (b.missions) c.append(el('h3', 'Exploration'), el('p', b.missions));
  if (b.lunes.length || b.parent) { c.append(el('h3', b.parent ? 'Revenir à la planète' : b.lunes.some(l => l.modele) ? 'Autour de la Terre' : b.lunes.length > 1 ? 'Ses lunes à visiter' : 'Sa lune principale')); const p = el('div', undefined, 'puces'); (b.parent ? [b.parent, ...b.parent.lunes.filter(l => l !== b)] : b.lunes).forEach(l => { const q = el('button', l.nom); q.onclick = () => choisir(l); p.append(q); }); c.append(p); }
  c.scrollTop = 0; direct();
}
function direct() {
  const b = choisi, n = $('d-sol'); if (!b || !n) return; const p = b.parent || b, mk = u => u * UA_KM / 1e6;
  const min = u => { const m = u * 499.005 / 60; return m < 60 ? nf(m, m < 10 ? 1 : 0) + ' min' : Math.floor(m / 60) + ' h ' + String(Math.round(m % 60)).padStart(2, '0'); };
  n.textContent = nf(mk(p.ua), mk(p.ua) < 1000 ? 1 : 0) + ' M km'; $('d-solt').textContent = `du Soleil, dont la lumière met ${min(p.ua)} à arriver`;
  if (b.id === 'terre') { $('d-ter').textContent = nf(29.7847 * Math.sqrt(2 / b.ua - 1 / b.el[0]) * 3600) + ' km/h'; }
  else if (b.modele) { $('d-ter').textContent = '420 km'; $('d-tert').textContent = 'au-dessus du sol en moyenne'; }
  else if (b.id === 'lune') { $('d-ter').textContent = '384 400 km'; $('d-tert').textContent = 'de la Terre en moyenne, soit 1,3 seconde-lumière'; }
  else { const d = p.vraie.distanceTo(par.terre.vraie); $('d-ter').textContent = nf(mk(d), mk(d) < 1000 ? 1 : 0) + ' M km'; $('d-tert').textContent = `de la Terre, soit ${min(d)} pour un message radio`; }
}
// Rotation du téléphone ou fenêtre redimensionnée : la planète garde sa place dans l'image
let cadreRef = 0;
function redimensionner() {
  const k0 = cadreRef; taille(); if (!suivi_) return; marquer(); marge(true); const k1 = cadreRef = distArrivee(suivi_);
  if (k0 && Math.abs(k1 / k0 - 1) > .06) { if (vol) voler(suivi_); else camera.position.sub(ctl.target).multiplyScalar(k1 / k0).add(ctl.target); }
}
function choisir(b, opt = {}) {
  choisi = b; ficher(b); if (!opt.discret) fiche.classList.remove('ferme'); mes = null; marquer(); voler(b, opt); cadreRef = distArrivee(b); preparer(b);
  if (!opt.boot) { $('bulle').style.opacity = 0; if (location.hash !== '#' + b.id) location.hash = b.id; }
}
function fermer() { fiche.classList.add('ferme'); mes = null; marquer(); cadreRef = suivi_ ? distArrivee(suivi_) : 0; }
$('fermer').onclick = () => { fermer(); canvas.focus(); };
addEventListener('hashchange', () => { if (!enService) return; const b = par[location.hash.slice(1)]; if (b && b !== choisi) choisir(b); });
const voisin = d => { const p = choisi && (choisi.parent || choisi), i = p ? ASTRES.indexOf(p) : -1; choisir(ASTRES[clamp(i + d, 0, ASTRES.length - 1)]); };

/* ---------- Noms ---------- */
let noms = true, orb = true;
for (const b of corps) { const e = el('button', b.nom, b.parent ? 'lune' : ''); e.tabIndex = -1; e.style.setProperty('--k', b.c); e.onclick = () => choisir(b); e.hidden = true; $('noms').append(e); b.nomE = e; b.large = 0; }
const systeme = () => choisi && (choisi.parent || choisi);
function etiqueter() {
  const pris = [], sys = systeme(), cp = camera.position, dirc = camera.getWorldDirection(V3());
  const ordre = corps.map(b => { tmp.copy(b.pos).sub(cp); b.dc = tmp.length(); b.devant = tmp.dot(dirc) > 0; b.px = b.r * hU.value / b.dc; b.pri = (b === choisi ? 0 : b.parent ? 3 : b.el && b.el[0] > 40 ? 2 : b.id === 'ceres' ? 1.5 : b.id === 'terre' ? .9 : 1) + (b.parent ? 0 : b.dc * 1e-7); return b; }).sort((a, b) => a.pri - b.pri);
  for (const b of ordre) {
    let v = noms && b.devant; const e = b.nomE;
    if (v && sys && !b.parent && b !== sys && sys.dc < sys.r * 14) v = false;
    if (v && b.parent) v = b.parent === sys && b.dc < distLune(b.parent.lunes.at(-1)) * 3.5 + b.parent.r * 8 && b.px < 60;
    if (v && !b.parent && b.px > (b === sol ? 46 : 60)) v = false;
    if (v && b.parent && !orb && b.px < .3) v = false;
    if (v) { tmp.copy(b.pos).project(camera); b.sx = (tmp.x + 1) / 2 * W; b.sy = (1 - tmp.y) / 2 * H; v = b.sx > -20 && b.sx < W - 80 - (ouverte() && !etroit() ? M().fw + 10 : 0) && b.sy > 60 && b.sy < H - basH() - 8; }
    if (v) for (const o of [sys, choisi]) if (o && o !== b && o.dc < b.dc) { const d = Math.hypot(b.sx - o.ssx, b.sy - o.ssy); if (d < o.px * .97) v = false; }
    if (v) { const L = b.nom.length * 8 + 26 + Math.max(0, b.px - 5), libreR = r => !pris.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]); let r = [b.sx - 8, b.sy - 11, b.sx + L, b.sy + 11]; b.gauche = false; if (!libreR(r)) { r = [b.sx - L, b.sy - 11, b.sx + 8, b.sy + 11]; b.gauche = true; } if (libreR(r)) pris.push(r); else v = false; }
    if (e.hidden === v) e.hidden = !v;
    if (v) { e.classList.toggle('gros', b.px > 4); e.classList.toggle('gauche', b.gauche); const k = Math.max(0, b.px - 5); e.style.transform = b.gauche ? `translate(calc(${(b.sx - k + 26).toFixed(1)}px - 100%),${b.sy.toFixed(1)}px)` : `translate(${(b.sx + k).toFixed(1)}px,${b.sy.toFixed(1)}px)`; }
  }
}
function ecranSys() { for (const o of [systeme(), choisi]) if (o) { tmp.copy(o.pos).project(camera); o.ssx = (tmp.x + 1) / 2 * W; o.ssy = (1 - tmp.y) / 2 * H; o.dc = camera.position.distanceTo(o.pos); o.px = o.r * hU.value / o.dc; } }

/* ---------- Pointeur et clavier ---------- */
function viser(x, y) {
  let m = null, md = Infinity; const dirc = camera.getWorldDirection(V3());
  for (const b of corps) {
    tmp.copy(b.pos).sub(camera.position); if (tmp.dot(dirc) <= 0) continue; const d = tmp.length(), px = b.r * hU.value / d; if (b.parent && b.parent !== systeme()) continue;
    tmp.copy(b.pos).project(camera); const e = Math.hypot((tmp.x + 1) / 2 * W - x, (1 - tmp.y) / 2 * H - y), tol = Math.max(px * 1.02, 13); if (e < tol && d + (px < 13 ? e * d * .02 : 0) < md) { md = d; m = b; }
  } return m;
}
let bas = null;
canvas.addEventListener('pointerdown', e => { bas = [e.clientX, e.clientY, performance.now()]; canvas.classList.add('prise'); });
addEventListener('pointerup', e => { canvas.classList.remove('prise'); if (bas && e.target === canvas && Math.hypot(e.clientX - bas[0], e.clientY - bas[1]) < 6 && performance.now() - bas[2] < 500) { const b = viser(e.clientX, e.clientY); if (b) { if (b !== choisi || !ouverte()) choisir(b); } } bas = null; });
canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !e.buttons) canvas.classList.toggle('vise', !!viser(e.clientX, e.clientY)); });
canvas.addEventListener('wheel', () => { $('bulle').style.opacity = 0; }, { passive: true });
const touches = new Set(), bouge = { KeyW: [0, 0, 1], KeyS: [0, 0, -1], KeyA: [-1, 0, 0], KeyD: [1, 0, 0], KeyR: [0, 1, 0], KeyF: [0, -1, 0] };
addEventListener('keydown', e => {
  if (!enService || e.ctrlKey || e.metaKey || e.altKey || e.target.matches('select,input') || $('sources').open) return;
  if (bouge[e.code]) { touches.add(e.code); return; }
  if (e.key === 'ArrowRight') voisin(1); else if (e.key === 'ArrowLeft') voisin(-1); else if (e.key === 'Escape') fermer(); else if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); $('pause').click(); }
});
addEventListener('keyup', e => touches.delete(e.code)); addEventListener('blur', () => touches.clear());
function deplacer(dt) {
  if (!touches.size || vol) return; let pres = Infinity; for (const b of corps) pres = Math.min(pres, camera.position.distanceTo(b.pos) - b.r);
  const v = clamp(pres, 1e-3, 1e7) * .9 * dt, f = camera.getWorldDirection(V3()), d = V3().crossVectors(f, HAUT).normalize(), m = V3();
  for (const c of touches) { const [x, y, z] = bouge[c]; m.addScaledVector(d, x * v).addScaledVector(HAUT, y * v).addScaledVector(f, z * v); }
  camera.position.add(m); ctl.target.add(m); ctl.minDistance = 1e-3; libre = true;
}
let libre = false;

/* ---------- Barre ---------- */
let marche = !calme, vit = 600;
const ICO = { on: '<svg viewBox="0 0 24 24"><path d="M9 6v12M15 6v12"/></svg>', off: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>' };
const majP = () => { $('pause').innerHTML = marche ? ICO.on : ICO.off; $('pause').setAttribute('aria-label', marche ? 'Mettre en pause' : 'Reprendre'); }; majP();
$('pause').onclick = () => { marche = !marche; majP(); };
$('vitesse').onchange = e => { vit = +e.target.value; marche = true; majP(); };
$('maintenant').onclick = () => { tms = tRot = tLune = Date.now(); vit = 1; $('vitesse').value = '1'; };
$('ensemble').onclick = () => { if (location.hash) location.hash = ''; ensemble(); };
$('orbites').onclick = e => { orb = !orb; e.currentTarget.setAttribute('aria-pressed', orb); };
$('etiquettes').onclick = e => { noms = !noms; e.currentTarget.setAttribute('aria-pressed', noms); };
$('echelle').onclick = e => { echBut = echBut ? 0 : 1; e.currentTarget.setAttribute('aria-pressed', !!echBut); $('bulle').textContent = echBut ? "Échelle réelle : les planètes deviennent minuscules et l'espace, presque vide. La frise t'emmène toujours de l'une à l'autre." : 'Échelle lisible : tailles et distances compressées.'; $('bulle').style.opacity = 1; };
if (!document.fullscreenEnabled) $('plein').hidden = true;
if (matchMedia('(pointer:coarse)').matches) $('bulle').textContent = 'Glisse pour tourner, pince pour zoomer. Touche un astre, ou la frise en bas, pour aller le voir.';
$('plein').onclick = () => { try { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { }); } catch { } };
$('credit').onclick = () => $('sources').showModal();
const fd = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/* ---------- Boucle ---------- */
let avant = 0, tour = 0, lent = 0, tps = 0;
function changerEchelle(dt) {
  if (ech === echBut) return; const f = suivi_ || choisi, r0 = f ? f.r : distU(1);
  ech = calme ? echBut : clamp(ech + Math.sign(echBut - ech) * dt / 2.6, 0, 1); positions(); const k = (f ? f.r : distU(1)) / r0;
  const o = camera.position.clone().sub(ctl.target).multiplyScalar(k); ctl.target.copy(f && suivi_ ? f.pos : ctl.target.multiplyScalar(f ? 1 : k)); camera.position.copy(ctl.target).add(o); if (f) dernier.copy(f.pos); tracer();
}
function image_(dt) {
  tps += dt; if (marche) { const d = dt * 1000; tms += d * vit; tRot += d * Math.min(vit, 7200); tLune += d * Math.min(vit, 86400); tIss += d * Math.min(vit, 60); }
  positions(); if (!vol) changerEchelle(dt);
  if (vol) avancerVol(dt);
  else {
    if (suivi_?.modele && !libre) { const da = suivi_.t - thetaIss; thetaIss = suivi_.t; camera.position.sub(dernier).applyAxisAngle(suivi_.Y, da).add(dernier); orienter(verticale(suivi_)); }
    if (suivi_) { tmp.copy(suivi_.pos).sub(dernier); camera.position.add(tmp); ctl.target.add(tmp); dernier.copy(suivi_.pos); if (!libre) ctl.minDistance = suivi_.r * 1.22; } else ctl.minDistance = sol.r * 1.4;
    ctl.maxDistance = mel(2600, 4e6); deplacer(dt); ctl.update();
  }
  if (vol) libre = false;
  let pres = Infinity; for (const b of corps) { if (b.parent && b.parent !== systeme()) continue; const m = b.r * (b.modele ? .55 : 1) * (b.ax ? Math.max(...b.ax) : 1) * (choisi?.modele && b === choisi.parent ? 1.01 : 1.08); tmp.copy(camera.position).sub(b.pos); const d = tmp.length(); if (d < m) camera.position.copy(b.pos).addScaledVector(tmp, m / d); pres = Math.min(pres, Math.max(d, m) - (b.modele ? .5 : 1) * b.r * (b.ax ? Math.max(...b.ax) : 1)); }
  camera.near = clamp(pres * .35, 1e-7, mel(5, 5000)); camera.far = mel(9000, 2e7); marge(calme); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
  matrices(tps); echU.value = ech; jourU.value = (jj(tms) - 2461000) % 1e6;
  const auCeres = systeme() === par.ceres; poussiere.visible = auCeres;
  if (rochers) { rochers.visible = auCeres && ech < .02; rochers.rotation.y = (jj(tms) - 2461000) * 2 * Math.PI / 1680; }
  const sys = systeme();
  for (const b of traits) {
    const m = b.trait, u = m.material.uniforms; m.visible = orb && (b.el ? !sys || sys === b : b.parent === sys); if (!m.visible) continue;
    if (b.el) { u.uT.value = ((b.E / (2 * Math.PI)) % 1 + 1) % 1; u.uA.value = sys === b ? .5 : sys ? .42 : 1; } else { m.position.copy(b.parent.pos); m.scale.setScalar(distLune(b)); u.uT.value = ((b.t / (2 * Math.PI)) % 1 + 1) % 1; }
    u.uP.value.copy(b.pos).applyMatrix4(camera.matrixWorldInverse); u.uR.value = b.r;
  }
  ecranSys(); etiqueter();
  if (tour++ % 20 === 0) { $('date').textContent = fd.format(tms); direct(); for (const b of corps) if (enService && b.devant && b.px > 70 && !b.fin && !b.modele && (!b.parent || b.parent === sys)) { finesPour(b); break; } }
}
function boucle(t) {
  requestAnimationFrame(boucle); const dt = Math.min(.1, (t - avant) / 1000 || .016); avant = t;
  envoyer();
  if (envois.length || suivis.size) lent = Math.min(lent, .02);
  else if (tour > 90 && !vol && !document.hidden) { lent = lent * .95 + dt * .05; if (lent > .034 && qualite > 1) { qualite = Math.max(1, qualite * .85); taille(); lent = .016; } }
  image_(dt); composer.render();
}

/* ---------- Démarrage ---------- */
const vignettes = {}; // gardées en mémoire : les lunes de la frise s'affichent sans délai
// Attend que l'image tienne le rythme de l'écran, en baissant un peu la définition si besoin, avant de montrer quoi que ce soit
async function stabiliser() {
  // durée médiane d'une image, pour ignorer un à-coup isolé
  const mesurer = n => new Promise(ok => { const l = []; let k = 0, t0 = 0; const f = t => { image_(0); composer.render(); if (k > 4) l.push(t - t0); t0 = t; if (k++ === n + 4) ok(l.sort((a, b) => a - b)[n >> 1] / 1000); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
  for (let k = 0; k < 7; k++) {
    const m = await mesurer(20); if (m < .0195) break;
    if (qualite > 1) qualite = m > .05 ? 1 : Math.max(1, qualite * .82);
    else if (cible_() > 2) { for (const c of [composer.renderTarget1, composer.renderTarget2]) { c.samples = 2; c.dispose(); } }
    else if (m > .03 && qualite > .8) qualite = .8; else break;
    taille();
  }
}
const cible_ = () => composer.renderTarget1.samples;
(async () => {
  const cartes = corps.filter(b => !b.modele), b0 = par[location.hash.slice(1)] || par.terre;
  const l = cartes.map(b => `tex/${b.id}-l.webp`), sols = corps.filter(b => b.sol);
  const liste = ['etoiles.json', 'iss.json', 'tex/detail-sol.jpg', 'tex/detail-nuage.jpg', 'tex/terre-fx-l.jpg', 'tex/terre-fx-h.jpg', ...l, ...corps.filter(b => b.ring && !b.ring.uni).map(b => `tex/${b.id}-ring.png`),
    ...sols.flatMap(b => [`tex/${b.sol}-l.webp`, `tex/${b.sol}-h.webp`]), ...cartes.map(b => `tex/${b.id}-h.webp`), ...cartes.filter(b => b.nor).map(b => `tex/${b.id}-n.jpg`), ...(GRAND ? [...HUITK].map(i => `tex/${i}-x.webp`).concat('tex/terre-fx-x.jpg') : [])];
  taille(); addEventListener('resize', redimensionner);
  await Promise.all([toutTelecharger(liste), document.fonts?.ready, ...corps.map(b => { const im = vignettes[b.id] = new Image(); im.src = `thumb/${b.id}.webp`; return im.decode().catch(() => { }); })]); mes = null;

  // Préparation : tout ce qui sera montré passe une première fois dans la carte graphique, derrière cet écran
  let faits = 0, total = 0; const pas = p => { total++; return Promise.resolve(p).catch(e => console.warn(e)).then(() => { faits++; barre(.8 + .18 * faits / total, `Préparation des planètes : ${faits} sur ${total}`); }); };
  const P = cartes.map(b => pas(image(`tex/${b.id}-l.webp`, true).then(t => { b.bas = t; b.cartes ||= {}; appliquer(b); })));
  P.push(pas(image('tex/terre-fx-l.jpg', false).then(t => { par.terre.basFx = t; par.terre.T ||= {}; appliquer(par.terre); })));
  for (const b of corps) if (b.ring) if (b.ring.uni) b.mat.uniforms.tRing.value = ANNEAU; else P.push(pas(image(`tex/${b.id}-ring.png`, false, 'bord').then(t => { b.mat.uniforms.tRing.value = t; })));
  for (const b of sols) P.push(pas(image(`tex/${b.sol}-l.webp`, true).then(t => { b.basSol = t; })));
  P.push(pas(image('tex/detail-sol.jpg', false, true).then(t => { solU.value = t; })), pas(image('tex/detail-nuage.jpg', false, true).then(t => { nuaU.value = t; })));
  if (fichiers.has('etoiles.json')) faireEtoiles(JSON.parse(await fichiers.get('etoiles.json').text())); faireLueurs();
  await Promise.all(P); faireRochers(par.phobos.bas || GRIS);
  choisi = b0; const Q = [pas(chargerISS())]; if (GRAND) for (const b of ASTRES) if (b !== b0) Q.push(pas(finesPour(b))); Q.push(pas(preparer(b0))); await Promise.all(Q); choisi = null;

  positions(); { let m = -2; for (let k = 0; k < 72; k++) { phaseIss = k * 5 * RAD; positions(); const c = tmp.copy(par.iss.pos).sub(par.terre.pos).normalize().dot(versSoleil(par.terre)); if (c > m) { m = c; par.iss.best = phaseIss; } } phaseIss = par.iss.best - .7; positions(); }
  tracer(); barre(.985, 'Derniers réglages');
  if (etroit()) fiche.classList.add('ferme');
  camera.position.set(-90, 60, 160); ctl.target.set(0, 0, 0); choisir(b0, { net: true, boot: true, discret: etroit() }); marge(true);
  vol.w1 = distArrivee(b0); image_(0);
  // Un dessin complet de tous les objets : effets compilés et géométries envoyées avant l'ouverture
  try { await renderer.compileAsync(scene, camera); } catch { }
  const etats = []; scene.traverse(o => { etats.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); const g0 = par.mercure.mesh.geometry; par.mercure.mesh.geometry = sphereFine; composer.render(); par.mercure.mesh.geometry = g0; for (const [o, v, f] of etats) { o.visible = v; o.frustumCulled = f; }
  image_(0); composer.render(); await stabiliser();
  barre(1, 'Prêt');
  // Arrivée : la caméra termine son approche pendant que l'écran s'ouvre
  if (!calme) { camera.position.sub(b0.pos).multiplyScalar(2.6).applyAxisAngle(HAUT, .5).add(b0.pos); ctl.target.copy(b0.pos); voler(b0); vol.T = 3.4; image_(0); composer.render(); }
  enService = true; tour = 1; avant = performance.now();
  requestAnimationFrame(boucle);
  $('charge').classList.add('fini'); setTimeout(() => $('charge').remove(), 1200);
})();
