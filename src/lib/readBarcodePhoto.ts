import { ImageManipulator, SaveFormat, type ImageRef } from 'expo-image-manipulator'
import { barcodePhotoMaxDimension, checkPhotoReadingCancelled, decodeBarcodePhotoJpeg } from './decodeBarcodePhoto'

/** Converts local HEIC/PNG/JPEG photos to bounded JPEG pixels for the decoder. */
export async function readBarcodePhoto(photoUri: string, signal?: AbortSignal): Promise<string[]> {
  checkPhotoReadingCancelled(signal)
  const context = ImageManipulator.manipulate(photoUri, {
    maxWidth: barcodePhotoMaxDimension,
    maxHeight: barcodePhotoMaxDimension,
  })
  let image: ImageRef | undefined
  try {
    image = await context.renderAsync()
    checkPhotoReadingCancelled(signal)
    // Load options can downsample approximately; enforce the exact pixel bound
    // before allocating the JPEG decoder's JavaScript buffers.
    if (Math.max(image.width, image.height) > barcodePhotoMaxDimension) {
      context.resize(image.width >= image.height
        ? { width: barcodePhotoMaxDimension }
        : { height: barcodePhotoMaxDimension })
      image.release()
      image = undefined
      image = await context.renderAsync()
      checkPhotoReadingCancelled(signal)
    }
    const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 1, base64: true })
    checkPhotoReadingCancelled(signal)
    if (!saved.base64) throw new Error('The selected photo could not be prepared for barcode reading.')
    return await decodeBarcodePhotoJpeg(saved.base64, signal)
  } finally {
    image?.release()
    context.release()
  }
}
