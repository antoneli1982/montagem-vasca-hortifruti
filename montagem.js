import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { monta, registraFuros, info, codigo, ficha, H, P, PI } from './modelos.js';

const $ = s => document.querySelector(s), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const suave = t => t * t * (3 - 2 * t), faixa = (x, a, b) => suave(clamp((x - a) / (b - a)));
registraFuros(await (await fetch('furos.json')).json());

// ── cena ────────────────────────────────────────────────────────
const tela = $('#cena'), R = new THREE.WebGLRenderer({ canvas: tela, antialias: true, preserveDrawingBuffer: false });
let nitidez = Math.min(devicePixelRatio, 3); R.setPixelRatio(nitidez); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
const cena = new THREE.Scene(); cena.background = new THREE.Color('#efe7dc'); cena.fog = new THREE.Fog('#efe7dc', 9, 18);
const pm = new THREE.PMREMGenerator(R); cena.environment = pm.fromScene(new RoomEnvironment(), .04).texture; cena.environmentIntensity = .75;
const cam = new THREE.PerspectiveCamera(30, 1, .02, 40), ctl = new OrbitControls(cam, tela); ctl.enableDamping = true; ctl.dampingFactor = .12; ctl.minDistance = .25; ctl.maxDistance = 9; ctl.maxPolarAngle = PI * .62; let toque = null;
const sol = new THREE.DirectionalLight('#fff1de', 2.6); sol.position.set(2.2, 4.6, 3); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -2, right: 2, top: 2.4, bottom: -2, near: 1, far: 11 }); sol.shadow.bias = -.0004; sol.shadow.normalBias = .004; sol.shadow.radius = 5; cena.add(sol, sol.target);
const contra = new THREE.DirectionalLight('#dfe9ff', 1.2); contra.position.set(-3, 2.5, -3); cena.add(contra);
const piso = new THREE.Mesh(new THREE.CircleGeometry(14, 64), new THREE.ShadowMaterial({ color: '#4a3a28', opacity: .3 })); piso.rotation.x = -PI / 2; piso.receiveShadow = true; cena.add(piso);

// ── materiais ───────────────────────────────────────────────────
function textura(w, h, f, rx, ry, cor = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), d = x.createImageData(w, h); for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i += 4) { const v = f(k, j); d.data[i] = v[0]; d.data[i + 1] = v[1]; d.data[i + 2] = v[2]; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (cor) t.colorSpace = THREE.SRGBColorSpace; return t; }
const ruido = (() => { const n = 256, a = new Float32Array(n * n); let s = 7; for (let i = 0; i < n * n; i++) { s = (s * 16807) % 2147483647; a[i] = s / 2147483647; } return (x, y) => { const X = Math.floor(x), Y = Math.floor(y), u = suave(x - X), v = suave(y - Y), g = (i, j) => a[((j % n + n) % n) * n + ((i % n + n) % n)]; return lerp(lerp(g(X, Y), g(X + 1, Y), u), lerp(g(X, Y + 1), g(X + 1, Y + 1), u), v); }; })();
const tMad = textura(1024, 512, (x, y) => { const lx = Math.min(x, 1023 - x), o = ruido(lx * .004, y * .014 + 9) * 7, veio = Math.sin(y * .16 + o + ruido(lx * .012, y * .05) * 2.4) * .5 + .5, fio = ruido(lx * .03, y * .95), poro = ruido(lx * .05, y * 1.9) > .82 ? -24 : 0, k = veio * 15 + fio * 40 + poro; return [100 + k, 63 + k * .74, 43 + k * .56]; }, 1.1, 3.1);
const tMDF = textura(256, 256, (x, y) => { const v = 118 + ruido(x * .9, y * .9) * 90; return [v, v, v]; }, 9, 9, false);
const mats = {
  preto: new THREE.MeshStandardMaterial({ color: '#232427', roughness: .62, bumpMap: tMDF, bumpScale: .25 }), madeira: new THREE.MeshStandardMaterial({ map: tMad, roughness: .55 }),
  borracha: new THREE.MeshStandardMaterial({ color: '#0e0e10', roughness: .38 }), metal: new THREE.MeshStandardMaterial({ color: '#1a1b1e', roughness: .42, metalness: .35 }),
  linha: new THREE.LineBasicMaterial({ color: '#77777c', transparent: true, opacity: .75 }), linhaM: new THREE.LineBasicMaterial({ color: '#3a2417', transparent: true, opacity: .8 })
};
const fantasma = {}; for (const k of ['preto', 'madeira', 'borracha', 'metal']) { fantasma[k] = mats[k].clone(); Object.assign(fantasma[k], { transparent: true, opacity: k === 'metal' ? .45 : .2, depthWrite: false }); }
const realce = { linha: new THREE.LineBasicMaterial({ color: '#ff7a00' }), borracha: new THREE.MeshStandardMaterial({ color: '#ff7a00', roughness: .4, emissive: '#7a3300' }) };
// ── ferragens instanciadas ──────────────────────────────────────
const junta = l => { let n = 0; const p = [], q = [], c = [], ix = []; for (const [g, cor, y = 0, x = 0, z = 0] of l) { const G = g.index ? g : g; G.translate(x, y, z); const k = new THREE.Color(cor); p.push(...G.attributes.position.array); q.push(...G.attributes.normal.array); for (let i = 0; i < G.attributes.position.count; i++) c.push(k.r, k.g, k.b); ix.push(...[...G.index.array].map(i => i + n)); n += G.attributes.position.count; } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); o.setIndex(ix); return o; };
const cil = (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n), cx = (a, b, c) => new THREE.BoxGeometry(a, b, c);
const geoF = {
  haste: junta([[cil(.0049, .0049, .010), '#e8e2d6', -.005], [cil(.0056, .0056, .0012), '#e8e2d6', .0004], [cil(.003, .003, .020, 12), '#c9ccd2', .010], [cil(.0022, .0022, .005, 12), '#c9ccd2', .0215], [new THREE.SphereGeometry(.0036, 12, 8), '#c9ccd2', .0245]]),
  tambor: junta([[cil(.0074, .0074, .0122, 28), '#c4c7cd', -.0058], [cx(.0105, .0006, .0019), '#33353a', .0004], [cx(.0019, .0006, .0105), '#33353a', .00041], [cx(.0045, .0006, .0008), '#33353a', .00042, .0038, .0038]]),
  cavilha: junta([[cil(.0039, .0039, .026, 14), '#e2bd84'], [cil(.0028, .0039, .002, 14), '#e2bd84', .014], [cil(.0039, .0028, .002, 14), '#e2bd84', -.014]]),
  parafuso: junta([[cil(.0025, .0025, .048, 12), '#d9b65c', .024], [cil(.0045, .0025, .003, 18), '#d9b65c', .0012], [cil(.0046, .0046, .0008, 18), '#d9b65c', -.0004], [cx(.0055, .0005, .001), '#3b2f14', -.0009], [cx(.001, .0005, .0055), '#3b2f14', -.0009]]),
  nivelador: junta([[cil(.0045, .0045, .04, 14), '#c4c7cd', -.012], [cil(.011, .011, .006, 6), '#c4c7cd', .009], [cil(.014, .019, .010, 24), '#1b1c1f', .021]])
};
geoF.haste.scale(1, 1, 1);
const geoFuro = (() => { const g = new THREE.CircleGeometry(1.25, 20); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(.72), 3)); const c = g.attributes.color; for (let i = 0; i < c.count; i++) c.setXYZ(i, .62, .42, .24); c.setXYZ(0, .015, .012, .01); return g; })(), matFuro = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2 });
const NOME = { haste: ['Haste + bucha minifix', 'CV14-05-1-32 e 31'], tambor: ['Tambor minifix', 'CV14-05-1-33'], cavilha: ['Cavilha Ø 8', 'CV14-05-1-34'], parafuso: ['Parafuso (furo Ø 5)', 'sem código no projeto'], nivelador: ['Nivelador 3/8"', 'CV14-05-1-08'] };

// ── roteiro ─────────────────────────────────────────────────────
const V = (x, y, z) => new THREE.Vector3(x, y, z), N = 17;
let M, passos = [], cams = [], inst = {}, T = 0, alvo = null, passo = 0, tocando = false, livre = false, raioX = false, sel = null, feira = null;
function preparo(tipo) {
  if (M) { cena.remove(M.raiz); for (const p of M.pecas) { p.mesh.geometry.dispose(); p.linha.geometry.dispose(); p.b?.geometry.dispose(); } for (const k in inst) { cena.remove(inst[k]); inst[k].dispose(); } feira && cena.remove(feira); feira = null; }
  M = monta(tipo, mats); cena.add(M.raiz); const { ini, grupos: G, conj: C } = M, q = r => M.papel(r), n = s => C[s]?.itens.length || 0;
  const mv = (o, a, b, v) => (Array.isArray(o) ? o : [o]).forEach(x => x.k.push({ a, b, v: typeof v === 'function' ? v(x) : v })), ap = (o, a, on = true) => (Array.isArray(o) ? o : [o]).forEach(x => x.vis.push({ a, on })), pos = (o, a, v) => mv(o, a, a, v), prega = (s, a, b) => C[s] && (C[s].t = [a, b]), gira = (s, a, b) => C[s] && (C[s].giro = [a, b]);
  const z = V(0, 0, 0), tudo = M.pecas, S1 = [...M.latT, ...M.frT, M.teto, ...M.divs], S2 = [M.tampo, ...M.ants.antT], S3 = [...M.latI, ...M.frI], S4 = [M.base, ...M.ants.antB], cxT = [...M.latT, ...M.frT], comB = tudo.filter(p => p.b), lado = d => p => V(Math.sign(p.c.x) * d, 0, 0), prof = d => p => V(0, 0, Math.sign(p.c.z - centroZ(p)) * d), centroZ = p => (p.papel === 'frT' ? (M.frT[0].c.z + M.frT[1].c.z) / 2 : (M.frI[0].c.z + M.frI[1].c.z) / 2);
  const some = (l, a) => ap(l, a, false);
  // 0 conferir: explode como na folha 1/21
  mv(G.S4, .12, .5, V(0, .2, 0)); mv(G.S3, .12, .55, V(0, .4, 0)); mv(G.S2, .12, .6, V(0, .62, 0)); mv(G.S1, .12, .65, V(0, .84, 0)); mv(M.teto, .2, .7, V(0, .2, 0)); mv(M.divs, .2, .7, p => p.dir.clone().multiplyScalar(.12)); mv(M.varoes, .2, .7, V(0, .07, 0));
  // 1 borracha
  comB.forEach(p => p.bk.push({ a: 1.02, b: 1.12, v: V(0, .13, 0) }, { a: 1.25 + .4 * p.id / tudo.length, b: 1.5 + .4 * p.id / tudo.length, v: z }));
  some(tudo, 1.99);
  // 2 hastes nas laterais do teto
  pos(G.S1, 2, V(0, -H.teto / 1000, 0)); pos(M.latT, 2, lado(.2)); pos(M.divs, 2, z); ap(M.latT, 2.01); prega('hasteLatT', 2.25, 2.88);
  // 3 tambores
  pos(M.frT, 3, prof(.27)); ap(M.frT, 3.01); prega('tamborFrT', 3.2, 3.62); prega('tamborSupT', 3.62, 3.94);
  // 4 fechar a caixa
  mv(M.frT, 4.05, 4.3, z); mv(M.latT, 4.35, 4.62, z); gira('tamborFrT', 4.68, 4.94);
  // 5 teto
  pos(M.teto, 5, V(0, .34, 0)); ap(M.teto, 5.01); prega('hasteTeto', 5.15, 5.45); mv(M.teto, 5.5, 5.7, z); gira('tamborSupT', 5.74, 5.95);
  // 6 divisórias
  mv(G.S1, 6.02, 6.12, V(0, -.42, 0)); prega('cavDivP', 6.15, 6.34); pos(M.divs, 6, p => p.dir.clone().multiplyScalar(.24)); ap(M.divs, 6.18); mv(M.divs, 6.38, 6.58, z); prega('parDivP', 6.6, 6.68); prega('cavTetoB', 6.68, 6.84); prega('cavDivB', 6.78, 6.95); some(S1, 6.995);
  // 7 tampo e anteparos
  pos(G.S2, 7, V(0, -.2, 0)); ap(M.tampo, 7.01); prega('cavAntT', 7.12, 7.32); pos(M.ants.antT, 7, V(0, .2, 0)); ap(M.ants.antT, 7.25); mv(M.ants.antT, 7.38, 7.58, z); prega('parAntT', 7.68, 7.95);
  // 8 teto no tampo
  pos(G.S1, 8, V(0, .2, 0)); ap(S1, 8.01); mv(G.S1, 8.15, 8.45, V(0, -.2, 0)); prega('parTetoB', 8.58, 8.8); prega('parDivB', 8.78, 8.95); some([...S1, ...S2], 8.995);
  // 9 caixa inferior
  pos(G.S3, 9, V(0, -.18, 0)); pos(M.latI, 9, lado(.22)); pos(M.frI, 9, prof(.3)); ap(S3, 9.01); prega('hasteLatI', 9.15, 9.45); prega('tamborFrI', 9.45, 9.75); prega('tamborSupI', 9.72, 9.95);
  // 10 fechar
  mv(M.frI, 10.05, 10.3, z); mv(M.latI, 10.35, 10.62, z); gira('tamborFrI', 10.68, 10.94);
  // 11 tampo sobre a caixa
  for (const g of [G.S1, G.S2]) { pos(g, 11, V(0, .22, 0)); mv(g, 11.5, 11.72, V(0, -.18, 0)); } ap([...S1, ...S2], 11.01); prega('hasteTampo', 11.18, 11.46); gira('tamborSupI', 11.76, 11.95); some([...S1, ...S2, ...S3], 11.995);
  // 12 base e anteparos
  pos(G.S4, 12, V(0, .4, 0)); ap(M.base, 12.01); prega('cavAntB', 12.12, 12.32); pos(M.ants.antB, 12, V(0, .2, 0)); ap(M.ants.antB, 12.25); mv(M.ants.antB, 12.38, 12.58, z); prega('parAntB', 12.68, 12.95);
  // 13 conjunto na base
  for (const g of [G.S1, G.S2, G.S3]) { pos(g, 13, V(0, .72, 0)); mv(g, 13.36, 13.6, V(0, .4, 0)); } ap([...S1, ...S2, ...S3], 13.01); prega('cavCaixaB', 13.12, 13.32); prega('parCaixaB', 13.7, 13.95);
  // 14 estrutura
  for (const g of [G.S1, G.S2, G.S3, G.S4]) mv(g, 14.6, 14.85, z); pos(G.S5, 14, V(0, .09, 0)); ap(M.est, 14.01); prega('nivel', 14.15, 14.42); mv(G.S5, 14.46, 14.56, z);
  // 15 varões
  pos(M.varoes, 15, V(0, .16, 0)); ap(M.varoes, 15.05); M.varoes.forEach((p, i) => mv(p, 15.15 + .5 * i / M.varoes.length, 15.42 + .5 * i / M.varoes.length, z));
  // câmera: tempo, alvo, azimute°, elevação°, raio enquadrado
  const zT = ini ? -.225 : 0, zI = ini ? -.175 : 0, rT = ini ? .5 : .66, rI = ini ? .62 : .78;
  cams = [[0, 0, .66, 0, 32, 14, 1.02], [.14, 0, .66, 0, 32, 14, 1.02], [.6, 0, 1.14, 0, 32, 16, 1.42], [.98, 0, 1.14, 0, 38, 16, 1.42], [1.2, 0, 1.12, 0, 42, 18, 1.38], [1.95, 0, 1.08, 0, 24, 18, 1.32],
    [2.02, 0, .24, zT, 34, 24, rT + .12], [2.2, 0, .24, zT, 34, 24, rT + .1], [2.75, 0, .24, zT, 46, 26, rT + .1], [2.98, 0, .24, zT, 46, 26, rT + .1],
    [3.1, 0, .24, zT, 205, 26, rT + .22], [3.3, 0, .24, zT - .1, 205, 24, .48], [3.6, 0, .26, zT - .05, 200, 30, .5], [3.94, 0, .26, zT, 200, 34, rT + .15],
    [4.08, 0, .24, zT, 145, 34, rT + .15], [4.62, 0, .24, zT, 40, 42, rT + .1], [4.94, 0, .26, zT, 40, 52, rT],
    [5.05, 0, .4, zT + .03, 40, 3, rT + .16], [5.4, 0, .5, zT + .03, 34, 1, rT + .1], [5.72, 0, .32, zT + .03, 34, 12, rT + .1], [5.98, 0, .3, zT + .03, 30, 12, rT + .08],
    [6.12, 0, .6, zT + .05, 34, 12, .72], [6.36, 0, .56, zT + .1, 40, 12, .62], [6.62, 0, .6, ini ? -.05 : 0, 34, 14, .74], [6.76, 0, .5, ini ? -.05 : 0, 34, 0, .66], [6.98, 0, .5, ini ? -.05 : 0, 24, -2, .68],
    [7.05, 0, .66, 0, 34, 30, .78], [7.34, 0, .66, 0, 34, 30, .78], [7.6, 0, .68, 0, 28, 18, .76], [7.72, 0, .62, 0, 26, -14, .74], [7.98, 0, .62, 0, 8, -14, .76],
    [8.05, 0, .98, 0, 34, 16, 1.0], [8.45, 0, .84, 0, 34, 14, .88], [8.6, 0, .66, 0, 26, -14, .76], [8.98, 0, .7, 0, 8, -12, .82],
    [9.05, 0, .32, zI, 34, 26, rI + .18], [9.3, 0, .32, zI, 44, 22, rI + .1], [9.5, 0, .32, zI, 120, 26, rI + .15], [9.95, 0, .34, zI, 205, 30, rI + .1],
    [10.08, 0, .32, zI, 150, 34, rI + .16], [10.62, 0, .32, zI, 40, 38, rI + .1], [10.94, 0, .34, zI, 38, 48, rI],
    [11.05, 0, .9, 0, 34, 4, 1.12], [11.4, 0, .9, 0, 30, -5, .95], [11.72, 0, .62, 0, 34, 10, .96], [11.98, 0, .62, 0, 30, 14, .96],
    [12.05, 0, .62, 0, 34, 30, .78], [12.34, 0, .62, 0, 34, 30, .78], [12.6, 0, .64, 0, 28, 18, .76], [12.72, 0, .58, 0, 26, -14, .74], [12.98, 0, .58, 0, 8, -14, .76],
    [13.06, 0, 1.24, 0, 34, 10, 1.3], [13.3, 0, 1.1, 0, 30, 2, 1.1], [13.6, 0, 1.05, 0, 34, 10, 1.1], [13.72, 0, .62, 0, 26, -14, .78], [13.98, 0, .62, 0, 8, -14, .8],
    [14.06, 0, .9, 0, 34, 12, 1.24], [14.2, 0, .16, .1, 34, 8, .6], [14.42, 0, .16, .1, 40, 8, .6], [14.6, 0, .85, 0, 34, 12, 1.15], [14.9, 0, .66, 0, 30, 13, 1.02],
    [15.08, 0, .72, 0, 30, 18, 1.05], [15.98, 0, .72, 0, 54, 20, 1.02], [16.1, 0, .66, 0, 40, 14, 1.0], [16.9, 0, .66, 0, 392, 13, 1.0], [17, 0, .66, 0, 392, 13, 1.0]];
  const cd = k => ({ k, n: 0 }), usa = (...rs) => { const m = new Map(); for (const p of rs.flat()) { const o = m.get(p.chave) || cd(p.chave); o.n++; m.set(p.chave, o); } return [...m.values()]; }, fr = (...ss) => { const m = {}; for (const s of ss) if (C[s]) m[C[s].tipo] = (m[C[s].tipo] || 0) + n(s); return Object.entries(m); };
  const nA = M.ants.antT.length, nD = M.divs.length, F = ini ? [1, 2, 3, 4] : [21, 22, 23, 24];
  const passoD = (fase, tit, txt, pc, sets, seg, folha, extra = {}) => ({ fase, tit, txt, pc, sets, fx: fr(...sets), seg, folha, ...extra });
  passos = [
    passoD(0, 'Confira as peças', [`Separe tudo no chão e confira com a folha ${F[0]}. A vasca ${ini ? 'inicial' : 'central'} é montada em três conjuntos: teto, tampo e base.`, 'Toque em qualquer peça para ver código, medida e furação.'], usa(tudo), [], 9, F[0]),
    passoD(0, 'Encaixe a borracha nos canais', [ini ? 'A borracha entra no contorno do tampo e da base (menos no fundo, que leva fita) e na borda dos anteparos e das divisórias.' : 'A borracha entra nas bordas do tampo e da base onde ficam os anteparos, e na borda dos anteparos e das divisórias.', 'Comece por uma ponta e vá pressionando até a outra, sem esticar.'], usa(comB), [], 7, ini ? 17 : 23, { bor: true }),
    passoD(1, 'Coloque as hastes nas laterais', [`Aplique as buchas e rosqueie ${n('hasteLatT')} hastes na face interna das duas laterais do teto: 3 em cada borda, a 50, 225 e 400 mm.`, ini ? 'As duas laterais são espelhadas: uma direita e uma esquerda. As cavilhas da divisória ficam do lado do fundo.' : 'As duas laterais são iguais. O furo do meio, do lado de fora, recebe a divisória.'], usa(M.latT), ['hasteLatT'], 8, F[1]),
    passoD(1, 'Encaixe os tambores', [`Coloque ${n('tamborFrT')} tambores nas bordas laterais das peças ${codigo(M.K.ft)} e mais ${n('tamborSupT')} na borda de cima das quatro peças.`, 'A seta do tambor fica virada para a borda, para a haste entrar.'], usa(cxT), ['tamborFrT', 'tamborSupT'], 9, ini ? 13 : 33),
    passoD(1, 'Feche a caixa do teto', ['Encoste as peças menores entre as laterais até as hastes entrarem nos tambores.', `Gire os ${n('tamborFrT')} tambores no sentido horário até travar. Confira o esquadro medindo as duas diagonais.`], usa(cxT), ['tamborFrT'], 8, F[1]),
    passoD(1, 'Prenda o teto', [`Rosqueie ${n('hasteTeto')} hastes na face de baixo do teto e desça sobre a caixa.`, ini ? 'O teto fica rente no fundo, avança 150 mm na frente e 50 mm de cada lado. Trave os 10 tambores por dentro.' : 'O teto fica rente nas duas pontas e avança 50 mm de cada lado. Trave os 10 tambores por dentro.'], usa([M.teto], cxT), ['hasteTeto', 'tamborSupT'], 9, ini ? 8 : 32),
    passoD(1, 'Encaixe as divisórias', [`Cada divisória entra na caixa com 2 cavilhas, a 30 e 185 mm de altura${ini ? '. Vão duas no fundo, uma de cada lado, e uma no centro da frente' : ', e 1 parafuso por dentro. Vai uma no centro de cada lateral'}.`, `Coloque também ${n('cavTetoB') + n('cavDivB')} cavilhas nos furos de baixo da caixa e das divisórias.`], usa(M.divs), ['cavDivP', 'parDivP', 'cavTetoB', 'cavDivB'], 9, ini ? 5 : 30),
    passoD(2, 'Monte os anteparos no tampo', [`Coloque ${n('cavAntT')} cavilhas nos furos da borda do tampo e encaixe os ${nA} anteparos.`, `Por baixo do tampo, aperte ${n('parAntT')} parafusos pelos furos passantes.`], usa([M.tampo], M.ants.antT), ['cavAntT', 'parAntT'], 10, ini ? 17 : 27),
    passoD(2, 'Fixe o conjunto do teto no tampo', ['Desça o conjunto do teto até as cavilhas entrarem no tampo.', `Por baixo, aperte ${n('parTetoB')} parafusos na caixa e ${n('parDivB')} nas divisórias. Faça em duas pessoas.`], usa(S1.filter(p => p !== M.teto), [M.tampo]), ['parTetoB', 'parDivB'], 9, ini ? 17 : 27),
    passoD(2, 'Prepare a caixa inferior', [`Rosqueie ${n('hasteLatI')} hastes nas laterais, a 50, 305 e 560 mm de altura.`, `Coloque ${n('tamborFrI')} tambores nas bordas das peças ${codigo(M.K.fi)} e ${n('tamborSupI')} na borda de cima.`], usa(S3), ['hasteLatI', 'tamborFrI', 'tamborSupI'], 10, ini ? 16 : 34),
    passoD(2, 'Feche a caixa inferior', ['Encaixe as peças menores entre as laterais, como na caixa do teto.', `Trave os ${n('tamborFrI')} tambores e confira o esquadro antes de seguir.`], usa(S3), ['tamborFrI'], 8, F[2]),
    passoD(2, 'Assente o tampo na caixa', [`Rosqueie ${n('hasteTampo')} hastes na face de baixo do tampo.`, `Desça o conjunto sobre a caixa inferior e trave os ${n('tamborSupI')} tambores por dentro. Faça em duas pessoas.`], usa([M.tampo], S3), ['hasteTampo', 'tamborSupI'], 9, ini ? 18 : 28),
    passoD(3, 'Monte os anteparos na base', [`Repita o que fez no tampo: ${n('cavAntB')} cavilhas e ${nA} anteparos.`, `Por baixo da base, aperte ${n('parAntB')} parafusos.`], usa([M.base], M.ants.antB), ['cavAntB', 'parAntB'], 9, ini ? 19 : 26),
    passoD(3, 'Fixe a caixa na base', [`Coloque ${n('cavCaixaB')} cavilhas embaixo da caixa inferior e assente o conjunto na base.`, `Por baixo, aperte ${n('parCaixaB')} parafusos. Só depois disso a estrutura metálica pode entrar.`], usa([M.base], S3), ['cavCaixaB', 'parCaixaB'], 10, ini ? 19 : 26),
    passoD(3, 'Coloque a estrutura metálica', ['Rosqueie os 6 niveladores nos pés e centralize a estrutura embaixo da base.', 'Prenda a base pelas chapinhas da estrutura. O projeto mostra as chapas, mas não informa a quantidade nem a medida desses parafusos.'], usa([M.est, M.base]), ['nivel'], 9, F[3]),
    passoD(4, 'Instale os varões', ['Prenda os suportes na face interna dos anteparos e na borda do teto. O varão fica acima da borda.', 'O projeto desenha os varões na vista explodida, mas não traz código, cota nem quantidade. Posição e tamanho aqui são aproximados.'], usa(M.varoes), [], 8, F[0]),
    passoD(4, 'Nivele e faça a conferência final', ['Ajuste os 6 niveladores até a vasca ficar firme e no nível.', ini ? 'Carga máxima: 200 kg em cima, por módulo, e 300 kg embaixo.' : 'Carga máxima: 200 kg em cima, por módulo, e 300 kg embaixo. Fica pronta para receber as vascas iniciais nas pontas.'], usa([M.est]), ['nivel'], 10, F[0], { fim: true })
  ];
  for (const t in geoF) { const l = M.fix.filter(f => f.tipo === t); if (!l.length) continue; const m = new THREE.InstancedMesh(geoF[t], new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .4, metalness: t === 'cavilha' ? 0 : .45 }), l.length); m.castShadow = false; m.frustumCulled = false; l.forEach((f, i) => { f.m = m; f.ix = i; m.setColorAt(i, new THREE.Color(1, 1, 1)); }); inst[t] = m; cena.add(m); }
  // furos visíveis: MDF aparente em volta de cada furação
  const fu = [], add = (peca, p, n, r, f) => fu.push({ f, peca, p: p.clone().addScaledVector(n, .0004), q: new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n), r }), sobe = V(0, 1, 0), desce = V(0, -1, 0);
  for (const f of M.fix) { if (f.tipo === 'haste') add(f.peca, f.p, f.e, .005); if (f.tipo === 'tambor') add(f.peca, f.p, f.e, .0075, f); if (f.tipo === 'cavilha') { add(f.peca, f.p, f.e, .004); if (f.e.y < -.9) add(f.p.y > .5 ? M.tampo : M.base, f.p, sobe, .004); } if (f.tipo === 'parafuso' && f.e.y > .9) { add(f.peca, f.p, desce, .0025); add(f.peca, V(f.p.x, f.p.y + .03, f.p.z), sobe, .0025); } }
  const mf = new THREE.InstancedMesh(geoFuro, matFuro, fu.length); mf.frustumCulled = false; inst.furos = mf; cena.add(mf); M.fu = fu;
}
// ── motor: tudo é função do tempo T (inteiro = passo) ───────────
const tmpV = V(0, 0, 0), tmpM = new THREE.Matrix4(), um = V(1, 1, 1), nada = V(0, 0, 0), qG = new THREE.Quaternion(), eY = V(0, 1, 0), branco = new THREE.Color(1, 1, 1), laranja = new THREE.Color(2.3, .72, .08);
function avalia(k, t, out) { out.set(0, 0, 0); for (const q of k) { if (t < q.a) break; if (t >= q.b) out.copy(q.v); else { out.lerp(q.v, suave((t - q.a) / (q.b - q.a))); break; } } return out; }
function visivel(p, t) { let on = true, a = -1; for (const v of p.vis) if (t >= v.a) { on = v.on; a = v.a; } return on ? (a < 0 ? 1 : .001 + .999 * faixa(t, a, a + .07)) : 0; }
function aplica(t) {
  const k = clamp(Math.floor(t + 1e-6), 0, N - 1), ps = passos[k], ativos = new Set(ps.pc.map(x => x.k)), poucos = k > 0 && k < N - 1 && !ps.bor;
  for (const g in M.grupos) { const G = M.grupos[g]; avalia(G.k, t, G.v); }
  for (const p of M.pecas) { const s = visivel(p, t); p.g.visible = s > 0; p.s = s; avalia(p.k, t, p.g.position).add(M.grupos[p.sub].v); p.pivo.scale.setScalar(Math.max(s, .001)); const ln = sel === p || (poucos && ativos.has(p.chave)); p.linha.material = ln ? realce.linha : p.mat === 'madeira' ? mats.linhaM : mats.linha; p.mesh.material = (raioX && sel !== p ? fantasma : mats)[p.mat]; if (p.b) { avalia(p.bk, t, p.b.position); p.b.material = ps.bor && t < k + .96 ? realce.borracha : raioX ? fantasma.borracha : mats.borracha; } }
  const at = new Set(ps.sets);
  for (const s in M.conj) { const c = M.conj[s], n = c.itens.length, on = at.has(s) && t < k + .985; if (!c.t) { for (const f of c.itens) f.m.setMatrixAt(f.ix, tmpM.makeScale(0, 0, 0)); continue; } const w = (t - c.t[0]) / (c.t[1] - c.t[0]) * (n + 2.5), gr = c.giro ? clamp((t - c.giro[0]) / (c.giro[1] - c.giro[0])) * (n + 2.5) : 0;
    for (const f of c.itens) { const e = f.posto = suave(clamp((w - f.i) / 2.5)); if (!e || !f.peca.g.visible || t < 2) { f.m.setMatrixAt(f.ix, tmpM.makeScale(0, 0, 0)); continue; } const dist = (f.tipo === 'tambor' ? .05 : f.tipo === 'nivelador' ? .05 : .075) * (1 - e) * f.entra; tmpV.copy(f.p).addScaledVector(f.e, dist).add(f.peca.g.position); qG.copy(f.q); const ang = f.tipo === 'parafuso' || f.tipo === 'haste' || f.tipo === 'nivelador' ? (1 - e) * 14 : c.giro ? suave(clamp((gr - f.i) / 2.5)) * PI : 0; if (ang) qG.multiply(giro.setFromAxisAngle(eY, -ang)); const z = clamp(e * 5); f.m.setMatrixAt(f.ix, tmpM.compose(tmpV, qG, tmpS.set(z, z, z))); f.m.setColorAt(f.ix, on ? laranja : branco); } }
  M.fu.forEach((f, i) => inst.furos.setMatrixAt(i, f.peca.s >= 1 && t > 1 && !(f.f && f.f.posto > .85) ? tmpM.compose(tmpV.copy(f.p).add(f.peca.g.position), f.q, tmpS.set(f.r, f.r, f.r)) : tmpM.makeScale(0, 0, 0)));
  for (const i in inst) { inst[i].instanceMatrix.needsUpdate = true; if (inst[i].instanceColor) inst[i].instanceColor.needsUpdate = true; }
  if (feira) feira.visible = k === N - 1;
  cotas.visible = k === N - 1 && t > N - .2 && mostraCotas;
}
const giro = new THREE.Quaternion(), tmpS = V(1, 1, 1);
const estC = { p: V(0, .66, 0), az: 32, el: 14, r: 1 };
function camera(t, out) { let i = 0; while (i < cams.length - 2 && cams[i + 1][0] < t) i++; const a = cams[i], b = cams[i + 1], k = faixa(t, a[0], b[0]); out.p.set(lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k)); out.az = lerp(a[4], b[4], k); out.el = lerp(a[5], b[5], k); out.r = lerp(a[6], b[6], k); return out; }
const eF = V(0, 0, 0), eR = V(0, 0, 0), eU = V(0, 0, 0), fimC = { pos: V(0, 1, 5), alvo: V(0, .6, 0) }, SOLTO = [[13.64, 13.99], [14.12, 14.5]];
function cantos() { const l = []; for (const p of M.pecas) { if (!(p.s > .02)) continue; const b = p.mesh.geometry.boundingBox, o = p.g.position; for (let i = 0; i < 8; i++) l.push([p.c.x + o.x + (i & 1 ? b.max.x : b.min.x), p.c.y + o.y + (i & 2 ? b.max.y : b.min.y), p.c.z + o.z + (i & 4 ? b.max.z : b.min.z)]); } if (cotas.visible) for (const x of [-.6, .86]) for (const z of [-.45, .6]) l.push([x, 0, z], [x > 0 ? .87 : x, 1.3, -.45]); return l; }
function poeCamera(c, t, dt) {
  const v = Math.tan(cam.fov * PI / 360), h = v * cam.aspect, a = c.az * PI / 180, e = c.el * PI / 180; eF.set(-Math.sin(a) * Math.cos(e), -Math.sin(e), -Math.cos(a) * Math.cos(e)); eR.set(Math.cos(a), 0, -Math.sin(a)); eU.crossVectors(eR, eF);
  const pts = SOLTO.some(q => t > q[0] && t < q[1]) ? [] : cantos();
  if (pts.length) { const H = h * .95, W = v * .94, Wt = v * (1 - 2 * Math.min(60, LH * .2) / LH), m = [-1e9, -1e9, -1e9, -1e9]; let z0 = 1e9, z1 = -1e9; for (const p of pts) { const x = p[0] * eR.x + p[1] * eR.y + p[2] * eR.z, y = p[0] * eU.x + p[1] * eU.y + p[2] * eU.z, z = p[0] * eF.x + p[1] * eF.y + p[2] * eF.z; m[0] = Math.max(m[0], x - H * z); m[1] = Math.max(m[1], -x - H * z); m[2] = Math.max(m[2], y - Wt * z); m[3] = Math.max(m[3], -y - W * z); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const cz = Math.min(-(m[0] + m[1]) / (2 * H), -(m[2] + m[3]) / (Wt + W)); fimC.pos.set(0, 0, 0).addScaledVector(eR, (m[0] - m[1]) / 2).addScaledVector(eU, (m[2] + Wt * cz - m[3] - W * cz) / 2).addScaledVector(eF, cz); fimC.alvo.copy(fimC.pos).addScaledVector(eF, (z0 + z1) / 2 - cz); }
  else { const d = c.r / Math.sin(Math.atan(Math.min(v, h * 1.12))); fimC.alvo.copy(c.p); fimC.pos.copy(c.p).addScaledVector(eF, -d); }
  if (fimC.pos.y < .04) fimC.pos.y = .04; const k = dt === undefined ? 1 : 1 - Math.exp(-dt * 5.5); cam.position.lerp(fimC.pos, k); ctl.target.lerp(fimC.alvo, k); cam.lookAt(ctl.target); }

// ── lupa: segunda câmera sobre uma ferragem do passo ────────────
const camL = new THREE.PerspectiveCamera(26, 1, .02, 6), lado = V(0, 0, 0); let lupaOn = true;
function lupa(t) { const ps = passos[Math.min(N - 1, Math.floor(t + 1e-6))]; let c = null, m = -1, fim = 0; for (const s of ps.sets) { const q = M.conj[s]; if (!q) continue; for (const j of [q.t, q.giro]) if (j && Math.floor(j[0]) === Math.floor(t + 1e-6)) if (t > j[0] - .04 && j[0] > m) { m = j[0]; c = q; fim = j[1]; } }
  if (!c || t > fim + .03 || !lupaOn) return null; const f = c.itens[Math.min(c.itens.length - 1, Math.max(1, Math.round(c.itens.length * .3)))]; if (!f.peca.g.visible) return null;
  const alvoL = tmpV.copy(f.p).add(f.peca.g.position).addScaledVector(f.e, f.tipo === 'nivelador' ? -.01 : f.entra * .012); lado.copy(cam.position).sub(alvoL).normalize(); lado.addScaledVector(f.e, -lado.dot(f.e)); if (lado.lengthSq() < .01) lado.set(.3, .6, .7); lado.normalize();
  const a = f.tipo === 'tambor' ? [1, .5, .16] : [.55 * f.entra, 1, f.tipo === 'nivelador' ? .3 : .21], pos = V(0, 0, 0).addScaledVector(f.e, a[0]).addScaledVector(lado, a[1]).normalize().multiplyScalar(a[2]).add(alvoL); if (f.tipo === 'tambor') pos.y += .03; camL.position.copy(pos); camL.up.set(0, 1, 0); camL.lookAt(alvoL); return f; }
// ── cotas gerais e abastecimento ────────────────────────────────
let mostraCotas = true; const cotas = new THREE.Group(); cena.add(cotas);
{ const m = new THREE.LineBasicMaterial({ color: '#c25400' }), seg = (a, b) => cotas.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), m)), rot = (t, p) => { const c = document.createElement('canvas'); c.width = 320; c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#171717'; x.beginPath(); x.roundRect(4, 4, 312, 88, 20); x.fill(); x.fillStyle = '#fff'; x.font = '700 50px "Open Sans Variable", "Open Sans", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 160, 50); const k = new THREE.CanvasTexture(c); k.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: k, depthTest: false })); s.scale.set(.27, .081, 1); s.position.copy(p); s.renderOrder = 9; cotas.add(s); };
  const y = .012, Z = .56, X = .72; seg(V(-.6, y, Z), V(.6, y, Z)); for (const x of [-.6, .6]) seg(V(x, y, Z - .04), V(x, y, Z + .04)); rot('1200 mm', V(0, .02, Z)); seg(V(X, y, -.45), V(X, y, .45)); for (const z of [-.45, .45]) seg(V(X - .04, y, z), V(X + .04, y, z)); rot('900 mm', V(X, .02, 0)); seg(V(X, 0, -.45), V(X, 1.3, -.45)); for (const h of [0, 1.3]) seg(V(X - .04, h, -.45), V(X + .04, h, -.45)); rot('1300 mm', V(X, .95, -.45)); }
function abastece() {
  if (feira) { cena.remove(feira); feira = null; return false; }
  feira = new THREE.Group(); let s = 11; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, ini = M.ini;
  const melancia = textura(256, 128, (x, y) => { const k = Math.sin(x / 256 * PI * 20 + ruido(x * .12, y * .12) * 3.4); return k > .15 ? [38, 82, 34] : [132, 168, 84]; }, 1, 1), tipos = { tomate: ['#c4200f', .036], laranja: ['#f08a12', .038], cebola: ['#b9743f', .037], pimentao: ['#2f7a22', .038], maca: ['#8fb83a', .037], melancia: ['#ffffff', .105, melancia], melao: ['#c98a1c', .078] };
  const dentro = (x, d, r) => { const f = 32 + r; if (x < f || x > 1200 - f || d < 14 + (ini ? r : 0) || d > (ini ? 868 : 886) - r) return false; if (ini) { const q = (930 - x) * 0 + 0; for (const X of [x, 1200 - x]) if ((X) * 250 + (d - 650) * -270 < (f + 4) * 368) return false; } return true; };
  const zona = (tp, h, cx, dx, teste, alt) => { const [cor, raio, mapa] = tipos[tp], r = raio * 1000, l = []; for (let c = 0; c < alt; c++) for (let i = 0; i < 900; i++) { const x = rnd() * 1200, d = rnd() * 900, H2 = h + r + c * r * 1.45, m = r + c * r * .8; if (!dentro(x, d, m) || !teste(x, d, r + 4)) continue; if (Math.abs(x - 600) < cx + r + c * r * .1 && d < dx + r) continue; let ok = true; for (const o of l) if (Math.hypot(o[0] - x, o[1] - d, o[2] - H2) < r * 1.86) { ok = false; break; } if (ok) l.push([x, d, H2]); }
    const g = new THREE.InstancedMesh(new THREE.SphereGeometry(raio, 22, 16), new THREE.MeshStandardMaterial({ color: cor, map: mapa || null, roughness: .42 }), l.length), o = new THREE.Object3D(); l.forEach(([x, d, y], i) => { o.position.copy(P(x, d, y)); o.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); const k = .94 + rnd() * .1; o.scale.set(k, k * (tp === 'tomate' ? .88 : 1), k); o.updateMatrix(); g.setMatrixAt(i, o.matrix); g.setColorAt(i, new THREE.Color().setScalar(.82 + rnd() * .3)); }); g.castShadow = g.receiveShadow = true; feira.add(g); };
  const meio = (x, r) => Math.abs(x - 600) > r + 8;
  if (ini) { zona('tomate', H.teto, 150, 450, (x, d, r) => x > 600 && (d > 450 ? meio(x, r) : true), 3); zona('laranja', H.teto, 150, 450, (x, d, r) => x < 600 && (d > 450 ? meio(x, r) : true), 3); zona('melancia', H.caixa, 250, 550, (x, d, r) => x > 600 + r, 1); zona('melao', H.caixa, 250, 550, (x, d, r) => x < 600 - r, 1); }
  else { const c = [['tomate', 1, 1], ['pimentao', 1, -1], ['cebola', -1, 1], ['laranja', -1, -1]]; for (const [t, a, b] of c) zona(t, H.teto, 150, 900, (x, d, r) => (x - 600) * a > 0 && (d - 450) * b > r + 8, 3); zona('melancia', H.caixa, 250, 900, (x, d) => x > 600, 1); zona('melao', H.caixa, 250, 900, (x, d) => x < 600, 1); }
  cena.add(feira); return true;
}

// ── interface ───────────────────────────────────────────────────
const FASES = ['Preparação', '1º Teto', '2º Tampo', '3º Base', 'Acabamento'], memo = { le() { try { return JSON.parse(localStorage.getItem('vasca-cv14') || '{}'); } catch { return {}; } }, grava() { try { localStorage.setItem('vasca-cv14', JSON.stringify({ tipo: M.tipo, passo })); } catch { } } };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), num = x => String(x).replace('.', ',');
function pintaPasso() {
  const p = passos[passo]; $('#fase').textContent = FASES[p.fase]; $('#num').innerHTML = `<b>Passo ${passo + 1}</b><span>de ${N}, ref. folha ${p.folha}</span>`; $('#tit').textContent = p.tit; $('#txt').innerHTML = p.txt.map(t => `<li>${esc(t)}</li>`).join('');
  const lp = passo === 0 ? [] : p.pc; $('#uso').innerHTML = p.fx.map(([t, q]) => `<li class="f"><b>${q}×</b> ${NOME[t][0]}</li>`).join('') + lp.map(x => `<li><button data-peca="${x.k}"><b>${x.n}×</b> ${esc(info(x.k)[0])}<span>${codigo(x.k)}</span></button></li>`).join('');
  $('#folha').textContent = `Referência: projeto CV14-05, folha ${p.folha} de 35`; $('#ant').disabled = passo === 0; $('#prox').textContent = passo === N - 1 ? 'Recomeçar' : 'Próximo'; $('#extra').hidden = !p.fim;
  $('#trilha').innerHTML = passos.map((q, j) => `<button data-ir="${j}" title="${esc(q.tit)}"${j === passo ? ' aria-current="step"' : ''} class="${j < passo ? 'ok' : ''}">Passo ${j + 1}</button>`).join(''); { const c = $('#trilha'), b = c.children[passo]; c.scrollLeft = b.offsetLeft - (c.clientWidth - b.offsetWidth) / 2; }
  $('#painel').scrollTop = 0; memo.grava();
}
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
function vai(i, toca = true) { passo = clamp(i, 0, N - 1); T = passo + (calmo ? .97 : 0); livre = false; escolhe(null); tocando = toca && !calmo; pintaPasso(); botao(); aba('montar'); }
function botao() { $('#play').setAttribute('aria-label', tocando ? 'Pausar' : 'Repetir ou continuar'); $('#play').innerHTML = tocando ? '<svg viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>' : T >= passo + .96 ? '<svg viewBox="0 0 24 24"><path d="M12 5a7 7 0 1 1-6.7 5h2.1A5 5 0 1 0 12 7v3L7 6l5-4z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>'; }
$('#play').onclick = () => { if (!tocando && T >= passo + .96) { T = passo; livre = false; } tocando = !tocando; botao(); };
$('#ant').onclick = () => vai(passo - 1); $('#prox').onclick = () => vai(passo === N - 1 ? 0 : passo + 1);
$('#tempo').oninput = e => { tocando = false; T = passo + e.target.value / 1000 * .98; botao(); };
$('#trilha').onclick = e => { const b = e.target.closest('[data-ir]'); if (b) vai(+b.dataset.ir); };
document.addEventListener('keydown', e => { if (e.target.matches('input')) return; if (e.key === 'ArrowRight') vai(passo + 1); if (e.key === 'ArrowLeft') vai(passo - 1); if (e.key === 'Escape') cheia(false); });
$('#rx').onclick = e => { raioX = !raioX; e.currentTarget.setAttribute('aria-pressed', raioX); }; $('#centro').onclick = () => { livre = false; escolhe(null); };
function cheia(on) { $('#app').classList.toggle('cheia', on); $('#tela').textContent = on ? 'Sair' : 'Tela cheia'; $('#tela').setAttribute('aria-pressed', on); if (on) aba('montar'); try { on ? document.documentElement.requestFullscreen?.()?.catch(() => { }) : document.fullscreenElement && document.exitFullscreen(); } catch { } }
$('#tela').onclick = () => cheia(!$('#app').classList.contains('cheia')); document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && $('#app').classList.contains('cheia')) cheia(false); });
$('#encher').onclick = e => { const on = abastece(); e.currentTarget.setAttribute('aria-pressed', on); }; $('#med').onclick = e => { mostraCotas = !mostraCotas; e.currentTarget.setAttribute('aria-pressed', mostraCotas); };
const solta = () => { livre = true; $('#centro').hidden = false; }; tela.addEventListener('wheel', solta, { passive: true }); tela.addEventListener('pointermove', e => { if (toque && (e.buttons || e.pointerType === 'touch') && Math.hypot(e.clientX - toque[0], e.clientY - toque[1]) > 6) solta(); });
function aba(a) { for (const s of ['montar', 'pecas', 'conferir']) { $('#' + s).hidden = s !== a; $(`[data-aba=${s}]`).setAttribute('aria-selected', s === a); } if (a !== 'montar') $('#painel').scrollTop = 0; }
$('#abas').onclick = e => { const b = e.target.closest('[data-aba]'); if (b) { aba(b.dataset.aba); if (b.dataset.aba === 'pecas') lista(); } };
document.addEventListener('click', e => { const b = e.target.closest('[data-peca]'); if (b) abre(b.dataset.peca); });
// toque em uma peça da cena
const raio = new THREE.Raycaster(); tela.addEventListener('pointerdown', e => toque = [e.clientX, e.clientY, performance.now()]);
tela.addEventListener('pointerup', e => { if (!toque || Math.hypot(e.clientX - toque[0], e.clientY - toque[1]) > 8 || performance.now() - toque[2] > 500) return; const r = tela.getBoundingClientRect(); raio.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); const h = raio.intersectObjects(M.pecas.filter(p => p.g.visible).flatMap(p => p.b ? [p.mesh, p.b] : [p.mesh]), false)[0]; escolhe(h ? h.object.userData.p : null); });
function escolhe(p) { sel = p; const e = $('#etiqueta'); e.hidden = !p; if (p) { const i = info(p.chave); e.innerHTML = `<b>${esc(i[0])}</b><span>${codigo(p.chave)}, ${esc(i[2])}${i[2].includes('×') ? ' mm' : ''}</span><button data-peca="${p.chave}">Ver ficha</button>`; } }
// ── fichas ──────────────────────────────────────────────────────
const COR = { 5: '#0b7a75', 8: '#8a5a00', 10: '#b3261e', 15: '#5b3fa8' }, USO = { 5: 'passante para parafuso', 8: 'cavilha', 10: 'bucha minifix', 15: 'tambor minifix' };
function desenho(f, fu, mini) { const m = mini ? 0 : Math.max(f.w, f.h) * .1, k = Math.max(f.w, f.h) / 340, X = x => f.topo ? x : f.w - x; let s = `<svg viewBox="${-m} ${-m} ${f.w + 2 * m} ${f.h + 2 * m}" ${mini ? 'class="mini" aria-hidden="true"' : `role="img" aria-label="Desenho da peça com ${fu.length} furos"`}><path d="M${f.cont.map(([x, y]) => X(x).toFixed(1) + ' ' + y.toFixed(1)).join('L')}Z" class="pc" stroke-width="${mini ? k * 4 : k * 1.2}"/>`;
  if (!mini) { for (const [r, x, y, d] of fu) s += `<g class="fu" data-r="${r}"><circle cx="${X(x)}" cy="${y}" r="${Math.max(d / 2, k * 3.2)}" fill="${COR[d]}"/><circle cx="${X(x)}" cy="${y}" r="${k * 11}" fill="transparent"/></g>`; const fs = k * 13; s += `<g class="ct" font-size="${fs}" stroke-width="${k}"><path d="M0 ${-m * .42}H${f.w}M0 ${-m * .62}V${-m * .2}M${f.w} ${-m * .62}V${-m * .2}M${-m * .42} 0V${f.h}M${-m * .62} 0H${-m * .2}M${-m * .62} ${f.h}H${-m * .2}"/><text x="${f.w / 2}" y="${-m * .55}" text-anchor="middle">${f.w}</text><text transform="translate(${-m * .55} ${f.h / 2})rotate(-90)" text-anchor="middle">${f.h}</text></g>`; }
  return s + '</svg>'; }
function lista() { $('#ficha').hidden = true; $('#lista').hidden = false; const c = new Map(); for (const p of M.pecas) c.set(p.chave, (c.get(p.chave) || 0) + 1); const ordem = [M.K.teto, M.K.lt, M.K.ft, '27', M.K.tampo, ...[...c.keys()].filter(k => k.startsWith('16')), M.K.li, M.K.fi, M.K.base, 'EST', 'VAR'];
  $('#lista').innerHTML = ordem.map(k => { const i = info(k), f = ficha(k); return `<li><button data-peca="${k}">${f ? desenho(f, [], true) : '<svg class="mini" viewBox="0 0 60 40" aria-hidden="true"><path class="pc" stroke-width="2" d="M4 14L30 4L56 14L30 26ZM4 14V32M30 26V38M56 14V32"/></svg>'}<span><b>${esc(i[0])}</b><small>${codigo(k)}</small><small>${esc(i[2])}</small></span><em>${k === 'VAR' ? '' : c.get(k) + '×'}</em></button></li>`; }).join(''); }
function abre(k) { cheia(false); aba('pecas'); $('#lista').hidden = true; const e = $('#ficha'), i = info(k), f = ficha(k), q = M.pecas.filter(p => p.chave === k); e.hidden = false;
  e.innerHTML = `<button class="volta" id="volta">Todas as peças</button><h2>${esc(i[0])}</h2><p class="cod">${codigo(k)}</p><dl><div><dt>Medida</dt><dd>${esc(i[2])}${i[2].includes('×') ? ' mm' : ''}</dd></div><div><dt>Quantidade</dt><dd>${k === 'VAR' ? 'não informada' : q.length}</dd></div><div><dt>Cor</dt><dd>${esc(i[1])}</dd></div><div><dt>Material</dt><dd>${esc(i[4])}</dd></div>${i[3] ? `<div><dt>Fita de borda</dt><dd>${esc(i[3])}</dd></div>` : ''}<div><dt>Folha do projeto</dt><dd>${i[5].join(', ')}</dd></div></dl>` + (f ? f.furos.map(([n, fu]) => { const g = {}; fu.forEach(x => (g[x[3]] ??= []).push(x)); return `<section><h3>${n}</h3>${desenho(f, fu)}<ul class="leg">${Object.keys(g).map(d => `<li><i style="background:${COR[d]}"></i>${g[d].length} furos Ø ${d}, ${USO[d]}</li>`).join('')}</ul><details><summary>Tabela com ${fu.length} furos</summary><table><thead><tr><th>Furo</th><th>X</th><th>Y</th><th>Ø</th><th>Prof.</th></tr></thead><tbody>${fu.map(x => `<tr data-r="${x[0]}"><th>${x[0]}</th><td>${num(x[1])}</td><td>${num(x[2])}</td><td>${x[3]}</td><td>${num(x[4])}</td></tr>`).join('')}</tbody></table></details></section>`; }).join('') + `<p class="nota">${f.topo ? 'Furos no topo (espessura) da peça. X da esquerda para a direita e Y de cima para baixo.' : 'Origem no canto superior direito, como no projeto: X para a esquerda e Y para baixo.'} Medidas em mm.</p>` : '<p class="nota">Peça sem desenho cotado no projeto. A forma foi lida das vistas explodidas.</p>');
  $('#volta').onclick = lista; $('#painel').scrollTop = 0; const v = q.find(p => p.g.visible); escolhe(v || null); if (v) $('#etiqueta').hidden = true;
  e.onclick = ev => { const r = ev.target.closest('[data-r]'); if (!r) return; const s = r.closest('section'); s.querySelector('details').open = true; for (const x of s.querySelectorAll('[data-r]')) x.classList.toggle('on', x.dataset.r === r.dataset.r); }; }
// ── conferência ─────────────────────────────────────────────────
function conferencia() { const c = {}; for (const f of M.fix) c[f.tipo] = (c[f.tipo] || 0) + 1; const l35 = { tambor: 49, haste: 34, cavilha: 27, nivelador: 6 };
  $('#ferr').innerHTML = ['haste', 'tambor', 'cavilha', 'parafuso', 'nivelador'].map(t => { const p = M.ini ? l35[t] : undefined; return `<tr><th>${NOME[t][0]}<small>${NOME[t][1]}</small></th><td><b>${c[t]}</b></td><td${p !== undefined && p !== c[t] ? ' class="dif"' : ''}>${p ?? 'não consta'}</td></tr>`; }).join('');
  const av = M.ini ? [['Quantidade de ferragens', `A folha 35 pede 49 tambores, 34 hastes e buchas e 27 cavilhas. Somando os furos das folhas 8 a 19, a montagem usa ${c.tambor}, ${c.haste} e ${c.cavilha}. Separar só o que está na folha 35 deixa faltando hastes, buchas e cavilhas.`], ['Medida dos anteparos', 'A lista da folha 1 traz 10 anteparos de 338 mm. Pelos furos e pelas folhas 6 e 7, são 6 de 630 mm e 4 de 338 mm.'], ['Furos do tampo (folha 17)', 'A29 e A30 estão fora de simetria com A5 e A4: diferença de 3,4 a 7,3 mm por eixo. Continuam na linha do anteparo, então a peça monta. Na base (folha 19) os pontos são simétricos.'], ['Rótulos A15 e A16', 'A tabela da folha 17 pula de A14 para A17. Vale confirmar se são furos excluídos ou esquecidos.']] : [['Ferragens da central', 'A folha 35 é só da cabeceira. O projeto não traz lista de ferragens para a central; a coluna “montagem” foi contada pelos furos das folhas 26 a 34.'], ['Acabamento de borda', 'A lista da folha 21 pede fita nos 4 lados do tampo e da base, mas as folhas 23 e 24 mostram a linha do canal de borracha na borda dos anteparos.']];
  av.push(['Parafusos', 'O projeto mostra furos passantes Ø 5 na chapa de 30 mm, mas não informa tipo, comprimento nem quantidade de parafusos. O comprimento que aparece no 3D é ilustrativo.'], ['Estrutura e varões', 'Não há folha cotada. A altura da estrutura (150 mm) foi deduzida dos 1300 mm do catálogo menos as peças de MDF.'], ['Cor da madeira', 'O projeto diz Tempranillo e o catálogo diz Araton. Confirme o padrão antes de comprar a chapa.']);
  $('#avisos').innerHTML = av.map(([t, x]) => `<li><b>${t}</b><p>${x}</p></li>`).join(''); $('#esp').innerHTML = [['Tamanho', '1200 × 900 × 1300 mm'], ['Peso', M.ini ? '89 kg' : '105,6 kg'], ['Carga em cima', '200 kg por módulo'], ['Carga embaixo', '300 kg'], ['Caixa', '925 × 225 × 1235 mm'], ['Cubagem', '0,26 m³']].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''); }
function troca(tipo, i = 0, toca = true) { preparo(tipo); for (const b of document.querySelectorAll('[data-tipo]')) b.setAttribute('aria-pressed', b.dataset.tipo === tipo); $('#encher').setAttribute('aria-pressed', false); conferencia(); vai(i, toca); }
$('#tipos').onclick = e => { const b = e.target.closest('[data-tipo]'); if (b && b.dataset.tipo !== M.tipo) troca(b.dataset.tipo); };

// ── ciclo ───────────────────────────────────────────────────────
let LW = 1, LH = 1; function mede() { const r = $('#palco').getBoundingClientRect(); if (!r.width) return; LW = r.width; LH = r.height; R.setSize(LW, LH, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); }
const obs = new ResizeObserver(mede); obs.observe($('#palco')); mede();
const m0 = memo.le(); await document.fonts.ready; troca(m0.tipo === 'central' ? 'central' : 'inicial', m0.passo | 0, !(m0.passo > 0)); $('#carga').remove();
let ant = performance.now(), lento = 0;
function quadro(ag) { const dt = clamp((ag - ant) / 1000, 0, .05); ant = ag; if (dt > 0 && dt < .05 || nitidez <= 1.5) { lento = 0; } else if (++lento > 25) { nitidez = Math.max(1.5, nitidez - .5); R.setPixelRatio(nitidez); mede(); lento = 0; } if (tocando) { T += dt / passos[passo].seg; if (T >= passo + .98) { T = passo + .98; tocando = false; botao(); } } desenha(dt); requestAnimationFrame(quadro); }
function desenha(dt) { aplica(T); $('#tempo').value = (T - passo) / .98 * 1000; $('#tempo').style.setProperty('--v', (T - passo) / .98 * 100 + '%'); if (!livre) { poeCamera(camera(T, estC), T, dt); $('#centro').hidden = true; } else ctl.update(); sol.target.position.set(0, .5, 0); R.setScissorTest(false); R.setViewport(0, 0, LW, LH); R.render(cena, cam); const f = lupa(T), q = $('#lupa'); if (q.hidden === !!f) q.hidden = !f; if (f) { const w = q.clientWidth, x = q.offsetLeft + q.clientLeft, y = LH - q.offsetTop - q.clientTop - w; R.shadowMap.autoUpdate = false; R.setScissorTest(true); R.setScissor(x, y, w, w); R.setViewport(x, y, w, w); R.render(cena, camL); R.setScissorTest(false); R.shadowMap.autoUpdate = true; const n = NOME[f.tipo][0]; if (q.dataset.n !== n) { q.dataset.n = n; q.firstElementChild.textContent = n; } } }
window.__v = { ir(t, tipo) { if (tipo && tipo !== M.tipo) troca(tipo); passo = Math.min(N - 1, Math.floor(t)); T = t; tocando = false; livre = false; pintaPasso(); botao(); desenha(); }, get M() { return M; }, abastece, abre, aba, rx: v => raioX = v, desenha, cheia, fora() { cam.updateMatrixWorld(); let m = 0; for (const p of cantos()) { tmpV.set(...p).project(cam); m = Math.max(m, Math.abs(tmpV.x), -tmpV.y, tmpV.y / (1 - 2 * Math.min(60, LH * .2) / LH)); } return +m.toFixed(3); } };
if (!window.__manual) requestAnimationFrame(quadro);
