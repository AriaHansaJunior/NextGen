/**
 * NextGen — QR Code Rendering & Browser Camera Scanner Helpers (S6)
 *
 * Uses `qrcode` for scannable QR image generation and `html5-qrcode`
 * for mobile/desktop camera scanning with explicit permission error handling.
 */

import QRCode from 'qrcode'
import { Html5Qrcode } from 'html5-qrcode'

let activeScanner = null

export async function renderQrDataUrl(payload, options = {}) {
  return QRCode.toDataURL(payload, {
    width: options.width ?? 280,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#141414',
      light: '#ffffff',
    },
  })
}

export function mapCameraError(err) {
  const text = String(err?.message ?? err ?? '').toLowerCase()
  if (text.includes('notallowed') || text.includes('permission')) {
    return 'Camera permission was denied. Allow camera access in your browser settings and try again.'
  }
  if (text.includes('notfound') || text.includes('no camera')) {
    return 'No camera was detected on this device.'
  }
  if (text.includes('notreadable') || text.includes('in use')) {
    return 'Camera is currently in use by another application.'
  }
  return 'Could not start camera scanner on this device.'
}

export async function stopQrScanner() {
  if (!activeScanner) return
  const instance = activeScanner
  activeScanner = null
  try {
    if (instance.isScanning) {
      await instance.stop()
    }
    await instance.clear()
  } catch {
    // Safe cleanup when dialog closes mid-scan
  }
}

export async function startQrScanner(elementId, onDecode, onError) {
  await stopQrScanner()
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    throw new Error('Camera API is not supported in this browser.')
  }

  const scanner = new Html5Qrcode(elementId)
  activeScanner = scanner
  try {
    await scanner.start(
      { facingMode: 'environment' },
      { fps: 10, aspectRatio: 4 / 3 },
      async decodedText => {
        await stopQrScanner()
        onDecode(decodedText)
      },
      () => {
        // Ignore per-frame decode misses while scanning
      },
    )

    // Mirror preview for front camera / laptop webcam; keep rear camera un-mirrored
    const container = document.getElementById(elementId)
    const video = container?.querySelector('video')
    const track = video?.srcObject?.getVideoTracks?.()?.[0]
    if (video && track) {
      const settings = track.getSettings?.() || {}
      const label = String(track.label || '').toLowerCase()
      const isRearCamera = settings.facingMode === 'environment' || /\b(back|rear|environment)\b/.test(label)
      video.style.transform = isRearCamera ? '' : 'scaleX(-1)'
    }
  } catch (err) {
    activeScanner = null
    const friendly = new Error(mapCameraError(err))
    if (onError) onError(friendly)
    throw friendly
  }
}
