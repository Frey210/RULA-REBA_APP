const { test } = require('node:test')
const assert = require('node:assert/strict')
const { validateOptions, assertSender, targetsFor, createKitNetwork } = require('../electron/kit-network.cjs')
const valid = { adapterGuid: 'af6db870-9387-4ada-b2c4-316d08cf0481', allowedMacs: ['dc:a6:32:11:22:33'], isolatedConfirmed: true }
test('elevation accepts only GUID and unicast MAC allowlists with isolation acknowledgement', () => {
  assert.equal(validateOptions(valid).allowedMacs[0], 'DC:A6:32:11:22:33')
  for (const override of [{ isolatedConfirmed: false }, { adapterGuid: "'; shutdown" }, { allowedMacs: [] },
    { allowedMacs: ['ff:ff:ff:ff:ff:ff'] }, { allowedMacs: ['00:00:00:00:00:00'] },
    { allowedMacs: Array(32).fill(valid.allowedMacs[0]) }, { allowedMacs: ['dc:a6:32:11:22:33;calc'] }]) {
    assert.throws(() => validateOptions({ ...valid, ...override }))
  }
})
test('IPC rejects subframes, other windows and navigation away from trusted page', () => {
  const frame = { url: 'file:///trusted/index.html' }
  const contents = { mainFrame: frame }
  const win = { webContents: contents }
  assert.doesNotThrow(() => assertSender({ sender: contents, senderFrame: frame }, win, frame.url))
  assert.throws(() => assertSender({ sender: contents, senderFrame: { ...frame } }, win, frame.url))
  assert.throws(() => assertSender({ sender: {}, senderFrame: frame }, win, frame.url))
  assert.throws(() => assertSender({ sender: contents, senderFrame: frame }, win, 'https://evil.invalid'))
  frame.url = 'http://127.0.0.1:5173/'
  assert.doesNotThrow(() => assertSender({ sender: contents, senderFrame: frame }, win, 'http://127.0.0.1:5173'))
})
test('bounded discovery probes leases before fixed recovery aliases and ignores disabled kit', () => {
  const targets = targetsFor({ enabled: true, server_address: '10.77.77.1' }, ['CAM_01', 'CAM_03'])
  assert.equal(targets.length, 102)
  assert.equal(targets[0].ip, '10.77.77.100')
  assert.equal(targets[99].ip, '10.77.77.199')
  assert.deepEqual(targets.slice(100).map(t => t.ip), ['169.254.77.11', '169.254.77.13'])
  assert.deepEqual(targetsFor({ enabled: false }, ['CAM_01']), [])
  assert.throws(() => targetsFor({ enabled: true }, ['CAM_999']))
})
test('failed elevation reports stored rollback error and releases command lock', async () => {
  const commands = []
  const helper = createKitNetwork({ directory: 'C:\\Program Files\\ERGoSIGHT\\kit-network', platform: 'win32',
    run: (_exe, args, options, callback) => {
      commands.push(args)
      assert.equal(options.windowsHide, true)
      if (args.includes('-EncodedCommand')) callback(new Error('exit 1'), '', '')
      else callback(null, JSON.stringify({ enabled: false, error: 'Another DHCP server answered.' }), '')
    } })
  await assert.rejects(helper.enable(valid), /Another DHCP server/)
  await assert.rejects(helper.enable(valid), /Another DHCP server/)
  assert.equal(commands.filter(c => c.includes('-EncodedCommand')).length, 2)
})
