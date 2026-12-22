import {
  AmbientLight,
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
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  RepeatWrapping,
  Scene,
  SRGBColorSpace,
  Vector2,
  WebGLRenderer,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

/* 3D nazareno. Plain three.js, no React: the component only creates it, selects
   a garment and disposes it. Each garment is an independent node of the GLB
   (pieza_<id>); selecting one slides it out next to the figure and both keep
   turning together. Frames are rendered only while something moves.
   The model is built by scripts/nazareno-3d.py. */

export const PIEZAS = ['tunica', 'capirote', 'cordon', 'manto'] as const
export type Pieza = (typeof PIEZAS)[number]

export type NazarenoScene = {
  select: (pieza: Pieza | null) => void
  turn: (radians: number) => void
  dispose: () => void
}

type Options = {
  container: HTMLElement
  url: string
  reducedMotion: boolean
  onPick: (pieza: Pieza | null) => void
  onLost: () => void
}

/** What the camera frames: vertical centre and half extents, in metres. */
type Frame = { y: number; halfH: number; halfW: number }
/** Resting state of a selection: frame, gap between figure and garment, yaw. */
type Pose = { frame: Frame; gap: number; yaw: number }

const POSES: Record<Pieza | 'todo', Pose> = {
  todo: { frame: { y: 0.885, halfH: 0.98, halfW: 0.42 }, gap: 0, yaw: -0.42 },
  tunica: { frame: { y: 0.95, halfH: 1.06, halfW: 0.76 }, gap: 0.36, yaw: -0.3 },
  capirote: { frame: { y: 1.46, halfH: 0.4, halfW: 0.41 }, gap: 0.23, yaw: -0.4 },
  cordon: { frame: { y: 0.95, halfH: 1.06, halfW: 0.7 }, gap: 0.34, yaw: -0.3 },
  // The mantle shows its back, where the blue cross is sewn
  manto: { frame: { y: 1.2, halfH: 0.52, halfW: 0.74 }, gap: 0.36, yaw: Math.PI - 0.35 },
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

function buildMaterials() {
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
  return { materials, twist }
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

export async function createNazareno({ container, url, reducedMotion, onPick, onLost }: Options): Promise<NazarenoScene> {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.toneMapping = NeutralToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  const canvas = renderer.domElement
  const { materials, twist } = buildMaterials()

  let gltf
  try {
    gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url)
  } catch (error) {
    renderer.dispose()
    twist.dispose()
    throw error
  }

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

  // One holder per garment, all turning around the same vertical axis
  const holders = new Map<Pieza | 'maniqui', Group>()
  for (const id of [...PIEZAS, 'maniqui'] as const) {
    const node = gltf.scene.getObjectByName(`pieza_${id}`)
    if (!node) throw new Error(`nazareno.glb: missing node pieza_${id}`)
    const holder = new Group()
    holder.add(node)
    node.traverse((child: Object3D) => {
      child.userData.pieza = id
      if (!(child instanceof Mesh)) return
      const previous = child.material as Material
      child.material = materials[previous.name] ?? materials.blanco
      previous.dispose()
      child.castShadow = child.receiveShadow = true
    })
    holders.set(id, holder)
    scene.add(holder)
  }

  // ---- animated state ----
  let selected: Pieza | null = null
  const out: Record<Pieza, number> = { tunica: 0, capirote: 0, cordon: 0, manto: 0 }
  const now = { ...POSES.todo.frame, gap: 0, yaw: reducedMotion ? POSES.todo.yaw : POSES.todo.yaw - 1.5 }
  let yawTarget = POSES.todo.yaw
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
    const pose = POSES[selected ?? 'todo']
    let moving = dragging
    const approach = (value: number, target: number, speed: number, epsilon = 0.0004) => {
      const next = reducedMotion ? target : MathUtils.damp(value, target, speed, dt)
      if (Math.abs(next - target) < epsilon) return target
      moving = true
      return next
    }
    now.y = approach(now.y, pose.frame.y, 4.5)
    now.halfH = approach(now.halfH, pose.frame.halfH, 4.5)
    now.halfW = approach(now.halfW, pose.frame.halfW, 4.5)
    now.gap = approach(now.gap, pose.gap, 4.5)
    for (const id of PIEZAS) out[id] = approach(out[id], selected === id ? 1 : 0, 4.2)
    if (!dragging && Math.abs(spin) > 0.02 && !reducedMotion) {
      yawTarget += spin * dt
      spin = MathUtils.damp(spin, 0, 4, dt)
      moving = true
    }
    now.yaw = approach(now.yaw, yawTarget, dragging ? 22 : 5)

    for (const [id, holder] of holders) {
      const t = id === 'maniqui' ? 0 : out[id]
      holder.rotation.y = now.yaw
      // The garment comes forward first, so it never cuts through the figure
      holder.position.set(MathUtils.lerp(-now.gap, now.gap, t), 0, Math.sin(t * Math.PI) * 0.34)
    }
    contact.mesh.position.x = -now.gap

    const half = Math.tan(MathUtils.degToRad(FOV / 2))
    const distance = Math.max(now.halfH / half, now.halfW / (half * camera.aspect)) + 0.2
    camera.position.set(0, now.y + distance * 0.075, distance)
    camera.lookAt(0, now.y, 0)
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

  return {
    select(pieza) {
      if (pieza === selected) return
      selected = pieza
      spin = 0
      // Shortest way round to the resting yaw of the new pose
      const rest = POSES[pieza ?? 'todo'].yaw
      yawTarget = rest + Math.round((now.yaw - rest) / (Math.PI * 2)) * Math.PI * 2
      wake()
    },
    turn(radians) {
      spin = 0
      yawTarget += radians
      wake()
    },
    dispose() {
      cancelAnimationFrame(raf)
      raf = -1 // a late wake() must not schedule more frames
      observer.disconnect()
      scene.traverse((child) => {
        if (child instanceof Mesh) child.geometry.dispose()
      })
      Object.values(materials).forEach((m) => m.dispose())
      twist.dispose()
      contact.texture.dispose()
      contact.mesh.material.dispose()
      key.shadow.dispose()
      canvas.removeEventListener('webglcontextlost', onContextLost)
      renderer.dispose()
      canvas.remove()
    },
  }
}
