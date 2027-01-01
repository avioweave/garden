// AvioWeave Garden: bed planner demo. Real crop data (../src/crops.json), real spacing/layout/growth-stage math
// (../src/layout.js, stage.js) which itself reuses @avioweave/plants' date/zone/seed engine.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { getCrop, CROPS as crops, DEFAULT_ZONE } from '../src/crops.js';
import { cropStage } from '../src/stage.js';
import { layoutBed } from '../src/layout.js';
import { inPlantingWindow } from '../src/zone.js';
import { createCropBillboard } from '../src/render.js';

const state = {
  zone: DEFAULT_ZONE,
  date: new Date(),
  bed: { width: 3, depth: 10 },
  rows: [{ cropId: 'tomato' }, { cropId: 'carrot' }],
};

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

function toISO(d) {
  const pad = n => String(n).padStart(2, '0');
  return `${String(d.getFullYear()).padStart(4, '0')}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
zoneSel.value = state.zone;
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
  controls.maxPolarAngle = Math.PI / 2;
  controls.addEventListener('change', requestRender);
}

scene.add(new THREE.HemisphereLight(0xffffff, 0x3a2f1e, 1.1));
const sun = new THREE.DirectionalLight(0xfff4de, 1.0);
sun.position.set(6, 10, 4);
scene.add(sun);

const groundMat = new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 1 });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), groundMat);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

const bedGroup = new THREE.Group();
const bedFrame = new THREE.Group();
scene.add(bedGroup, bedFrame);

// OrbitControls has no damping. Draw on camera, texture or layout changes only.
let pending = false;
function requestRender() {
  if (!renderer || pending) return;
  pending = true;
  requestAnimationFrame(() => {
    pending = false;
    for (const mesh of bedGroup.children) mesh.quaternion.copy(camera.quaternion);
    renderer.render(scene, camera);
  });
}

function clearMeshes(group) {
  // Cloned plants share geometry and material. Keep their cached textures for reuse.
  for (const key of ['geometry', 'material']) {
    for (const resource of new Set(group.children.map(mesh => mesh[key]))) resource.dispose();
  }
  group.clear();
}

function rebuildScene() {
  clearMeshes(bedGroup);
  clearMeshes(bedFrame);

  const rows = state.rows.map((r) => ({ crop: getCrop(r.cropId), zone: state.zone }));
  const layout = layoutBed(state.bed, rows);

  // Keep the outline at the requested size, even when rows overflow.
  const borderMat = new THREE.MeshStandardMaterial({ color: 0x3a2b1a, roughness: 0.9 });
  const t = 0.08;
  const { width, depth } = state.bed;
  const warning = document.getElementById('fitWarning');
  warning.hidden = layout.depth <= depth;
  warning.textContent = warning.hidden ? '' :
    `Rows need ${(Math.ceil(layout.depth * 100) / 100).toFixed(2)} m of depth. Increase bed depth or remove rows.`;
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
  rowsList.replaceChildren();
  for (const row of layout.rows) {
    const st = cropStage(row.crop, row.zone, state.date);
    stageCounts[st.stage]++;
    renderRow(row.crop, row.row, st);
    if (!renderer) continue;
    const plant = createCropBillboard(row.crop, st, { baseAssetPath: '../', onLoad: requestRender });
    for (const p of row.plants) {
      const mesh = plant.clone();
      mesh.position.set(p.x, 0, depth - p.z);
      bedGroup.add(mesh);
    }
  }
  const count = layout.rows.reduce((n, r) => n + r.plants.length, 0);
  statsEl.textContent = `${layout.rows.length} row${layout.rows.length === 1 ? '' : 's'}, ${count} plant${count === 1 ? '' : 's'}\n` +
    `packet ${stageCounts.packet} · growing ${stageCounts.plant} · harvest ${stageCounts.harvest}\n` +
    `bed ${width.toFixed(1)} × ${depth.toFixed(1)} m · zone ${state.zone} · ${toISO(state.date)}`;
  bedExtent = Math.max(depth, layout.depth);
  frameBed(bedExtent);
  requestRender();
}

const monthDay = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
function plantingDates(crop) {
  return Object.entries(crop.planting[state.zone])
    .filter(([, range]) => range)
    .map(([season, range]) => {
      const dates = range.map(md => monthDay.format(new Date('2001-' + md + 'T12:00:00')));
      return `${season === 'spring' ? 'Spring' : 'Fall'} ${dates.join('–')}`;
    }).join(' · ');
}

function renderRow(crop, i, st) {
  const inWindow = inPlantingWindow(crop, state.zone, state.date);
  const div = document.createElement('div');
  div.className = 'row-item';
  div.innerHTML = `
    <img src="../${crop.images['512'][st.stage]}" alt="">
    <span class="name">${crop.name}</span>
    <span class="stage ${st.stage}">${st.stage}${st.outOfSeason ? ' · out of season' : (inWindow ? ' · in window' : '')}</span>
    <button type="button" aria-label="Remove ${crop.name} row">✕</button>
    <div class="windows">Plant · ${plantingDates(crop)}</div>
    <div class="harvest-dates">Harvest · ${crop.harvest}</div>`;
  div.querySelector('button').addEventListener('click', () => { state.rows.splice(i, 1); rebuildScene(); });
  rowsList.appendChild(div);
}

function renderPickerGrid(filter = '') {
  pickerGrid.innerHTML = '';
  const term = filter.trim().toLowerCase();
  for (const c of crops) {
    if (term && !(c.name + ' ' + c.latin).toLowerCase().includes(term)) continue;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'picker-opt';
    btn.innerHTML = `<img src="../${c.images['512'].packet}" alt=""><span>${c.name}</span>`;
    btn.addEventListener('click', () => {
      state.rows.push({ cropId: c.id });
      picker.hidden = true;
      rebuildScene();
      rowsList.lastElementChild.scrollIntoView({ block: 'nearest' });
    });
    pickerGrid.appendChild(btn);
  }
}

addRowBtn.addEventListener('click', () => { pickerSearch.value = ''; renderPickerGrid(); picker.hidden = false; pickerSearch.focus(); });
pickerSearch.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    picker.hidden = true;
    addRowBtn.focus();
  }
});
pickerSearch.addEventListener('input', () => renderPickerGrid(pickerSearch.value));
document.addEventListener('click', (e) => { if (!picker.hidden && !picker.contains(e.target) && e.target !== addRowBtn) picker.hidden = true; });

zoneSel.addEventListener('change', () => { state.zone = zoneSel.value; rebuildScene(); });
dateInput.addEventListener('change', () => {
  if (!dateInput.value || !dateInput.validity.valid) {
    dateInput.value = toISO(state.date);
    return;
  }
  state.date = new Date(dateInput.value + 'T00:00:00');
  rebuildScene();
});
todayBtn.addEventListener('click', () => {
  state.date = new Date();
  dateInput.value = toISO(state.date);
  rebuildScene();
});
for (const [input, key] of [[bedWidthInput, 'width'], [bedDepthInput, 'depth']]) {
  input.addEventListener('change', () => {
    if (!input.value || !input.validity.valid) {
      input.value = state.bed[key];
      return;
    }
    state.bed[key] = input.valueAsNumber;
    rebuildScene();
  });
}

// deep link from the catalog: ../planner/index.html#crop=tomato
const hashCrop = new URLSearchParams(location.hash.slice(1)).get('crop');
if (hashCrop && getCrop(hashCrop)) state.rows = [{ cropId: hashCrop }];

// Reframe on size changes without resetting the user's orbit on date/zone changes.
let framedSize, bedExtent;
function frameBed(extent) {
  if (!controls) return;
  const { width, depth } = state.bed;
  const size = [width, depth, extent, canvas.clientWidth, canvas.clientHeight].join(',');
  if (size === framedSize) return;
  framedSize = size;
  camera.aspect = canvas.clientWidth / canvas.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  controls.target.set(width / 2, 0.25, depth - extent / 2);
  const distance = Math.max(extent, (width + extent * 0.3) / camera.aspect, 3) * 1.35;
  camera.position.set(0.24, 0.75, 0.62).multiplyScalar(distance).add(controls.target);
  controls.update();
}

new ResizeObserver(() => {
  frameBed(bedExtent);
  requestRender();
}).observe(canvas);
window.demo = { state, rebuildScene, getCrop };
rebuildScene();
