import type { ProjectFile } from '../types.ts'
import { safePath } from './vfs.ts'

// A ZIP writer without compression. Source projects are small, the output is byte-for-byte
// reproducible, and it saves shipping a library. Limits: 65,535 files and 4 GB.
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1
  return n
})
export function crc32(bytes: Uint8Array) {
  let crc = -1
  for (const byte of bytes) crc = TABLE[(crc ^ byte) & 255] ^ (crc >>> 8)
  return (crc ^ -1) >>> 0
}
// 1980-01-01, the first date the format can store. A real clock would break reproducibility.
const DATE = 0x21

type Field = [bytes: 2 | 4, value: number]
function record(size: number, fields: Field[]) {
  const view = new DataView(new ArrayBuffer(size))
  let at = 0
  for (const [bytes, value] of fields) {
    if (bytes === 2) view.setUint16(at, value, true)
    else view.setUint32(at, value, true)
    at += bytes
  }
  return new Uint8Array(view.buffer)
}

export const bytesOf = (base64: string) => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
export function buildZip(root: string, files: Pick<ProjectFile, 'path' | 'content' | 'executable' | 'binary'>[]) {
  if (!safePath(root) || root.includes('/')) throw Error('Unsafe root folder: ' + root)
  const encoder = new TextEncoder()
  const body: Uint8Array[] = []
  const directory: Uint8Array[] = []
  const seen = new Set<string>()
  let offset = 0
  let directorySize = 0
  for (const { path, content, executable, binary } of files) {
    const full = root + '/' + path
    if (!safePath(full) || seen.has(full.toLowerCase())) throw Error('Unsafe or duplicate path: ' + path)
    seen.add(full.toLowerCase())
    const name = encoder.encode(full)
    const data = binary ? bytesOf(content) : encoder.encode(content)
    const crc = crc32(data)
    // Shared by both headers: flags (UTF-8 names), method (stored), time, date, crc, sizes, name.
    const common: Field[] = [
      [2, 0x800], [2, 0], [2, 0], [2, DATE], [4, crc], [4, data.length], [4, data.length], [2, name.length], [2, 0],
    ]
    body.push(record(30, [[4, 0x04034b50], [2, 20], ...common]), name, data)
    const mode = (executable ? 0o100755 : 0o100644) * 0x10000
    directory.push(
      // "Made by Unix" lets extractors restore the executable bit of mvnw and gradlew.
      record(46, [[4, 0x02014b50], [2, 0x314], [2, 20], ...common, [2, 0], [2, 0], [2, 0], [4, mode], [4, offset]]),
      name,
    )
    offset += 30 + name.length + data.length
    directorySize += 46 + name.length
  }
  const end = record(22, [
    [4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, directorySize], [4, offset], [2, 0],
  ])
  const zip = new Uint8Array(offset + directorySize + 22)
  let at = 0
  for (const part of [...body, ...directory, end]) {
    zip.set(part, at)
    at += part.length
  }
  return zip
}
