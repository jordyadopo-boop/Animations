// ================= scenes de la partie 1
// ---------- personnages
function akassi() {
  const h = new Human({ skin: 0x4a2c1a, hair: 0xe8502a, hairStyle: 'wrap', top: 0x2a8a5a, bottom: 0x2a8a5a, robe: 0x2a8a5a, robeL: 0.8, robeW: 0.38, shortSleeve: true, shoes: 0x3a2a1a, seed: 9301, h: 0.96 });
  const dots = M(0xf0c040);
  for (let i = 0; i < 6; i++) h.spine.add(at(box(0.06, 0.06, 0.01, dots), -0.12 + (i % 3) * 0.12, 0.18 + Math.floor(i / 3) * 0.2, 0.123));
  h.spine.add(at(box(0.34, 0.42, 0.02, M(0xf4f0e8)), 0, 0.12, 0.13)); // tablier
  return h;
}
function mocker() { return extra(2, { top: 0xf0c040, hairStyle: 'short', beard: 'side' }); }

// ---------- accessoires
function skewer() {
  const g = new THREE.Group();
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.34, 5), M(0xd8c090)), 0, 0, 0));
  const mm = M(0xb8604a, { roughness: 0.5 }), fat = M(0xe8c0a0);
  for (let i = 0; i < 4; i++) { const c = at(box(0.045, 0.045, 0.045, i % 2 ? mm : fat), 0, 0.08 - i * 0.05, 0); c.rotation.y = i; g.add(c); }
  return g;
}
function drumstick(s = 1) {
  const g = new THREE.Group();
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.12, 6), M(0xf4ecdc)), 0, -0.07, 0));
  g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), M(0xf4ecdc)), 0, -0.13, 0));
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), M(0xc8782a, { roughness: 0.4 })); m.scale.set(1, 1.4, 1); m.position.y = 0.02; g.add(m);
  g.scale.setScalar(s); return g;
}
function plate(food = 'porc') {
  const g = new THREE.Group();
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.02, 20), M(0xf8f8f8, { roughness: 0.3 })), 0, 0, 0));
  if (food === 'porc') for (let i = 0; i < 3; i++) { const p = at(box(0.08, 0.035, 0.05, M(0xb8604a)), -0.05 + i * 0.05, 0.025, (i % 2) * 0.03); p.rotation.y = i; g.add(p); g.add(at(box(0.08, 0.012, 0.05, M(0xe8c0a0)), -0.05 + i * 0.05, 0.048, (i % 2) * 0.03)); }
  else for (let i = 0; i < 2; i++) { const d = drumstick(1); d.rotation.z = Math.PI / 2; d.position.set(0, 0.04, -0.04 + i * 0.07); g.add(d); }
  return g;
}
function grill(n = 6) {
  const g = new THREE.Group();
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.5, 14, 1, true), M(0x3a3a3a, { metalness: 0.4, side: THREE.DoubleSide })), 0, 0.55, 0));
  for (const a of [0, 2.1, 4.2]) g.add(at(box(0.04, 0.32, 0.04, M(0x2a2a2a)), Math.cos(a) * 0.24, 0.15, Math.sin(a) * 0.24));
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.05, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff6a20).multiplyScalar(1.8) })), 0, 0.7, 0));
  const gr = M(0x8a8a8a, { metalness: 0.6 });
  for (let i = 0; i < 7; i++) g.add(at(box(0.6, 0.01, 0.012, gr), 0, 0.76, -0.27 + i * 0.09));
  const items = [];
  for (let i = 0; i < n; i++) { const d = drumstick(1.1); d.rotation.set(Math.PI / 2, 0, 0.3 * (i % 3)); d.position.set(-0.2 + (i % 4) * 0.13, 0.8, -0.1 + Math.floor(i / 4) * 0.18); g.add(d); items.push(d); }
  const l = new THREE.PointLight(0xff8a40, 1.2, 2, 1.5); l.position.y = 0.9; g.add(l);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData.items = items; return g;
}
function smoke(scene, pos, n = 14) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xdedad4, transparent: true, opacity: 0.35, depthWrite: false });
  const ps = []; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 1), mat.clone()); scene.add(m); ps.push(m); }
  return (t) => ps.forEach((m, i) => { const u = (t * 0.35 + i / n) % 1; m.position.set(pos[0] + Math.sin(i * 3 + t) * 0.15 * u, pos[1] + u * 2.2, pos[2] + Math.cos(i * 5) * 0.1 * u); m.scale.setScalar(0.5 + u * 2.2); m.material.opacity = 0.32 * (1 - u); });
}
function pig(col = 0xf0a8a0) {
  const g = new THREE.Group(); const m = M(col), dk = M(0xd88a84);
  g.add(at(box(0.42, 0.36, 0.7, m), 0, 0.38, 0));
  g.add(at(box(0.3, 0.28, 0.24, m), 0, 0.44, 0.44));
  g.add(at(box(0.14, 0.1, 0.06, dk), 0, 0.41, 0.58));
  for (const s of [-1, 1]) { g.add(at(box(0.025, 0.03, 0.01, BLACK_), s * 0.035, 0.41, 0.615)); g.add(at(box(0.03, 0.04, 0.01, BLACK_), s * 0.08, 0.5, 0.565)); const e = at(box(0.09, 0.1, 0.03, dk), s * 0.12, 0.6, 0.42); e.rotation.z = s * 0.4; g.add(e); }
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) g.add(at(box(0.09, 0.2, 0.09, m), x * 0.14, 0.1, z * 0.25));
  g.add(at(box(0.03, 0.03, 0.08, dk), 0, 0.48, -0.38));
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}
const BLACK_ = new THREE.MeshBasicMaterial({ color: 0x111111 });
function parcel() {
  const g = new THREE.Group(); const paper = M(0xd8c8a0, { roughness: 0.9 });
  const closed = new THREE.Group(); g.add(closed);
  closed.add(at(box(0.34, 0.12, 0.24, paper), 0, 0.06, 0));
  const str = M(0xf4f0e8); closed.add(at(box(0.35, 0.125, 0.012, str), 0, 0.06, 0)); closed.add(at(box(0.012, 0.125, 0.25, str), 0, 0.06, 0));
  closed.add(at(box(0.05, 0.02, 0.05, str), 0, 0.125, 0));
  const open = new THREE.Group(); g.add(open);
  open.add(at(box(0.56, 0.01, 0.44, paper), 0, 0.005, 0));
  // la viande de porc : couenne, gras blanc, chair rose
  const pink = M(0xe8848a, { roughness: 0.45 }), fatM = M(0xf6ece4, { roughness: 0.5 });
  open.add(at(box(0.22, 0.08, 0.16, pink), -0.08, 0.05, -0.05));
  open.add(at(box(0.22, 0.03, 0.16, fatM), -0.08, 0.105, -0.05));
  for (let i = 0; i < 4; i++) { const sl = new THREE.Group(); sl.position.set(-0.12 + i * 0.09, 0.03 + i * 0.012, 0.09); sl.rotation.set(-0.25, 0.25 - i * 0.12, 0); open.add(sl); sl.add(at(box(0.11, 0.016, 0.15, pink), 0, 0, 0)); sl.add(at(box(0.11, 0.018, 0.03, fatM), 0, 0.001, -0.075)); }
  const tag = sign('PORC', 0.14, 0.05, '#c8302a', '#ffffff'); tag.rotation.x = -Math.PI / 2; tag.position.set(0.18, 0.012, 0.15); open.add(tag);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData.setOpen = (k) => { closed.visible = k < 0.5; open.visible = k >= 0.5; };
  return g;
}
function chickenStall() {
  const g = new THREE.Group();
  g.add(at(box(1.8, 0.08, 0.8, M(0x8a6a44)), 0, 0.85, 0));
  g.add(at(box(1.8, 0.8, 0.05, M(0x6a4a2a)), 0, 0.42, 0.38)); // devant ferme (on cache le paquet dessous)
  for (const x of [-0.85, 0.85]) for (const z of [-0.36, 0.36]) g.add(at(box(0.06, 2.3, 0.06, M(0x6a4a2a)), x, 1.15, z));
  const roof = at(box(2.2, 0.06, 1.3, M(0xd83a2a)), 0, 2.32, 0); roof.rotation.x = 0.12; g.add(roof);
  const sg = sign('POULET · CHEZ MAMA AKASSI', 1.9, 0.32, '#f4e6b0', '#b82a1a'); sg.position.set(0, 2.05, 0.42); g.add(sg);
  const tray = at(box(0.7, 0.04, 0.4, M(0xc8c8c8, { metalness: 0.4 })), 0.4, 0.91, 0); g.add(tray);
  const items = []; for (let i = 0; i < 8; i++) { const d = drumstick(1.1); d.rotation.set(Math.PI / 2, 0, 0.4 * (i % 3)); d.position.set(0.15 + (i % 4) * 0.15, 0.96, -0.1 + Math.floor(i / 4) * 0.18); g.add(d); items.push(d); }
  const gr = grill(); gr.position.set(-1.35, 0, 0.1); g.add(gr);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData.items = [...items, ...gr.userData.items]; g.userData.grill = gr;
  return g;
}
const holdR = (h, obj, o = {}) => { h.hand.R.add(obj); obj.position.set(o.x ?? 0, o.y ?? -0.06, o.z ?? 0.05); if (o.rx !== undefined) obj.rotation.x = o.rx; return obj; };
const holdL = (h, obj, o = {}) => { h.hand.L.add(obj); obj.position.set(o.x ?? 0, o.y ?? -0.06, o.z ?? 0.05); if (o.rx !== undefined) obj.rotation.x = o.rx; return obj; };
const eatPose = (t, ph = 0, extra_ = {}) => { const b = Math.max(0, Math.sin(t * 2.2 + ph)); return { aR: [1.6 + 0.6 * b, 0.25], eR: 1.9 + 0.4 * b, hp: -0.05 * b, ...extra_ }; };
function cardEnd(K, a) {
  K('FIN DE LA PARTIE 1', { w: 1.0, h: 0.2, border: '#ffd070', color: '#ffffff', bg: 'rgba(12,10,8,0.85)' }, t => sstep(a, a + 0.5, t), 0.1, 0.84);
  K('PARTIE 2 BIENTÔT', { w: 0.8, h: 0.13, border: '#ffffff', color: '#ffe0a0', bg: 'rgba(12,10,8,0.7)' }, t => sstep(a + 1.0, a + 1.5, t), -0.12, 0.6);
}

// ======================= 1. LA VILLE (tout le monde mange du porc)
SETS.ville = () => {
  const B = streetWorld(); const { scene, cam } = B;
  const arch = new THREE.Group(); arch.position.set(0, 0, 3.0); scene.add(arch);
  for (const x of [-2.2, 2.2]) arch.add(at(box(0.25, 3.6, 0.25, M(0xe8dcc4)), x, 1.8, 0));
  const ws = sign('BIENVENUE À DJOROBITÉ', 4.4, 0.6, '#2a8a5a', '#fff4d0'); ws.position.set(0, 3.35, 0.13); arch.add(ws);
  const wsb = sign('BIENVENUE À DJOROBITÉ', 4.4, 0.6, '#2a8a5a', '#fff4d0'); wsb.position.set(0, 3.35, -0.13); wsb.rotation.y = Math.PI; arch.add(wsb);
  const sg = sign('PORC AU FOUR', 2.2, 0.5); sg.position.set(-4.68, 2.4, -2.5); sg.rotation.y = Math.PI / 2; scene.add(sg);
  const sg2 = sign('BROCHETTES DE PORC', 2.6, 0.5, '#2a6ab8'); sg2.position.set(4.68, 2.3, -7.5); sg2.rotation.y = -Math.PI / 2; scene.add(sg2);
  const grills = [[-2.6, -2.4], [2.7, 1.2], [-2.7, -9.0]].map(([x, z]) => { const g = grill(0); g.position.set(x, 0, z); scene.add(g); for (let i = 0; i < 6; i++) { const s = skewer(); s.rotation.x = Math.PI / 2; s.position.set(x - 0.2 + (i % 3) * 0.2, 0.8, z - 0.1 + Math.floor(i / 3) * 0.2); scene.add(s); } return smoke(scene, [x, 0.9, z]); });
  const crowd = [];
  for (let i = 0; i < 12; i++) {
    const h = extra(i); scene.add(h.root); holdR(h, skewer(), { rx: 0.4 });
    const lane = (i % 4) - 1.5, dir = i % 2 ? 1 : -1;
    crowd.push({ h, x: lane * 0.9 + (hash(i) - 0.5) * 0.4, z0: dir > 0 ? -22 + hash(i * 7) * 10 : 6 - hash(i * 7) * 10, dir, sp: 0.7 + hash(i * 3) * 0.4, ph: hash(i) * 6 });
  }
  // gros plans « matin, midi, soir »
  const e1 = extra(30, { top: 0x3a8ad8 }), e2 = extra(31, { hairStyle: 'wrap', robe: 0xd84a8a, top: 0xd84a8a, hair: 0xf0c040 }), e3 = extra(32, { top: 0xe85a3a, h: 0.8 });
  [e1, e2, e3].forEach((h, i) => { scene.add(h.root); holdR(h, i === 1 ? plate('porc') : skewer(), { rx: i === 1 ? 1.5 : 0.4, y: i === 1 ? -0.05 : -0.06 }); });
  e1.place(2.2, 0, 3.0, -0.6); e2.place(-2.0, 0, -0.5, 0.7); e3.place(1.6, 0, -6.0, -0.4);
  const li = lionel(); scene.add(li.root); li.place(0.3, 0, 1.2, 0);
  const cuisse = holdR(li, drumstick(1.4), { rx: 0.2, y: -0.08 });
  const m1 = C.s02, m2 = C.s02 + (C.s03 - C.s02) * 0.36, m3 = C.s02 + (C.s03 - C.s02) * 0.68;
  return {
    ...B, update(t) {
      for (const p of crowd) { const z = p.z0 + p.dir * p.sp * t; p.h.place(p.x, 0, z, p.dir > 0 ? Math.PI : 0); p.h.pose(L.walkPose(t * 7 * p.sp + p.ph, 0.85, { aR: [1.2 + 0.4 * Math.max(0, Math.sin(t * 2 + p.ph)), 0.2], eR: 1.6 })); p.h.face(0, 'happy', t); }
      [e1, e2, e3].forEach((h, i) => { stand(h, t, eatPose(t, i * 1.3, i === 1 ? { aR: [0.9, 0.2], eR: 1.3, aL: [1.3 + 0.5 * Math.max(0, Math.sin(t * 2.2)), 0.1], eL: 1.9 } : {})); h.face(0.3 * Math.max(0, Math.sin(t * 9)), 'joy', t); });
      const bite = t > C.s04 ? Math.max(0, Math.sin((t - C.s04) * 2.0)) : 0;
      stand(li, t, t > C.s04 ? { aR: [1.5 + 0.7 * bite, 0.25], eR: 1.9 + 0.3 * bite, hp: -0.04 } : { hp: -0.03 });
      li.face(0.4 * bite * Math.max(0, Math.sin(t * 12)), t > C.s04 ? 'happy' : 'neutral', t);
      cuisse.visible = t > C.s04;
      grills.forEach(f => f(t));
      scene.updateMatrixWorld(true);
      camKeys(cam, t, [
        { t: 0, p: [0.3, 6.5, 12.5], l: [0, 2.2, 0], f: 50 }, { t: m1 - 0.02, p: [0.4, 7, 5.5], l: [0, 0.5, -4], f: 50 },
        { t: m1, p: [1.05, 1.6, 4.85], l: [2.2, 1.35, 3.0], f: 42 }, { t: m2 - 0.02, p: [1.1, 1.6, 4.75], l: [2.2, 1.35, 3.0], f: 42 },
        { t: m2, p: [-1.05, 1.55, 1.15], l: [-2.0, 1.3, -0.5], f: 42 }, { t: m3 - 0.02, p: [-1.08, 1.55, 1.1], l: [-2.0, 1.3, -0.5], f: 42 },
        { t: m3, p: [0.85, 1.15, -4.3], l: [1.6, 1.0, -6.0], f: 42 }, { t: C.s03 - 0.02, p: [0.87, 1.15, -4.35], l: [1.6, 1.0, -6.0], f: 42 },
        { t: C.s03, p: [0.45, 1.7, 3.9], l: [0.3, 1.6, 1.2], f: 40 }, { t: C.s04 - 0.02, p: [0.42, 1.72, 3.5], l: [0.3, 1.62, 1.2], f: 40 },
        { t: C.s04, p: [0.75, 1.55, 3.3], l: [0.3, 1.45, 1.2], f: 42 }, { t: SC.ville.end, p: [0.7, 1.56, 3.1], l: [0.3, 1.47, 1.2], f: 42 },
      ]);
    }
  };
};

// ======================= 2. LE MAQUIS (nuit) : que du porc au menu, « Lionel Poulet ! »
SETS.maquis = () => {
  const B = base({ sky: [0x0a0c22, 0x2a1a30, 0x141432], fog: [0x141228, 10, 34], hemi: [0x6070b0, 0x201418, 0.6], sun: [0xffc890, 0.5, [-3, 8, 4]], shadowSize: 8, bloom: [0.55, 0.5, 0.86], exposure: 1.0 });
  const { scene, cam } = B;
  ground(scene, 80, 0x6a6460, 0.0);
  scene.add(at(box(14, 3.2, 0.3, M(0xd8b07a)), 0, 1.6, -4.5));
  const sg = sign('MAQUIS CHEZ TANTIE', 4.6, 0.8); sg.position.set(0, 2.7, -4.33); scene.add(sg);
  // le menu : que du porc
  const mc = document.createElement('canvas'); mc.width = 600; mc.height = 800; const g = mc.getContext('2d');
  g.fillStyle = '#1a1a1a'; g.fillRect(0, 0, 600, 800); g.strokeStyle = '#c8a060'; g.lineWidth = 16; g.strokeRect(8, 8, 584, 784);
  g.fillStyle = '#ffd070'; g.font = '900 86px Inter'; g.textAlign = 'center'; g.fillText('MENU', 300, 120);
  g.fillStyle = '#ffffff'; g.font = '800 46px Inter';
  ['PORC AU FOUR', 'PORC BRAISÉ', 'CÔTES DE PORC', 'BROCHETTES', 'DE PORC', 'PIEDS DE PORC'].forEach((l, i) => g.fillText(l, 300, 240 + i * 92));
  const menu = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.6), new THREE.MeshStandardMaterial({ map: canvasTex(mc), roughness: 0.8, emissive: new THREE.Color(0x222222), emissiveMap: canvasTex(mc) }));
  menu.position.set(-2.6, 1.6, -4.33); scene.add(menu);
  for (const x of [-6.5, 6.5]) scene.add(at(box(0.3, 3.2, 10, M(0xc8a070)), x, 1.6, 0));
  bulbString(scene, new THREE.Vector3(-6.3, 3.0, -4.2), new THREE.Vector3(6.3, 3.0, -4.2), 16, 0.5); bulbString(scene, new THREE.Vector3(-6.3, 3.0, -4.2), new THREE.Vector3(5, 3.0, 4), 16, 0.6);
  for (const [x, z] of [[-3, -2], [3, -2], [0, 1.5], [-3.5, 2.2]]) { const l = new THREE.PointLight(0xffc880, 1.9, 7, 1.4); l.position.set(x, 2.6, z); scene.add(l); }
  const tables = [[-1.6, -2.0], [1.8, -2.2], [-3.4, 1.4], [3.0, 1.2], [0.2, 0.4]];
  const people = [];
  tables.forEach(([x, z], ti) => {
    const tb = plasticTable(0x8a867e); tb.position.set(x, 0, z); scene.add(tb);
    const pl = plate(ti === 4 ? 'poulet' : 'porc'); pl.position.set(x, 0.75, z); scene.add(pl);
    for (let k = 0; k < 2; k++) { const b = bottle([0x2a6a2a, 0x6a3a1a][k]); b.position.set(x + (k ? 0.18 : -0.18), 0.86, z - 0.15); scene.add(b); }
    const seats = ti === 4 ? 1 : 3;
    for (let k = 0; k < seats; k++) {
      const a = ti === 4 ? 0 : k * 2.1 + 0.4;
      const ch = plasticChair(ti % 2 ? 0xf4f4f4 : 0xd83a2a); ch.position.set(x + Math.sin(a) * 0.75, 0, z + Math.cos(a) * 0.75); ch.rotation.y = a + Math.PI; scene.add(ch);
      if (ti !== 4) { const h = ti === 1 && k === 0 ? mocker() : extra(ti * 3 + k + 3); h.place(ch.position.x, 0, ch.position.z, a + Math.PI); scene.add(h.root); holdR(h, skewer(), { rx: 0.4 }); people.push(h); }
    }
  });
  const mk = people[3]; // le moqueur (table 2, place 0)
  const li = lionel(); scene.add(li.root); li.place(0.2, 0, 1.15, Math.PI);
  return {
    ...B, update(t) {
      const laugh = win(t, C.s06 + 0.6, SC.maquis.end, 0.2, 0.3);
      people.forEach((h, i) => {
        if (h === mk) { const sp = talkK(t, 'foule'); h.pose(L.sitPose(0.46, { aR: [0.5 + 1.0 * win(t, C.s06 - 0.2, C.s07 + 0.6, 0.2, 0.3), 0.2], eR: 0.3, hy: 0.6 * win(t, C.s06 - 0.3, 99, 0.3, 0.1), lean: 0.08 * laugh * Math.sin(t * 16) })); h.face(env('foule', t) + 0.3 * laugh, 'joy', t); return; }
        const tk = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7);
        h.pose(L.sitPose(0.46, { ...eatPose(t, i), hy: 0.3 * Math.sin(t * 0.6 + i) + 0.4 * laugh * (i % 2 ? 1 : -1), lean: 0.1 * laugh * Math.sin(t * 15 + i) }));
        h.face(laugh * 0.5 * (0.5 + 0.5 * Math.sin(t * 13 + i)) + tk * 0.1, laugh > 0.2 ? 'joy' : 'happy', t);
      });
      li.pose(L.sitPose(0.46, { aL: [0.75, 0.1], eL: 1.0, aR: [0.75, -0.05], eR: 1.0, hp: 0.15 + 0.15 * win(t, C.s07, 99, 0.5, 0.1), lean: 0.1 })); li.face(0, t > C.s06 ? 'sad' : 'neutral', t);
      scene.updateMatrixWorld(true);
      camKeys(cam, t, [
        { t: SC.maquis.start, p: [-2.3, 1.7, -2.3], l: [-2.6, 1.6, -4.33], f: 44 }, { t: C.s05 + 1.0, p: [-2.1, 1.75, -2.0], l: [-2.6, 1.6, -4.33], f: 44 },
        { t: C.s05 + 1.02, p: [0.2, 1.8, 4.2], l: [0.4, 1.0, -1.0], f: 46 }, { t: C.s06 - 0.02, p: [0.25, 1.75, 3.9], l: [0.4, 1.0, -1.0], f: 46 },
        { t: C.s06, p: [mk.root.position.x - 0.8, 1.55, mk.root.position.z - 1.85], l: [mk.root.position.x, 1.2, mk.root.position.z], f: 40 }, { t: C.s07 - 0.02, p: [mk.root.position.x - 0.75, 1.55, mk.root.position.z - 1.75], l: [mk.root.position.x, 1.2, mk.root.position.z], f: 40 },
        { t: C.s07, p: [0.2, 1.7, -1.1], l: [0.2, 1.1, 1.15], f: 42 }, { t: SC.maquis.end, p: [0.2, 1.68, -0.9], l: [0.2, 1.12, 1.15], f: 42 },
      ]);
    }
  };
};

// ======================= 3. L'ETAL DE MAMA AKASSI (le bout du marche)
function marketEnd(o = {}) {
  const B = base({ sky: [0x3f8ee0, 0xf4dcb0, 0x9cc8f0], fog: [0xf0d8b0, 18, 60], hemi: [0xdfe8ff, 0x8a5a3a, 1.1], sun: [0xfff0d0, 2.5, [5, 13, 7]], shadowSize: 9, target: [0, 0, -1], bloom: [0.3, 0.4, 0.9], exposure: 1.0, ...o });
  const { scene } = B;
  ground(scene, 120, 0xb5562a, 0.04, 6);
  const cols = [0xeedcb4, 0x9ccab8, 0xeaa87c, 0xd8d0c8];
  for (let i = 0; i < 4; i++) { const hs = house(3.6, 3 + hash(i) * 1.2, 3, cols[i]); hs.position.set(-6 + i * 4, 0, -5); scene.add(hs); }
  const st = chickenStall(); st.position.set(0, 0, -1.6); scene.add(st);
  for (let i = 0; i < 2; i++) { const s = stall([0xd8402a, 0x2a7ad8][i]); s.position.set(-4.5 + i * 9, 0, -1.8); scene.add(s); }
  const p = L.makePalm(5, 2); p.position.set(3.2, 0, -3.4); scene.add(p);
  const ak = akassi(); scene.add(ak.root); ak.place(0.1, 0, -2.25, 0);
  const sm = smoke(scene, [-1.35, 0.95, -1.5]);
  return { ...B, st, ak, sm };
}
SETS.etal = () => {
  const B = marketEnd(); const { scene, cam, ak, st } = B;
  const li = lionel(); scene.add(li.root);
  const best = drumstick(1.6); scene.add(best);
  const days = cardsMgr(scene, cam);
  const d1 = C.s09 + 0.9, d2 = d1 + 0.8, d3 = d2 + 0.8;
  [['LUNDI · MIDI', C.s09, d1], ['MARDI · MIDI', d1, d2], ['MERCREDI · MIDI', d2, d3]].forEach(([tx, a, b]) => days(tx, { w: 0.9, h: 0.2, border: '#ffffff', color: '#ffffff', bg: 'rgba(20,16,12,0.55)' }, t => win(t, a, b, 0.06, 0.08), 0.62, 0.36));
  return {
    ...B, update(t) {
      if (t < C.s09) walkAlong(li, t, C.s08 + 0.6, -1.6, 6.0, 0.2, -0.6, 1.3); else li.place(0.2, 0, -0.6, Math.PI);
      const give = win(t, C.s10 + 0.3, C.s11 + 0.2, 0.4, 0.3), got = t > C.s11 - 0.3;
      if (t >= C.s09) stand(li, t, { aR: [got ? 1.3 : 0.05 + 1.0 * give, 0.15], eR: got ? 1.6 : 0.15 + 0.5 * give, hp: 0.05 });
      li.face(0, t > C.s09 ? 'happy' : 'neutral', t);
      const sp = talkK(t, 'akassi');
      stand(ak, t, { aR: [0.4 + 0.9 * give + 0.4 * sp * (0.5 + 0.5 * Math.sin(t * 3)), 0.15], eR: 0.6 + 0.6 * give, aL: [0.6 + 0.3 * Math.sin(t * 1.5), 0.1], eL: 1.2, hp: 0.04 });
      ak.face(env('akassi', t), 'happy', t);
      // la plus belle cuisse passe des mains d'Akassi a celles de Lionel
      if (!got) { ak.hand.R.getWorldPosition(P3); best.position.copy(P3); best.position.y -= 0.04; best.position.z += 0.05; best.visible = t > C.s10 - 0.2; }
      else { li.hand.R.getWorldPosition(P3); best.position.copy(P3); best.position.y += 0.04; best.visible = true; }
      best.rotation.set(0.3, 0, 0.4);
      B.sm(t);
      scene.updateMatrixWorld(true);
      camKeys(cam, t, [
        { t: SC.etal.start, p: [0.4, 2.0, 7.6], l: [0, 1.4, -1.6], f: 44 }, { t: C.s09 - 0.02, p: [0.35, 1.8, 5.2], l: [0, 1.3, -1.6], f: 44 },
        { t: C.s09, p: [2.6, 1.6, 0.8], l: [0.15, 1.2, -1.4], f: 42 }, { t: d1 - 0.02, p: [2.5, 1.6, 0.7], l: [0.15, 1.2, -1.4], f: 42 },
        { t: d1, p: [-2.4, 1.7, 0.9], l: [0.15, 1.2, -1.4], f: 42 }, { t: d2 - 0.02, p: [-2.3, 1.7, 0.8], l: [0.15, 1.2, -1.4], f: 42 },
        { t: d2, p: [0.2, 3.4, 1.8], l: [0.15, 0.9, -1.4], f: 44 }, { t: C.s10 - 0.02, p: [0.2, 3.2, 1.6], l: [0.15, 0.9, -1.4], f: 44 },
        { t: C.s10, p: [0.9, 1.35, -0.75], l: [0.1, 1.15, -1.8], f: 40 }, { t: C.s11 - 0.02, p: [0.85, 1.35, -0.8], l: [0.1, 1.15, -1.8], f: 40 },
        { t: C.s11, p: [0.45, 1.55, -0.55], l: [0.1, 1.5, -2.25], f: 38 }, { t: SC.etal.end, p: [0.42, 1.55, -0.65], l: [0.1, 1.5, -2.25], f: 38 },
      ]);
      days.update(t);
    }
  };
};

// ======================= 4. LA MALADIE : les cochons malades, les maquis fermes
SETS.maladie = () => {
  const B = base({ sky: [0x7a8a9a, 0xc8c0b0, 0x9aa4ac], fog: [0xb8b4ac, 12, 50], hemi: [0xc8d0dc, 0x5a4a3a, 0.9], sun: [0xe8e4dc, 1.4, [4, 10, 6]], shadowSize: 8, bloom: [0.2, 0.4, 0.92], exposure: 0.95 });
  const { scene, cam } = B;
  ground(scene, 100, 0x8a6a4a, 0.05, 4);
  // enclos
  const wood = M(0x6a4a2a);
  for (let i = 0; i < 9; i++) { scene.add(at(box(0.1, 0.9, 0.1, wood), -2 + i * 0.5, 0.45, -2)); scene.add(at(box(0.1, 0.9, 0.1, wood), -2 + i * 0.5, 0.45, 1.5)); }
  for (const z of [-2, 1.5]) for (const y of [0.35, 0.75]) scene.add(at(box(4.1, 0.08, 0.06, wood), 0, y, z));
  for (const x of [-2, 2]) for (const y of [0.35, 0.75]) scene.add(at(box(0.06, 0.08, 3.5, wood), x, y, -0.25));
  const pigs = [];
  for (let i = 0; i < 5; i++) { const p = pig(); p.position.set(-1.2 + (i % 3) * 1.1, 0, -1.1 + Math.floor(i / 3) * 1.4); p.rotation.y = hash(i) * 6; scene.add(p); pigs.push(p); }
  // rue des maquis fermes
  const street = new THREE.Group(); street.position.set(14, 0, 0); scene.add(street);
  for (let i = 0; i < 3; i++) {
    const hs = house(3.4, 3.2, 3, [0xd8b07a, 0xeaa87c, 0x9ccab8][i]); hs.position.set(-3.6 + i * 3.6, 0, -2); street.add(hs);
    const sh = at(box(2.4, 1.8, 0.06, M(0x8a8e94, { metalness: 0.5, roughness: 0.4 })), -3.6 + i * 3.6, 0.95, -0.47); street.add(sh);
    for (let k = 0; k < 8; k++) street.add(at(box(2.4, 0.02, 0.02, M(0x5a5e64)), -3.6 + i * 3.6, 0.2 + k * 0.22, -0.43));
    const f = sign(i === 1 ? 'FERMÉ · PLUS DE PORC' : 'FERMÉ', 1.6, 0.35, '#ffffff', '#c8302a'); f.position.set(-3.6 + i * 3.6, 1.3, -0.4); street.add(f);
  }
  const sm = sign('MAQUIS', 1.6, 0.35); sm.position.set(0, 2.6, -0.48); street.add(sm);
  const walker = extra(9); street.add(walker.root);
  return {
    ...B, update(t) {
      pigs.forEach((p, i) => { const k = sstep(C.s12 + 0.5 + i * 0.3, C.s12 + 1.5 + i * 0.3, t); p.rotation.z = k * Math.PI / 2 * (i % 2 ? 1 : -1); p.position.y = k * 0.2; });
      walkAlong(walker, t, C.s13, -6, 1.2, 6, 1.2, 0.9); walker.face(0, 'sad', t);
      scene.updateMatrixWorld(true);
      camKeys(cam, t, [
        { t: SC.maladie.start, p: [0.4, 2.6, 4.6], l: [0, 0.3, -0.3], f: 44 }, { t: C.s13 - 0.02, p: [0.3, 2.2, 3.6], l: [0, 0.3, -0.3], f: 44 },
        { t: C.s13, p: [14.2, 1.6, 6.5], l: [14, 1.3, -1], f: 44 }, { t: SC.maladie.end, p: [14.1, 1.6, 5.4], l: [14, 1.3, -1], f: 44 },
      ]);
    }
  };
};


// ======================= 4b. LES MALADES : un jour sans porc, toute la ville tombe malade
function sickify(h) { h.mats.skin.color.lerp(new THREE.Color(0x6a7a4a), 0.28); return h; }
function sweat(h) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), new THREE.MeshStandardMaterial({ color: 0xbfe6ff, roughness: 0.05, transparent: true, opacity: 0.85 })); d.scale.y = 1.4; d.position.set(0.09, 0.27, 0.15); h.neck.add(d); return d; }
SETS.malades = () => {
  const B = streetWorld(); const { scene, cam } = B;
  B.hemi.intensity = 0.8; if (B.sun) { B.sun.intensity = 1.6; B.sun.color.set(0xe8e4dc); }
  scene.background = null; scene.fog.color.set(0xc8c4b8);
  // centre de sante
  const cs = house(4.6, 3.2, 3, 0xf4f0e8); cs.position.set(-6.2, 0, -13); cs.rotation.y = Math.PI / 2; scene.add(cs);
  const cross = new THREE.Group(); cross.add(at(box(0.5, 0.14, 0.05, M(0xd82a2a)), 0, 0, 0)); cross.add(at(box(0.14, 0.5, 0.05, M(0xd82a2a)), 0, 0, 0)); cross.position.set(-4.68, 3.0, -13); cross.rotation.y = Math.PI / 2; scene.add(cross);
  const sgc = sign('CENTRE DE SANTÉ', 2.4, 0.42, '#ffffff', '#d82a2a'); sgc.position.set(-4.66, 2.35, -13); sgc.rotation.y = Math.PI / 2; scene.add(sgc);
  const sgp = sign('PLUS DE PORC', 1.8, 0.4, '#ffffff', '#c8302a'); sgp.position.set(2.75, 1.25, 1.2); scene.add(sgp);
  // les malades
  const sick = [];
  const add = (i, kind, x, z, ry, o = {}) => { const h = sickify(extra(i, o)); h.place(x, 0, z, ry); scene.add(h.root); const d = sweat(h); sick.push({ h, kind, i, d }); return h; };
  // allonges sur les nattes devant le centre
  for (let k = 0; k < 6; k++) { const mat = at(box(0.7, 0.03, 1.9, M([0xd8b060, 0xc85a3a, 0x3a8a6a][k % 3])), -3.4, 0.015, -10.2 - k * 1.05); mat.rotation.y = Math.PI / 2; scene.add(mat); add(60 + k, 'lie', -3.4, -10.2 - k * 1.05, Math.PI / 2); }
  // assis par terre, le ventre serre
  [[1.2, 2.6, -0.4], [-1.6, 0.4, 0.8], [2.2, -3.2, -0.9], [-0.9, -5.6, 0.3], [1.0, -7.4, -0.6]].forEach(([x, z, ry], k) => add(70 + k, 'sit', x, z, ry));
  // debout, qui toussent
  [[0.3, 4.2, 0.2], [-2.0, -1.8, 1.0], [2.6, -5.0, -1.2], [-0.4, -9.0, 0.5]].forEach(([x, z, ry], k) => add(80 + k, 'cough', x, z, ry));
  // la file au centre de sante
  for (let k = 0; k < 5; k++) add(90 + k, 'queue', -3.6 + 0.0, -14.6 - k * 0.6, -Math.PI / 2 + Math.PI);
  // un banc avec un malade allonge (gros plan m03)
  const bn = bench(); bn.position.set(2.4, 0, -1.0); bn.rotation.y = -Math.PI / 2; scene.add(bn);
  const lay = add(99, 'bench', 2.4, -1.0, -Math.PI / 2, { top: 0x3a8ad8 });
  const li = lionel(); scene.add(li.root);
  return {
    ...B, update(t) {
      sick.forEach(({ h, kind, i, d }) => {
        const c = Math.max(0, Math.sin(t * 3.3 + i * 1.9)) ** 6;
        if (kind === 'lie') { h.root.rotation.set(-Math.PI / 2, 0, 0); h.root.rotation.order = 'YXZ'; h.root.rotation.y = Math.PI / 2; h.root.position.y = 0.16; h.pose({ aL: [0.1, 0.1], aR: [0.4 + 0.2 * c, 0.3], eR: 1.4, hp: 0.0 }); }
        else if (kind === 'bench') { h.root.rotation.order = "XYZ"; h.root.rotation.set(-Math.PI / 2, 0, 0); h.root.position.set(2.4, 0.6, -0.25); h.pose({ aL: [0.1, 0.12], eL: 1.3, aR: [0.1, 0.12], eR: 1.3, hy: -0.7 }); }
        else if (kind === 'sit') h.pose({ py: 0.14, lL: 1.45, lR: 1.45, kL: 0.15, kR: 0.15, aL: [0.7, 0.1], eL: 1.6, aR: [0.7, -0.05], eR: 1.6, lean: 0.25 + 0.15 * c, hp: 0.3 });
        else { h.pose({ aR: [1.3 + 0.3 * c, 0.25], eR: 2.0, aL: [0.6, 0.1], eL: 1.5, lean: 0.15 + 0.4 * c, hp: 0.2 + 0.2 * c }); }
        h.face(0.6 * c, 'sad', t);
        d.position.y = 0.27 - ((t * 0.15 + i * 0.37) % 1) * 0.12;
      });
      // Lionel traverse la ville, en pleine forme
      if (t >= C.m04 - 0.3) walkAlong(li, t, C.m04 - 0.3, 0.2, 5.0, 0.0, 0.0, 1.2); else li.place(0.2, 0, 5.0, Math.PI);
      li.face(0, 'neutral', t); li.root.visible = t >= C.m04 - 0.3;
      // les malades tournent la tete vers lui
      if (t >= C.m04) sick.forEach(({ h, kind }) => { if (kind === 'sit' || kind === 'cough') { const dx = li.root.position.x - h.root.position.x, dz = li.root.position.z - h.root.position.z; h.neck.rotation.y = clamp(Math.atan2(dx, dz) - h.root.rotation.y, -1.1, 1.1) * sstep(C.m04, C.m04 + 0.6, t); } });
      scene.updateMatrixWorld(true);
      const m2b = C.m02 + (C.m03 - C.m02) * 0.45;
      camKeys(cam, t, [
        { t: SC.malades.start, p: [0.5, 6, 9], l: [0, 0, -4], f: 50 }, { t: C.m02 - 0.02, p: [0.4, 4.5, 6.5], l: [0, 0.3, -4], f: 50 },
        { t: C.m02, p: [-1.2, 1.5, 6.0], l: [0.3, 1.2, 4.2], f: 42 }, { t: m2b - 0.02, p: [-1.15, 1.5, 5.9], l: [0.3, 1.2, 4.2], f: 42 },
        { t: m2b, p: [-1.4, 2.2, -8.0], l: [-3.6, 0.6, -12.5], f: 46 }, { t: C.m03 - 0.02, p: [-1.5, 2.0, -8.4], l: [-3.6, 0.6, -12.5], f: 46 },
        { t: C.m03, p: [1.3, 1.5, -0.9], l: [2.4, 0.72, -1.7], f: 40 }, { t: C.m04 - 0.02, p: [1.35, 1.45, -1.0], l: [2.4, 0.72, -1.7], f: 40 },
        { t: C.m04, p: [0.2, 1.6, -1.6], l: [0.1, 1.3, 2.5], f: 44 }, { t: SC.malades.end, p: [0.15, 1.6, -1.9], l: [0.05, 1.3, 1.0], f: 44 },
      ]);
    }
  };
};

// ======================= 5. LA FILE : toute la ville veut du poulet
SETS.file = () => {
  const B = marketEnd(); const { scene, cam, ak, st } = B;
  const q = [];
  for (let i = 0; i < 16; i++) { const h = i === 1 ? mocker() : extra(i + 40); scene.add(h.root); q.push(h); }
  const li = lionel(); scene.add(li.root);
  const items = st.userData.items;
  const tEmpty = C.s16 + 1.6;
  return {
    ...B, update(t) {
      q.forEach((h, i) => {
        const x = 0.15 + Math.sin(i * 2.1) * 0.35 + (i > 8 ? (i % 2 ? 0.5 : -0.5) : 0), z = -0.7 + i * 0.55;
        const push = win(t, C.s15 - 0.2, C.s16 + 0.5, 0.3, 0.3);
        h.place(x + 0.08 * push * Math.sin(t * 9 + i), 0, z - 0.06 * push * Math.abs(Math.sin(t * 7 + i)), Math.PI + 0.15 * Math.sin(i));
        const reach = i < 3 ? 0.5 + 0.5 * Math.sin(t * 4 + i) : 0.2 * push;
        stand(h, t, { aR: [0.4 + 1.0 * reach, 0.25], eR: 0.6 + 0.6 * reach, aL: [0.1 + 0.9 * push * (i % 2), 0.3], eL: 0.6, lean: 0.12 * push });
        h.face(0.2 * push * Math.max(0, Math.sin(t * 8 + i)), i === 1 ? 'angry' : 'neutral', t);
      });
      // le poulet disparait petit a petit
      const u = clamp((t - C.s14 - 0.5) / (tEmpty - C.s14 - 0.5), 0, 1);
      items.forEach((d, i) => d.visible = i / items.length >= u);
      const busy = t < tEmpty ? 1 : 0;
      stand(ak, t, { aR: [0.5 + 0.9 * busy * (0.5 + 0.5 * Math.sin(t * 6)), 0.2], eR: 0.8 + 0.6 * busy, aL: [0.5 + 0.8 * busy * (0.5 + 0.5 * Math.sin(t * 6 + 2)), 0.1], eL: 1.0, hy: 0.4 * Math.sin(t * 2.3) * busy });
      ak.face(0, busy ? 'fear' : 'sad', t);
      // Lionel arrive a midi : tout le monde est parti, il ne reste rien
      q.forEach(h => h.root.visible = t < C.s17);
      if (t >= C.s17) { walkAlong(li, t, C.s17, -1.8, 5.0, 0.2, -0.6, 1.5); li.root.visible = true; } else li.root.visible = false;
      li.face(0, 'sad', t);
      B.sm(t);
      scene.updateMatrixWorld(true);
      camKeys(cam, t, [
        { t: SC.file.start, p: [4.4, 4.2, 9.0], l: [0, 0.8, 2.0], f: 46 }, { t: C.s15 - 0.02, p: [3.6, 3.6, 7.6], l: [0, 0.8, 1.6], f: 46 },
        { t: C.s15, p: [1.2, 1.55, 1.4], l: [0.2, 1.35, -0.15], f: 40 }, { t: C.s16 - 0.02, p: [1.1, 1.55, 1.2], l: [0.2, 1.35, -0.15], f: 40 },
        { t: C.s16, p: [2.3, 1.75, -0.5], l: [0.2, 1.0, -1.6], f: 42 }, { t: C.s17 - 0.02, p: [2.2, 1.7, -0.6], l: [0.2, 1.0, -1.6], f: 42 },
        { t: C.s17, p: [0.3, 1.9, 7.2], l: [0, 1.2, -1.6], f: 44 }, { t: SC.file.end, p: [0.3, 1.7, 3.6], l: [0, 1.2, -1.6], f: 44 },
      ]);
    }
  };
};

// ======================= 6. LE DERNIER PAQUET
SETS.paquet = () => {
  const B = marketEnd(); const { scene, cam, ak, st } = B;
  st.userData.items.forEach(d => d.visible = false);
  const li = lionel(); scene.add(li.root); li.place(0.2, 0, -0.6, Math.PI);
  // la file est revenue : ils attendent derriere Lionel (plus de poulet), et se retournent
  const q = [];
  for (let i = 0; i < 12; i++) { const h = i === 1 ? mocker() : extra(i + 40); scene.add(h.root); h.place(-1.6 + (i % 6) * 0.75 + (Math.floor(i / 6) ? 0.35 : 0), 0, 1.4 + Math.floor(i / 6) * 0.9, Math.PI + (hash(i) - 0.5) * 0.4); q.push(h); }
  const pk = parcel(); scene.add(pk);
  const K = cardsMgr(scene, cam); cardEnd(K, C.fin);
  const tOut = C.s19 + 0.6, tOpen = C.s21 - 0.15;
  return {
    ...B, update(t) {
      const sp = talkK(t, 'akassi');
      const bend = win(t, C.s19 - 0.1, tOut + 0.3, 0.4, 0.4);
      const lift = sstep(tOut, tOut + 0.5, t);
      stand(ak, t, { aR: [0.4 + 0.7 * lift + 0.7 * bend, 0.2], eR: 0.6 + 0.4 * lift, aL: [0.4 + 0.7 * lift + 0.7 * bend, 0.1], eL: 0.6 + 0.4 * lift, lean: 0.55 * bend, hp: 0.3 * bend + 0.15 * win(t, C.s22, 99, 0.5, 0.1) });
      ak.face(env('akassi', t), t > C.s21 ? 'fear' : 'happy', t);
      // le paquet : sous la table -> dans les mains -> pose et ouvert sur la table
      if (t < tOut) { pk.position.set(0.1, 0.25, -1.75); pk.visible = t > C.s19 - 0.2; }
      else if (t < C.s20 + 1.0) { ak.hand.R.getWorldPosition(P3); pk.position.set(0.1, Math.max(0.93, P3.y - 0.05), -1.65); pk.visible = true; }
      else pk.position.set(0.1, 0.89, -1.62);
      pk.userData.setOpen(t > tOpen ? 1 : 0);
      // Lionel
      const look = sstep(C.s23 - 0.3, C.s23 + 0.4, t);
      stand(li, t, { hp: t > tOpen ? 0.35 * (1 - look) : 0.08, hy: 0, aR: [0.1 + 0.5 * win(t, C.s18, C.s20, 0.4, 0.4), 0.15], eR: 0.5 });
      li.face(0, t > tOpen ? 'fear' : 'happy', t);
      li.root.rotation.y = Math.PI + Math.PI * 0.85 * look; // il se retourne vers la foule
      // la foule se retourne (s20), puis fixe Lionel
      const turn = sstep(C.s20 - 0.1, C.s20 + 0.6, t);
      q.forEach((h, i) => {
        const shock = sstep(tOpen + 0.1 + (i % 4) * 0.08, tOpen + 0.5 + (i % 4) * 0.08, t);
        const ry = Math.PI + (hash(i) - 0.5) * 0.4;
        h.root.rotation.y = lerp(ry + Math.PI, ry, turn);
        const dx = li.root.position.x - h.root.position.x, dz = li.root.position.z - h.root.position.z;
        const toLi = Math.atan2(dx, dz) - h.root.rotation.y;
        stand(h, t, { hy: clamp(toLi, -1.2, 1.2) * look, aR: [0.05 + 1.4 * shock * (i % 3 === 0), 0.2], eR: 0.2 + 1.8 * shock * (i % 3 === 0), aL: [0.05 + 0.4 * shock, 0.2], eL: 0.3, lean: -0.08 * shock });
        h.face(i === 1 ? env('foule2', t) : 0, shock > 0.3 ? 'awe' : 'neutral', t);
      });
      B.sm(t);
      scene.updateMatrixWorld(true);
      camKeys(cam, t, [
        { t: SC.paquet.start, p: [0.45, 1.55, -0.55], l: [0.1, 1.5, -2.25], f: 38 }, { t: C.s19 - 0.02, p: [0.42, 1.55, -0.65], l: [0.1, 1.45, -2.25], f: 38 },
        { t: C.s19, p: [0.8, 2.45, -0.45], l: [0.1, 0.8, -1.95], f: 42 }, { t: C.s20 - 0.02, p: [0.8, 2.35, -0.5], l: [0.1, 0.95, -1.9], f: 42 },
        { t: C.s20, p: [-0.4, 1.9, -2.6], l: [0.0, 1.2, 1.6], f: 44 }, { t: tOpen - 0.02, p: [-0.35, 1.85, -2.5], l: [0.0, 1.2, 1.6], f: 44 },
        { t: tOpen, p: [0.05, 1.32, -0.8], l: [0.05, 0.93, -1.6], f: 32 }, { t: C.s21 + 0.9, p: [0.05, 1.28, -0.88], l: [0.05, 0.93, -1.6], f: 32 },
        { t: C.s21 + 0.92, p: [0.3, 1.6, 0.6], l: [-0.4, 1.4, 1.8], f: 42 }, { t: C.s22 - 0.02, p: [0.3, 1.6, 0.5], l: [-0.4, 1.4, 1.8], f: 42 },
        { t: C.s22, p: [0.5, 1.45, -0.95], l: [0.1, 1.45, -2.25], f: 38 }, { t: C.s23 - 0.02, p: [0.45, 1.45, -1.0], l: [0.1, 1.45, -2.25], f: 38 },
        { t: C.s23, p: [0.25, 1.65, 1.5], l: [0.2, 1.6, -0.6], f: 40 }, { t: C.fin, p: [0.22, 1.66, 0.6], l: [0.2, 1.62, -0.6], f: 40 },
        { t: C.fin + 4, p: [0.22, 1.66, 0.5], l: [0.2, 1.62, -0.6], f: 40 },
      ]);
      K.update(t);
    }
  };
};

const SHOTS = [['ville', 0, SC.maquis.start], ['maquis', SC.maquis.start, SC.etal.start], ['etal', SC.etal.start, SC.maladie.start], ['maladie', SC.maladie.start, SC.malades.start], ['malades', SC.malades.start, SC.file.start], ['file', SC.file.start, SC.paquet.start], ['paquet', SC.paquet.start, 1e9]];
