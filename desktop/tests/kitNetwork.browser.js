async page => {
  await page.goto('about:blank');
  await page.unrouteAll({ behavior: 'wait' });
  const calls = [], errors = [];
  let session = 'idle', address = '192.168.77.10', identity = 'owned-uuid', helperError = '', mac = 'dc:a6:32:11:22:33';
  const camera = { id: 'kit-camera', cam_id: 'CAM_01', hostname: 'kit-pi', paired_at: '2026-12-08',
    status: 'online', metadata_json: { device_id: 'owned-uuid', edge_base_url: 'http://10.55.1.1:8765' } };
  const onError = error => errors.push(error.message);
  page.on('pageerror', onError);
  await page.exposeFunction('kitFixtureCall', async (method, body) => {
    if (method === 'discover') return [{ cam_id: 'CAM_01', device_id: identity, hostname: 'kit-pi', address,
      baseUrl: `http://${address}:8765`, port: 8765, paired: true, status: 'idle' }];
    if (method !== 'status') calls.push({ method, body });
    if (method === 'enable' && helperError) throw new Error(helperError);
    return { available: true, enabled: method === 'enable', service_status: method === 'enable' ? 'running' : 'stopped',
      adapter_guid: method === 'enable' ? 'nic-1' : null, server_address: '192.168.77.1', recovery_address: '169.254.77.1',
      adapters: [{ guid: 'nic-1', name: 'Kit Ethernet', description: 'USB Ethernet', status: 'Up', ipv4: [], gateway: false }] };
  });
  await page.addInitScript(() => {
    window.ergoquipt = {
      kitNetworkStatus: () => window.kitFixtureCall('status'),
      enableKitNetwork: body => window.kitFixtureCall('enable', body),
      disableKitNetwork: () => window.kitFixtureCall('disable'),
      discoverKitDevices: body => window.kitFixtureCall('discover', body),
    };
  });
  // Mount only the owned panel; no App integration or source-file edits required.
  await page.route('**/src/main.tsx*', async route => route.fulfill({ contentType: 'text/javascript', body: `
    import React from '/node_modules/.vite/deps/react.js';
    import ReactDOM from '/node_modules/.vite/deps/react-dom_client.js';
    import { ThemeProvider, createTheme, CssBaseline } from '/node_modules/.vite/deps/@mui_material.js';
    import { KitNetworkPanel } from '/src/KitNetworkPanel.tsx';
    const theme = createTheme({ palette: { primary: { main: '#0077a8' }, background: { default: '#f4f7f9' } },
      shape: { borderRadius: 8 }, typography: { fontFamily: 'Inter, Segoe UI, Arial, sans-serif', button: { textTransform: 'none' } } });
    ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(ThemeProvider, { theme },
      React.createElement(CssBaseline), React.createElement('main', { style: { maxWidth: 960, margin: '24px auto', padding: 24, background: 'white' } },
        React.createElement(KitNetworkPanel, { token: 'kit-qa', cameraNodes: [${JSON.stringify(camera)}], refreshData: async () => {} }))));
  ` }));
  await page.route('http://127.0.0.1:8000/**', async route => {
    const request = route.request(), path = request.url().replace('http://127.0.0.1:8000', '').split('?')[0];
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (request.method() !== 'GET') {
      if (request.headers().authorization !== 'Bearer kit-qa') throw new Error('Missing authenticated API request');
      calls.push({ method: request.method(), path, body: request.postDataJSON() });
    }
    let data = {};
    if (path.endsWith('/sessions')) data = session === 'idle' ? [] : [{ id: 'active', status: session }];
    else if (path.endsWith('/network/status')) data = { ethernet: { mac, address: `${address}/24` }, ethernet_mode: { mode: 'kit', pending: true } };
    else if (path.endsWith('/reconnect')) data = camera;
    return route.fulfill({ headers, json: data });
  });
  const panel = page.getByRole('region', { name: 'Kit switch' });
  const button = name => panel.getByRole('button', { name, exact: true });
  const check = () => panel.getByRole('checkbox', { name: /selected Ethernet adapter/ });
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const load = async () => {
    await page.goto('http://127.0.0.1:5173');
    await panel.getByText(mac, { exact: true }).waitFor();
    await check().check();
    await panel.getByRole('combobox', { name: 'Kit Ethernet adapter' }).click();
    await page.getByRole('option', { name: /Kit Ethernet/ }).click();
    await panel.getByRole('checkbox', { name: 'CAM_01', exact: true }).check();
  };
  const prepare = async () => {
    await button('Prepare server').click();
    await panel.getByText('Server IP: 192.168.77.1', { exact: true }).waitFor();
  };
  const start = async () => {
    await button('Migrate CAM_01').click();
    await button('Cable moved - verify camera').waitFor();
  };
  try {
    await load();
    assert(!calls.length, 'Mount or selections mutated the network');
    for (const width of [1120, 1440]) {
      await page.setViewportSize({ width, height: width === 1120 ? 720 : 900 });
      assert(!await panel.evaluate(el => el.scrollWidth > el.clientWidth + 1), 'Panel overflow at ' + width);
      await page.screenshot({ path: `tmp/kit-network-${width}.png`, fullPage: true });
    }
    for (const state of ['preparing', 'running', 'stopping']) {
      session = state;
      const before = calls.length;
      await button('Prepare server').click();
      await panel.getByText(/Stop all preparing/).waitFor();
      assert(calls.length === before, 'Active session allowed server preparation');
      session = 'idle';
      await page.reload();
      await panel.getByText(mac, { exact: true }).waitFor();
      await check().check();
      await panel.getByRole('combobox', { name: 'Kit Ethernet adapter' }).click();
      await page.getByRole('option', { name: /Kit Ethernet/ }).click();
      await panel.getByRole('checkbox', { name: 'CAM_01', exact: true }).check();
    }
    helperError = 'Administrator approval was cancelled';
    await button('Prepare server').click();
    await panel.getByText(helperError, { exact: true }).waitFor();
    helperError = '';
    await prepare();
    const enable = calls.filter(call => call.method === 'enable').at(-1);
    assert(enable.body.adapterGuid === 'nic-1' && enable.body.isolatedConfirmed && enable.body.allowedMacs.join() === mac, 'Incorrect helper allowlist');
    // Even if the displayed session status is stale, disable must recheck.
    session = 'running';
    const beforeDisable = calls.length;
    await button('Stop kit server').click();
    await panel.getByText(/Stop all preparing/).waitFor();
    assert(calls.length === beforeDisable, 'Active session stopped server');
    session = 'idle';
    await button('Migrate CAM_01').isDisabled();
    // Read-only polling unlocks controls after the session ends.
    await page.waitForFunction(() => !Array.from(document.querySelectorAll('button')).find(el => el.textContent === 'Migrate CAM_01')?.disabled);
    await start();
    assert(!calls.some(call => call.path?.endsWith('/reconnect')), 'Migration skipped cable-move click');
    identity = 'foreign-uuid';
    await button('Cable moved - verify camera').click();
    await page.waitForTimeout(3400);
    assert(!calls.some(call => call.path?.endsWith('/reconnect')), 'Foreign UUID was reconnected');
    identity = 'owned-uuid';
    await panel.getByText(/Kit migration confirmed at/).waitFor();
    assert(calls.some(call => call.path?.endsWith('/network/ethernet/confirm')), 'DHCP migration not confirmed');
    assert(calls.findIndex(call => call.path?.endsWith('/reconnect')) < calls.findIndex(call => call.path?.endsWith('/network/ethernet/confirm')), 'Confirmed before callback verification');
    calls.length = 0;
    await load();
    await prepare();
    await start();
    address = '169.254.77.10';
    await button('Cable moved - verify camera').click();
    await panel.getByText(/DHCP migration is not confirmed/).waitFor();
    assert(!calls.some(call => call.path?.endsWith('/network/ethernet/confirm')), 'Recovery address was confirmed');
    assert(await button('Return to direct cable').isDisabled(), 'Direct recovery lacks safety confirmation');
    await panel.getByRole('checkbox', { name: /Only this Pi/ }).check();
    await button('Return to direct cable').click();
    await page.waitForFunction(() => !document.body.textContent.includes('DHCP migration is not confirmed'));
    assert(calls.some(call => call.path?.endsWith('/network/ethernet') && call.body.mode === 'direct'), 'Explicit recovery did not request direct mode');
    assert(!calls.some(call => call.path?.includes('pairing') || call.method === 'PATCH'), 'Kit migration reset pairing');
    assert(!errors.length, errors.join('; '));
    return { passed: true, calls };
  } catch (error) {
    throw new Error(`${error.message}; page=${await page.locator('body').innerText()}; errors=${errors.join('; ')}`);
  } finally {
    page.off('pageerror', onError);
    await page.goto('about:blank');
    await page.unrouteAll({ behavior: 'wait' });
  }
}
