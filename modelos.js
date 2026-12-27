// Geometria e sequência de montagem das vascas CV14-05 (medidas em mm, tiradas das 35 folhas do projeto).
// Convenção de planta: x = largura (0 a 1200), d = profundidade (0 = fundo, 900 = frente), h = altura do piso.
import * as THREE from 'three';

export const mm = .001, PI = Math.PI;
export const P = (x, d, h) => new THREE.Vector3((600 - x) * mm, h * mm, (d - 450) * mm);
const eixo = (x, d, h) => new THREE.Vector3(-x, h, d).normalize();
// níveis: estrutura 150, base 30, caixa 610, tampo 30, caixa do teto 450, teto 30 = 1300 mm
export const H = { base: 150, caixa: 180, tampo: 790, teto: 820, topo: 1270, fim: 1300 };

const matriz = (o, x, y) => { const z = new THREE.Vector3().crossVectors(x, y); return new THREE.Matrix4().makeBasis(x, y, z).setPosition(o); };
const furos = {};
export const registraFuros = f => Object.assign(furos, f);

// contornos em mm
const arco = (pts, cx, cy, r, a0, a1, n = 7) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } };
export const contAnteparo = L => { const p = [[0, 0]]; arco(p, 20, 90, 20, PI, PI / 2); arco(p, L - 20, 90, 20, PI / 2, 0); p.push([L, 0]); return p; };
export const contDivisoria = () => { // 0 = ponta baixa, 418 = encosto na caixa
  const a = .3857, t1 = 100 * Math.tan(a / 2), t2 = 10 * Math.tan((PI / 2 - a) / 2), hA = 101.3 + t2, xv = 418 - 110.5 - t1, p = [[0, 0]];
  arco(p, 10, 101.3, 10, PI, PI / 2 + a, 5); arco(p, xv + t1, 125, 100, PI / 2 + a, PI / 2, 8); p.push([418, 225], [418, 0]); return p; };
export const contTampo = () => { // sentido: fundo → lateral → diagonal → frente → diagonal → lateral
  const v = [[0, 0], [0, 650], [270, 900], [930, 900], [1200, 650], [1200, 0]], p = [v[0]];
  for (let i = 1; i < 5; i++) { const [a, b, c] = [v[i - 1], v[i], v[i + 1]], u = n => { const l = Math.hypot(...n); return [n[0] / l, n[1] / l]; }, e = u([a[0] - b[0], a[1] - b[1]]), s = u([c[0] - b[0], c[1] - b[1]]), ang = Math.acos(e[0] * s[0] + e[1] * s[1]), t = 50 / Math.tan(ang / 2);
    for (let k = 0; k <= 8; k++) { const q = k / 8, A = [b[0] + e[0] * t, b[1] + e[1] * t], C = [b[0] + s[0] * t, b[1] + s[1] * t], bi = u([e[0] + s[0], e[1] + s[1]]), O = [b[0] + bi[0] * 50 / Math.sin(ang / 2), b[1] + bi[1] * 50 / Math.sin(ang / 2)], m = [A[0] + (C[0] - A[0]) * q - O[0], A[1] + (C[1] - A[1]) * q - O[1]], n = u(m); p.push([O[0] + n[0] * 50, O[1] + n[1] * 50]); } }
  p.push(v[5]); return p; };

const forma = p => new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x * mm, y * mm)));
function tira(p, e, centro) { // perfil de borracha acompanhando um contorno aberto
  const n = p.length, c = centro || p.reduce((s, q) => [s[0] + q[0] / n, s[1] + q[1] / n], [0, 0]), fora = p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l; if (nx * (q[0] - c[0]) + ny * (q[1] - c[1]) < 0) { nx = -nx; ny = -ny; } return [q[0] + nx * e, q[1] + ny * e]; });
  return forma([...p, ...fora.reverse()]);
}

const INFO = {
  '09': ['Teto', 'Preto TX', '600 × 400 × 30', '4 lados', 'MDF 30 mm (2 × 15)', [8]], '10': ['Lateral do teto', 'Preto TX', '450 × 450 × 15', '2 lados', 'MDF 15 mm', [9, 10, 11, 12]], '11': ['Frente e fundo do teto', 'Preto TX', '270 × 450 × 15', '2 lados maiores', 'MDF 15 mm', [13, 14]],
  '12': ['Tampo', 'Preto TX', '1200 × 900 × 30', 'só no fundo', 'MDF 30 mm (2 × 15)', [17, 18]], '13': ['Lateral da caixa inferior', 'Preto TX', '550 × 610 × 15', '2 lados maiores', 'MDF 15 mm', [15]], '14': ['Frente e fundo da caixa inferior', 'Preto TX', '470 × 610 × 15', '2 lados maiores', 'MDF 15 mm', [16]],
  '15': ['Base', 'Preto TX', '1200 × 900 × 30', 'só no fundo', 'MDF 30 mm (2 × 15)', [19, 20]], '27': ['Divisória', 'Tempranillo', '418 × 225 × 15', 'nenhum', 'MDF 15 mm', [5]],
  '16L': ['Anteparo lateral', 'Tempranillo', '630 × 110 × 15', 'nenhum', 'MDF 15 mm', [6]], '16F': ['Anteparo da frente', 'Tempranillo', '630 × 110 × 15', 'nenhum', 'MDF 15 mm', [6]], '16D': ['Anteparo diagonal', 'Tempranillo', '338 × 110 × 15', 'nenhum', 'MDF 15 mm', [7]], '16C': ['Anteparo', 'Tempranillo', '894 × 110 × 15', 'nenhum', 'MDF 15 mm', [25]],
  '19': ['Teto', 'Preto TX', '900 × 400 × 30', '4 lados', 'MDF 30 mm (2 × 15)', [32]], '20': ['Lateral do teto', 'Preto TX', '900 × 450 × 15', '2 lados menores', 'MDF 15 mm', [29, 30]], '21': ['Fechamento do teto', 'Preto TX', '270 × 450 × 15', 'nenhum', 'MDF 15 mm', [33]],
  '22': ['Tampo', 'Preto TX', '1200 × 900 × 30', '4 lados', 'MDF 30 mm (2 × 15)', [27, 28]], '23': ['Lateral da caixa inferior', 'Preto TX', '900 × 610 × 15', '2 lados menores', 'MDF 15 mm', [31]], '24': ['Fechamento da caixa inferior', 'Preto TX', '470 × 610 × 15', 'nenhum', 'MDF 15 mm', [34]], '25': ['Base', 'Preto TX', '1200 × 900 × 30', '4 lados', 'MDF 30 mm (2 × 15)', [26]],
  'EST': ['Estrutura metálica', 'Preto', 'sem cota no projeto', '', 'Aço com pintura', [4, 24]], 'VAR': ['Varão e suportes', 'Preto', 'sem cota no projeto', '', 'Aço com pintura eletrostática', [1, 21]]
};
export const info = k => INFO[k];
export const codigo = k => k === 'EST' ? 'Estrutura' : k === 'VAR' ? 'Varões' : 'CV14-05-1-' + k.slice(0, 2);
// desenho técnico da peça: contorno, largura, altura e furos por face
export function ficha(k) {
  const ret = (w, h) => [[0, 0], [w, 0], [w, h], [0, h]], dim = INFO[k][2].split(' × ').map(Number), c = k.slice(0, 2), F = [];
  if (k === 'EST' || k === 'VAR') return null;
  if (c === '16') { const L = dim[0], xs = L === 894 ? [80, 447, 814] : [80, L - 80]; return { w: L, h: 110, cont: contAnteparo(L).map(([x, y]) => [x, 110 - y]), furos: [['Topo inferior', xs.map((x, i) => ['C' + (i + 1), x, 110, 8, 16])]], topo: true }; }
  if (c === '27') return { w: 418, h: 225, cont: contDivisoria().map(([x, y]) => [x, 225 - y]), furos: [['Topos', [['C1', 50, 225, 8, 16], ['C2', 209, 225, 8, 16], ['C3', 368, 225, 8, 16], ['L1', 418, 40, 8, 21], ['L2', 418, 195, 8, 21]]]], topo: true };
  let w = dim[0], h = dim[1]; if (c === '22') [w, h] = [900, 1200];
  const cont = c === '12' || c === '15' ? contTampo() : ret(w, h);
  const nomes = { '12': ['Vista superior', 'Vista inferior'], '22': ['Vista superior', 'Vista inferior'], '10': ['Face interna', 'Face externa'], '20': ['Face interna', 'Face externa'], '11': ['Face interna', 'Face externa'], '09': ['Vista inferior'], '19': ['Vista inferior'] }[c] || [c === '15' || c === '25' ? 'Vista superior' : 'Face interna'];
  F.push([nomes[0], furos[c]]); const b = furos[c + 'i'] || furos[c + 'f']; if (b) F.push([nomes[1], b]);
  return { w, h, cont, furos: F, borracha: c === '12' || c === '15' };
}

export function monta(tipo, mats) {
  const ini = tipo === 'inicial', raiz = new THREE.Group(), pecas = [], fix = [], grupos = {}; for (const g of ['S1', 'S2', 'S3', 'S4', 'S5']) grupos[g] = { k: [], v: new THREE.Vector3() };
  const prof = ini ? 550 : 900, profT = ini ? 450 : 900;
  // ── peças ───────────────────────────────────────────────
  function peca(chave, papel, sub, geo, M, mat, borr) {
    const g = new THREE.Group(), pivo = new THREE.Group(); g.add(pivo); raiz.add(g); geo.applyMatrix4(M); geo.computeBoundingBox(); const c = geo.boundingBox.getCenter(new THREE.Vector3()); geo.translate(-c.x, -c.y, -c.z);
    const m = new THREE.Mesh(geo, mats[mat]); m.castShadow = m.receiveShadow = true; const l = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 28), mat === 'madeira' ? mats.linhaM : mats.linha); pivo.add(m, l); pivo.position.copy(c);
    const p = { chave, papel, sub, g, pivo, mesh: m, linha: l, mat, c, k: [], vis: [], b: null, bk: [], id: pecas.length }; m.userData.p = p;
    if (borr) { borr.applyMatrix4(M); borr.translate(-c.x, -c.y, -c.z); p.b = new THREE.Mesh(borr, mats.borracha); p.b.castShadow = true; p.b.userData.p = p; pivo.add(p.b); }
    pecas.push(p); return p;
  }
  const extr = (s, t, z = 0) => { const g = new THREE.ExtrudeGeometry(s, { depth: t * mm, bevelEnabled: false, curveSegments: 1 }); g.translate(0, 0, z * mm); return g; };
  const emPe = (chave, papel, sub, x0, d0, x1, d1, h, alt, cont, mat = 'preto', borr) => { const o = P(x0, d0, h), x = P(x1, d1, h).sub(o), w = x.length() / mm; x.normalize(); return peca(chave, papel, sub, extr(forma(cont || [[0, 0], [w, 0], [w, alt], [0, alt]]), 15, -7.5), matriz(o, x, new THREE.Vector3(0, 1, 0)), mat, borr && extr(tira(borr, 2.6), 15.6, -7.8)); };
  const deitada = (chave, papel, sub, cont, h, borr) => { const M = matriz(P(0, 0, h), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1)); return peca(chave, papel, sub, extr(forma(cont), 30), M, 'preto', borr && borr.length ? extr(Array.isArray(borr[0][0]) ? borr.map(b => tira(b, 4.5, [600, 450])) : tira(borr, 4.5, [600, 450]), 30.6, -.3) : null); };
  const ret = (x0, d0, x1, d1) => [[x0, d0], [x1, d0], [x1, d1], [x0, d1]];
  // caixas
  const K = ini ? { lt: '10', ft: '11', li: '13', fi: '14', teto: '09', tampo: '12', base: '15' } : { lt: '20', ft: '21', li: '23', fi: '24', teto: '19', tampo: '22', base: '25' };
  const latT = [457.5, 742.5].map(x => emPe(K.lt, 'latT', 'S1', x, 0, x, profT, H.teto, 450)), frT = [7.5, profT - 7.5].map(d => emPe(K.ft, 'frT', 'S1', 465, d, 735, d, H.teto, 450));
  const latI = [357.5, 842.5].map(x => emPe(K.li, 'latI', 'S3', x, 0, x, prof, H.caixa, 610)), frI = [7.5, prof - 7.5].map(d => emPe(K.fi, 'frI', 'S3', 365, d, 835, d, H.caixa, 610));
  const teto = deitada(K.teto, 'teto', 'S1', ret(400, 0, 800, ini ? 600 : 900), H.topo);
  const plano = ini ? contTampo() : ret(0, 0, 1200, 900), bordas = ini ? plano : [[[0, 0], [0, 450], [0, 900]], [[1200, 0], [1200, 450], [1200, 900]]];
  const tampo = deitada(K.tampo, 'tampo', 'S2', plano, H.tampo, bordas), base = deitada(K.base, 'base', 'S4', plano, H.base, bordas);
  // divisórias: [ponta baixa → encosto]
  const DV = ini ? [[32, 7.5, 450, 7.5], [1168, 7.5, 750, 7.5], [600, 868, 600, 450]] : [[32, 450, 450, 450], [1168, 450, 750, 450]];
  const cd = contDivisoria(), divs = DV.map(([a, b, c, d]) => { const p = emPe('27', 'div', 'S1', a, b, c, d, H.teto, 0, cd, 'madeira', cd.slice(0, -1)); p.dir = eixo(a - c, b - d, 0); p.enc = [c, d]; return p; });
  // anteparos: eixo a 21,5 mm da borda
  const u = [(215.74 - 85.13) / 178, (820.46 - 699.52) / 178];
  const AN = ini ? [['16L', 21.5, 5, 21.5, 635], ['16D', 85.13 - 80 * u[0], 699.52 - 80 * u[1], 215.74 + 80 * u[0], 820.46 + 80 * u[1]], ['16F', 285, 878.5, 915, 878.5], ['16D', 984.26 - 80 * u[0], 820.46 + 80 * u[1], 1114.87 + 80 * u[0], 699.52 - 80 * u[1]], ['16L', 1178.5, 635, 1178.5, 5]] : [['16C', 21.5, 3, 21.5, 897], ['16C', 1178.5, 897, 1178.5, 3]];
  const ants = {}, varoes = [];
  const varao = (sub, pts) => { // pts: [x0,d0,x1,d1,h da barra, suportes..., lado] → barra Ø6 e chapinhas
    const geos = [], cil = (a, b, r) => { const v = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, v.length(), 10); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize())); const m = a.clone().add(b).multiplyScalar(.5); g.translate(m.x, m.y, m.z); geos.push(g); };
    const [x0, d0, x1, d1, h, desce, nx, nd, sup, partes] = pts, L = Math.hypot(x1 - x0, d1 - d0), em = (s, dh, off) => P(x0 + (x1 - x0) * s / L + nx * off, d0 + (d1 - d0) * s / L + nd * off, h + dh);
    for (const [a, b] of partes) cil(em(a, 0, 0), em(b, 0, 0), .003);
    const ang = Math.atan2(-(P(x1, d1, 0).z - P(x0, d0, 0).z), P(x1, d1, 0).x - P(x0, d0, 0).x);
    for (const s of sup) { const g = new THREE.BoxGeometry(.012, desce * mm, .0022); g.rotateY(ang); const c = em(s, -desce / 2, 0); g.translate(c.x, c.y, c.z); geos.push(g); }
    let n = 0; const pos = [], nor = [], uv = [], idx = []; for (const g of geos) { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array); idx.push(...[...g.index.array].map(i => i + n)); n += g.attributes.position.count; }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setIndex(idx);
    const p = peca('VAR', 'varao', sub, G, new THREE.Matrix4(), 'metal'); p.pivo.remove(p.linha); varoes.push(p); };
  for (const [papel, sub, h] of [['antT', 'S2', H.teto], ['antB', 'S4', H.caixa]]) ants[papel] = AN.map(([k, a, b, c, d]) => {
    const L = Math.hypot(c - a, d - b), p = emPe(k, papel, sub, a, b, c, d, h, 0, contAnteparo(L), 'madeira', contAnteparo(L)), nx = 600 - (a + c) / 2, nd = 420 - (b + d) / 2, tx = (c - a) / L, td = (d - b) / L; let ix = -td, id = tx; if (ix * nx + id * nd < 0) { ix = -ix; id = -id; } p.dentro = [ix, id];
    const S = L > 800 ? [120, 330, 560, 770] : L > 500 ? [70, 215, 415, 560] : [80, L - 80], Q = L > 500 ? [[18, L / 2 - 14], [L / 2 + 14, L - 18]] : [[22, L - 22]];
    varao(sub, [a + ix * 8.8, b + id * 8.8, c + ix * 8.8, d + id * 8.8, h + 136, 62, ix, id, S, Q]); return p; });
  for (const v of ini ? [[401, 100, 401, 500], [799, 100, 799, 500], [402, 599, 798, 599]] : [[401, 0, 401, 900], [799, 0, 799, 900]]) { const [a, b, c, d] = v, L = Math.hypot(c - a, d - b), frente = ini && b === d, n = frente ? [0, 1] : [a < 600 ? -1 : 1, 0]; varao('S1', [a + n[0] * 2.5, b + n[1] * 2.5, c + n[0] * 2.5, d + n[1] * 2.5, H.fim + 26, 48, n[0], n[1], L > 800 ? [100, 330, 570, 800] : [60, L - 60], L > 800 ? [[20, 435], [465, 880]] : [[0, L]]]); }
  // estrutura metálica: tubo 30 × 30 (proporção lida das folhas 4 e 24)
  const est = (() => { const [x0, x1, d0, d1] = ini ? [150, 1050, 60, 760] : [150, 1050, 0, 900], g = new THREE.Group(), cx = [], add = (w, h, d, x, y, z) => cx.push([w, h, d, x, y, z]); const q = (xa, xb, da, db, ha, hb) => add((xb - xa), (hb - ha), (db - da), (xa + xb) / 2, (ha + hb) / 2, (da + db) / 2);
    q(x0, x1, d0, d0 + 30, 120, 150); q(x0, x1, d1 - 30, d1, 120, 150); q(x0, x0 + 30, d0 + 30, d1 - 30, 120, 150); q(x1 - 30, x1, d0 + 30, d1 - 30, 120, 150); q(585, 615, d0 + 30, d1 - 30, 120, 150);
    const pes = []; for (const x of [x0, 585, x1 - 30]) for (const d of [d0, d1 - 30]) { q(x, x + 30, d, d + 30, 26, 120); pes.push([x + 15, d + 15]); }
    const chapas = []; for (const x of [330, 840]) for (const [d, s] of [[d0 + 30, 1], [d1 - 30, -1]]) { q(x, x + 50, Math.min(d, d + 20 * s), Math.max(d, d + 20 * s), 146, 150); chapas.push([x + 25, d + 10 * s]); } for (const d of [d0 + 110, d1 - 160]) for (const [x, s] of [[x0 + 30, 1], [x1 - 30, -1]]) { q(Math.min(x, x + 20 * s), Math.max(x, x + 20 * s), d, d + 50, 146, 150); chapas.push([x + 10 * s, d + 25]); }
    let n = 0; const pos = [], nor = [], uv = [], idx = []; for (const [w, h, d, x, y, z] of cx) { const b = new THREE.BoxGeometry(w * mm, h * mm, d * mm), c = P(x, z, y); b.translate(c.x, c.y, c.z); pos.push(...b.attributes.position.array); nor.push(...b.attributes.normal.array); uv.push(...b.attributes.uv.array); idx.push(...[...b.index.array].map(i => i + n)); n += 24; }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setIndex(idx); const p = peca('EST', 'est', 'S5', G, new THREE.Matrix4(), 'metal'); p.pes = pes; return p; })();
  // ── ferragens ──────────────────────────────────────────
  // cada item: tipo, peça que o carrega, ponto, eixo (+Y do modelo) e lado de entrada
  const conj = {}; const f = (set, tipo, peca, p, e, entra = 1) => { const it = { tipo, peca, p, q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), e), e, entra, set, i: (conj[set] ??= { itens: [], t: null, giro: null, tipo }).itens.length }; conj[set].itens.push(it); fix.push(it); };
  const CIMA = new THREE.Vector3(0, 1, 0), BAIXO = new THREE.Vector3(0, -1, 0);
  // minifix nos cantos: haste na lateral, tambor na frente/fundo
  const cantos = (lat, fr, xs, alturas, h0, H1, D, sH, sT) => xs.forEach((x, i) => { const s = i ? -1 : 1, face = x + 7.5 * s; [7.5, D - 7.5].forEach((d, j) => { for (const a of alturas) { f(sH, 'haste', lat[i], P(face, d, h0 + a), eixo(s, 0, 0)); f(sT, 'tambor', fr[j], P(face + 23.5 * s, d + (j ? -7.5 : 7.5), h0 + a), eixo(0, j ? -1 : 1, 0)); } }); });
  cantos(latT, frT, [457.5, 742.5], [400, 225, 50], H.teto, 0, profT, 'hasteLatT', 'tamborFrT'); cantos(latI, frI, [357.5, 842.5], [560, 305, 50], H.caixa, 0, prof, 'hasteLatI', 'tamborFrI');
  // minifix na borda de cima: haste no teto/tampo, tambor nas quatro peças da caixa
  const bordaSup = (lat, fr, alvo, xs, ds, xf, h, D, sH, sT) => { xs.forEach((x, i) => { const s = i ? -1 : 1; for (const d of ds) { f(sH, 'haste', alvo, P(x, d, h), BAIXO); f(sT, 'tambor', lat[i], P(x + 7.5 * s, d, h - 23.5), eixo(s, 0, 0)); } }); [7.5, D - 7.5].forEach((d, j) => { for (const x of xf) { f(sH, 'haste', alvo, P(x, d, h), BAIXO); f(sT, 'tambor', fr[j], P(x, d + (j ? -7.5 : 7.5), h - 23.5), eixo(0, j ? -1 : 1, 0)); } }); };
  bordaSup(latT, frT, teto, [457.5, 742.5], ini ? [50, 225, 400] : [50, 450, 850], [515, 685], H.topo, profT, 'hasteTeto', 'tamborSupT');
  bordaSup(latI, frI, tampo, [357.5, 842.5], ini ? [50, 275, 500] : [50, 450, 850], [415, 600, 785], H.tampo, prof, 'hasteTampo', 'tamborSupI');
  // divisórias: 2 cavilhas no encosto (30 e 185 mm) e, na central, 1 parafuso por dentro da caixa
  divs.forEach((p, i) => { const [x, d] = p.enc, alvo = ini ? (i === 2 ? frT[1] : latT[i]) : latT[i]; for (const a of [30, 185]) f('cavDivP', 'cavilha', alvo, P(x, d, H.teto + a), p.dir); if (!ini) f('parDivP', 'parafuso', alvo, P(x, d, H.teto + 107.5).addScaledVector(p.dir, -.015), p.dir, -1); });
  // cavilhas de baixo e parafusos passantes, direto das tabelas de furação
  const quem = (x, d) => { let m = null, md = 1e9; const alvo = P(x, d, 0); return l => { m = null; md = 1e9; for (const p of l) { const a = p.mesh.geometry.boundingBox || (p.mesh.geometry.computeBoundingBox(), p.mesh.geometry.boundingBox), cx = Math.max(p.c.x + a.min.x - alvo.x, 0, alvo.x - p.c.x - a.max.x), cz = Math.max(p.c.z + a.min.z - alvo.z, 0, alvo.z - p.c.z - a.max.z), q = Math.hypot(cx, cz); if (q < md) { md = q; m = p; } } return m; }; };
  const naBorda = (x, d) => ini ? (x < 25 || x > 1175 || d > 870 || (d > 630 && Math.abs(x - 600) > 300)) : (x < 25 || x > 1175);
  const nivel = (tab, troca, caixaT, sAnt, sCx, sDiv, pecaAnt, chapa, h) => { for (const [, a, b, dia] of tab) { const x = troca ? b : a, d = troca ? a : b, borda = naBorda(x, d), noCx = caixaT ? Math.abs(x - 600) < 146 && d < profT + 1 && !(ini && d > 450) : !borda, s = borda ? sAnt : noCx ? sCx : sDiv; if (dia === 8) { const dono = borda ? chapa : quem(x, d)(noCx ? (caixaT ? [...latT, ...frT] : [...latI, ...frI]) : divs); f('cav' + s, 'cavilha', dono, P(x, d, h), borda ? CIMA : BAIXO); } else f('par' + s, 'parafuso', chapa, P(x, d, h - 30), CIMA, -1); } };
  nivel(furos[K.tampo], !ini, true, 'AntT', 'TetoB', 'DivB', ants.antT, tampo, H.teto); nivel(furos[K.base], false, false, 'AntB', 'CaixaB', '', ants.antB, base, H.caixa);
  for (const [x, d] of est.pes) f('nivel', 'nivelador', est, P(x, d, 26), BAIXO);
  return { tipo, ini, raiz, pecas, fix, conj, grupos, papel: r => pecas.filter(p => p.papel === r), latT, frT, latI, frI, teto, tampo, base, divs, ants, varoes, est, K, prof, profT };
}
