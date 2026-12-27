/** Hands a picture made on this device to its owner: into the phone's own share sheet where there is one, or else as a download. */
export async function giveFile(file: File): Promise<void> {
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      return await navigator.share({ files: [file] })
    } catch (e) {
      // Closing the sheet is an answer. Anything else is not.
      if ((e as Error).name === 'AbortError') return
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

/** A canvas as a PNG file. */
export const asPng = (c: HTMLCanvasElement, name: string): Promise<File> =>
  new Promise((done, fail) => c.toBlob((b) => (b ? done(new File([b], name, { type: 'image/png' })) : fail(new Error('no picture'))), 'image/png'))
