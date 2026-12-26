import '@fontsource/unifrakturcook/latin-700.css'
import '@fontsource-variable/playfair-display/wght.css'
import { CanvasTexture, SRGBColorSpace } from 'three'

/** The Daily Scoop's front page, in pixels. The clean page and the fact-checked one line up exactly. */
export const PAGE = { width: 900, height: 920 }

/** Where the notes are on the checked page. */
export const NOTES = [
  { x: 205, y: 312, words: 'SAYS WHO?', color: '#e0392b', tilt: -0.06 },
  { x: 240, y: 588, words: '412 SAY SO', color: '#1c56c4', tilt: 0.05 },
  { x: 665, y: 560, words: 'VERIFIED', color: '#1f9d55', tilt: -0.05 },
]

const PAPER = '#ebe5d6'
const INK = '#231f1b'
const BLACKLETTER = 'UnifrakturCook, serif'
const SERIF = '"Playfair Display Variable", Georgia, serif'

const MARGIN = 34
const COLUMNS = 4
const GUTTER = 20
const COLUMN = (PAGE.width - MARGIN * 2 - GUTTER * (COLUMNS - 1)) / COLUMNS
const columnX = (i: number) => MARGIN + i * (COLUMN + GUTTER)
const PHOTO = { x: MARGIN, y: 350, width: COLUMN * 2 + GUTTER, height: 290 }

const STORY = `A local dog is a good boy, sources confirmed on Monday. The claim was first made at breakfast, by a
person holding a biscuit, and has been repeated about forty times a day since. This newspaper sent a reporter to find
out more. The dog met our reporter at the gate, sat down without being asked, and offered a paw. It then offered the
other paw. Neighbors were quick to agree. One called the dog a very good boy. Another asked who was a good boy, and
appeared to know the answer already. In all, 412 people came forward. Only the cat declined to comment. Our reporter
also looked into an incident last spring involving a sandwich. The sandwich had been left on a low table, with nobody
watching, for nearly a minute. Experts agree that this was not the dog’s fault. A missing slipper was later found in the
garden, where the dog had been keeping it safe. Records show that the dog has guarded the house from the mail every day
for six years, and that the mail has always left. Asked directly whether he was a good boy, the dog wagged his tail, ran
in a circle and fell over. We consider this a yes. The dog was then told the news. He was very happy to hear it, as he
had been every other time. He plans to spend the rest of the week asleep in a patch of sun, and will take questions
after dinner. The cat has since
asked for a recount, which is ongoing. `
const DUCK_STORY = `A software bug that baffled engineers for nine days was solved on Thursday by a rubber duck, who
listened to the whole problem and said nothing. Colleagues describe the duck as patient, yellow and an excellent
listener. It has been promoted twice. Asked how it does it, the duck looked straight ahead. `

type Ctx = CanvasRenderingContext2D

function paint(ctx: Ctx, checked: boolean) {
  const { width, height } = PAGE
  const write = (
    words: string,
    x: number,
    y: number,
    font: string,
    align: CanvasTextAlign = 'center',
    max?: number,
  ) => {
    ctx.font = font
    ctx.textAlign = align
    ctx.fillText(words, x, y, max)
  }
  const rule = (y: number, thickness: number, x = MARGIN, length = width - MARGIN * 2) =>
    ctx.fillRect(x, y, length, thickness)

  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, width, height)
  if (checked) {
    ctx.fillStyle = '#ffe14d'
    ctx.fillRect(MARGIN - 6, 206, width - MARGIN * 2 + 12, 78)
    ctx.fillRect(columnX(2) - 5, 590, COLUMN + 10, 52)
  }

  ctx.fillStyle = INK
  const small = `600 17px ${SERIF}`
  write('Vol. XCIX, No. 404', MARGIN, 34, small, 'left')
  write('All the News That Compiles', width / 2, 34, `600 17px ${SERIF}`)
  write('Price: 4 cents', width - MARGIN, 34, small, 'right')
  write('The Daily Scoop', width / 2, 138, `700 122px ${BLACKLETTER}`)
  rule(160, 4)
  rule(167, 1.5)
  write('CAREER ISLAND', MARGIN, 188, small, 'left')
  write('MONDAY MORNING EDITION', width / 2, 188, small)
  write('MOSTLY SUNNY', width - MARGIN, 188, small, 'right')
  rule(198, 1.5)

  write('Local Dog Is a Good Boy', width / 2, 267, `900 78px ${SERIF}`, 'center', width - MARGIN * 2)
  write('Cat Declines to Comment', width / 2, 316, `600 30px ${SERIF}`)
  rule(332, 1.5)

  photograph(ctx)
  ctx.fillStyle = INK
  write(
    'The dog in question, moments before a biscuit.',
    MARGIN,
    PHOTO.y + PHOTO.height + 20,
    `500 15px ${SERIF}`,
    'left',
  )

  const dogStory = createStory(STORY)
  setColumn(ctx, dogStory, columnX(0), 690, 895)
  setColumn(ctx, dogStory, columnX(1), 690, 895)
  setColumn(ctx, dogStory, columnX(2), 365, 895)
  setColumn(ctx, dogStory, columnX(3), 365, 570)
  rule(584, 3, columnX(3), COLUMN)
  write('Duck Solves', columnX(3), 614, `800 31px ${SERIF}`, 'left', COLUMN)
  write('Bug, Says', columnX(3), 646, `800 31px ${SERIF}`, 'left', COLUMN)
  write('Nothing', columnX(3), 678, `800 31px ${SERIF}`, 'left', COLUMN)
  setColumn(ctx, createStory(DUCK_STORY), columnX(3), 706, 895)
  // Hairlines between the columns.
  ctx.fillStyle = '#8b8378'
  ctx.fillRect(columnX(1) - GUTTER / 2, 676, 1.5, 222)
  ctx.fillRect(columnX(2) - GUTTER / 2, 350, 1.5, 548)
  ctx.fillRect(columnX(3) - GUTTER / 2, 350, 1.5, 548)

  creases(ctx)
  if (checked) for (const n of NOTES) sticker(ctx, n)
}

/** Words that keep their place from one column to the next, and start over when they run out. */
function createStory(text: string) {
  const words = text.trim().split(/\s+/)
  let i = 0
  return { peek: () => words[i % words.length], next: () => words[i++ % words.length] }
}

/** Justified text from `top` to `bottom`. */
function setColumn(ctx: Ctx, story: ReturnType<typeof createStory>, x: number, top: number, bottom: number) {
  ctx.font = `500 17px ${SERIF}`
  ctx.textAlign = 'left'
  for (let y = top; y <= bottom; y += 20) {
    const line = [story.next()]
    while (ctx.measureText([...line, story.peek()].join(' ')).width <= COLUMN) line.push(story.next())
    const inked = line.reduce((sum, word) => sum + ctx.measureText(word).width, 0)
    const gap = line.length > 1 ? (COLUMN - inked) / (line.length - 1) : 0
    let left = x
    for (const word of line) {
      ctx.fillText(word, left, y)
      left += ctx.measureText(word).width + gap
    }
  }
}

/** A portrait of the dog, printed as black dots of different sizes. */
function photograph(ctx: Ctx) {
  const { x, y, width, height } = PHOTO
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const photo = canvas.getContext('2d', { willReadFrequently: true })!
  const light = photo.createLinearGradient(0, 0, width, height)
  light.addColorStop(0, '#f4f4f4')
  light.addColorStop(1, '#777777')
  photo.fillStyle = light
  photo.fillRect(0, 0, width, height)
  const blob = (color: string, x: number, y: number, rx: number, ry: number, tilt = 0) => {
    photo.fillStyle = color
    photo.beginPath()
    photo.ellipse(x, y, rx, ry, tilt, 0, Math.PI * 2)
    photo.fill()
  }
  // Shoulders and chest, with a collar and tag.
  blob('#6e6e6e', 203, 300, 112, 88)
  blob('#f2f2f2', 203, 300, 52, 72)
  blob('#1c1c1c', 203, 214, 66, 22)
  blob('#ffffff', 203, 244, 15, 15)
  // Head, with a pale stripe down to the muzzle.
  blob('#7a7a7a', 203, 118, 88, 92)
  blob('#f6f6f6', 203, 84, 19, 62)
  blob('#fafafa', 203, 160, 57, 44)
  // Ears flop down over the sides.
  blob('#1e1e1e', 112, 112, 30, 72, 0.22)
  blob('#1e1e1e', 294, 112, 30, 72, -0.22)
  for (const side of [-1, 1]) {
    blob('#0c0c0c', 203 + side * 41, 106, 14, 17)
    blob('#ffffff', 203 + side * 41 + 5, 99, 5, 5)
  }
  // Tongue, mouth and nose.
  blob('#8c8c8c', 203, 196, 17, 25)
  photo.strokeStyle = '#141414'
  photo.lineWidth = 6
  photo.lineCap = 'round'
  photo.beginPath()
  photo.arc(182, 165, 21, 0.15, Math.PI * 0.8)
  photo.moveTo(203 + 21 + 21 * Math.cos(Math.PI * 0.2), 165 + 21 * Math.sin(Math.PI * 0.2))
  photo.arc(224, 165, 21, Math.PI * 0.2, Math.PI * 0.95)
  photo.stroke()
  blob('#0c0c0c', 203, 141, 24, 17)
  blob('#d0d0d0', 196, 134, 7, 4)

  const { data } = photo.getImageData(0, 0, width, height)
  ctx.fillStyle = '#dcd6c8'
  ctx.fillRect(x, y, width, height)
  ctx.fillStyle = INK
  const pitch = 5
  for (let row = 0; row * pitch < height; row++) {
    for (let px = row % 2 ? pitch / 2 : 0; px < width; px += pitch) {
      const dark = 1 - data[(row * pitch * width + Math.floor(px)) * 4] / 255
      ctx.beginPath()
      ctx.arc(x + px, y + row * pitch, Math.min(pitch * 0.72, Math.sqrt(dark) * pitch * 0.66), 0, Math.PI * 2)
      ctx.fill()
    }
  }
  // Trims the dots that spill over the edge.
  ctx.strokeStyle = PAPER
  ctx.lineWidth = 8
  ctx.strokeRect(x - 4, y - 4, width + 8, height + 8)
  ctx.strokeStyle = INK
  ctx.lineWidth = 2
  ctx.strokeRect(x, y, width, height)
}

/** It has been folded in four: each fold catches the light on one side and shades the other. */
function creases(ctx: Ctx) {
  const { width, height } = PAGE
  const fold = (x0: number, y0: number, x1: number, y1: number) => {
    const shade = ctx.createLinearGradient(x0, y0, x1, y1)
    shade.addColorStop(0, 'rgb(60 45 25 / 0)')
    shade.addColorStop(0.49, 'rgb(60 45 25 / 0.12)')
    shade.addColorStop(0.5, 'rgb(255 255 255 / 0.28)')
    shade.addColorStop(1, 'rgb(255 255 255 / 0)')
    ctx.fillStyle = shade
    ctx.fillRect(0, 0, width, height)
  }
  fold(0, height / 2 - 60, 0, height / 2 + 60)
  fold(width / 2 - 45, 0, width / 2 + 45, 0)
}

function sticker(ctx: Ctx, { x, y, words, color, tilt }: (typeof NOTES)[number]) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(tilt)
  ctx.font = '700 42px "Fredoka Variable", sans-serif'
  const length = ctx.measureText(words).width + 48
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.roundRect(-length / 2, -38, length, 76, 18)
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(words, 0, 3)
  ctx.restore()
}

export function createPage(checked: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = PAGE.width
  canvas.height = PAGE.height
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  const draw = () => {
    paint(canvas.getContext('2d')!, checked)
    texture.needsUpdate = true
  }
  draw()
  // Again once the fonts have arrived.
  const fonts = ['700 40px UnifrakturCook', '700 40px "Playfair Display Variable"', '700 40px "Fredoka Variable"']
  Promise.all(fonts.map((font) => document.fonts.load(font))).then(draw, () => {})
  return texture
}
