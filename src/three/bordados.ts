import { CanvasTexture, SRGBColorSpace } from 'three'

/* Embroidery of the nazarenos that announce the pasos, drawn with canvas paths
   on the parts whose UVs span [0, 1] (see scripts/nazarenos-anunciadores-3d.py).
   Every design is drawn twice: once in colour and once as relief. */

type Ctx = CanvasRenderingContext2D
type Tinta = { fondo: string; hilo: string; sombra: string }
type Diseno = { ancho: number; alto: number; color: Tinta; dibujar: (ctx: Ctx, tinta: Tinta, relieve: boolean) => void }

export type Emblema = 'trompeta' | 'campana'

const RELIEVE: Tinta = { fondo: '#707070', hilo: '#e4e4e4', sombra: '#4a4a4a' }
const DORADO = '#cf9420'
const TAU = Math.PI * 2

/** Runs `draw` with the origin at (x, y), rotated and scaled so a unit is `size` pixels. */
function en(ctx: Ctx, x: number, y: number, size: number, turn: number, draw: () => void) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(turn)
  ctx.scale(size, size)
  draw()
  ctx.restore()
}

/** Cross with a bar at the end of each arm, inside a unit square. */
function cruzPotenzada(ctx: Ctx, grosor: number, barra: number) {
  for (let i = 0; i < 2; i++) {
    ctx.rotate(Math.PI / 2)
    ctx.fillRect(-0.5, -grosor / 2, 1, grosor)
    for (const s of [-1, 1]) ctx.fillRect(s * 0.5 - (s > 0 ? grosor : 0), -barra / 2, grosor, barra)
  }
}

function cruzMompox(ctx: Ctx, x: number, y: number, size: number, hilo: string, turn = 0) {
  en(ctx, x, y, size, turn, () => {
    ctx.fillStyle = hilo
    cruzPotenzada(ctx, 0.085, 0.44)
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) {
        ctx.save()
        ctx.translate(sx * 0.24, sy * 0.24)
        ctx.scale(0.27, 0.27)
        cruzPotenzada(ctx, 0.14, 0.42)
        ctx.restore()
      }
  })
}

/** Laurel wreath, open at the top. */
function laurel(ctx: Ctx, x: number, y: number, size: number, hilo: string, turn = 0) {
  en(ctx, x, y, size, turn, () => {
    ctx.fillStyle = ctx.strokeStyle = hilo
    ctx.lineWidth = 0.028
    const radio = 0.4
    for (const lado of [-1, 1]) {
      ctx.beginPath()
      ctx.arc(0, 0, radio, Math.PI / 2, Math.PI / 2 - lado * 2.55, lado > 0)
      ctx.stroke()
      for (let i = 0; i < 9; i++) {
        const a = Math.PI / 2 - lado * (0.22 + i * 0.29)
        for (const cara of [-1, 1]) {
          ctx.save()
          ctx.translate(Math.cos(a) * radio, Math.sin(a) * radio)
          ctx.rotate(a - lado * (Math.PI / 2) + cara * lado * 0.62)
          ctx.beginPath()
          ctx.ellipse(0.075, 0, 0.082, 0.032, 0, 0, TAU)
          ctx.fill()
          ctx.restore()
        }
      }
    }
  })
}

function campana(ctx: Ctx, x: number, y: number, size: number, tinta: Tinta) {
  en(ctx, x, y, size, 0, () => {
    ctx.fillStyle = tinta.hilo
    // Yoke
    ctx.beginPath()
    ctx.roundRect(-0.46, -0.5, 0.92, 0.055, 0.027)
    ctx.fill()
    for (const s of [-1, 1]) {
      ctx.beginPath()
      ctx.ellipse(s * 0.24, -0.475, 0.09, 0.048, 0, 0, TAU)
      ctx.fill()
    }
    ctx.fillRect(-0.055, -0.47, 0.11, 0.12)
    ctx.beginPath()
    ctx.moveTo(-0.27, -0.27)
    ctx.quadraticCurveTo(-0.25, -0.38, -0.12, -0.38)
    ctx.lineTo(0.12, -0.38)
    ctx.quadraticCurveTo(0.25, -0.38, 0.27, -0.27)
    ctx.bezierCurveTo(0.29, 0.1, 0.33, 0.26, 0.5, 0.44)
    ctx.lineTo(0.48, 0.5)
    ctx.lineTo(-0.48, 0.5)
    ctx.lineTo(-0.5, 0.44)
    ctx.bezierCurveTo(-0.33, 0.26, -0.29, 0.1, -0.27, -0.27)
    ctx.fill()
    ctx.fillStyle = tinta.fondo
    ctx.fillRect(-0.4, 0.29, 0.8, 0.022)
    ctx.fillRect(-0.45, 0.385, 0.9, 0.022)
  })
}

function trompeta(ctx: Ctx, x: number, y: number, size: number, tinta: Tinta) {
  en(ctx, x, y, size, 1.02, () => {
    ctx.strokeStyle = ctx.fillStyle = tinta.hilo
    ctx.lineWidth = 0.034
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(-0.66, -0.075)
    ctx.lineTo(0.3, -0.075)
    ctx.arc(0.3, 0, 0.075, -Math.PI / 2, Math.PI / 2)
    ctx.lineTo(-0.42, 0.075)
    ctx.arc(-0.42, 0, 0.075, Math.PI / 2, -Math.PI / 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-0.1, 0.055)
    ctx.quadraticCurveTo(0.4, 0.05, 0.64, -0.09)
    ctx.quadraticCurveTo(0.6, 0.08, 0.64, 0.25)
    ctx.quadraticCurveTo(0.4, 0.1, -0.1, 0.095)
    ctx.fill()
    ctx.fillRect(-0.7, -0.105, 0.05, 0.06)
  })
}

const LARGO_CINTA = 2752
/** Half of the sash: x runs from the middle of the back, over the shoulder, to the tip of the V. */
const CINTA: Diseno = {
  ancho: LARGO_CINTA, alto: 240,
  color: { fondo: '#5b1a86', hilo: '#dca53c', sombra: '#4a136f' },
  dibujar(ctx, tinta) {
    ctx.fillStyle = tinta.hilo
    for (const y of [0, 222]) ctx.fillRect(0, y, LARGO_CINTA, 18)
    ctx.fillStyle = tinta.sombra
    for (const y of [22, 215]) ctx.fillRect(0, y, LARGO_CINTA, 3)
    for (let i = 0; i < 8; i++) {
      const x = 286 + i * 280
      if (i % 2) cruzMompox(ctx, x, 120, 150, tinta.hilo)
      else laurel(ctx, x, 122, 168, tinta.hilo, -Math.PI / 2)
    }
  },
}

const PX = 2400 // pixels per metre of the bands
const banda = (emblema: Emblema): Diseno => ({
  ancho: 0.135 * PX, alto: 0.76 * PX,
  color: { fondo: '#fbf9f4', hilo: DORADO, sombra: '#e2ddd3' },
  dibujar(ctx, tinta, relieve) {
    // Tucks: a raised fold with its shadow underneath
    for (const [desde, n] of [[0.262, 5], [0.482, 8]])
      for (let i = 0; i < n; i++) {
        const y = (desde + i * 0.0125) * PX
        const g = ctx.createLinearGradient(0, y, 0, y + 13)
        g.addColorStop(0, tinta.fondo)
        g.addColorStop(0.62, relieve ? '#d8d8d8' : '#ffffff')
        g.addColorStop(0.7, tinta.sombra)
        g.addColorStop(1, tinta.fondo)
        ctx.fillStyle = g
        ctx.fillRect(0, y, 0.135 * PX, 13)
      }
    const medio = 0.0675 * PX
    if (emblema === 'campana') campana(ctx, medio, 0.402 * PX, 0.08 * PX, tinta)
    else trompeta(ctx, medio, 0.402 * PX, 0.082 * PX, tinta)
    cruzMompox(ctx, medio, 0.655 * PX, 0.098 * PX, tinta.hilo)
  },
})

/** Banner of the trumpet: 27 × 20 cm, lower edge notched in the middle. */
const ESTANDARTE: Diseno = {
  ancho: 1080, alto: 800,
  color: { fondo: '#3f1168', hilo: '#dca53c', sombra: '#2f0b50' },
  dibujar(ctx, tinta) {
    ctx.strokeStyle = tinta.hilo
    ctx.lineWidth = 44
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(0, 800)
    ctx.lineTo(540, 600)
    ctx.lineTo(1080, 800)
    ctx.lineTo(1080, 0)
    ctx.stroke()
    laurel(ctx, 540, 300, 470, tinta.hilo)
    cruzMompox(ctx, 540, 285, 235, tinta.hilo)
  },
}

/** Varnished board of the matraca, with the grain along its height. */
const TABLA: Diseno = {
  ancho: 384, alto: 640,
  color: { fondo: '#6e2412', hilo: '#8c361b', sombra: '#431207' },
  dibujar(ctx, tinta) {
    for (let i = 0; i < 90; i++) {
      const x = (i * 97.3) % 384
      const onda = 8 + ((i * 31) % 17)
      ctx.strokeStyle = i % 3 ? tinta.sombra : tinta.hilo
      ctx.globalAlpha = 0.1 + ((i * 13) % 10) / 45
      ctx.lineWidth = 1 + (i % 4)
      ctx.beginPath()
      for (let y = 0; y <= 640; y += 20) ctx.lineTo(x + Math.sin(y / 120 + i * 0.35) * onda, y)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  },
}

function textura({ ancho, alto, dibujar }: Diseno, tinta: Tinta, relieve: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = ancho
  canvas.height = alto
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = tinta.fondo
  ctx.fillRect(0, 0, ancho, alto)
  dibujar(ctx, tinta, relieve)
  const texture = new CanvasTexture(canvas)
  texture.flipY = false // glTF convention
  texture.anisotropy = 8
  if (!relieve) texture.colorSpace = SRGBColorSpace
  return texture
}

const DISENOS = {
  cinta: () => CINTA,
  banda,
  estandarte: () => ESTANDARTE,
  tabla: () => TABLA,
}
export type Bordado = keyof typeof DISENOS

/** Colour and relief of a design, as material properties. */
export function bordado(nombre: Bordado, emblema: Emblema) {
  const diseno = DISENOS[nombre](emblema)
  return { map: textura(diseno, diseno.color, false), bumpMap: textura(diseno, RELIEVE, true) }
}
