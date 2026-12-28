import {
  ACESFilmicToneMapping,
  Box3,
  Clock,
  Group,
  type Material,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  type Object3D,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShadowMaterial,
  SpotLight,
  DirectionalLight,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/** Where each part looks best from: turn, tilt, and how much of the picture it fills. */
const VIEWS: Record<string, [number, number, number]> = {
  relay: [-0.6, 0.38, 1.12],
  motor: [-0.55, 0.28, 1.1],
  bldc: [0.5, 0.4, 1.12],
  toroid_24: [0.55, 0.5, 1.12],
  dip14_open: [-0.5, 0.62, 1.2],
  electrolytic_18_vented: [0.7, 0.42, 1.1],
};

export type PartScene = ReturnType<typeof createPartScene>;

export function createPartScene(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;

  const scene = new Scene();
  const maker = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = maker.fromScene(room, 0.03).texture;
  scene.environmentIntensity = 0.42;
  room.dispose();
  maker.dispose();

  // One warm bench lamp, and a little moonlight from behind.
  const lamp = new SpotLight(0xffd3a0, 70, 0, 0.55, 0.7);
  lamp.position.set(-2.4, 4.2, 2.2);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  lamp.shadow.radius = 5;
  lamp.shadow.bias = -0.0004;
  const moon = new DirectionalLight(0x8fb4ff, 0.9);
  moon.position.set(3, 1.6, -3);
  const floor = new Mesh(
    new PlaneGeometry(12, 12),
    new ShadowMaterial({ opacity: 0.5 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(lamp, moon, floor);

  const camera = new PerspectiveCamera(28, 1, 0.1, 40);
  const holder = new Group();
  scene.add(holder);

  const loader = new GLTFLoader();
  const kept = new Map<string, Object3D>();
  let current: Object3D | null = null;
  let name = "";
  let yaw = 0;
  let pitch = 0.4;
  let wantYaw = 0;
  let wantPitch = 0.4;
  let fill = 1.1;
  let height = 0.5;
  let touched = false;
  let drifting = true;
  let powered = false;
  let speed = 0;
  let pull = 0;
  let id = 0;
  const clock = new Clock();

  const prepare = (part: Object3D) => {
    const box = new Box3().setFromObject(part);
    const size = box.getSize(new Vector3());
    const middle = box.getCenter(new Vector3());
    const scale = 1 / size.length();
    const wrap = new Group();
    part.position.set(-middle.x, -box.min.y, -middle.z);
    wrap.add(part);
    wrap.scale.setScalar(scale * 2);
    wrap.userData.height = size.y * scale;
    part.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const mesh = o as Mesh<Mesh["geometry"], Material>;
      const m = mesh.material;
      mesh.castShadow = mesh.receiveShadow = true;
      if (m instanceof MeshPhysicalMaterial && m.transmission > 0) {
        // Real transmission needs a second pass; a thin clear shell looks the same here.
        m.transmission = 0;
        m.transparent = true;
        m.opacity = 0.16;
        m.roughness = 0.08;
        m.depthWrite = false;
        mesh.castShadow = false;
        mesh.renderOrder = 2;
      } else if (m instanceof MeshStandardMaterial && m.transparent)
        mesh.castShadow = false;
    });
    return wrap;
  };

  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const watcher = new ResizeObserver(resize);
  watcher.observe(canvas);
  resize();

  const draw = () => {
    const dt = Math.min(clock.getDelta(), 0.1);
    if (drifting && !touched) wantYaw += dt * 0.22;
    yaw += (wantYaw - yaw) * Math.min(1, dt * 9);
    pitch += (wantPitch - pitch) * Math.min(1, dt * 9);

    speed +=
      ((powered ? 1 : 0) - speed) * Math.min(1, dt * (powered ? 1.6 : 0.9));
    pull += ((powered ? 1 : 0) - pull) * Math.min(1, dt * 40);
    const rotor = current?.getObjectByName("rotor");
    if (rotor) {
      if (name === "motor") {
        rotor.rotation.z += speed * dt * 34;
        const prop = current?.getObjectByName("prop");
        if (prop && prop.parent !== rotor) prop.rotation.z += speed * dt * 34;
      } else rotor.rotation.y += speed * dt * 30;
    }
    const arm = current?.getObjectByName("armature");
    if (arm) arm.rotation.z = (pull * 4.5 * Math.PI) / 180;

    const narrow = Math.min(1, camera.aspect / 1.35);
    const far = 4.3 / fill / narrow;
    camera.position.set(
      Math.sin(yaw) * Math.cos(pitch) * far,
      height + Math.sin(pitch) * far,
      Math.cos(yaw) * Math.cos(pitch) * far
    );
    camera.lookAt(0, height, 0);
    renderer.render(scene, camera);
    id = requestAnimationFrame(draw);
  };

  let grab: { x: number; y: number } | null = null;
  const down = (e: PointerEvent) => {
    grab = { x: e.clientX, y: e.clientY };
    touched = true;
    canvas.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (!grab) return;
    turn((grab.x - e.clientX) * 0.009, (e.clientY - grab.y) * 0.007);
    grab = { x: e.clientX, y: e.clientY };
  };
  const up = () => (grab = null);
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);

  function turn(sideways: number, upwards: number) {
    touched = true;
    wantYaw += sideways;
    wantPitch = Math.min(1.35, Math.max(0.04, wantPitch + upwards));
  }

  return {
    turn,
    async show(file: string) {
      let part = kept.get(file);
      if (!part) {
        part = prepare(
          (await loader.loadAsync(`/sand-to-orbit/3d/${file}.glb`)).scene
        );
        kept.set(file, part);
      }
      if (current) holder.remove(current);
      current = part;
      name = file;
      const [a, b, c] = VIEWS[file] ?? [0.5, 0.4, 1.1];
      yaw = a - 0.5;
      wantYaw = a;
      pitch = wantPitch = b;
      fill = c;
      height = part.userData.height as number;
      touched = false;
      speed = pull = 0;
      holder.add(part);
    },
    power(on: boolean) {
      powered = on;
    },
    run(on: boolean, drift: boolean) {
      drifting = drift;
      cancelAnimationFrame(id);
      if (!on) return;
      clock.getDelta();
      id = requestAnimationFrame(draw);
    },
    dispose() {
      cancelAnimationFrame(id);
      watcher.disconnect();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      renderer.dispose();
    },
  };
}
