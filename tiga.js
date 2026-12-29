// Preview 3D: satu tonjolan V = satu tusukan, posisinya dihitung dari pola.
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { arahKerja } from './pola.js';

const MAKS_DETAIL = 40000; // di atas ini hanya bentuk halus yang digambar supaya HP tidak macet
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

function bentukV() { // dua untai miring membentuk huruf V
  const pos = [], nor = [], idx = [];
  for (const s of [-1, 1]) {
    const g = new THREE.SphereGeometry(.5, 8, 6);
    g.scale(.56, 1.28, .62).rotateZ(-s * .46).translate(s * .235, 0, 0);
    const a = pos.length / 3;
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); idx.push(...Array.from(g.index.array, i => i + a));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  return g;
}

export function buatPreview(wadah, saatPilih) {
  const mesin = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  mesin.setPixelRatio(Math.min(devicePixelRatio, 2));
  wadah.append(mesin.domElement);
  const layar = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(32, 1, .1, 2000), akar = new THREE.Group();
  const sinar = new THREE.DirectionalLight('#fff', 2.3); sinar.position.set(-4, 7, 8);
  layar.add(new THREE.HemisphereLight('#ffffff', '#c9a3a8', 1.7), sinar, akar);
  const kendali = new OrbitControls(kamera, mesin.domElement);
  kendali.enablePan = false; kendali.addEventListener('change', () => minta());

  const geoV = bentukV(), bahan = new THREE.MeshStandardMaterial({ roughness: .95 });
  const bahanDalam = new THREE.MeshStandardMaterial({ roughness: 1, vertexColors: true, side: THREE.DoubleSide });
  const bantu = new THREE.Group(); // penanda lubang, benang, hakpen
  const nyala = new THREE.MeshBasicMaterial({ color: '#e5338f' }), bahanBenang = new THREE.MeshStandardMaterial({ roughness: .9 });
  const cincin = [0, 1].map(() => new THREE.Mesh(new THREE.TorusGeometry(1, .24, 8, 24), nyala));
  const benang = new THREE.Mesh(new THREE.BufferGeometry(), bahanBenang);
  const hakpen = new THREE.Group(), logam = new THREE.MeshStandardMaterial({ color: '#cfd6de', roughness: .35, metalness: .35 });
  const batang = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 14, 12).translate(0, 7.4, 0), logam);
  const kepala = new THREE.Mesh(new THREE.SphereGeometry(.62, 12, 8).scale(1, 1.4, 1), logam);
  const pegangan = new THREE.Mesh(new THREE.CylinderGeometry(.85, .85, 14, 12).translate(0, 21, 0), new THREE.MeshStandardMaterial({ color: '#e5338f', roughness: .6 }));
  hakpen.add(batang, kepala, pegangan); bantu.add(...cincin, benang, hakpen);

  let isi = [], data = null, langkah = null, ikut = true, putarTujuan = null, geserTujuan = V3(), skalaTujuan = 1, tertunda = 0, pasKe = '';

  // Tali jaring: 2 tusukan per baris, naik dari satu sisi, melengkung, turun di sisi seberang.
  const diTali = (b, k) => {
    const { h, arah } = b, R = h.r[h.tali.no], br = Math.floor(k / 2), s = (br + .5) * h.tb, L = h.tali.tegak, a = Math.min(Math.PI, Math.max(0, (s - L) / R)), lewat = Math.max(0, s - L - Math.PI * R);
    const N = V3(arah * Math.cos(a), Math.sin(a), 0), U = V3(-arah * Math.sin(a), Math.cos(a), 0);
    return { sudut: (arah > 0) === (a < Math.PI / 2) ? 0 : Math.PI, r: R, U, N, pos: V3(N.x * R, h.y.at(-1) - h.jadi.h / 2 + Math.min(s, L) - lewat + N.y * R, ((br % 2 ? 1 - k % 2 : k % 2) - .5) * h.lt) };
  };
  const titik = (b, no, k, n, f = 1) => { // f=0 dasar baris, f=1 puncaknya
    if (b.h.tali?.no === no) return diTali(b, Math.max(0, k));
    const { h } = b, sy = b.p.dari === 'atas' ? -1 : 1, sudut = -Math.PI / 2 + b.arah * 2 * Math.PI * ((k + .5) / n + .5 - (h.punggung?.[no] ?? .5));
    const r0 = h.r[no - 1] ?? 0, y0 = h.y[no - 1] ?? 0, r = no ? r0 + (h.r[no] - r0) * f : h.r[0], y = no ? y0 + (h.y[no] - y0) * f : 0;
    const i = Math.max(1, no), dr = h.r[i] - h.r[i - 1], dy = h.y[i] - h.y[i - 1], L = Math.hypot(dr, dy) || 1, c = Math.cos(sudut), s = Math.sin(sudut);
    return { sudut, r, pos: V3(r * c, sy * (y - h.jadi.h / 2), r * s), U: V3(dr * c, sy * dy, dr * s).divideScalar(L), N: V3(dy * c, -sy * dr, dy * s).divideScalar(L) };
  };

  // Tusukan yang bentuknya bukan V biasa.
  function tegakan(b, t) {
    const { h } = b, m = new THREE.Matrix4(), X = V3(), pasang = (q, x, y, z) => (X.crossVectors(q.U, q.N), m.makeBasis(X, q.U, q.N).scale(V3(x, y, z)).setPosition(q.pos));
    if (t.op === 'ch') { // rebah di puncak baris, menyambung antar dc
      const q = titik(b, t.no, t.k, t.n, 1), Y = V3().crossVectors(q.U, q.N).multiplyScalar(-b.arah);
      return m.makeBasis(V3().crossVectors(Y, q.N), Y, q.N).scale(V3(h.lt * .95, h.lt * 1.2, h.lt * .9)).setPosition(q.pos);
    }
    if (t.op === 'dc' || t.op === 'kelopak') {
      const q = titik(b, t.no, t.k, t.n, .5), p = Math.hypot(h.r[t.no] - h.r[t.no - 1], h.y[t.no] - h.y[t.no - 1]);
      return t.op === 'dc' ? pasang(q, h.lt * .95, p * .92, h.lt * .85) : pasang(q, h.lt * 2.9, p * .92, h.lt * 1.1);
    }
    if (h.tali?.no === t.no) return pasang(titik(b, t.no, t.k, t.n), h.lt * 1.15, h.tb * 1.2, h.lt);
    if (t.op === 'turun') { const q = titik(b, t.no, t.k, t.n, 0); q.pos.addScaledVector(q.N, h.lt * .16); return pasang(q, h.lt * 1.12, h.tb * 1.75, h.lt * .85); }
    return null;
  }

  function bagian(b, detail) {
    const { h, p } = b, g = new THREE.Group(), tinggi = h.tb * 1.02;
    // kulit dalam supaya sela tusukan tidak bolong
    const RUAS = 40, pos = [], war = [], idx = [], c = new THREE.Color(), sy = p.dari === 'atas' ? -1 : 1, cincinY = h.y.map((y, i) => [Math.max(0, h.r[i] - h.lt * .22), y]);
    if (h.kulit) cincinY.length = h.kulit + 1; else if (h.tutup) cincinY.push([0, h.y.at(-1)]); // kulit: jaring dan daun hanya rapat di awal
    cincinY.forEach(([r, y], i) => {
      c.set(h.putaran[Math.min(h.putaran.length, Math.max(1, i)) - 1].hex).multiplyScalar(detail ? .55 : 1);
      for (let k = 0; k <= RUAS; k++) { const a = k / RUAS * 2 * Math.PI; pos.push(r * Math.cos(a), sy * (y - h.jadi.h / 2), r * Math.sin(a)); war.push(c.r, c.g, c.b); }
    });
    for (let i = 0; i < cincinY.length - 1; i++) for (let k = 0; k < RUAS; k++) { const a = i * (RUAS + 1) + k, d = a + RUAS + 1; idx.push(...(sy > 0 ? [a, d, a + 1, a + 1, d, d + 1] : [a, a + 1, d, a + 1, d + 1, d])); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(war, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const dalam = new THREE.Mesh(geo, bahanDalam); g.add(dalam);
    let V = null;
    if (detail) {
      V = new THREE.InstancedMesh(geoV, bahan, b.tusukan.length);
      const m = new THREE.Matrix4(), X = V3(), sk = V3();
      b.matriks = b.tusukan.map(t => {
        const khusus = tegakan(b, t); if (khusus) return khusus;
        const q = titik(b, t.no, t.k, t.n, .5), lebar = Math.min(1.15 * h.lt, 2 * Math.PI * Math.max(q.r, .1) / t.n), puff = t.op === 'puff';
        if (puff) q.pos.addScaledVector(q.N, h.lt * .5);
        X.crossVectors(q.U, q.N); m.makeBasis(X, q.U, q.N).scale(puff ? sk.set(lebar * 1.3, tinggi * 1.25, h.lt * 2.2) : sk.set(lebar, tinggi, h.lt * .8)).setPosition(q.pos);
        return m.clone();
      });
      b.matriks.forEach((x, i) => V.setMatrixAt(i, x));
      V.userData.b = b; g.add(V); V.computeBoundingSphere();
    }
    return { b, g, V, dalam, RUAS, hias: hiasan(b, g) };
  }

  // Tempelan pola tetap: kaki tiga jari dan mata. Bentuknya sederhana, bukan hitungan tusukan.
  function hiasan(b, g) {
    const { h } = b, o = [], pasang = (m, no, k) => { g.add(m); o.push({ m, no, k }); };
    for (const { no, k } of h.kaki ?? []) {
      const q = titik(b, no, k - .5, h.putaran[no - 1].n, .5), warna = new THREE.MeshStandardMaterial({ color: h.putaran[no - 1].hex, roughness: .95 }), G = new THREE.Group();
      const ruas = (r, p, x, y, a) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, p, 4, 10), warna); m.position.set(x, y, 0); m.rotation.z = a; G.add(m); };
      ruas(.95, 3.4, 0, 1.9, 0); for (const s of [-1, 0, 1]) ruas(.48, 1.1, s * 1.15, 5 - Math.abs(s) * .35, -s * .5);
      G.scale.set(h.lt, h.lt, h.lt * .75); G.position.copy(q.pos);
      const arah = q.N.clone().addScaledVector(V3(0, 0, 1), -.35).normalize(), Z = V3(0, 0, 1).addScaledVector(arah, -arah.z).normalize();
      G.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V3().crossVectors(arah, Z), arah, Z)); pasang(G, no, k);
    }
    if (h.biji?.length) {
      const warna = new THREE.MeshStandardMaterial({ color: b.p.biji.hex, roughness: .7 }), geo = new THREE.SphereGeometry(.5, 10, 8);
      for (const { no, k } of h.biji) {
        const q = titik(b, no, k, h.putaran[no - 1].n, .5), m = new THREE.Mesh(geo, warna); m.scale.set(h.lt * .34, h.tb * .95, h.lt * .3);
        m.position.copy(q.pos).addScaledVector(q.N, h.lt * .42); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V3().crossVectors(q.U, q.N), q.U, q.N)); pasang(m, h.putaran.length + 1, 0);
      }
    }
    if (h.botol) { // botol polos di dalam jaring, hanya buat gambaran ukuran
      const { r, h: t } = h.botol, badan = new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: .45 }), tutup = new THREE.MeshStandardMaterial({ color: '#3b3b3b', roughness: .5 }), G = new THREE.Group();
      const tabung = (r, t, y, w) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, t, 48), w); m.position.y = y - h.jadi.h / 2 + t / 2; G.add(m); };
      tabung(r, t + r * .5, h.lt * .35, badan); tabung(r * .62, r * .9, t + r * .5, tutup); g.add(G); o.push({ m: G, botol: true });
    }
    for (const f of h.mata?.sudut ?? []) {
      const no = h.mata.setelah, n = h.putaran[no - 1].n, q = titik(b, no, (f - .5 + h.punggung[no]) * n - .5, n), m = new THREE.Mesh(new THREE.SphereGeometry(h.lt * .85, 18, 12), new THREE.MeshStandardMaterial({ color: '#101010', roughness: .15 }));
      m.position.copy(q.pos).addScaledVector(q.N, h.lt * .45); pasang(m, h.mata.pasang + 1, 0);
    }
    return o;
  }

  const hitam = new THREE.Color('#000'), putih = new THREE.Color('#fff');
  function warnai() {
    const latar = new THREE.Color(getComputedStyle(wadah).getPropertyValue('--panggung').trim() || '#ffd800'), c = new THREE.Color();
    for (const x of isi) {
      if (!x.V) continue;
      const diam = langkah === null, redup = diam && (data.sorot || data.maju != null);
      x.b.tusukan.forEach((t, i) => {
        c.set(t.hex);
        if (diam && data.sorot) { if (!(x.b.p.id === data.fokus && t.no === data.sorot)) c.lerp(latar, .72); }
        else if (diam && data.maju != null) { // sudah jadi: warna asli, sedang dikerjakan: kontras, belum: pudar
          if (t.no === data.maju + 1) c.lerp(c.getHSL({}).l > .45 ? hitam : putih, .62); else if (t.no > data.maju) c.lerp(latar, .78);
        }
        x.V.setColorAt(i, c);
      });
      x.hias.forEach(o => { if (diam) o.m.visible = o.botol ? !redup : !redup || (!data.sorot && data.maju >= o.no); });
      x.V.instanceColor.needsUpdate = true;
      x.dalam.visible = !redup || langkah !== null;
    }
  }

  function susun() {
    for (const x of isi) { akar.remove(x.g); x.dalam.geometry.dispose(); x.V?.dispose(); x.hias.forEach(o => o.m.traverse(m => m.geometry?.dispose())); }
    akar.remove(bantu); isi = []; akar.quaternion.identity(); akar.position.set(0, 0, 0); akar.scale.setScalar(1);
    const main = langkah !== null, tampil = data.bagian.filter(b => (data.semua && !main) || b.p.id === data.fokus);
    const detail = tampil.reduce((s, b) => s + b.tusukan.length * b.p.n, 0) <= MAKS_DETAIL;
    for (const b of tampil) for (let k = 0; k < (data.semua && !main ? b.p.n : 1); k++) {
      const x = bagian(b, detail), s = k ? -1 : 1;
      if (data.semua && !main) { x.g.position.set(s * b.p.x, b.p.y + b.h.jadi.h / 2, b.p.z); x.g.rotation.z = s * b.p.miring * Math.PI / 180; }
      if (!main && b.h.rebah) x.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V3(0, 0, 1), V3(1, 0, 0), V3(0, 1, 0))); // telungkup, moncong di kiri, punggung di atas
      isi.push(x); akar.add(x.g);
    }
    if (main && isi[0]?.V) isi[0].g.add(bantu);
    warnai(); pas(); terapkanLangkah(); minta();
  }

  function pas(paksa) { // kamera dipaskan ulang hanya saat yang dilihat berganti
    const kotak = new THREE.Box3(); akar.updateMatrixWorld(true); isi.forEach(x => kotak.expandByObject(x.b.h.kulit && x.V ? x.V : x.dalam));
    if (kotak.isEmpty()) return;
    const bola = kotak.getBoundingSphere(new THREE.Sphere()), main = langkah !== null; if (main) bola.center.set(0, 0, 0);
    const kunci = [data.proyek, data.semua ? '*' : data.fokus, main].join(), beda = Math.abs(bola.radius / (pas.r || 1) - 1);
    if (!paksa && kunci === pasKe && beda < .25) { kendali.target.copy(bola.center); kendali.update(); return; }
    pasKe = kunci; pas.r = bola.radius;
    const sempit = Math.min(1, kamera.aspect), jauh = bola.radius * (main ? .8 : 1.1) / Math.sin(16 * Math.PI / 180) / sempit;
    kendali.target.copy(bola.center); kamera.position.copy(bola.center).add((main ? V3(0, 0, 1) : isi[0].b.h.rebah ? V3(-.45, .55, 1) : V3(.1, .26, 1)).normalize().multiplyScalar(jauh));
    kendali.minDistance = bola.radius * (main ? .5 : 1.2); kendali.maxDistance = jauh * 3; kendali.update();
  }

  function terapkanLangkah() {
    const x = isi[0]; if (!x?.V) return;
    if (langkah === null) return;
    const { b, V } = x, T = b.tusukan, i = Math.min(T.length - 1, Math.floor(langkah)), f = Math.min(1, langkah - i), t = T[i], lt = b.h.lt;
    const tumbuh = Math.max(0, Math.min(1, (f - .55) / .4));
    V.count = i + (tumbuh > 0 ? 1 : 0);
    b.matriks.forEach((m, k) => { if (k === i - 1 || k === i - 2) V.setMatrixAt(k, m); });
    V.setMatrixAt(i, b.matriks[i].clone().scale(V3(tumbuh || .01, tumbuh || .01, tumbuh || .01))); V.instanceMatrix.needsUpdate = true;
    x.hias.forEach(o => { o.m.visible = !o.botol && (t.no > o.no || (t.no === o.no && t.k >= o.k)); });
    x.dalam.geometry.setDrawRange(0, Math.max(0, t.no - 1) * x.RUAS * 6);
    const dari = b.h.putaran[t.no - 1].dari;
    const lubang = t.op === 'ch' ? [titik(b, t.no, t.k - 1, t.n)] : t.asal.length ? t.asal.map(k => t.diri ? titik(b, t.no, k, t.n) : titik(b, t.no - (t.op === 'turun' ? 2 : 1), k, dari)) : [{ ...titik(b, 1, t.k, t.n, 0), pos: V3(0, titik(b, 1, 0, 6, 0).pos.y, 0) }];
    cincin.forEach((c, k) => {
      const q = lubang[k]; c.visible = !!q && t.op !== 'ch'; if (!q) return;
      c.position.copy(q.pos).addScaledVector(q.N, lt * .45); c.scale.setScalar(lt * .5); c.quaternion.setFromUnitVectors(V3(0, 0, 1), q.N);
    });
    // Satu dorongan per lubang: dec masuk dua kali.
    const u = Math.min(.999, f / .6) * lubang.length, q = lubang[f < .6 ? Math.floor(u) : lubang.length - 1], masuk = f < .6 ? Math.sin(Math.PI * (u % 1)) : 0;
    const arah = q.N.clone().addScaledVector(q.U, -.55).normalize();
    hakpen.scale.setScalar(lt * .42); hakpen.quaternion.setFromUnitVectors(V3(0, 1, 0), arah);
    hakpen.position.copy(q.pos).addScaledVector(q.N, lt * (1.9 - 2.1 * masuk));
    const lalu = i ? titik(b, T[i - 1].no, T[i - 1].k, T[i - 1].n) : null, awal = lalu ? lalu.pos : q.pos, ujung = hakpen.position;
    const tengah = awal.clone().lerp(ujung, .5).addScaledVector(q.N, lt * 1.6);
    benang.geometry.dispose(); benang.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([awal.clone(), tengah, ujung.clone()]), 12, lt * .17, 6);
    bahanBenang.color.set(t.hex);
    if (ikut) {
      // Pegang seperti saat merajut: tusukan aktif menghadap kita, pinggir yang dikerjakan di atas.
      const balik = b.p.dari === 'atas', beta = Math.atan2(balik ? -q.N.y : q.N.y, Math.hypot(q.N.x, q.N.z)), sumbu = (x, y, z, a) => new THREE.Quaternion().setFromAxisAngle(V3(x, y, z), a);
      putarTujuan = sumbu(1, 0, 0, beta * .85).multiply(sumbu(0, 0, 1, balik ? Math.PI : 0)).multiply(sumbu(0, 1, 0, q.sudut - Math.PI / 2));
      skalaTujuan = Math.max(1, Math.min(3, (pas.r || 1) / (1.5 * Math.max(...b.h.r.slice(0, t.no + 1), b.h.y[t.no] / 2))));
      geserTujuan.copy(q.pos).applyQuaternion(putarTujuan).multiplyScalar(-.8 * skalaTujuan).setZ(0);
    }
  }

  // Nengok kiri-kanan sekali, supaya tulisan yang melingkar kelihatan utuh. Berhenti begitu disentuh.
  let tengokan = 0;
  function tengok() {
    const t0 = performance.now(), no = ++tengokan;
    const putar = () => { if (no !== tengokan || langkah !== null) return; const u = Math.min(1, (performance.now() - t0) / 4200); akar.rotation.set(0, Math.sin(u * 2 * Math.PI) * .75, 0); mesin.render(layar, kamera); if (u < 1) requestAnimationFrame(putar); };
    putar();
  }
  let geserX = 0; // geser gambar ke kanan supaya tidak tertutup kotak cara menusuk
  function atasLayar() { const { clientWidth: w, clientHeight: t } = wadah; if (geserX) kamera.setViewOffset(w, t, -w * geserX, 0, w, t); else kamera.clearViewOffset(); }
  function minta() { tertunda ||= requestAnimationFrame(gambar); }
  function gambar() {
    tertunda = 0;
    if (langkah !== null && ikut && putarTujuan && (akar.quaternion.angleTo(putarTujuan) > .004 || akar.position.distanceTo(geserTujuan) > .01)) { akar.quaternion.slerp(putarTujuan, .14); akar.position.lerp(geserTujuan, .14); akar.scale.setScalar(akar.scale.x + (skalaTujuan - akar.scale.x) * .14); minta(); }
    mesin.render(layar, kamera);
  }

  new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: t } = wadah; if (!w || !t) return;
    mesin.setSize(w, t); const a = kamera.aspect; kamera.aspect = w / t; atasLayar(); kamera.updateProjectionMatrix(); if (data && Math.abs(a - kamera.aspect) > .15) pas(true); minta();
  }).observe(wadah);

  let turun = null; const sorotan = new THREE.Raycaster();
  mesin.domElement.addEventListener('pointerdown', e => { tengokan++; turun = [e.clientX, e.clientY]; });
  mesin.domElement.addEventListener('pointerup', e => {
    if (!turun || Math.hypot(e.clientX - turun[0], e.clientY - turun[1]) > 6 || langkah !== null) return;
    const k = mesin.domElement.getBoundingClientRect();
    sorotan.setFromCamera(new THREE.Vector2((e.clientX - k.left) / k.width * 2 - 1, 1 - (e.clientY - k.top) / k.height * 2), kamera);
    const kena = sorotan.intersectObjects(isi.map(x => x.V).filter(Boolean))[0];
    saatPilih(kena ? kena.object.userData.b.p.id : null, kena ? kena.object.userData.b.tusukan[kena.instanceId].no : null);
  });

  return {
    set(d) { // { proyek, bagian:[{p,h,tusukan}], fokus, semua, sorot, kidal }
      data = d; d.bagian.forEach(b => { b.arah = arahKerja(b.p, d.kidal); }); susun();
    },
    sorot(no) { data.sorot = no; warnai(); minta(); },
    main(t) { const ganti = (t === null) !== (langkah === null); langkah = t; if (ganti) susun(); else { terapkanLangkah(); minta(); } },
    ikuti(v) { ikut = v; terapkanLangkah(); minta(); },
    pas() { pas(true); minta(); }, tengok,
    geser(x) { if (x === geserX) return; geserX = x; atasLayar(); minta(); },
    warnai() { if (data) { warnai(); minta(); } },
    bisaMain: () => !!isi[0]?.V,
  };
}
