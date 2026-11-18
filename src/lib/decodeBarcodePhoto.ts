import {
  BarcodeFormat,
  BinaryBitmap,
  BitArray,
  DecodeHintType,
  HybridBinarizer,
  MultiFormatOneDReader,
  NotFoundException,
  RGBLuminanceSource,
} from '@zxing/library'
import { toByteArray } from 'base64-js'
import { decode } from 'jpeg-js'
import { normalizeBarcode } from './barcode'

// Keep CPU and memory use bounded on phones. The native image loader resizes
// photos to this limit before handing their pixels to the JavaScript decoder.
export const barcodePhotoMaxDimension = 1600

export function checkPhotoReadingCancelled(signal?: AbortSignal) {
  if (signal?.aborted) throw new Error('Barcode photo reading was cancelled.')
}

/** Reads up to two distinct product codes, so ambiguous photos require a retry. */
export async function decodeBarcodePhotoJpeg(base64: string, signal?: AbortSignal): Promise<string[]> {
  checkPhotoReadingCancelled(signal)
  const image = decode(toByteArray(base64), {
    useTArray: true,
    formatAsRGBA: false,
    maxResolutionInMP: 3,
    maxMemoryUsageInMB: 96,
  })
  let luminances = new Uint8ClampedArray(image.width * image.height)
  for (let pixel = 0, offset = 0; pixel < luminances.length; pixel++, offset += 3) {
    luminances[pixel] = (image.data[offset] + 2 * image.data[offset + 1] + image.data[offset + 2]) / 4
  }

  const hints = new Map<DecodeHintType, unknown>([
    [DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.ITF]],
    [DecodeHintType.ALLOWED_LENGTHS, [14]],
  ])
  const reader = new MultiFormatOneDReader(hints)
  const found = new Set<string>()
  let width = image.width
  let height = image.height
  try {
    // Horizontal and vertical scan lines, in both directions, cover all four
    // right-angle orientations without relying on browser canvas APIs.
    for (let orientation = 0; orientation < 2; orientation++) {
      const bitmap = new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(luminances, width, height)))
      const step = Math.max(1, Math.floor(height / 80))
      let lines = 0
      let originalRow = new BitArray(width)
      for (let y = Math.floor(step / 2); y < height; y += step) {
        // Yield regularly so Back/cancel and the reading indicator can respond.
        if (lines++ % 8 === 0) await new Promise<void>(resolve => setTimeout(resolve, 0))
        checkPhotoReadingCancelled(signal)
        try {
          originalRow = bitmap.getBlackRow(y, originalRow)
        } catch (error) {
          if (error instanceof NotFoundException) continue
          throw error
        }
        for (const reverse of [false, true]) {
          const row = originalRow.clone()
          if (reverse) row.reverse()
          // Remove each decoded symbol from this row to find adjacent symbols,
          // as well as symbols positioned on different rows of the photo.
          for (let symbol = 0; symbol < 4; symbol++) {
            let result
            try {
              result = reader.decodeRow(y, row, hints)
            } catch (error) {
              if (error instanceof NotFoundException) break
              throw error
            }
            const barcode = normalizeBarcode(result.getText())
            if (barcode) found.add(barcode)
            if (found.size > 1) return [...found]
            const points = result.getResultPoints()
            if (!points || points.length < 2) break
            const start = Math.min(...points.map(point => point.getX()))
            const end = Math.max(...points.map(point => point.getX()))
            // Result points are inside the guard bars, so clear those too.
            const padding = Math.ceil((end - start) * 0.05)
            const left = Math.max(0, Math.floor(start - padding))
            const right = Math.min(width - 1, Math.ceil(end + padding))
            if (left >= right) break
            for (let x = left; x <= right; x++) {
              if (row.get(x)) row.flip(x)
            }
          }
        }
      }
      if (orientation === 0) {
        const rotated = new Uint8ClampedArray(luminances.length)
        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) rotated[x * height + height - y - 1] = luminances[y * width + x]
        }
        luminances = rotated
        const previousWidth = width
        width = height
        height = previousWidth
      }
    }
    return [...found]
  } finally {
    reader.reset()
  }
}
