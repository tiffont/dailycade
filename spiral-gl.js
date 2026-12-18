/* Spiral 3D test: a WebGL (Three.js) renderer for the same game.
   spiral-3d.html is spiral.html with its flat canvas world swapped for this one (tools/make_spiral3d.py does the swap),
   so physics, scoring, the daily seed and every screen stay identical. The game still calls R3.drawField / rigging /
   drawTrail / drawObjects each frame; here those calls only describe the scene, and one WebGL frame is drawn right after.
   The 2D canvas stays on top, transparent, for the swipe, sparks and text effects.

   World units match the game (metres; x across, y up, z downfield). Three.js looks down -z, so game z becomes -z here. */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const R3 = window.R3, F = window.Field;
const { TUBE, CABLE_Y, SIDE, RINGS, YD } = F;
const S = SIDE / 2, FAR = 64, Z0 = -6;
const V = (x, y, z) => new THREE.Vector3(x, y, -z);              // game point -> three point
const MINT = 0x9deba8, ORANGE = 0xff9f5a, GOLD = 0xf6d77a;
const coarse = matchMedia('(pointer:coarse)').matches;
const QS = window.GLQ || new URLSearchParams(location.search).get('q');
const LOW = QS === 'low' || (QS !== 'high' && coarse && (navigator.hardwareConcurrency || 8) <= 4);  // older phones: no shadows, lighter bloom (?q=low / ?q=high to force)
const NOBLOOM = QS === 'flat';

/* ---------- renderer, scene, camera ---------- */
const board = document.getElementById('board'), cv2 = document.getElementById('cv');
const gl = document.createElement('canvas'); gl.id = 'gl';
gl.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none';
board.insertBefore(gl, cv2);
const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: !coarse, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .9;
renderer.shadowMap.enabled = !LOW; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
scene.fog = new THREE.Fog(0x000000, 34, 78);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture; // soft studio reflections for the metal and glass
scene.environmentIntensity = .18;
const camera = new THREE.PerspectiveCamera(50, 1, .05, 220);
camera.rotation.order = 'YXZ';

scene.add(new THREE.HemisphereLight(0x9fb8a8, 0x050806, .22));
const key = new THREE.DirectionalLight(0xffffff, 1.5);
{ const L = [-.35, .9, -.45]; key.userData.dir = new THREE.Vector3(L[0], L[1], -L[2]).normalize(); }
key.castShadow = !LOW; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0004; key.shadow.normalBias = .02;
Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: .5, far: 60 });
scene.add(key, key.target);
const ballLight = new THREE.PointLight(GOLD, 0, 3, 2); scene.add(ballLight); // perfect spiral / fire ball glow on its surroundings

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), LOW ? .35 : .5, .35, .92);
composer.addPass(bloom); composer.addPass(new OutputPass());

let W = 1, H = 1;
function resize() {
  const r = board.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height);
  const dpr = Math.min(coarse ? 1.5 : 2, devicePixelRatio || 1);
  renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); composer.setPixelRatio(dpr); composer.setSize(W, H);
}
addEventListener('resize', resize); resize();

// same camera as the 2D renderer: position, yaw, pitch, focal length and an off-centre horizon (cy at 42% of the height)
function syncCamera() {
  const c = R3.cam; camera.position.set(c.x, c.y, -c.z); camera.rotation.set(-c.pitch, -c.yaw, 0);
  const n = camera.near, f = camera.far;
  camera.projectionMatrix.makePerspective(-c.cx / c.F * n, (W - c.cx) / c.F * n, c.cy / c.F * n, -(H - c.cy) / c.F * n, n, f);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}

/* ---------- textures drawn once ---------- */
const canvasTex = (w, h, draw, opt = {}) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = opt.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; };
function noise(ctx, w, h, a, n = 9000) { for (let i = 0; i < n; i++) { ctx.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},${Math.random() * a})`; ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } }

// the turf: mowed bands every five yards, yard lines, hash marks and sidelines, painted on one long texture
const TURF_L = FAR - Z0, PX = 32; // pixels per metre along the field
const turfTex = canvasTex(Math.round(SIDE * PX / 2), Math.round(TURF_L * PX / 2), (g, w, h) => {
  const m = h / TURF_L, X = x => (x + S) / SIDE * w, Z = z => h - (z - Z0) * m;
  for (let k = -2; k * 5 * YD < FAR; k++) { g.fillStyle = k % 2 ? '#0c140e' : '#0f1a11'; g.fillRect(0, Z((k + 1) * 5 * YD), w, 5 * YD * m + 1); }
  noise(g, w, h, .035, 40000);
  for (let n = 5; n * YD < FAR - 1; n += 5) { g.fillStyle = n % 10 ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.22)'; g.fillRect(0, Z(n * YD) - 1, w, n % 10 ? 2 : 3); }
  g.fillStyle = 'rgba(255,255,255,.16)';
  for (let n = 1; n * YD < FAR - 1; n++) if (n % 5) for (const x of [-1.85, 1.85, -S + .3, S - .3]) g.fillRect(X(x - .18), Z(n * YD) - 1, .36 / SIDE * w, 2);
  g.fillStyle = 'rgba(170,176,173,.7)'; g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h);
});
turfTex.wrapS = turfTex.wrapT = THREE.ClampToEdgeWrapping;
const grainTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); noise(g, w, h, .5, 20000); }, { linear: true });
grainTex.wrapS = grainTex.wrapT = THREE.RepeatWrapping; grainTex.repeat.set(40, 110);
const turf = new THREE.Mesh(new THREE.PlaneGeometry(SIDE, TURF_L),
  new THREE.MeshStandardMaterial({ map: turfTex, roughness: .92, metalness: 0, bumpMap: grainTex, bumpScale: .6 }));
turf.rotation.x = -Math.PI / 2; turf.position.set(0, 0, -(Z0 + TURF_L / 2)); turf.receiveShadow = true; scene.add(turf);
// the dark floor beyond the sidelines, with a faint grid
const gridTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#050606'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h); });
gridTex.wrapS = gridTex.wrapT = THREE.RepeatWrapping; gridTex.repeat.set(8, TURF_L / 2);
for (const sx of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(8, TURF_L), new THREE.MeshStandardMaterial({ map: gridTex, roughness: 1 }));
  m.rotation.x = -Math.PI / 2; m.position.set(sx * (S + 4), -.002, -(Z0 + TURF_L / 2)); m.receiveShadow = true; scene.add(m); }
// glowing strips: the throwing line (mint) and the back wall's top edge
const glowMat = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false });
const throwLine = new THREE.Mesh(new THREE.PlaneGeometry(SIDE, .06), glowMat(MINT, 1.6));
throwLine.rotation.x = -Math.PI / 2; throwLine.position.set(0, .004, 0); scene.add(throwLine);
// the back wall: a dark grid panel with a mint top edge
const wallTex = canvasTex(512, 128, (g, w, h) => { g.fillStyle = '#0b0c0c'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 1;
  for (let x = 0; x <= w; x += w / 25) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += h / 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } });
const wall = new THREE.Mesh(new THREE.PlaneGeometry(SIDE + 16, 9), new THREE.MeshStandardMaterial({ map: wallTex, roughness: 1 }));
wall.position.set(0, 4.5, -FAR); scene.add(wall);
const wallTop = new THREE.Mesh(new THREE.BoxGeometry(SIDE + 16, .05, .05), glowMat(MINT, 1.2)); wallTop.position.set(0, 9, -FAR + .03); scene.add(wallTop);

// a dashed line across the field at the target's distance, and the distance painted on the turf
const dashTex = canvasTex(256, 8, (g, w, h) => { g.fillStyle = '#fff'; for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 8, h); });
dashTex.wrapS = THREE.RepeatWrapping; dashTex.repeat.set(SIDE / 12.8, 1);
const dash = new THREE.Mesh(new THREE.PlaneGeometry(SIDE, .05), new THREE.MeshBasicMaterial({ map: dashTex, color: MINT, transparent: true, opacity: .4, depthWrite: false, toneMapped: false }));
dash.rotation.x = -Math.PI / 2; scene.add(dash);
const yardCan = document.createElement('canvas'); yardCan.width = 440; yardCan.height = 190;
const yardTex = new THREE.CanvasTexture(yardCan); yardTex.colorSpace = THREE.SRGBColorSpace;
const yard = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.2), new THREE.MeshBasicMaterial({ map: yardTex, transparent: true, depthWrite: false, opacity: .22 }));
yard.rotation.x = -Math.PI / 2; scene.add(yard); let yardN = null;
function paintYard(n) { const g = yardCan.getContext('2d'), Wd = 440, Ht = 190; g.clearRect(0, 0, Wd, Ht); g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
  g.font = '900 172px Archivo, "Archivo Black", Arial Black, sans-serif'; const nw = g.measureText(n).width;
  g.font = '900 64px Archivo, "Archivo Black", Arial Black, sans-serif'; const uw = g.measureText(' YD').width, sx = Wd / 2 - (nw + uw) / 2;
  g.font = '900 172px Archivo, "Archivo Black", Arial Black, sans-serif'; g.fillText(n, sx, Ht - 14);
  g.font = '900 64px Archivo, "Archivo Black", Arial Black, sans-serif'; g.fillText(' YD', sx + nw, Ht - 14); yardTex.needsUpdate = true; }

/* ---------- the target ---------- */
const rimMat = new THREE.MeshStandardMaterial({ color: MINT, metalness: .55, roughness: .28, emissive: MINT, emissiveIntensity: 0 });
const metalMat = new THREE.MeshStandardMaterial({ color: 0x8a908d, metalness: .9, roughness: .35 });
const clampMat = new THREE.MeshStandardMaterial({ color: 0x1e201f, metalness: .6, roughness: .5, emissive: MINT, emissiveIntensity: .12 });
function makeTarget() {
  const g = new THREE.Group(), can = document.createElement('canvas'); can.width = can.height = 512;
  const tex = new THREE.CanvasTexture(can); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const face = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: .7, side: THREE.DoubleSide, alphaTest: .02 }));
  face.receiveShadow = true;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 1, 18, 72), rimMat.clone()); rim.castShadow = true;
  const flashMat = new THREE.MeshBasicMaterial({ color: MINT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const flash = new THREE.Mesh(new THREE.RingGeometry(.5, 1, 64), flashMat); flash.position.z = .004;
  const hang = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, 1, 6), metalMat); hang.castShadow = true;
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, SIDE + 12, 8), metalMat); cable.rotation.z = Math.PI / 2;
  const clamp = new THREE.Mesh(new THREE.BoxGeometry(.36, .18, .12), clampMat);
  g.add(face, rim, flash); scene.add(g, hang, cable, clamp);
  return { g, face, rim, flash, hang, cable, clamp, can, tex, key: '' };
}
function paintFace(t, R, marks, broken) {
  const g = t.can.getContext('2d'), s = 256, rr = s; g.clearRect(0, 0, 512, 512);
  const ring = (r0, r1, col) => { g.beginPath(); g.arc(s, s, r1, 0, 6.283); if (r0 > 0) g.arc(s, s, r0, 0, 6.283, true); g.fillStyle = col; g.fill(); };
  ring(rr * RINGS[1], rr, '#12281a');
  g.save(); g.beginPath(); g.arc(s, s, rr, 0, 6.283); g.arc(s, s, rr * RINGS[1], 0, 6.283, true); g.clip(); g.strokeStyle = 'rgba(157,235,168,.22)'; g.lineWidth = 2;
  for (let k = -6; k <= 6; k++) { const o = s + k * rr / 6; g.beginPath(); g.moveTo(o, 0); g.lineTo(o, 512); g.moveTo(0, o); g.lineTo(512, o); g.stroke(); } g.restore();
  ring(rr * RINGS[0], rr * RINGS[1], '#e4e9e5');
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3; g.beginPath(); g.arc(s, s, rr * RINGS[1], 0, 6.283); g.stroke();
  if (!broken) { ring(0, rr * RINGS[0], '#ff9f5a'); g.strokeStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(s, s, rr * RINGS[0], 0, 6.283); g.stroke(); }
  else { g.strokeStyle = 'rgba(255,159,90,.85)'; g.lineWidth = 10; g.beginPath(); g.arc(s, s, rr * RINGS[0] - 5, 0, 6.283); g.stroke(); }
  for (const [mx, my] of marks || []) { const px = s + mx / R * rr, py = s - my / R * rr, mr = .07 / R * rr;
    g.fillStyle = 'rgba(10,10,10,.9)'; g.beginPath(); g.arc(px, py, mr, 0, 6.283); g.fill(); g.strokeStyle = '#9deba8'; g.lineWidth = 3; g.stroke(); }
  t.tex.needsUpdate = true;
}
const targets = [makeTarget(), makeTarget()];
function placeTarget(t, tg, alpha, marks, broken, flash) {
  const show = !!tg && alpha > .01; for (const o of [t.g, t.hang, t.cable, t.clamp]) o.visible = show; if (!show) return;
  const { x, y, z, R } = tg; t.g.position.set(x, y, -z);
  t.face.scale.setScalar(R);
  if (t.rimR !== R) { t.rim.geometry.dispose(); t.rim.geometry = new THREE.TorusGeometry(R, TUBE, 18, 72); t.rimR = R; } // tube keeps its true thickness at any size
  const k = (marks ? marks.length : 0) + '|' + !!broken + '|' + R + '|' + (marks && marks.length ? marks[marks.length - 1].join() : '');
  if (k !== t.key) { t.key = k; paintFace(t, R, marks, broken); }
  for (const m of [t.face.material, t.rim.material]) { m.transparent = alpha < 1; m.opacity = alpha; }
  // the zone that was hit pulses and blooms: outer ring mint, inner ring white, bullseye orange, rim mint
  const fk = flash ? flash.k : 0, ring = flash ? flash.ring : -1;
  t.rim.material.emissiveIntensity = ring === 3 ? 2.2 * fk : 0;
  if (fk > .01 && ring >= 0 && ring < 3) {
    const [r0, r1, col] = ring === 2 ? [RINGS[1], 1, MINT] : ring === 1 ? [RINGS[0], RINGS[1], 0xffffff] : [0, RINGS[0], ORANGE];
    const key = ring + ':' + R; if (t.flashKey !== key) { t.flash.geometry.dispose(); t.flash.geometry = r0 ? new THREE.RingGeometry(r0 * R, r1 * R, 64) : new THREE.CircleGeometry(r1 * R, 64); t.flashKey = key; }
    t.flash.material.color.set(col).multiplyScalar(2.2); t.flash.material.opacity = fk; t.flash.visible = true;
  } else t.flash.visible = false;
  // overhead cable, hanger and clamp
  t.cable.position.set(0, CABLE_Y, -z);
  const top = y + R + TUBE, len = CABLE_Y - top; t.hang.position.set(x, top + len / 2, -z); t.hang.scale.set(1, Math.max(.01, len), 1);
  t.clamp.position.set(x, CABLE_Y - .01, -z);
  for (const o of [t.hang.material, t.cable.material, t.clamp.material]) { o.transparent = alpha < 1; o.opacity = alpha; }
}

/* ---------- the ball ---------- */
const HL = .14, BR = .086;
const prof = []; for (let i = 0; i <= 24; i++) { const y = -HL + 2 * HL * i / 24; prof.push(new THREE.Vector2(BR * Math.pow(Math.max(0, 1 - (y / (HL * 1.005)) ** 2), .72), y)); }
const ballGeo = new THREE.LatheGeometry(prof, 48);
// u runs round the ball, v from tail to nose; helical stripes follow the same twist as the flat version
function ballSkin(paint) { return canvasTex(512, 256, (g, w, h) => { const img = g.createImageData(w, h);
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) { const c = paint(px / w, 1 - py / h, px, py), o = (py * w + px) * 4; img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255; }
  g.putImageData(img, 0, 0); noise(g, w, h, .07, 14000); }); }
const pebble = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let i = 0; i < 3500; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * .5})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, .6 + Math.random() * 1.4, 0, 6.283); g.fill(); } }, { linear: true });
const fr = x => x - Math.floor(x);
const SKINS = {
  classic: ballSkin((u, v) => { const tip = v < .04 || v > .96, st = fr(u + v * 1.15) % .5 < 3 / 28; return tip || st ? [8, 34, 14] : [157, 235, 168]; }),
  nfl: ballSkin((u, v, px, py) => { if (v < .05 || v > .95) return [92, 46, 22]; if (Math.abs(v - .2) < .025 || Math.abs(v - .8) < .025) return [244, 240, 232];
    const mid = v > .3 && v < .7, du = Math.min(fr(u), 1 - fr(u)); if (mid && du < .006) return [244, 240, 232]; if (mid && du < .03 && fr(v * 18) < .3) return [244, 240, 232]; return [140, 74, 38]; }),
  water: ballSkin((u, v) => fr(u * 9 + v * 6 + Math.sin(v * 9) * .3) < .22 ? [170, 222, 255] : [70, 150, 240]),
};
const fireCan = document.createElement('canvas'); fireCan.width = 256; fireCan.height = 128; const fireTex = new THREE.CanvasTexture(fireCan); fireTex.colorSpace = THREE.SRGBColorSpace;
function paintFire(t) { const g = fireCan.getContext('2d'), FC = ['#ff4812', '#ff801c', '#ffba34', '#ffe478'];
  for (let y = 0; y < 128; y += 8) for (let x = 0; x < 256; x += 8) { const n = Math.sin(x * .09 + t * 7) + Math.sin(y * .13 - t * 9) + Math.sin((x + y) * .05 + t * 4); g.fillStyle = FC[Math.max(0, Math.min(3, Math.floor((n + 3) / 6 * 4 + (y > 30 && y < 98 ? .6 : 0))))]; g.fillRect(x, y, 8, 8); }
  fireTex.needsUpdate = true; }
const BALL_MAT = {
  classic: new THREE.MeshStandardMaterial({ map: SKINS.classic, roughness: .62, bumpMap: pebble, bumpScale: 1.2 }),
  nfl: new THREE.MeshStandardMaterial({ map: SKINS.nfl, roughness: .7, bumpMap: pebble, bumpScale: 1.6 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0xc4e8ff, metalness: 0, roughness: .04, transmission: 1, thickness: .12, ior: 1.5, transparent: true, opacity: 1, clearcoat: 1 }),
  water: new THREE.MeshPhysicalMaterial({ map: SKINS.water, roughness: .08, transmission: .55, thickness: .1, ior: 1.33, transparent: true, clearcoat: 1 }),
  fire: new THREE.MeshStandardMaterial({ map: fireTex, emissiveMap: fireTex, emissive: 0xffffff, emissiveIntensity: 1.6, roughness: .5 }),
};
const ball = new THREE.Mesh(ballGeo, BALL_MAT.classic); ball.castShadow = true; scene.add(ball);
const glowTex = canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: GOLD, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); scene.add(glow);
const _m = new THREE.Matrix4();
function placeBall(b, o) {
  if (!b || b.gone || b.z > FAR || Math.abs(b.x) > 60) { ball.visible = glow.visible = blob.visible = false; ballLight.intensity = 0; return; }
  const kind = R3.ballKind(); ball.material = BALL_MAT[kind] || BALL_MAT.classic; if (kind === 'fire') paintFire(performance.now() / 1000);
  const { f, r, u } = R3.ballFrame(b), s = b.spin || 0, cs = Math.cos(s), sn = Math.sin(s);
  // the flat renderer maps a mesh point (px,py,pz) to b + r*(px cs - pz sn) - u*(px sn + pz cs) + f*py; same here, with z flipped for three
  const X = [r[0] * cs - u[0] * sn, r[1] * cs - u[1] * sn, r[2] * cs - u[2] * sn], Y = f, Z = [-r[0] * sn - u[0] * cs, -r[1] * sn - u[1] * cs, -r[2] * sn - u[2] * cs];
  _m.set(X[0], Y[0], Z[0], b.x, X[1], Y[1], Z[1], b.y, X[2], Y[2], Z[2], b.z, 0, 0, 0, 1);
  _m.premultiply(FLIP).multiply(FLIP); ball.matrixAutoUpdate = false; ball.matrix.copy(_m); ball.visible = true;
  blob.visible = true; blob.position.set(b.x, .004, -b.z); blob.scale.setScalar(1 + b.y * .25); blob.material.opacity = Math.max(.1, .6 - b.y * .07);
  const g = o.glow || 0, hot = kind === 'fire';
  glow.visible = g > 0 || hot; glow.position.set(b.x, b.y, -b.z);
  if (glow.visible) { const p = .8 + .2 * Math.sin(performance.now() / 90); glow.material.color.set(hot ? 0xff7a2a : GOLD); glow.scale.setScalar((hot ? .6 : .9) * p); glow.material.opacity = hot ? .7 : .9 * g; }
  ballLight.position.copy(glow.position); ballLight.color.set(hot ? 0xff7a2a : GOLD); ballLight.intensity = glow.visible ? (hot ? 2 : 3 * g) : 0;
}
const FLIP = new THREE.Matrix4().makeScale(1, 1, -1);
// a soft contact shadow under the ball, so its height reads even where the sharp shadow falls off to one side
const blobTex = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const blob = new THREE.Mesh(new THREE.PlaneGeometry(.5, .5), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
blob.rotation.x = -Math.PI / 2; scene.add(blob);

/* ---------- the bullseye's cubes (and a glass ball's shards) ---------- */
const MAXC = 1600, cubeGeo = new THREE.BoxGeometry(2, 2, 2);
const cubeSets = {
  orange: new THREE.InstancedMesh(cubeGeo, new THREE.MeshStandardMaterial({ color: ORANGE, roughness: .35, metalness: .2, emissive: ORANGE, emissiveIntensity: .08 }), MAXC),
  gold: new THREE.InstancedMesh(cubeGeo, new THREE.MeshStandardMaterial({ color: GOLD, roughness: .2, metalness: .9 }), MAXC),
  glass: new THREE.InstancedMesh(cubeGeo, new THREE.MeshPhysicalMaterial({ color: 0xc8ecff, roughness: .05, transmission: 1, thickness: .05, ior: 1.5, transparent: true }), MAXC),
};
for (const m of Object.values(cubeSets)) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
function placeCubes(groups) {
  const n = { orange: 0, gold: 0, glass: 0 };
  for (const C of groups) for (const q of C) { const set = q.glass ? 'glass' : q.gold ? 'gold' : 'orange'; if (n[set] >= MAXC) continue;
    // game rotation order: x, then y, then z (see cubeItems), in game axes; flip z for three
    const [rx, ry, rz] = q.r; _e.set(rx, ry, rz, 'ZYX'); _m.makeRotationFromEuler(_e); _m.premultiply(FLIP).multiply(FLIP);
    _p.set(q.c[0], q.c[1], -q.c[2]); _s.setScalar(q.s); _q.setFromRotationMatrix(_m); _m.compose(_p, _q, _s);
    cubeSets[set].setMatrixAt(n[set]++, _m); }
  for (const k in cubeSets) { cubeSets[k].count = n[k]; cubeSets[k].instanceMatrix.needsUpdate = true; }
}

/* ---------- the flight trail ---------- */
const trailLines = [0, 1, 2].map(() => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(3 * 400), 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(3 * 400), 3));
  const l = new THREE.Line(geo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); l.frustumCulled = false; scene.add(l); return l; });
function placeTrail(tr, now) {
  for (const l of trailLines) l.visible = false;
  if (!tr || tr.pts.length < 2) return; const fade = tr.t1 ? Math.max(0, 1 - (now - tr.t1) / 900) : 1; if (fade <= 0) return;
  const P = tr.pts.slice(-400), n = P.length;
  const fill = (l, at, rgb, a) => { const pos = l.geometry.attributes.position, col = l.geometry.attributes.color;
    for (let i = 0; i < n; i++) { const p = at(P[i]), k = (i / n) * a * fade; pos.setXYZ(i, p[0], p[1], -p[2]); col.setXYZ(i, rgb[0] * k, rgb[1] * k, rgb[2] * k); }
    pos.needsUpdate = col.needsUpdate = true; l.geometry.setDrawRange(0, n); l.visible = true; };
  if (!tr.perfect) { fill(trailLines[0], q => q.p, [1, 1, 1], .45); return; }
  [[0, [.62, .92, .66], trailLines[1]], [Math.PI, [.96, .84, .48], trailLines[2]]].forEach(([ph, rgb, l]) => fill(l, q => { const a = q.s + ph, rr = .13;
    return [q.p[0] + (q.r[0] * Math.cos(a) + q.u[0] * Math.sin(a)) * rr, q.p[1] + (q.r[1] * Math.cos(a) + q.u[1] * Math.sin(a)) * rr, q.p[2] + (q.r[2] * Math.cos(a) + q.u[2] * Math.sin(a)) * rr]; }, rgb, 2.4));
}

/* ---------- one frame ---------- */
let F0 = null, queued = false;
function begin(T) {
  F0 = { T, rig: [], objs: [], trail: null };
  if (!queued) { queued = true; queueMicrotask(render); } // draw once the game's frame function has described everything
}
function render() {
  queued = false; if (!F0) return; const fr0 = F0; F0 = null;
  syncCamera();
  const T = fr0.T, a = T ? (T.alpha == null ? 1 : T.alpha) : 0;
  dash.visible = yard.visible = !!T && a > .01;
  if (T) { dash.position.set(0, .005, -T.d); dash.material.opacity = .45 * a;
    const z1 = Math.min(Math.max(T.d * .45, 6.5), 10), z0 = z1 + 2.2, n = String(Math.round(T.d / YD));
    if (n !== yardN) { yardN = n; paintYard(n); } yard.position.set(0, .006, -(z0 + z1) / 2); yard.material.opacity = .14 * a; }
  // targets: this throw's, and the last one fading out while the camera pans
  const tos = fr0.objs.filter(o => o.target);
  targets.forEach((t, i) => { const o = tos[i]; placeTarget(t, o && o.target, o ? (o.alpha == null ? 1 : o.alpha) : 0, o && o.marks, o && o.broken, o && o.flash); });
  const main = fr0.objs[fr0.objs.length - 1] || {};
  placeCubes(fr0.objs.flatMap(o => o.cubes || []));
  placeBall(main.ball, main);
  placeTrail(fr0.trail, performance.now());
  // shadows follow the action: centred between the ball and the target
  const fb = main.ball && !main.ball.gone ? main.ball : null, tg = main.target, cx = fb ? fb.x : tg ? tg.x : 0, cz = fb ? fb.z : tg ? tg.z : 8;
  key.target.position.set(cx, 0, -cz); key.position.copy(key.target.position).addScaledVector(key.userData.dir, 30); key.target.updateMatrixWorld();
  if (NOBLOOM) renderer.render(scene, camera); else composer.render();
}

/* ---------- hand the game's draw calls over to this renderer ---------- */
const flat = { drawField: R3.drawField, rigging: R3.rigging, drawTrail: R3.drawTrail, drawObjects: R3.drawObjects };
const ctx2 = cv2.getContext('2d');
R3.drawField = T => { ctx2.save(); ctx2.setTransform(1, 0, 0, 1, 0, 0); ctx2.clearRect(0, 0, cv2.width, cv2.height); ctx2.restore(); begin(T); };
R3.rigging = () => {};                                   // drawn with the target
R3.drawTrail = (tr) => { if (F0) F0.trail = tr; };
R3.drawObjects = o => { if (F0) F0.objs.push(o); };
cv2.style.background = 'transparent';
document.documentElement.classList.add('gl3d');
window.SpiralGL = { renderer, scene, camera, flat, render: () => { if (!F0) begin(null); render(); } };
