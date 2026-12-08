import { useEffect, useRef, useState } from 'react'
import { Box, CircularProgress, Typography } from '@mui/material'
import { Camera, WifiOff } from 'lucide-react'
import { apiBlob } from './api'
import { previewDelay, previewInterval, sameFrame } from './previewTiming'

export type PreviewStatus = 'loading' | 'live' | 'reconnecting' | 'offline'
type Frame = { cameraId: string; url: string }
export function CameraPreview({ cameraId, label, token, fps, overlay, onStatusChange }: {
  cameraId: string; label: string; token: string; fps: number | 'auto'; overlay: boolean
  onStatusChange?: (id: string, status: PreviewStatus) => void
}) {
  const [frame, setFrame] = useState<Frame | null>(null)
  const [actualFps, setActualFps] = useState(0)
  const [status, setStatus] = useState<PreviewStatus>('loading')
  const [staleSeconds, setStaleSeconds] = useState(0)
  const freshness = useRef({ cameraId, started: 0, received: 0 })
  const displayed = frame?.cameraId === cameraId ? frame : null
  useEffect(() => { onStatusChange?.(cameraId, status) }, [cameraId, status, onStatusChange])
  useEffect(() => () => { if (frame) URL.revokeObjectURL(frame.url) }, [frame])
  useEffect(() => {
    if (!freshness.current.started || freshness.current.cameraId !== cameraId) freshness.current = { cameraId, started: performance.now(), received: 0 }
    let disposed = false
    let timer: ReturnType<typeof setTimeout>
    let request: AbortController | null = null
    let failures = 0
    let interval = 125
    let previous: Uint8Array | null = null
    let counted = 0
    let measuredAt = performance.now()
    const tick = () => {
      const age = performance.now() - (freshness.current.received || freshness.current.started)
      setStaleSeconds(Math.floor(age / 1000))
      setStatus(age >= 15000 ? 'offline' : age >= 1200 ? (freshness.current.received ? 'reconnecting' : 'loading') : freshness.current.received ? 'live' : 'loading')
    }
    const clock = setInterval(tick, 250)
    tick()
    async function nextFrame() {
      const startedAt = performance.now()
      const controller = new AbortController()
      request = controller
      const timeout = setTimeout(() => controller.abort(), 2500)
      let candidate: string | null = null
      try {
        const blob = await apiBlob(`/api/v1/camera-nodes/${cameraId}/frame?overlay=${overlay}`, token, controller.signal)
        const bytes = new Uint8Array(await blob.arrayBuffer())
        const duplicate = sameFrame(previous, bytes)
        if (fps === 'auto') interval = previewInterval(interval, duplicate)
        if (!duplicate) {
          candidate = URL.createObjectURL(blob)
          const image = new Image()
          image.src = candidate
          await image.decode()
        }
        if (!disposed) {
          if (candidate) {
            previous = bytes
            setFrame({ cameraId, url: candidate })
            candidate = null
            counted += 1
          }
          freshness.current.received = performance.now()
          failures = 0
          tick()
          const now = performance.now()
          if (now - measuredAt >= 1000) {
            setActualFps(counted * 1000 / (now - measuredAt))
            measuredAt = now
            counted = 0
          }
        }
      } catch {
        failures += 1
        if (!disposed) tick()
      } finally {
        if (candidate) URL.revokeObjectURL(candidate)
        clearTimeout(timeout)
        if (!disposed) timer = setTimeout(() => void nextFrame(),
          previewDelay(fps === 'auto' ? interval : 1000 / fps, performance.now() - startedAt, failures))
      }
    }
    void nextFrame()
    return () => { disposed = true; clearInterval(clock); clearTimeout(timer); request?.abort() }
  }, [cameraId, token, fps, overlay])
  const waiting = status !== 'live'
  return <Box className="cameraPreview" role="group" aria-label={`${label} live camera`} data-status={status} aria-busy={waiting}>
    {displayed ? <img className="cameraStream" src={displayed.url} alt={`${label}${waiting ? ' - last received frame' : ' live camera'}`} /> : (
      <Box className="snapshotPlaceholder"><Camera size={32} /><Typography>Connecting to camera</Typography></Box>
    )}
    {waiting && <Box className="previewConnectionOverlay">
      <Box className="previewConnectionMessage" role="status" aria-live="polite">
        {status === 'offline' ? <WifiOff size={26} /> : <CircularProgress size={28} color="inherit" aria-label="Reconnecting camera" />}
        <Typography variant="body2" sx={{ fontWeight: 600 }}>{status === 'offline' ? 'Camera connection lost' : displayed ? 'Reconnecting preview' : 'Connecting to camera'}</Typography>
        {displayed && <Typography variant="caption" aria-hidden="true">Last frame {staleSeconds}s ago - not live</Typography>}
        {status === 'offline' && <Typography variant="caption">Check connection and power. Retrying automatically.</Typography>}
      </Box>
    </Box>}
    {!waiting && displayed && <Typography component="span" className="previewFps">
      {fps === 'auto' ? 'Auto' : 'Preview'} / {actualFps.toFixed(1)} FPS
    </Typography>}
  </Box>
}
