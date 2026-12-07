const { execFile } = require('node:child_process')
const path = require('node:path')

const guidPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const macPattern = /^(?:[0-9a-f]{2}:){5}[0-9a-f]{2}$/i
function validateOptions(value) {
  if (!value || !guidPattern.test(value.adapterGuid) || value.isolatedConfirmed !== true ||
      !Array.isArray(value.allowedMacs) || !value.allowedMacs.length || value.allowedMacs.length > 31 ||
      value.allowedMacs.some(mac => typeof mac !== 'string' || !macPattern.test(mac) ||
        mac === '00:00:00:00:00:00' || (parseInt(mac.slice(0, 2), 16) & 1))) {
    throw new Error('Select a physical adapter, valid camera MACs and confirm an isolated switch.')
  }
  return { adapterGuid: value.adapterGuid, allowedMacs: [...new Set(value.allowedMacs.map(mac => mac.toUpperCase()))] }
}
function assertSender(event, win, trustedUrl) {
  if (!win || event.sender !== win.webContents || event.senderFrame !== win.webContents.mainFrame ||
      event.senderFrame.url !== new URL(trustedUrl).href) throw new Error('Untrusted kit network request.')
}
function targetsFor(status, camIds) {
  if (!Array.isArray(camIds) || camIds.length > 31 || camIds.some(id => !/^CAM_\d{2,3}$/.test(id) || Number(id.slice(4)) < 1 || Number(id.slice(4)) > 244)) {
    throw new Error('Invalid kit camera identifiers.')
  }
  if (!status.enabled || !/^\d+\.\d+\.\d+\.1$/.test(status.server_address ?? '')) return []
  const prefix = status.server_address.slice(0, -1)
  // DHCP targets precede recovery addresses so a duplicate UUID chooses its lease.
  return [...Array.from({ length: 100 }, (_, i) => `${prefix}${i + 100}`),
    ...new Set(camIds.map(id => `169.254.77.${Number(id.slice(4)) + 10}`))]
    .map(ip => ({ ip, port: 8765, baseUrl: `http://${ip}:8765` }))
}
function createKitNetwork({ directory, run = execFile, platform = process.platform }) {
  const helper = path.join(directory, 'kit-network.ps1')
  const powershell = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32/WindowsPowerShell/v1.0/powershell.exe')
  let busy = false
  function execute(args, timeout = 45000) {
    return new Promise((resolve, reject) => run(powershell, ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', ...args],
      { windowsHide: true, timeout, maxBuffer: 1024 * 1024 }, (error, stdout, stderr) => {
        if (error) reject(new Error(stderr?.trim() || error.message))
        else resolve(stdout.trim())
      }))
  }
  async function status() {
    if (platform !== 'win32') throw new Error('Kit DHCP requires Windows.')
    return JSON.parse(await execute(['-File', helper, '-Action', 'status']))
  }
  async function change(action, payload) {
    if (busy) throw new Error('Another kit network command is in progress.')
    if (!['enable', 'disable'].includes(action)) throw new Error('Invalid kit network action.')
    const options = action === 'enable' ? validateOptions(payload) : null
    busy = true
    try {
      // Only fixed paths and validated GUID/MAC values cross the elevation boundary.
      const quote = value => "'" + value.replaceAll("'", "''") + "'"
      const argumentsText = `-NoProfile -NonInteractive -ExecutionPolicy Bypass -File "${helper}" -Action ${action}` +
        (options ? ` -AdapterGuid ${options.adapterGuid} -AllowedMacs ${options.allowedMacs.join(',')} -IsolatedConfirmed` : '')
      const script = `$ErrorActionPreference='Stop'; try { $p=Start-Process -FilePath ${quote(powershell)} -ArgumentList ${quote(argumentsText)} -Verb RunAs -WindowStyle Hidden -Wait -PassThru; exit $p.ExitCode } catch { [Console]::Error.WriteLine($_.Exception.Message); exit 1 }`
      await execute(['-EncodedCommand', Buffer.from(script, 'utf16le').toString('base64')], 180000)
      const result = await status()
      if (result.error || (action === 'enable' && !result.enabled)) throw new Error(result.error || 'Kit server did not start. Check Windows administrator approval.')
      return result
    } catch (error) {
      let detail
      try { detail = (await status()).error } catch { /* Preserve the original failure if status is unavailable. */ }
      throw new Error(detail || `Kit network setup failed or administrator approval was cancelled. ${error.message}`)
    } finally { busy = false }
  }
  return { status, enable: value => change('enable', value), disable: () => change('disable') }
}
module.exports = { createKitNetwork, validateOptions, assertSender, targetsFor }
