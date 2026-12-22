import {
  AmbientLight,
  Box3,
  CanvasTexture,
  Color,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  type Material,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  NeutralToneMapping,
  type Object3D,
  PCFShadowMap,
  PMREMGenerator,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  RepeatWrapping,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

import { bordado, type Bordado, type Emblema } from './bordados'

/* 3D nazarenos. Plain three.js, no React: the component only creates the scene,
   chooses a figure, selects a garment and disposes it. Each figure is a GLB and
   each garment an independent node of it (pieza_<id>); selecting one slides it
   out next to the figure and both keep turning together. Frames are rendered
   only while something moves. The models are built by scripts/nazareno-3d.py
   and scripts/nazarenos-anunciadores-3d.py. */

export type Figura = 'carguero' | 'trompetero' | 'campanero' | 'matraquero'
export type Pieza =
  | 'tunica' | 'capirote' | 'cordon' | 'panoleta' | 'cinta' | 'bandas' | 'guantes'
  | 'trompeta' | 'campana' | 'matraca'

export type NazarenoScene = {
  /** Resolves when the figure is on screen; rejects if its model cannot be loaded. */
  show: (figura: Figura) => Promise<void>
  select: (pieza: Pieza | null) => void
  turn: (radians: number) => void
  dispose: () => void
}

type Options = {
  container: HTMLElement
  /** Final URL of a file of the media folder. */
  resolve: (path: string) => string
  reducedMotion: boolean
  onPick: (pieza: Pieza | null) => void
  onLost: () => void
}

/** What the camera frames: centre and half extents, in metres. */
type Frame = { x?: number; y: number; halfH: number; halfW: number }
/** Resting state of a selection: frame, gap between figure and garment, yaw. */
type Pose = { frame: Frame; gap: number; yaw: number }
type Poses = { todo: Pose } & Partial<Record<Pieza, Pose>>

const COMUNES = {
  todo: { frame: { y: 0.885, halfH: 0.98, halfW: 0.42 }, gap: 0, yaw: -0.42 },
  tunica: { frame: { y: 0.95, halfH: 1.06, halfW: 0.76 }, gap: 0.36, yaw: -0.3 },
  cordon: { frame: { y: 0.95, halfH: 1.06, halfW: 0.7 }, gap: 0.34, yaw: -0.3 },
  // The mantle shows its back, where the blue cross is sewn
  panoleta: { frame: { y: 1.2, halfH: 0.52, halfW: 0.74 }, gap: 0.36, yaw: Math.PI - 0.35 },
} satisfies Poses

const ANUNCIADOR = {
  ...COMUNES,
  capirote: { frame: { y: 1.62, halfH: 0.3, halfW: 0.42 }, gap: 0.21, yaw: -0.65 },
  cinta: { frame: { y: 1.27, halfH: 0.42, halfW: 0.62 }, gap: 0.32, yaw: -0.2 },
  bandas: { frame: { y: 0.66, halfH: 0.56, halfW: 0.58 }, gap: 0.29, yaw: -0.2 },
  guantes: { frame: { y: 1, halfH: 0.5, halfW: 0.8 }, gap: 0.38, yaw: -0.3 },
} satisfies Poses

const FIGURAS: Record<Figura, { url: string; emblema: Emblema; poses: Poses }> = {
  carguero: {
    url: '/media/models/nazareno.glb',
    emblema: 'campana',
    poses: { ...COMUNES, capirote: { frame: { y: 1.46, halfH: 0.4, halfW: 0.41 }, gap: 0.23, yaw: -0.4 } },
  },
  trompetero: {
    url: '/media/models/nazareno-trompetero.glb',
    emblema: 'trompeta',
    poses: {
      ...ANUNCIADOR,
      // From the side, so the trumpet does not point at the camera
      todo: { frame: { x: -0.17, y: 0.9, halfH: 0.98, halfW: 0.56 }, gap: 0, yaw: -0.95 },
      guantes: { frame: { x: 0.05, y: 1.5, halfH: 0.36, halfW: 0.62 }, gap: 0.22, yaw: 0.9 },
      trompeta: { frame: { x: 0.24, y: 1.46, halfH: 0.42, halfW: 0.84 }, gap: 0.2, yaw: 1.1 },
    },
  },
  campanero: {
    url: '/media/models/nazareno-campanero.glb',
    emblema: 'campana',
    poses: { ...ANUNCIADOR, campana: { frame: { x: -0.1, y: 1.1, halfH: 0.36, halfW: 0.56 }, gap: 0.42, yaw: -0.1 } },
  },
  matraquero: {
    url: '/media/models/nazareno-matraquero.glb',
    emblema: 'campana',
    poses: { ...ANUNCIADOR, matraca: { frame: { x: -0.12, y: 0.76, halfH: 0.46, halfW: 0.6 }, gap: 0.47, yaw: -0.05 } },
  },
}

const COLORES = { turqui: '#213e80', blanco: '#fdfbf6', cuerda: '#fdfaf2', maniqui: '#c9b8a2', zapatos: '#17151a' }
const FOV = 22
const UV_METRES = 20 // the exporter packs the UVs as metres / 20

function canvasTexture(size: number, draw: (x: number, y: number) => number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const image = ctx.createImageData(size, size)
  for (let i = 0; i < size * size; i++) {
    const v = Math.max(0, Math.min(255, draw(i % size, Math.floor(i / size)) * 255))
    image.data.set([v, v, v, 255], i * 4)
  }
  ctx.putImageData(image, 0, 0)
  const texture = new CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.anisotropy = 4
  return texture
}

function buildMaterials(renderer: WebGLRenderer) {
  // Rope: three strands twisted around the axis (u goes around, v along)
  const twist = canvasTexture(64, (x, y) => Math.abs(Math.sin((x / 64 * 3 + y / 64) * Math.PI)) ** 0.6)
  twist.repeat.set(UV_METRES, UV_METRES / 0.011)

  const cloth = (color: string, sheen: string) =>
    new MeshPhysicalMaterial({
      color, roughness: 0.92, metalness: 0, side: DoubleSide, vertexColors: true,
      sheen: 0.35, sheenColor: new Color(sheen), sheenRoughness: 0.6,
    })
  const materials: Record<string, MeshPhysicalMaterial> = {
    turqui: cloth(COLORES.turqui, '#5b78bd'),
    blanco: cloth(COLORES.blanco, '#ffffff'),
    cuerda: new MeshPhysicalMaterial({ color: COLORES.cuerda, roughness: 0.95, vertexColors: true, side: DoubleSide, bumpMap: twist, bumpScale: 1.4 }),
    maniqui: new MeshPhysicalMaterial({ color: COLORES.maniqui, roughness: 0.7, vertexColors: true }),
    zapatos: new MeshPhysicalMaterial({ color: COLORES.zapatos, roughness: 0.42, vertexColors: true }),
  }
  // Metals need something to reflect: a small neutral room
  const pmrem = new PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const reflejo = pmrem.fromScene(room, 0.03)
  room.dispose()
  pmrem.dispose()
  const metal = (color: string, roughness: number) =>
    new MeshPhysicalMaterial({ color, roughness, metalness: 1, side: DoubleSide, vertexColors: true, envMap: reflejo.texture, envMapIntensity: 0.75 })
  Object.assign(materials, {
    morado: cloth('#3f1168', '#9a6bd0'),
    dorado: cloth('#cf9420', '#ffe2a0'),
    plata: metal('#a5a7ad', 0.2),
    bronce: metal('#b58b45', 0.32),
    laton: metal('#cfa044', 0.34),
    hierro: metal('#55514c', 0.5),
    madera: new MeshPhysicalMaterial({ color: '#4a1c10', roughness: 0.35, vertexColors: true, side: DoubleSide }),
  })

  // Embroidered materials are drawn the first time a figure needs them
  const propios: Record<Bordado, (emblema: Emblema) => MeshPhysicalMaterial> = {
    cinta: (e) => Object.assign(cloth('#ffffff', '#b48be0'), bordado('cinta', e), { bumpScale: 1.6 }),
    banda: (e) => Object.assign(cloth('#ffffff', '#ffffff'), bordado('banda', e), { bumpScale: 1.8 }),
    estandarte: (e) => Object.assign(cloth('#ffffff', '#b48be0'), bordado('estandarte', e), { bumpScale: 1.6 }),
    tabla: (e) =>
      Object.assign(new MeshPhysicalMaterial({ roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.3, vertexColors: true, side: DoubleSide }), bordado('tabla', e), { bumpScale: 0.3 }),
  }
  const material = (nombre: string, emblema: Emblema) => {
    if (!(nombre in propios)) return materials[nombre] ?? materials.blanco
    const clave = nombre === 'banda' ? `banda_${emblema}` : nombre
    return (materials[clave] ??= propios[nombre as Bordado](emblema))
  }
  const dispose = () => {
    for (const m of Object.values(materials)) {
      m.map?.dispose()
      if (m.bumpMap !== twist) m.bumpMap?.dispose()
      m.dispose()
    }
    twist.dispose()
    reflejo.dispose()
  }
  return { material, dispose }
}

/** Soft contact shadow under the figure. */
function buildContact() {
  const texture = canvasTexture(128, () => 0)
  const canvas = texture.image as HTMLCanvasElement
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, 128, 128)
  const gradient = ctx.createRadialGradient(64, 64, 6, 64, 64, 64)
  gradient.addColorStop(0, 'rgba(48, 34, 24, 0.5)')
  gradient.addColorStop(0.45, 'rgba(48, 34, 24, 0.22)')
  gradient.addColorStop(1, 'rgba(48, 34, 24, 0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)
  texture.colorSpace = SRGBColorSpace
  const mesh = new Mesh(new PlaneGeometry(1.05, 0.95), new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }))
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = 0.002
  return { mesh, texture }
}

export function createNazareno({ container, resolve, reducedMotion, onPick, onLost }: Options): NazarenoScene {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.toneMapping = NeutralToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  const canvas = renderer.domElement
  const materiales = buildMaterials(renderer)

  const scene = new Scene()
  const camera = new PerspectiveCamera(FOV, 1, 0.5, 20)
  scene.add(new AmbientLight('#ffffff', 0.9), new HemisphereLight('#ffffff', '#dccfbd', 1.7))
  const key = new DirectionalLight('#fffaf0', 2.6)
  key.position.set(-2.2, 3.6, 3.2)
  key.target.position.set(0, 0.9, 0)
  key.castShadow = true
  key.shadow.mapSize.setScalar(2048)
  key.shadow.radius = 4
  key.shadow.bias = -0.0004
  key.shadow.normalBias = 0.012
  Object.assign(key.shadow.camera, { left: -1.3, right: 1.3, top: 1.3, bottom: -1.3, near: 1.5, far: 8 })
  const rim = new DirectionalLight('#dfe8ff', 1.1)
  rim.position.set(2.6, 2.2, -2.4)
  scene.add(key, key.target, rim)

  const contact = buildContact()
  scene.add(contact.mesh)

  // ---- figures: one holder per garment, all turning around the same vertical axis ----
  type Holders = Map<Pieza | 'maniqui', Group>
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const loaded = new Map<Figura, Promise<Holders>>()
  let holders: Holders = new Map()
  let poses: Poses = FIGURAS.carguero.poses
  let wanted: Figura | null = null
  let disposed = false

  async function load(figura: Figura) {
    const { url, emblema } = FIGURAS[figura]
    const gltf = await loader.loadAsync(resolve(url))
    const result: Holders = new Map()
    const nodes: Object3D[] = []
    gltf.scene.traverse((node) => {
      if (node.name.startsWith('pieza_')) nodes.push(node)
    })
    if (!nodes.length) throw new Error(`${url}: no garments`)
    for (const node of nodes) {
      const id = node.name.slice(6) as Pieza | 'maniqui'
      const holder = new Group()
      holder.add(node)
      node.traverse((child: Object3D) => {
        child.userData.pieza = id
        if (!(child instanceof Mesh)) return
        if (disposed) return child.geometry.dispose()
        const previous = child.material as Material
        child.material = materiales.material(previous.name, emblema)
        previous.dispose()
        child.castShadow = child.receiveShadow = true
      })
      new Box3().setFromObject(node).getCenter((holder.userData.centro = new Vector3()))
      result.set(id, holder)
    }
    return result
  }

  // ---- animated state ----
  let selected: Pieza | null = null
  const out = new Map<Pieza, number>()
  const inicio = COMUNES.todo
  const now = { x: 0, ...inicio.frame, gap: 0, yaw: reducedMotion ? inicio.yaw : inicio.yaw - 1.5 }
  let yawTarget = inicio.yaw
  let hovered: Pieza | null = null
  let raf = 0
  let last = 0
  let dragging = false
  let spin = 0

  const wake = () => {
    if (!raf) {
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }
  }

  function tick(time: number) {
    raf = 0
    const dt = Math.min(0.05, (time - last) / 1000)
    last = time
    const pose = (selected && poses[selected]) || poses.todo
    let moving = dragging
    const approach = (value: number, target: number, speed: number, epsilon = 0.0004) => {
      const next = reducedMotion ? target : MathUtils.damp(value, target, speed, dt)
      if (Math.abs(next - target) < epsilon) return target
      moving = true
      return next
    }
    now.x = approach(now.x, pose.frame.x ?? 0, 4.5)
    now.y = approach(now.y, pose.frame.y, 4.5)
    now.halfH = approach(now.halfH, pose.frame.halfH, 4.5)
    now.halfW = approach(now.halfW, pose.frame.halfW, 4.5)
    now.gap = approach(now.gap, pose.gap, 4.5)
    for (const id of holders.keys()) if (id !== 'maniqui') out.set(id, approach(out.get(id) ?? 0, selected === id ? 1 : 0, 4.2))
    if (!dragging && Math.abs(spin) > 0.02 && !reducedMotion) {
      yawTarget += spin * dt
      spin = MathUtils.damp(spin, 0, 4, dt)
      moving = true
    }
    now.yaw = approach(now.yaw, yawTarget, dragging ? 22 : 5)

    for (const [id, holder] of holders) {
      const t = id === 'maniqui' ? 0 : (out.get(id) ?? 0)
      holder.rotation.y = now.yaw
      // The garment comes forward first, so it never cuts through the figure
      holder.position.set(MathUtils.lerp(-now.gap, now.gap, t), 0, Math.sin(t * Math.PI) * 0.34)
      const rest = id === 'maniqui' ? undefined : poses[id]?.yaw
      if (!t || rest === undefined) continue
      // Once apart it turns around its own centre instead of circling the figure
      const { x, z } = holder.userData.centro as Vector3
      holder.position.x += t * (x * (Math.cos(rest) - Math.cos(now.yaw)) + z * (Math.sin(rest) - Math.sin(now.yaw)))
      holder.position.z += t * (z * (Math.cos(rest) - Math.cos(now.yaw)) - x * (Math.sin(rest) - Math.sin(now.yaw)))
    }
    contact.mesh.position.x = -now.gap

    const half = Math.tan(MathUtils.degToRad(FOV / 2))
    const distance = Math.max(now.halfH / half, now.halfW / (half * camera.aspect)) + 0.2
    camera.position.set(now.x, now.y + distance * 0.075, distance)
    camera.lookAt(now.x, now.y, 0)
    renderer.render(scene, camera)
    if (moving) raf = requestAnimationFrame(tick)
  }

  // ---- pointer ----
  const raycaster = new Raycaster()
  const point = new Vector2()
  function pick(event: PointerEvent): Pieza | null {
    const box = canvas.getBoundingClientRect()
    point.set(((event.clientX - box.left) / box.width) * 2 - 1, -((event.clientY - box.top) / box.height) * 2 + 1)
    raycaster.setFromCamera(point, camera)
    const id = raycaster.intersectObjects([...holders.values()], true)[0]?.object.userData.pieza
    return id === 'maniqui' || !id ? null : (id as Pieza)
  }

  let start: { x: number; y: number; id: number } | null = null
  let lastX = 0
  let lastT = 0
  const onDown = (event: PointerEvent) => {
    if (event.button !== 0) return
    start = { x: event.clientX, y: event.clientY, id: event.pointerId }
    lastX = event.clientX
    lastT = event.timeStamp
    spin = 0
  }
  const onMove = (event: PointerEvent) => {
    if (!start) {
      if (event.pointerType !== 'mouse') return
      const id = pick(event)
      if (id !== hovered) {
        hovered = id
        canvas.style.cursor = id ? 'pointer' : 'grab'
      }
      return
    }
    if (event.pointerId !== start.id) return
    if (!dragging) {
      if (Math.abs(event.clientX - start.x) < 6) return
      dragging = true
      canvas.setPointerCapture(event.pointerId)
      canvas.style.cursor = 'grabbing'
    }
    const dx = event.clientX - lastX
    yawTarget += dx * 0.011
    spin = MathUtils.clamp((dx * 0.011) / Math.max(0.008, (event.timeStamp - lastT) / 1000), -6, 6)
    lastX = event.clientX
    lastT = event.timeStamp
    wake()
  }
  const onUp = (event: PointerEvent) => {
    if (!start || event.pointerId !== start.id) return
    if (!dragging && Math.hypot(event.clientX - start.x, event.clientY - start.y) < 8) {
      const id = pick(event)
      onPick(id === selected ? null : id)
    }
    if (event.timeStamp - lastT > 80) spin = 0
    onCancel()
  }
  const onCancel = () => {
    start = null
    dragging = false
    hovered = null
    canvas.style.cursor = 'grab'
    wake()
  }
  const onContextLost = (event: Event) => {
    event.preventDefault()
    onLost()
  }
  canvas.addEventListener('pointerdown', onDown)
  canvas.addEventListener('pointermove', onMove)
  canvas.addEventListener('pointerup', onUp)
  canvas.addEventListener('pointercancel', onCancel)
  canvas.addEventListener('webglcontextlost', onContextLost)
  canvas.style.cursor = 'grab'

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = container
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    wake()
  }
  const observer = new ResizeObserver(resize)
  container.append(canvas)
  observer.observe(container)
  resize()

  /** Turns to the resting yaw of the current pose by the shortest way round. */
  const settle = () => {
    spin = 0
    const rest = ((selected && poses[selected]) || poses.todo).yaw
    yawTarget = rest + Math.round((now.yaw - rest) / (Math.PI * 2)) * Math.PI * 2
    wake()
  }

  return {
    async show(figura) {
      wanted = figura
      let pending = loaded.get(figura)
      if (!pending) {
        pending = load(figura)
        loaded.set(figura, pending)
        pending.catch(() => loaded.delete(figura)) // a failed download can be retried
      }
      const next = await pending
      if (disposed || wanted !== figura || holders === next) return
      for (const holder of holders.values()) scene.remove(holder)
      for (const holder of next.values()) scene.add(holder)
      holders = next
      poses = FIGURAS[figura].poses
      out.clear()
      settle()
    },
    select(pieza) {
      if (pieza === selected) return
      selected = pieza
      settle()
    },
    turn(radians) {
      spin = 0
      yawTarget += radians
      wake()
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(raf)
      raf = -1 // a late wake() must not schedule more frames
      observer.disconnect()
      const release = (root: Object3D) =>
        root.traverse((child) => {
          if (child instanceof Mesh) child.geometry.dispose()
        })
      release(scene)
      for (const pending of loaded.values()) pending.then((all) => all.forEach(release), () => {})
      materiales.dispose()
      contact.texture.dispose()
      contact.mesh.material.dispose()
      key.shadow.dispose()
      canvas.removeEventListener('webglcontextlost', onContextLost)
      renderer.dispose()
      canvas.remove()
    },
  }
}
