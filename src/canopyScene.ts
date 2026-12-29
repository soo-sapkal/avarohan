import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { surface, type Shape, type XYZ } from "./canopyShape";

export type View = "Orbit" | "Front" | "Side" | "Top";
const turn = Math.PI * 2;
function build(s: Shape) {
  const group = new T.Group();
  const ink = new T.LineBasicMaterial({ color: 0x2e1926 });
  const stroke = (points: XYZ[]) => {
    const geo = new T.BufferGeometry().setFromPoints(
      points.map((p) => new T.Vector3(...p)),
    );
    group.add(new T.Line(geo, ink));
  };
  const rows = 26;
  for (let i = 0; i < s.gores; i++) {
    const start = (turn * i) / s.gores,
      end = (turn * (i + 1)) / s.gores;
    const steps = Math.max(4, Math.ceil(144 / s.gores));
    const angles = Array.from(
      { length: steps + 1 },
      (_, j) => start + ((end - start) * j) / steps,
    );
    if (s.model === "cruciform") {
      const corner = Math.atan(s.ratio);
      angles.push(start + corner, start + Math.PI / 4, end - corner);
      angles.sort((a, b) => a - b);
    }
    const vertices: number[] = [],
      index: number[] = [],
      cols = angles.length;
    for (let j = 0; j <= rows; j++)
      for (let k = 0; k < cols; k++) {
        vertices.push(...surface(s, angles[k], j / rows));
        const n = j * cols + k;
        if (j && k)
          index.push(n - cols - 1, n - cols, n, n - cols - 1, n, n - 1);
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    const mat = new T.MeshStandardMaterial({
      color: s.colors[i],
      roughness: 0.88,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    const mesh = new T.Mesh(g, mat);
    mesh.userData.panel = i;
    group.add(mesh);
    stroke(
      Array.from({ length: rows + 1 }, (_, j) => surface(s, start, j / rows)),
    );
    stroke(angles.map((angle) => surface(s, angle, 1)));
    if (s.opening) stroke(angles.map((angle) => surface(s, angle, 0)));
  }
  for (let i = 0; i < s.lines; i++) {
    const theta = (turn * i) / s.lines;
    stroke([
      surface(s, theta, 1),
      [Math.cos(theta) * 0.026, -s.drop, Math.sin(theta) * 0.026],
    ]);
  }
  const connector = new T.Mesh(
    new T.BoxGeometry(0.085, 0.105, 0.085),
    new T.MeshStandardMaterial({ color: 0xffdf33 }),
  );
  connector.position.y = -s.drop - 0.05;
  group.add(connector);
  const edges = new T.LineSegments(
    new T.EdgesGeometry(connector.geometry),
    ink,
  );
  edges.position.copy(connector.position);
  group.add(edges);
  return group;
}
function dispose(g: T.Group) {
  g.traverse((o) => {
    if (o instanceof T.Mesh || o instanceof T.Line) {
      o.geometry.dispose();
      o.material.dispose();
    }
  });
}
export function mount(
  canvas: HTMLCanvasElement,
  select: (panel: number) => void,
  fail: () => void,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.01, 100);
  camera.position.set(4, 2.4, 7);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minZoom = 0.5;
  controls.maxZoom = 6;
  const sky = new T.HemisphereLight(0xfffaff, 0xffe5f0, 1.74);
  const key = new T.DirectionalLight(0xfffaf3, 2.15);
  key.position.set(4, 6, 5);
  const rim = new T.DirectionalLight(0xfffaff, 1.05);
  rim.position.set(-5, 2, -2);
  scene.add(sky, key, rim);
  let group = new T.Group(),
    shape: Shape | undefined;
  let current: View = "Orbit";
  function draw() {
    renderer.render(scene, camera);
  }
  function fit() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h || !shape) return;
    renderer.setSize(w, h, false);
    const top = current === "Top";
    const height = top ? 2 : 1.17 + shape.drop;
    const half = Math.max(height / 2, (1.1 * h) / w) * 1.13;
    camera.left = (-half * w) / h;
    camera.right = -camera.left;
    camera.top = half;
    camera.bottom = -half;
    camera.updateProjectionMatrix();
    draw();
  }
  function view(mode: View) {
    if (!shape) return;
    current = mode;
    const center = mode === "Top" ? 0 : (0.84 - shape.drop) / 2;
    controls.target.set(0, center, 0);
    camera.position
      .set(
        ...((mode === "Top"
          ? [0, 10, 0.0001]
          : mode === "Front"
            ? [0, 0, 10]
            : mode === "Side"
              ? [10, 0, 0]
              : [4.5, 3.4, 8]) as XYZ),
      )
      .add(controls.target);
    camera.zoom = 1;
    controls.update();
    fit();
  }
  function update(next: Shape) {
    const reset = shape?.model !== next.model || shape.drop !== next.drop;
    shape = next;
    scene.remove(group);
    dispose(group);
    group = build(next);
    scene.add(group);
    if (reset) view("Orbit");
    else draw();
  }
  function zoom(factor: number) {
    camera.zoom = T.MathUtils.clamp(camera.zoom * factor, 0.5, 6);
    camera.updateProjectionMatrix();
    draw();
  }
  function rotate(x: number, y: number) {
    const offset = camera.position.clone().sub(controls.target);
    const p = new T.Spherical().setFromVector3(offset);
    p.theta += x;
    p.phi = T.MathUtils.clamp(p.phi + y, 0.01, Math.PI - 0.01);
    camera.position.setFromSpherical(p).add(controls.target);
    controls.update();
  }
  let down = [0, 0];
  const start = (e: PointerEvent) => {
    down = [e.clientX, e.clientY];
  };
  const pick = (e: PointerEvent) => {
    if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4) return;
    const r = canvas.getBoundingClientRect();
    const ray = new T.Raycaster();
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        1 - (2 * (e.clientY - r.top)) / r.height,
      ),
      camera,
    );
    const hit = ray
      .intersectObjects(group.children)
      .find((h) => h.object.userData.panel !== undefined);
    if (hit) select(hit.object.userData.panel);
  };
  const resize = new ResizeObserver(fit);
  resize.observe(canvas);
  controls.addEventListener("change", draw);
  canvas.addEventListener("pointerdown", start);
  canvas.addEventListener("pointerup", pick);
  canvas.addEventListener("webglcontextlost", fail);
  return {
    update,
    view,
    zoom,
    rotate,
    destroy() {
      resize.disconnect();
      controls.dispose();
      canvas.removeEventListener("pointerdown", start);
      canvas.removeEventListener("pointerup", pick);
      canvas.removeEventListener("webglcontextlost", fail);
      dispose(group);
      renderer.dispose();
    },
  };
}
