// Turns a picture file into a small data URL. Nothing is uploaded.
import { crc32 } from '../generator/core/zip.ts'
import { LIMITS } from '../generator/core/validate.ts'

export interface Picture {
  id: string
  data: string
}
const idOf = (data: string) => crc32(new TextEncoder().encode(data)).toString(16).padStart(8, '0')
const toPicture = (data: string): Picture => ({ id: idOf(data), data })
// Drawing the picture again also removes the place and the camera that photos carry.
export async function readPicture(file: Blob, { size = 1600, square = false } = {}): Promise<Picture> {
  const image = new Image()
  image.src = URL.createObjectURL(file)
  try {
    await image.decode()
    // An SVG may have no size of its own.
    const width = image.naturalWidth || size
    const height = image.naturalHeight || size
    for (let limit = size; limit >= 64; limit = Math.round(limit * 0.75)) {
      const scale = Math.min(1, limit / Math.max(width, height))
      const canvas = document.createElement('canvas')
      const [w, h] = [Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale))]
      canvas.width = square ? Math.max(w, h) : w
      canvas.height = square ? Math.max(w, h) : h
      canvas.getContext('2d')!.drawImage(image, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h)
      // Safari cannot write WebP and answers with a PNG.
      const data = square ? canvas.toDataURL('image/png') : canvas.toDataURL('image/webp', 0.86)
      if (data.length <= LIMITS.imageSize) return toPicture(data)
    }
    throw Error('The picture stays too large')
  } finally {
    URL.revokeObjectURL(image.src)
  }
}
// The picture that link previews show: the name and the description on the colours of the theme.
export function drawShareImage({ name, description, colors }: { name: string; description: string; colors: Record<'canvas' | 'text' | 'muted' | 'accent', string> }): Picture {
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 630
  const pen = canvas.getContext('2d')!
  pen.fillStyle = colors.canvas
  pen.fillRect(0, 0, 1200, 630)
  pen.fillStyle = colors.accent
  pen.fillRect(80, 96, 96, 12)
  const write = (text: string, top: number, size: number, weight: number, color: string, most: number) => {
    pen.fillStyle = color
    pen.font = `${weight} ${size}px "Be Vietnam Pro", system-ui, sans-serif`
    const lines: string[] = []
    for (const word of text.split(/[\s]+|(?<=-)/)) {
      const last = lines.at(-1)
      const longer = last === undefined ? word : last + (last.endsWith('-') ? '' : ' ') + word
      if (last === undefined || pen.measureText(longer).width > 1040) lines.push(word)
      else lines[lines.length - 1] = longer
    }
    if (lines.length > most) lines.splice(most, Infinity, lines[most - 1] === undefined ? '' : '…')
    lines.slice(0, most).forEach((line, i) => pen.fillText(i === most - 1 && lines.length > most ? line + '…' : line, 80, top + i * size * 1.25))
    return top + Math.min(lines.length, most) * size * 1.25
  }
  const below = write(name, 236, 88, 700, colors.text, 2)
  if (description) write(description, below + 16, 38, 400, colors.muted, 3)
  return toPicture(canvas.toDataURL('image/png'))
}
export const pickFile = (accept: string) =>
  new Promise<File | null>((done) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = accept
    input.onchange = () => done(input.files?.[0] ?? null)
    input.oncancel = () => done(null)
    input.click()
  })
