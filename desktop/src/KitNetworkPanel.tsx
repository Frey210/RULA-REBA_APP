import { useEffect, useRef, useState } from 'react'
import { Alert, Box, Button, Checkbox, Chip, Divider, FormControlLabel, LinearProgress, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { Cable, Network, Power, RefreshCw, RotateCcw } from 'lucide-react'
import { apiRequest } from './api'
import type { CameraNode, SessionRecord } from './api'
import type { DiscoveredDevice, KitNetworkStatus } from './types'

type Props = { token: string; cameraNodes: CameraNode[]; refreshData: () => Promise<void> }
type Bridge = {
  kitNetworkStatus: () => Promise<KitNetworkStatus>
  enableKitNetwork: (options: { adapterGuid: string; allowedMacs: string[]; isolatedConfirmed: boolean }) => Promise<KitNetworkStatus>
  disableKitNetwork: () => Promise<KitNetworkStatus>
  discoverKitDevices: (options: { camIds: string[] }) => Promise<DiscoveredDevice[]>
}
type NetworkStatus = {
  ethernet: { mac?: string; address?: string | null }
  ethernet_mode?: { mode: string; pending?: boolean; target?: string }
}
type Migration = { camera: CameraNode; phase: 'cable' | 'watching' | 'recovery' | 'done'; address?: string }
const activeStates = ['preparing', 'running', 'stopping']
const validMac = (value: string) => /^(?:[0-9a-f]{2}:){5}[0-9a-f]{2}$/i.test(value)
  && value !== '00:00:00:00:00:00' && (parseInt(value.slice(0, 2), 16) & 1) === 0
const ipOf = (value?: string | null) => value?.split('/')[0] ?? ''
const recoveryIp = (value: string) => value.startsWith('169.254.')
function dhcpIp(value: string) {
  const parts = value.split('.')
  return parts.length === 4 && parts.every(part => /^\d{1,3}$/.test(part) && Number(part) <= 255)
    && Number(parts[0]) > 0 && Number(parts[0]) < 224 && Number(parts[0]) !== 127 && !recoveryIp(value)
}
const messageOf = (error: unknown) => error instanceof Error ? error.message : 'Kit network command failed. Check the connection and retry.'

export function KitNetworkPanel({ token, cameraNodes, refreshData }: Props) {
  const bridge = window.ergoquipt as (typeof window.ergoquipt & Partial<Bridge>)
  const [status, setStatus] = useState<KitNetworkStatus | null>(null)
  const [adapter, setAdapter] = useState('')
  const [isolated, setIsolated] = useState(false)
  const [selected, setSelected] = useState<string[]>([])
  const [macs, setMacs] = useState<Record<string, string>>({})
  const [allowedMacs, setAllowedMacs] = useState<string[]>([])
  const [staged, setStaged] = useState<string[]>([])
  const [blocked, setBlocked] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [migration, setMigration] = useState<Migration | null>(null)
  const [directSafe, setDirectSafe] = useState(false)
  const life = useRef<AbortController | null>(null)
  const commandLock = useRef(false)
  const candidates = cameraNodes.filter(camera => typeof camera.metadata_json.device_id === 'string' && camera.metadata_json.device_id)
  const cameraKey = candidates.map(camera => camera.id).join(',')
  const pathFor = (camera: CameraNode) => `/api/v1/camera-nodes/${encodeURIComponent(camera.id)}`

  useEffect(() => {
    const controller = new AbortController()
    life.current = controller
    let timer: ReturnType<typeof setTimeout>
    async function read() {
      try {
        const sessions = await apiRequest<SessionRecord[]>('/api/v1/sessions', { signal: controller.signal }, token)
        if (!controller.signal.aborted) setBlocked(sessions.some(session => activeStates.includes(session.status)))
      } catch (err) {
        if (!controller.signal.aborted) { setBlocked(true); setError(messageOf(err)) }
      }
      if (!controller.signal.aborted) timer = setTimeout(() => void read(), 5000)
    }
    void read()
    return () => { controller.abort(); clearTimeout(timer) }
  }, [token])

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        if (!bridge?.kitNetworkStatus) throw new Error('Kit network helper is unavailable. Open the desktop app with the updated helper.')
        const result = await bridge.kitNetworkStatus()
        if (!cancelled) {
          setStatus(result); setAdapter(result.adapter_guid ?? '')
          setAllowedMacs((result.allowed_macs ?? []).map(mac => mac.toLowerCase()))
          if (result.enabled) setIsolated(true)
        }
      } catch (err) { if (!cancelled) setError(messageOf(err)) }
      const entries = await Promise.all(cameraNodes.filter(camera => cameraKey.split(',').includes(camera.id)).map(async camera => {
        try {
          const result = await apiRequest<NetworkStatus>(`${pathFor(camera)}/network/status`, {}, token)
          return [camera.id, result.ethernet.mac?.trim().toLowerCase() ?? ''] as const
        } catch {
          const saved = camera.metadata_json.kit_ethernet
          const inventory = saved && typeof saved === 'object' ? saved as { device_id?: string; mac?: string } : null
          return [camera.id, inventory?.device_id === camera.metadata_json.device_id && validMac(inventory?.mac ?? '') ? inventory!.mac! : ''] as const
        }
      }))
      if (!cancelled) setMacs(Object.fromEntries(entries))
    }
    void load()
    return () => { cancelled = true }
    // Only ownership changes reload the inventory; parent refreshes must not restart migrations.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, cameraKey])

  async function requireIdle(signal: AbortSignal) {
    signal.throwIfAborted()
    const sessions = await apiRequest<SessionRecord[]>('/api/v1/sessions', { signal }, token)
    signal.throwIfAborted()
    const active = sessions.some(session => activeStates.includes(session.status))
    setBlocked(active)
    if (active) throw new Error('Stop all preparing, running or stopping sessions before changing the kit network.')
  }

  async function command(action: (signal: AbortSignal) => Promise<void>) {
    if (commandLock.current || !life.current) return
    const signal = life.current.signal
    commandLock.current = true
    setBusy(true)
    setError('')
    try { await requireIdle(signal); await action(signal) }
    catch (err) { if (!signal.aborted) setError(messageOf(err)) }
    finally { commandLock.current = false; if (!signal.aborted) setBusy(false) }
  }

  async function prepare() {
    await command(async signal => {
      const chosen = candidates.filter(camera => selected.includes(camera.id))
      // Retain authenticated inventory while cables move; staged Pis may already be offline.
      const addresses = chosen.map(camera => {
        const mac = macs[camera.id] ?? ''
        if (!validMac(mac)) throw new Error(`Valid Ethernet MAC required for ${camera.cam_id}. Keep it connected and refresh.`)
        return mac
      })
      if (!isolated || !adapter || !addresses.length || !bridge?.enableKitNetwork) throw new Error('Select cameras, an Ethernet adapter and confirm switch isolation.')
      await requireIdle(signal)
      const result = await bridge.enableKitNetwork({ adapterGuid: adapter, allowedMacs: [...new Set(addresses)], isolatedConfirmed: true })
      signal.throwIfAborted()
      setStatus(result)
      if (result.error || !result.enabled) throw new Error(result.error || 'Kit server did not start. Check the helper and retry.')
      setAllowedMacs(addresses)
    })
  }

  async function stageCameras() {
    await command(async signal => {
      const chosen = candidates.filter(camera => selected.includes(camera.id))
      if (!chosen.length) return
      // Verify all selected devices before the first intentional disconnection.
      const records = await Promise.all(chosen.map(async camera => {
        const network = await apiRequest<NetworkStatus>(`${pathFor(camera)}/network/status`, { signal }, token)
        if (!validMac(network.ethernet.mac ?? '') || network.ethernet.mac?.toLowerCase() !== macs[camera.id]) throw new Error(`Refresh ${camera.cam_id} before staging.`)
        return camera
      }))
      for (const camera of records) {
        await requireIdle(signal)
        await apiRequest(`${pathFor(camera)}/network/ethernet`, { method: 'POST', body: JSON.stringify({ mode: 'kit' }), signal }, token)
        signal.throwIfAborted()
        setStaged(ids => [...new Set([...ids, camera.id])])
      }
    })
  }

  async function migrate(camera: CameraNode) {
    await command(async signal => {
      if (!status?.enabled || !isolated || !validMac(macs[camera.id] ?? '') || !allowedMacs.includes(macs[camera.id])) throw new Error('Prepare the server with this camera before migration.')
      await apiRequest(`${pathFor(camera)}/network/ethernet`, { method: 'POST', body: JSON.stringify({ mode: 'kit' }), signal }, token)
      signal.throwIfAborted()
      setDirectSafe(false)
      setMigration({ camera, phase: 'cable' })
    })
  }

  useEffect(() => {
    if (migration?.phase !== 'watching') return
    const controller = new AbortController()
    const signal = controller.signal
    let timer: ReturnType<typeof setTimeout>
    const camera = migration.camera
    async function poll() {
      try {
        if (!bridge?.discoverKitDevices) throw new Error('Kit discovery helper is unavailable.')
        const devices = await bridge.discoverKitDevices({ camIds: [camera.cam_id] })
        signal.throwIfAborted()
        const device = devices.find(device => device.cam_id === camera.cam_id && device.device_id === camera.metadata_json.device_id)
        if (device) {
          const url = new URL(device.baseUrl)
          if (url.protocol !== 'http:' || url.username || url.password || url.hostname !== ipOf(device.address)) throw new Error('Discovery returned an invalid camera address.')
          await requireIdle(signal)
          const verified = await apiRequest<CameraNode>(`${pathFor(camera)}/reconnect`, { method: 'POST', body: JSON.stringify({ edge_base_url: device.baseUrl }), signal }, token)
          signal.throwIfAborted()
          if (verified.cam_id !== camera.cam_id || verified.metadata_json.device_id !== camera.metadata_json.device_id) throw new Error('Camera identity could not be verified.')
          const network = await apiRequest<NetworkStatus>(`${pathFor(camera)}/network/status`, { signal }, token)
          signal.throwIfAborted()
          const address = ipOf(network.ethernet.address)
          if (recoveryIp(address) || recoveryIp(url.hostname)) {
            setMigration({ camera, phase: 'recovery', address })
            return
          }
          if (dhcpIp(address) && address === url.hostname && network.ethernet_mode?.mode === 'kit') {
            await requireIdle(signal)
            if (network.ethernet_mode.pending) await apiRequest(`${pathFor(camera)}/network/ethernet/confirm`, { method: 'POST', signal }, token)
            signal.throwIfAborted()
            setMigration({ camera, phase: 'done', address })
            await refreshData()
            return
          }
        }
      } catch (err) {
        if (signal.aborted) return
        setError(messageOf(err))
      }
      if (!signal.aborted) timer = setTimeout(() => void poll(), 3000)
    }
    void poll()
    return () => { controller.abort(); clearTimeout(timer) }
    // A user click starts this attempt; inventory refreshes must not restart it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [migration, token])

  const migrating = Boolean(migration && migration.phase !== 'done')
  const locked = blocked || busy || migrating
  return <Stack component="section" aria-label="Kit switch" spacing={2} sx={{ minWidth: 0, '& .MuiButton-root': { whiteSpace: 'normal' }, '& .MuiAlert-message': { overflowWrap: 'anywhere' } }}>
    <Stack direction="row" sx={{ alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
      <Network size={20} aria-hidden="true" /><Typography variant="h6">Kit switch</Typography>
      <Chip size="small" label={status?.enabled ? `Server ${status.service_status}` : 'Server stopped'} color={status?.enabled ? 'success' : 'default'} />
      <Button startIcon={<RefreshCw size={16} />} disabled={busy} onClick={() => void bridge?.kitNetworkStatus?.().then(result => {
        setStatus(result); setAllowedMacs((result.allowed_macs ?? []).map(mac => mac.toLowerCase()))
      }).catch(err => setError(messageOf(err)))}>Refresh kit status</Button>
    </Stack>
    {busy && <LinearProgress aria-label="Kit network command in progress" />}
    {error && <Alert severity="error">{error}</Alert>}
    {status?.error && status.error !== error && <Alert severity="error">{status.error}</Alert>}
    {blocked && <Alert severity="warning">Network changes are locked until all sessions are idle and session status is available.</Alert>}
    {status && !status.available && <Alert severity="warning">Kit network helper unavailable. Install or repair the desktop helper.</Alert>}
    {status?.requires_restore && <Button startIcon={<RotateCcw size={18} />} disabled={blocked || busy} onClick={() => void command(async () => {
      if (bridge?.disableKitNetwork) setStatus(await bridge.disableKitNetwork())
    })}>Restore adapter</Button>}
    <FormControlLabel control={<Checkbox checked={isolated} disabled={locked || status?.enabled} onChange={event => setIsolated(event.target.checked)} />} label="The selected Ethernet adapter is plugged into a dedicated isolated switch, not an office LAN or a directly connected Pi." />
    <TextField select fullWidth size="small" label="Kit Ethernet adapter" value={adapter} disabled={locked || status?.enabled || !status?.available} onChange={event => setAdapter(event.target.value)}>
      {(status?.adapters ?? []).map(nic => <MenuItem key={nic.guid} value={nic.guid} disabled={nic.gateway} sx={{ whiteSpace: 'normal', overflowWrap: 'anywhere' }}>{nic.name} - {nic.description} ({nic.status}){nic.gateway ? ' - gateway present' : ''}</MenuItem>)}
    </TextField>
    {!status?.enabled && <>
      <Typography variant="subtitle2">Cameras to migrate</Typography>
      {!candidates.length && <Typography color="text.secondary">No paired camera identities available.</Typography>}
      {candidates.map(camera => <Box key={camera.id} sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', columnGap: 1 }}>
        <FormControlLabel sx={{ minWidth: 0, overflowWrap: 'anywhere' }} control={<Checkbox checked={selected.includes(camera.id)} disabled={locked} onChange={event => setSelected(ids => event.target.checked ? [...ids, camera.id] : ids.filter(id => id !== camera.id))} />} label={camera.metadata_json.display_name || camera.cam_id} />
        <Typography variant="body2" color={validMac(macs[camera.id] ?? '') ? 'text.secondary' : 'error'}>{validMac(macs[camera.id] ?? '') ? macs[camera.id] : 'Ethernet MAC unavailable'}</Typography>
        {staged.includes(camera.id) && <Chip size="small" label="Kit requested" />}
      </Box>)}
      <Button startIcon={<Cable size={18} />} disabled={locked || !selected.length || selected.some(id => !validMac(macs[id] ?? '') || staged.includes(id))} onClick={() => void stageCameras()}>Stage selected cameras</Button>
      {staged.length > 0 && <Alert severity="warning">Kit changes requested. Move only staged cameras and the selected laptop adapter to the isolated switch, then prepare the server. If the timer expires, use Find camera and Retry Kit DHCP via recovery.</Alert>}
      <Button startIcon={<Network size={18} />} variant="contained" disabled={locked || !isolated || !adapter || !status?.available || !selected.length || selected.some(id => !validMac(macs[id] ?? ''))} onClick={() => void prepare()}>Prepare server</Button>
      <Typography variant="body2" color="text.secondary">Stage cameras before moving cables. Never connect Direct-mode Pis to the shared switch. Windows may request administrator approval.</Typography>
    </>}
    {status?.enabled && <>
      <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ gap: 2, overflowWrap: 'anywhere' }}>
        <Typography variant="body2">Server IP: {status.server_address || 'Unavailable'}</Typography>
        <Typography variant="body2">Recovery IP: {status.recovery_address || '169.254.77.1'}</Typography>
      </Stack>
      <Typography variant="body2" color="text.secondary">The kit service stays running after the app closes.</Typography>
      {!allowedMacs.length && <Alert severity="info">Server already running. Stop and prepare it again to verify the camera allowlist before a new migration.</Alert>}
      {candidates.map(camera => <Stack key={camera.id} direction={{ xs: 'column', sm: 'row' }} sx={{ gap: 1, alignItems: { sm: 'center' }, justifyContent: 'space-between' }}>
        <Typography sx={{ overflowWrap: 'anywhere' }}>{camera.metadata_json.display_name || camera.cam_id}</Typography>
        <Button startIcon={<RefreshCw size={18} />} disabled={locked} onClick={() => { setError(''); setMigration({ camera, phase: 'watching' }) }}>Find {camera.cam_id}</Button>
        <Button startIcon={<Cable size={18} />} disabled={locked || !isolated || !allowedMacs.includes(macs[camera.id])} onClick={() => void migrate(camera)}>Migrate {camera.cam_id}</Button>
      </Stack>)}
      {migration && <Stack spacing={1} aria-live="polite">
        <Divider />
        <Typography variant="subtitle2">{migration.camera.cam_id}</Typography>
        {migration.phase === 'cable' && <>
          <Alert severity="warning">Move this Pi's Ethernet cable to the isolated kit switch.</Alert>
          <Button startIcon={<RefreshCw size={18} />} disabled={blocked || busy} onClick={() => { setError(''); setMigration({ ...migration, phase: 'watching' }) }}>Cable moved - verify camera</Button>
        </>}
        {migration.phase === 'watching' && <Typography role="status">Waiting for the owned camera and authenticated callback...</Typography>}
        {migration.phase === 'done' && <Alert severity="success">Kit migration confirmed at {migration.address}.</Alert>}
        {migration.phase === 'recovery' && <>
          <Alert severity="warning">Camera reachable at recovery address {migration.address}. DHCP migration is not confirmed.</Alert>
          <Button startIcon={<RefreshCw size={18} />} disabled={busy || blocked} onClick={() => { setError(''); setMigration({ ...migration, phase: 'watching' }) }}>Retry DHCP discovery</Button>
          <Button startIcon={<Network size={18} />} disabled={busy || blocked} onClick={() => void command(async signal => {
            await apiRequest(`${pathFor(migration.camera)}/network/ethernet`, { method: 'POST', body: JSON.stringify({ mode: 'kit' }), signal }, token)
            signal.throwIfAborted()
            setMigration({ ...migration, phase: 'watching' })
          })}>Retry Kit DHCP</Button>
          <FormControlLabel control={<Checkbox checked={directSafe} disabled={busy || blocked} onChange={event => setDirectSafe(event.target.checked)} />} label="Only this Pi is on a direct cable to this PC, disconnected from the shared switch." />
          <Button startIcon={<RotateCcw size={18} />} disabled={!directSafe || busy || blocked} onClick={() => void command(async signal => {
            if (!directSafe) return
            await apiRequest(`${pathFor(migration.camera)}/network/ethernet`, { method: 'POST', body: JSON.stringify({ mode: 'direct' }), signal }, token)
            signal.throwIfAborted()
            if (!bridge?.disableKitNetwork) throw new Error('Kit helper unavailable; restore the adapter before scanning Direct mode.')
            setStatus(await bridge.disableKitNetwork())
            signal.throwIfAborted()
            setMigration(null)
            setDirectSafe(false)
            await refreshData()
          })}>Return to direct cable</Button>
          <Typography variant="body2" color="text.secondary">Returning to Direct stops the kit server and restores the laptop adapter. Other kit cameras will disconnect. Run Scan LAN afterwards.</Typography>
        </>}
      </Stack>}
      {migrating && <Button disabled={busy} onClick={() => setMigration(null)}>Pause camera search</Button>}
      <Divider />
      <Button color="error" startIcon={<Power size={18} />} disabled={locked} onClick={() => void command(async signal => {
        if (!bridge?.disableKitNetwork) throw new Error('Kit network helper is unavailable.')
        const result = await bridge.disableKitNetwork()
        signal.throwIfAborted()
        setStatus(result)
        if (result.error) throw new Error(result.error)
        setAllowedMacs([])
      })}>Stop kit server</Button>
    </>}
  </Stack>
}

export default KitNetworkPanel
