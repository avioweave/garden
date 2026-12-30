// AvioWeave Garden: bed planner demo. Real crop data (../src/crops.json), real spacing/layout/growth-stage math
// (../src/layout.js, stage.js) which itself reuses @avioweave/plants' date/zone/seed engine.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { getCrop, CROP_TABLE } from '../src/crops.js';
import { cropStage } from '../src/stage.js';
import { layoutBed } from '../src/layout.js';
import { inPlantingWindow } from '../src/zone.js';

const crops = CROP_TABLE.crops;
const state = {
  zone: '7a',
  date: new Date(),
  bed: { width: 3, depth: 10 },
  rows: [{ cropId: 'tomato' }, { cropId: 'carrot' }, { cropId: 'basil_stand_in' }].filter((r) => getCrop(r.cropId)),
};
if (!state.rows.length) state.rows = [{ cropId: crops[0].id }];

const canvas = document.getElementById('scene');
const zoneSel = document.getElementById('zone');
const dateInput = document.getElementById('date');
const todayBtn = document.getElementById('today');
const bedWidthInput = document.getElementById('bedWidth');
const bedDepthInput = document.getElementById('bedDepth');
const rowsList = document.getElementById('rowsList');
const addRowBtn = document.getElementById('addRow');
const picker = document.getElementById('picker');
const pickerGrid = document.getElementById('pickerGrid');
const pickerSearch = document.getElementById('pickerSearch');
const statsEl = document.getElementById('stats');

function toISO(d) { return d.toISOString().slice(0, 10); }
dateInput.value = toISO(state.date);

// --- three.js scene ---------------------------------------------------
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false }); }
catch { document.getElementById('nogl').hidden = false; }

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fc98a);
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 200);
camera.position.set(4, 5, 10);
let controls;
if (renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(2, 0.5, 3);
  controls.update();
}

scene.add(new THREE.HemisphereLight(0xffffff, 0x3a2f1e, 1.1));
const sun = new THREE.DirectionalLight(0xfff4de, 1.0);
sun.position.set(6, 10, 4);
scene.add(sun);

const groundMat = new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 1 });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), groundMat);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

const textureCache = new Map();
function loadTexture(url) {
  let t = textureCache.get(url);
  if (!t) { t = new THREE.TextureLoader().load(url); t.colorSpace = THREE.SRGBColorSpace; textureCache.set(url, t); }
  return t;
}

let bedGroup = new THREE.Group();
scene.add(bedGroup);
let bedFrame = new THREE.Group();
scene.add(bedFrame);

function billboardFor(crop, stage) {
  const img = crop.images['512'];
  const url = '../' + img[stage.stage];
  const inRowM = crop._spacing.inRow.mid;
  const h = Math.max(0.3, inRowM * 1.6);
  const w = h * (img.width / img.height);
  const geo = new THREE.PlaneGeometry(w, h);
  geo.translate(0, h / 2, 0);
  const mat = new THREE.MeshBasicMaterial({ map: loadTexture(url), transparent: true, alphaTest: 0.08, side: THREE.DoubleSide });
  return new THREE.Mesh(geo, mat);
}

function rebuildScene() {
  bedGroup.clear();
  bedFrame.clear();

  const rows = state.rows.map((r) => ({ crop: getCrop(r.cropId), zone: state.zone }));
  const layout = layoutBed(state.bed, rows);

  // bed outline (a simple raised border so "a real bed" reads visually)
  const borderMat = new THREE.MeshStandardMaterial({ color: 0x3a2b1a, roughness: 0.9 });
  const t = 0.08;
  const depth = Math.max(layout.depth, state.bed.depth);
  const mk = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, d), borderMat); m.position.set(x, 0.09, z); return m; };
  bedFrame.add(mk(state.bed.width + t * 2, t, state.bed.width / 2, -t / 2));
  bedFrame.add(mk(state.bed.width + t * 2, t, state.bed.width / 2, depth + t / 2));
  bedFrame.add(mk(t, depth + t * 2, -t / 2, depth / 2));
  bedFrame.add(mk(t, depth + t * 2, state.bed.width + t / 2, depth / 2));
  const bedFloor = new THREE.Mesh(new THREE.PlaneGeometry(state.bed.width, depth), new THREE.MeshStandardMaterial({ color: 0x3d2c1c, roughness: 1 }));
  bedFloor.rotation.x = -Math.PI / 2;
  bedFloor.position.set(state.bed.width / 2, 0.005, depth / 2);
  bedFrame.add(bedFloor);

  const stageCounts = { packet: 0, plant: 0, harvest: 0 };
  controls && (controls.target.set(state.bed.width / 2, 0.4, depth / 2));

  import('../src/spacing.js').then(({ spacingFor }) => {
    for (const row of layout.rows) {
      row.crop._spacing = spacingFor(row.crop);
      const st = cropStage(row.crop, row.zone, state.date);
      stageCounts[st.stage]++;
      for (const p of row.plants) {
        const mesh = billboardFor(row.crop, st);
        mesh.position.set(p.x, 0, p.z);
        mesh.rotation.y = p.u * Math.PI;
        bedGroup.add(mesh);
      }
    }
    renderRowsPanel(layout);
    statsEl.textContent = `${layout.rows.length} rows, ${layout.rows.reduce((n, r) => n + r.plants.length, 0)} plants\n` +
      `packet ${stageCounts.packet} \u00b7 growing ${stageCounts.plant} \u00b7 harvest ${stageCounts.harvest}\n` +
      `bed ${state.bed.width.toFixed(1)} x ${depth.toFixed(1)} m \u00b7 zone ${state.zone} \u00b7 ${toISO(state.date)}`;
  });
}

function renderRowsPanel() {
  rowsList.innerHTML = '';
  for (let i = 0; i < state.rows.length; i++) {
    const crop = getCrop(state.rows[i].cropId);
    if (!crop) continue;
    const st = cropStage(crop, state.zone, state.date);
    const inWindow = inPlantingWindow(crop, state.zone, (function () {
      const d = state.date; const start = Date.UTC(d.getFullYear(), 0, 1);
      return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - start) / 86400000) + 1;
    })());
    const div = document.createElement('div');
    div.className = 'row-item';
    div.innerHTML = `<img src="../${crop.images['512'].packet}" alt=""> <span class="name">${crop.name}</span>` +
      `<span class="stage ${st.stage}">${st.stage}${st.outOfSeason ? ' \u00b7 out of season' : (inWindow ? ' \u00b7 in window' : '')}</span>` +
      `<button type="button" data-i="${i}" aria-label="Remove row">\u2715</button>`;
    div.querySelector('button').addEventListener('click', () => { state.rows.splice(i, 1); rebuildScene(); });
    rowsList.appendChild(div);
  }
}

function renderPickerGrid(filter = '') {
  pickerGrid.innerHTML = '';
  const term = filter.toLowerCase();
  for (const c of crops) {
    if (term && !(c.name + c.latin).toLowerCase().includes(term)) continue;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'picker-opt';
    btn.innerHTML = `<img src="../${c.images['512'].packet}" alt=""><span>${c.name}</span>`;
    btn.addEventListener('click', () => { state.rows.push({ cropId: c.id }); picker.hidden = true; rebuildScene(); });
    pickerGrid.appendChild(btn);
  }
}

addRowBtn.addEventListener('click', () => { renderPickerGrid(pickerSearch.value); picker.hidden = false; pickerSearch.focus(); });
pickerSearch.addEventListener('input', () => renderPickerGrid(pickerSearch.value));
document.addEventListener('click', (e) => { if (!picker.hidden && !picker.contains(e.target) && e.target !== addRowBtn) picker.hidden = true; });

zoneSel.addEventListener('change', () => { state.zone = zoneSel.value; rebuildScene(); });
dateInput.addEventListener('change', () => { state.date = new Date(dateInput.value + 'T00:00:00'); rebuildScene(); });
todayBtn.addEventListener('click', () => { state.date = new Date(); dateInput.value = toISO(state.date); rebuildScene(); });
bedWidthInput.addEventListener('change', () => { state.bed.width = +bedWidthInput.value; rebuildScene(); });
bedDepthInput.addEventListener('change', () => { state.bed.depth = +bedDepthInput.value; rebuildScene(); });

// deep link from the catalog: ../planner/index.html#crop=tomato
const hashCrop = new URLSearchParams(location.hash.slice(1)).get('crop');
if (hashCrop && getCrop(hashCrop)) state.rows = [{ cropId: hashCrop }];

function resize() {
  const w = innerWidth, h = innerHeight;
  camera.aspect = w / h; camera.updateProjectionMatrix();
  renderer && renderer.setSize(w, h);
}
addEventListener('resize', resize);
resize();

function animate() {
  requestAnimationFrame(animate);
  controls && controls.update();
  renderer && renderer.render(scene, camera);
}

window.demo = { state, rebuildScene, getCrop };
rebuildScene();
animate();
