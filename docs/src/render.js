// three.js billboard rendering for one placed crop: a textured plane using the real packet/plant/harvest cutout
// image for its current growth stage (stage.js), sized by its real spacing. Kept separate from pure modules so
// non-browser callers (node tests, schema validation) never need to import 'three'.
import * as THREE from 'three';
import { spacingFor } from './spacing.js';

const textureCache = new Map();
function loadTexture(url, onLoad) {
  let t = textureCache.get(url);
  if (!t) {
    t = new THREE.TextureLoader().load(url, onLoad);
    t.colorSpace = THREE.SRGBColorSpace;
    textureCache.set(url, t);
  }
  return t;
}

/**
 * A billboard (DoubleSide plane, alphaTest cutout) for one crop at one placement, textured with the real
 * packet/plant/harvest image matching `stage.stage` (crops.json's images[res]).
 */
export function createCropBillboard(crop, stage, { res = '512', baseAssetPath = '', onLoad } = {}) {
  const img = crop.images[res];
  const url = baseAssetPath + img[stage.stage];
  const sp = spacingFor(crop);
  const h = Math.max(0.3, sp.inRow.mid * 1.6);
  const w = h * (img.width / img.height);
  const geo = new THREE.PlaneGeometry(w, h);
  geo.translate(0, h / 2, 0);
  const mat = new THREE.MeshBasicMaterial({
    map: loadTexture(url, onLoad), transparent: true, alphaTest: 0.1, side: THREE.DoubleSide, depthWrite: true,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData = { cropId: crop.id, stage: stage.stage, grow: stage.grow };
  return mesh;
}

/** A full laid-out bed (layout.js output) as a THREE.Group of billboards, each at its real growth stage. */
export function createBedGroup(layout, cropStageFn, zone, when, opts = {}) {
  const group = new THREE.Group();
  for (const row of layout.rows) {
    for (const p of row.plants) {
      const st = cropStageFn(row.crop, row.zone ?? zone, when);
      const mesh = createCropBillboard(row.crop, st, opts);
      mesh.position.set(p.x, 0, p.z);
      mesh.rotation.y = p.u * Math.PI; // random facing so a row doesn't look like a wall of identical cards
      group.add(mesh);
    }
  }
  return group;
}
