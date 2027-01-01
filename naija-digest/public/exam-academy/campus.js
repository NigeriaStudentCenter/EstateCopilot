/* The 3D campus on the front page: six rooms you can turn and tap. Everything is drawn from simple shapes. */
import * as T from './vendor/three.module.min.js';

const M = (c, o = {}) => new T.MeshStandardMaterial({color: c, roughness: .65, metalness: .05, emissive: o.e ?? 0, emissiveIntensity: o.ei ?? 1, transparent: !!o.a, opacity: o.a ?? 1});
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const k = new T.Mesh(new T.BoxGeometry(w, h, d), m); k.position.set(x, y, z); return k; };
const cyl = (a, b, h, m, x = 0, y = 0, z = 0) => { const k = new T.Mesh(new T.CylinderGeometry(a, b, h, 20), m); k.position.set(x, y, z); return k; };
const ball = (r, m, x, y, z) => { const k = new T.Mesh(new T.SphereGeometry(r, 18, 14), m); k.position.set(x, y, z); return k; };

const white = M(0xffffff), dark = M(0x2a1760), wood = M(0x8a5a6a), screen = M(0x6db7ee, {e: 0x2a6fb0}), gold = M(0xf3bd3e), green = M(0x4fc08a), red = M(0xd6576b), lilac = M(0xc4a5ff), violet = M(0x6d28d9);
const person = (x, z, body) => [cyl(.13, .2, .5, body, x, .38, z), ball(.14, M(0x8d5a44), x, .78, z)];
const desk = (x, z) => [box(.62, .07, .42, white, x, .45, z), box(.07, .45, .07, dark, x - .25, .22, z), box(.07, .45, .07, dark, x + .25, .22, z), box(.36, .26, .04, dark, x, .66, z - .1), box(.3, .2, .02, screen, x, .66, z - .075)];

/* name, link, centre x, centre z, width, depth, floor colour, furniture */
const ROOMS = [
  ['CBT Hall', '#cbt', -2.05, -1.35, 3.6, 2.4, 0xc4a5ff, () => [-1.1, 0, 1.1].flatMap(x => [-.45, .55].flatMap(z => [...desk(x, z), ...person(x, z + .42, violet)])).concat([box(.5, .5, .06, white, -1.45, 1.05, -1.13), cyl(.18, .18, .03, dark, -1.45, 1.05, -1.09).rotateX(Math.PI / 2)])],
  ['Lesson Studio', '#weeks', 1.95, -1.35, 3.8, 2.4, 0xb39cf5, () => [box(2.2, 1.05, .08, dark, 0, .95, -1.05), box(2, .9, .02, screen, 0, .95, -1), box(.5, .08, .03, white, -.55, 1.15, -.98), box(.9, .08, .03, gold, -.35, .95, -.98), box(.7, .08, .03, green, -.45, .75, -.98), ...person(1.35, -.55, red), ...[-1.1, -.37, .37, 1.1].flatMap(x => [box(.5, .1, .45, violet, x, .28, .35), box(.5, .4, .08, violet, x, .5, .58), ...person(x, .35, lilac)])]],
  ['Reasoning Lab', '/jamb-skills.html', -2.55, 1.4, 2.6, 2.5, 0xe2d4ff, () => [cyl(.8, .8, .09, white, 0, .45, 0), cyl(.1, .25, .45, dark, 0, .22, 0), box(.25, .25, .25, gold, -.3, .62, -.1), ball(.15, red, .18, .64, .2), cyl(0, .18, .32, green, .22, .66, -.25), box(.18, .18, .18, violet, -.05, .58, .32), ...person(-1.0, .35, violet), ...person(1.0, .2, red), ...person(.1, -.95, green)]],
  ['Practice Library', '#practise', .1, 1.4, 2.4, 2.5, 0xd7c6ff, () => [-.75, .75].flatMap(x => [box(.75, 1.25, .34, wood, x, .68, -.9), ...[.3, .65, 1.0].flatMap(y => [-.24, -.08, .08, .24].map((dx, i) => box(.12, .25, .06, [violet, gold, green, red][(i + Math.round(y * 3)) % 4], x + dx, y, -.72)))]).concat([...desk(0, .35), ...person(0, .8, gold)])],
  ['Tutor Room', '#tutor', 2.5, .65, 2.6, 1.2, 0xcab0ff, () => [box(.5, .45, .4, white, -.35, .5, 0), box(.36, .24, .02, screen, -.35, .52, .21), cyl(.02, .02, .2, dark, -.35, .83, 0), ball(.06, gold, -.35, .96, 0), ...person(.55, .05, violet)]],
  ['Results Office', '#results', 2.5, 2.1, 2.6, 1.1, 0xe8dcff, () => [box(.28, .35, .28, violet, -.55, .22, 0), box(.28, .62, .28, lilac, -.2, .36, 0), box(.28, .95, .28, gold, .15, .52, 0), ball(.13, gold, .15, 1.16, 0), ...person(.75, .05, green)]]
];

export function mountCampus(el, open){
  const renderer = new T.WebGLRenderer({antialias: true, alpha: true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  el.prepend(renderer.domElement);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, .1, 100);
  scene.add(new T.HemisphereLight(0xffffff, 0x3a2470, 2.1));
  const sun = new T.DirectionalLight(0xffffff, 1.1);
  sun.position.set(4, 9, 6);
  scene.add(sun);
  const world = new T.Group();
  scene.add(world);
  world.add(box(8.4, .2, 5.9, M(0x4a2594), 0, -.12, .05));
  const floors = [], pins = [];
  for (const [name, href, x, z, w, d, colour, furniture] of ROOMS){
    const room = new T.Group();
    room.position.set(x, 0, z);
    const floor = box(w, .08, d, M(colour), 0, .02, 0);
    floor.userData.href = href;
    room.add(floor, box(w, .7, .08, white, 0, .4, -d / 2), box(.08, .7, d, white, -w / 2, .4, 0), ...furniture());
    room.children.forEach(k => k.userData.href = href);
    floors.push(...room.children);
    world.add(room);
    const pin = document.createElement('button');
    pin.type = 'button'; pin.className = 'pin'; pin.textContent = name;
    pin.onclick = () => open(href);
    el.append(pin);
    /* the library label sits at the front of its room so it stays clear of the lab's */
    pins.push([pin, new T.Vector3(x, 1.25, name === 'Practice Library' ? z + .95 : z - .2)]);
  }
  let yaw = -.16, dragging = null, moved = 0;
  const at = new T.Vector3();
  function draw(){
    world.rotation.y = yaw;
    renderer.render(scene, camera);
    const w = el.clientWidth, h = el.clientHeight;
    for (const [pin, point] of pins){
      at.copy(point).applyMatrix4(world.matrixWorld).project(camera);
      const half = pin.offsetWidth / 2 + 4;
      pin.style.left = Math.max(half, Math.min(w - half, (at.x + 1) / 2 * w)) + 'px';
      pin.style.top = (1 - at.y) / 2 * h + 'px';
    }
  }
  function size(){
    const w = el.clientWidth, h = el.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    /* stand further back on narrow screens so the whole campus stays in view */
    const distance = Math.max(14.5, 21 / camera.aspect);
    camera.position.set(0, distance * .68, distance * .74);
    camera.lookAt(0, 0, .25);
    camera.updateProjectionMatrix();
    draw();
  }
  const ray = new T.Raycaster(), mouse = new T.Vector2();
  const canvas = renderer.domElement;
  canvas.onpointerdown = e => { dragging = e.clientX; moved = 0; canvas.setPointerCapture(e.pointerId); };
  canvas.onpointermove = e => {
    if (dragging == null) return;
    const by = e.clientX - dragging;
    dragging = e.clientX; moved += Math.abs(by);
    yaw = Math.max(-.9, Math.min(.9, yaw + by * .006));
    draw();
  };
  canvas.onpointercancel = () => dragging = null;
  canvas.onpointerup = e => {
    const tapped = dragging != null && moved < 6;
    dragging = null;
    if (!tapped) return;
    const r = canvas.getBoundingClientRect();
    mouse.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
    ray.setFromCamera(mouse, camera);
    const hit = ray.intersectObjects(floors)[0];
    if (hit) open(hit.object.userData.href);
  };
  const watch = new ResizeObserver(size);
  watch.observe(el);
  size();
  document.fonts?.ready.then(draw);
  return () => {
    watch.disconnect();
    scene.traverse(k => k.geometry?.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
  };
}
