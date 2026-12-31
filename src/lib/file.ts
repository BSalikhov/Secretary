import { keyOf } from './dates'
import { exportBackup } from './store'

const LAST = 'secretary.lastBackup'
export const lastBackup = () => Number(localStorage.getItem(LAST))

export async function saveBackup() {
  const name = `secretary-${keyOf('day', new Date())}.json`
  const file = new File([exportBackup()], name, { type: 'application/json' })
  // Apps installed on an iPhone can't download files, but can share them to Files.
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] })
  } else {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name })
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
  }
  localStorage.setItem(LAST, String(Date.now()))
}
