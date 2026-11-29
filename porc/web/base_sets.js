// ================= « ON MANGE DU PORC » partie 1 — Lionel (Mr A)
const P3 = new THREE.Vector3();
function canvasTex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const W_ = TL.words;
// instant ou un mot est prononce (premier apres le repere)
const wordT = (cue, w) => (W_.find(x => x.start >= C[cue] && x.w.replace(/[.,!?]/g, '').toLowerCase() === w) ?? { start: C[cue] }).start;
const talkK = (t, spk) => { let k = 0; for (const l of TL.lines) if (l.speaker === spk) k = Math.max(k, win(t, l.start - 0.1, l.end + 0.15, 0.15, 0.2)); return k; };
const exprAt = (t, spk, def = 'neutral') => { for (const l of TL.lines) if (l.speaker === spk && t >= l.start && t < l.end + 0.2) return l.expr; return def; };

// ---------- personnages
function lionel() { return mrA(); }
const SKINS = [0x4a2c1a, 0x6a4028, 0x5a3420, 0x3a2416, 0x7a4a2a];
const TOPS = [0xe85a3a, 0x3a8ad8, 0xf0c040, 0x2a9a6a, 0xd84a8a, 0xf4ece0, 0x8a5ad8, 0xe8a03a];
function extra(i, o = {}) {
  return new Human({ skin: SKINS[i % 5], hair: 0x120c08, hairStyle: ['short', 'wrap', 'curly', 'bald', 'bun'][i % 5], top: TOPS[i % 8], bottom: [0x2a2a3a, 0x4a3a2a, 0x1a2a4a][i % 3], robe: i % 5 === 1 ? TOPS[(i + 3) % 8] : undefined, shortSleeve: i % 2 === 0, seed: 8000 + i, ...o });
}
// ---------- decor : briques de base
function house(w, h, d, col, roof = 0x8a8e94) {
  const g = new THREE.Group();
  g.add(at(box(w, h, d, M(col)), 0, h / 2, 0));
  const r = at(box(w + 0.3, 0.08, d + 0.4, M(roof, { metalness: 0.3, roughness: 0.5 })), 0, h + 0.05, 0); r.rotation.x = 0.06; g.add(r);
  const win_ = M(0x2a2420), sh = M([0x2a8a5a, 0x3a6ab8, 0xc84a3a][Math.floor(hash(w * 9 + h) * 3)]);
  for (let i = 0; i < Math.floor(w / 1.6); i++) {
    const x = -w / 2 + 0.9 + i * 1.6;
    g.add(at(box(0.55, 0.65, 0.04, win_), x, h * 0.6, d / 2 + 0.01));
    g.add(at(box(0.18, 0.7, 0.05, sh), x - 0.38, h * 0.6, d / 2 + 0.02)); g.add(at(box(0.18, 0.7, 0.05, sh), x + 0.38, h * 0.6, d / 2 + 0.02));
  }
  g.add(at(box(0.8, 1.6, 0.05, M(0x5a3a22)), w / 2 - 0.8, 0.8, d / 2 + 0.01));
  g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}
function stall(col) {
  const g = new THREE.Group();
  g.add(at(box(1.4, 0.08, 0.7, M(0x8a6a44)), 0, 0.8, 0));
  for (const x of [-0.62, 0.62]) for (const z of [-0.28, 0.28]) g.add(at(box(0.06, 0.8, 0.06, M(0x6a4a2a)), x, 0.4, z));
  const umb = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.45, 8), M(col)); umb.position.y = 2.15; g.add(umb);
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 6), M(0xdddddd)), 0, 1.5, 0));
  const fr = [0xf0a020, 0xf4d03a, 0x6aa83a, 0xd84a2a];
  for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), M(fr[i % 4])); m.position.set(-0.55 + (i % 9) * 0.135, 0.89 + Math.floor(i / 9) * 0.06, -0.12 + Math.floor(i / 9) * 0.2); g.add(m); }
  g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}
function bench(col = 0x7a5a3a) {
  const g = new THREE.Group(); const m = M(col);
  g.add(at(box(1.4, 0.06, 0.4, m), 0, 0.44, 0)); g.add(at(box(1.4, 0.35, 0.05, m), 0, 0.72, -0.2));
  for (const x of [-0.6, 0.6]) g.add(at(box(0.06, 0.44, 0.36, M(0x3a3a3a)), x, 0.22, 0));
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g;
}
function plasticChair(col) {
  const g = new THREE.Group(); const m = M(col, { roughness: 0.35 });
  g.add(at(box(0.44, 0.05, 0.42, m), 0, 0.44, 0)); g.add(at(box(0.44, 0.42, 0.05, m), 0, 0.68, -0.2));
  for (const x of [-0.19, 0.19]) for (const z of [-0.18, 0.18]) g.add(at(box(0.04, 0.44, 0.04, m), x, 0.22, z));
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}
function plasticTable(col = 0xc8c4bc) {
  const g = new THREE.Group(); const m = M(col, { roughness: 0.35 });
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.04, 20), m), 0, 0.72, 0));
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 8), m), 0, 0.36, 0));
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}
function bottle(col = 0x2a6a2a) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.24, 8), M(col, { roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.9 })); b.position.y = 0.86; return b; }
function mangoTree(s = 1) {
  const g = new THREE.Group(); const tm = M(0x5a3a22);
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 2.4, 8), tm), 0, 1.2, 0));
  for (const [x, y, z, r] of [[0, 3.2, 0, 1.6], [1.1, 2.9, 0.4, 1.1], [-1.1, 3.0, -0.2, 1.2], [0.3, 3.0, 1.0, 1.0], [-0.4, 3.9, 0.2, 1.0], [0.5, 3.4, -0.9, 1.0]]) {
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), M(0x2f6a2a, { flatShading: true })); c.position.set(x, y, z); g.add(c);
  }
  for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), M(i % 3 ? 0x8ab83a : 0xf0a020)); m.scale.y = 1.3; const a = i * 2.4; m.position.set(Math.cos(a) * 1.3, 2.3 + hash(i) * 0.6, Math.sin(a) * 1.3); g.add(m); }
  g.scale.setScalar(s); g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g;
}
function ground(scene, size, col, amp = 0.0, seed = 3) {
  const gp = L.groundPlane(size, 60, col, amp, seed); scene.add(gp); return gp;
}
function bulbString(scene, a, b, n, sag = 0.4) {
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd890).multiplyScalar(2.2) });
  const wire = M(0x111111); const bulbs = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, p = new THREE.Vector3().lerpVectors(a, b, u); p.y -= sag * Math.sin(Math.PI * u);
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), m); s.position.copy(p); s.position.y -= 0.06; scene.add(s); bulbs.push(s);
    if (i < n) { const q = new THREE.Vector3().lerpVectors(a, b, (i + 1) / n); q.y -= sag * Math.sin(Math.PI * (i + 1) / n); scene.add(L.beam ? L.beam(p, q, 0.01, wire) : new THREE.Object3D()); }
  }
  return bulbs;
}
function sign(text, w, h, bg = '#c8302a', fg = '#fff4d0') {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = fg; g.lineWidth = 14; g.strokeRect(14, 14, c.width - 28, c.height - 28);
  g.fillStyle = fg; g.font = `900 ${c.height * 0.5}px Inter`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width / 2, c.height / 2 + 4);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: canvasTex(c), roughness: 0.7 }));
}

// ---------- pose helpers
const stand = (h, t, o = {}) => h.pose({ aL: [0.05, 0.1], aR: [0.05, 0.1], eL: 0.15, eR: 0.15, lean: 0.01 * Math.sin(t * 1.3), hp: o.hp ?? 0, hy: o.hy ?? 0, ...o });
function walkAlong(h, t, t0, x0, z0, x1, z1, speed = 1.0) {
  const D = Math.hypot(x1 - x0, z1 - z0), u = clamp((t - t0) * speed / D, 0, 1), moving = u > 0 && u < 1;
  const ry = Math.atan2(x1 - x0, z1 - z0);
  h.place(lerp(x0, x1, u), 0, lerp(z0, z1, u), ry);
  if (moving) h.pose(L.walkPose((t - t0) * 7.5 * speed, 0.9)); else stand(h, t);
  return moving;
}

// ======================= DECOR 1 : la rue / le marche (jour, laterite)
function streetWorld() {
  const B = base({ sky: [0x3f8ee0, 0xf4dcb0, 0x9cc8f0], fog: [0xf0d8b0, 25, 70], hemi: [0xdfe8ff, 0x8a5a3a, 1.1], sun: [0xfff0d0, 2.6, [8, 14, 6]], shadowSize: 14, target: [0, 0, -6], bloom: [0.25, 0.4, 0.92], exposure: 1.0 });
  const { scene } = B;
  ground(scene, 160, 0xb5562a, 0.04, 2);
  const cols = [0xeedcb4, 0x9ccab8, 0xeaa87c, 0xd8d0c8, 0xf0e08a, 0xc8a8d8];
  for (let i = 0; i < 9; i++) {
    for (const s of [-1, 1]) {
      const w = 3.2 + hash(i * 3 + s) * 1.4, h = 2.6 + hash(i * 5 + s) * 1.8;
      const hs = house(w, h, 3, cols[(i * 2 + (s > 0 ? 1 : 0)) % cols.length]);
      hs.position.set(s * 6.2, 0, 8 - i * 4.4); hs.rotation.y = -s * Math.PI / 2; scene.add(hs);
    }
  }
  const stalls = [];
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const st = stall([0xd8402a, 0x2a7ad8, 0xf0c030, 0x2a9a5a][(i + (s > 0)) % 4]); st.position.set(s * 3.6, 0, 4 - i * 6); st.rotation.y = -s * Math.PI / 2; scene.add(st); stalls.push(st); }
  for (let i = 0; i < 5; i++) { const p = L.makePalm(4.5 + hash(i) * 1.5, i); p.position.set((i % 2 ? 1 : -1) * 4.8, 0, 2 - i * 7.5); scene.add(p); }
  const bn = bench(); bn.position.set(-2.4, 0, -4.9); bn.rotation.y = Math.PI / 2; scene.add(bn);
  return B;
}
