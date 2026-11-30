/// <reference types="node" />
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fromByteArray } from 'base64-js'
import { encode } from 'jpeg-js'
import symbols from './fixtures/barcode-symbols.json'
import { decodeBarcodePhotoJpeg } from '../src/lib/decodeBarcodePhoto'

// Independent BWIPP encodings are rasterized and JPEG-compressed here, so these
// tests exercise real image decoding rather than mocking the barcode reader.
type SymbolPlacement = { index: number; x: number; y: number; height: number }
function photo(placements: SymbolPlacement[], rotation = 0): string {
  let width = 1050
  let height = 480
  let data = new Uint8Array(width * height * 4).fill(255)
  for (const symbol of placements) {
    let x = symbol.x
    const runs = symbols.fixtures[symbol.index].runs
    for (let run = 0; run < runs.length; run++) {
      const runWidth = runs[run] * 3
      if (run % 2 === 0) {
        for (let y = symbol.y; y < symbol.y + symbol.height; y++) {
          for (let dx = 0; dx < runWidth; dx++) {
            const offset = (y * width + x + dx) * 4
            data[offset] = data[offset + 1] = data[offset + 2] = 20
          }
        }
      }
      x += runWidth
    }
  }
  for (let turn = 0; turn < rotation / 90; turn++) {
    const rotated = new Uint8Array(data.length)
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const source = (y * width + x) * 4
        const target = (x * height + height - y - 1) * 4
        rotated.set(data.subarray(source, source + 4), target)
      }
    }
    data = rotated
    const previousWidth = width
    width = height
    height = previousWidth
  }
  return fromByteArray(encode({ width, height, data }, 85).data)
}

for (const [index, fixture] of symbols.fixtures.entries()) {
  test(`photo decoding ${fixture.expected ? 'reads' : 'rejects'} ${fixture.format} ${fixture.text}`, async () => {
    const barcodes = await decodeBarcodePhotoJpeg(photo([{ index, x: 60, y: 100, height: 180 }]))
    assert.deepEqual(barcodes, fixture.expected ? [fixture.expected] : [])
  })
}

for (const rotation of [90, 180, 270]) {
  test(`reads a product barcode rotated ${rotation} degrees`, async () => {
    assert.deepEqual(await decodeBarcodePhotoJpeg(photo([{ index: 0, x: 60, y: 100, height: 180 }], rotation)), ['074904201719'])
  })
}

test('finds a barcode away from the center of the photo', async () => {
  assert.deepEqual(await decodeBarcodePhotoJpeg(photo([{ index: 0, x: 650, y: 410, height: 36 }])), ['074904201719'])
})

test('reports adjacent distinct barcodes so lookup cannot pick an arbitrary product', async () => {
  const result = await decodeBarcodePhotoJpeg(photo([
    { index: 0, x: 60, y: 100, height: 180 },
    { index: 1, x: 550, y: 100, height: 180 },
  ]))
  assert.deepEqual(new Set(result), new Set(['074904201719', '5901234123457']))
})

test('reports distinct barcodes on different rows of the photo', async () => {
  const result = await decodeBarcodePhotoJpeg(photo([
    { index: 0, x: 60, y: 40, height: 100 },
    { index: 2, x: 60, y: 320, height: 100 },
  ]))
  assert.deepEqual(new Set(result), new Set(['074904201719', '96385074']))
})

test('repeated copies of one barcode still identify a single product', async () => {
  assert.deepEqual(await decodeBarcodePhotoJpeg(photo([
    { index: 0, x: 60, y: 100, height: 180 },
    { index: 0, x: 550, y: 100, height: 180 },
  ])), ['074904201719'])
})

test('a photo with no barcode returns no matches', async () => {
  assert.deepEqual(await decodeBarcodePhotoJpeg(photo([])), [])
})

test('corrupt image data rejects so the screen can offer a retry', async () => {
  await assert.rejects(decodeBarcodePhotoJpeg(fromByteArray(new Uint8Array([1, 2, 3, 4]))))
})

test('leaving the screen cancels decoding before and during image scanning', async () => {
  const encoded = photo([])
  const controller = new AbortController()
  controller.abort()
  await assert.rejects(decodeBarcodePhotoJpeg(encoded, controller.signal), /cancelled/)
  const duringScan = new AbortController()
  const pending = decodeBarcodePhotoJpeg(encoded, duringScan.signal)
  duringScan.abort()
  await assert.rejects(pending, /cancelled/)
})

test('decodes without a Node Buffer global, as required on phones', async () => {
  const encoded = photo([{ index: 0, x: 60, y: 100, height: 180 }])
  const nodeBuffer = globalThis.Buffer
  try {
    Reflect.deleteProperty(globalThis, 'Buffer')
    assert.deepEqual(await decodeBarcodePhotoJpeg(encoded), ['074904201719'])
  } finally {
    globalThis.Buffer = nodeBuffer
  }
})
