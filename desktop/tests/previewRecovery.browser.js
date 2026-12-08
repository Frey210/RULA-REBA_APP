async page => {
  await page.goto('about:blank');
  await page.unrouteAll({ behavior: 'wait' });
  const errors = [], statuses = [], calls = [];
  let down = false, expired = false, refreshes = 0, frame = 0;
  const old = { access_token: 'preview-old', refresh_token: 'refresh-old', token_type: 'bearer' };
  const next = { access_token: 'preview-new', refresh_token: 'refresh-new', token_type: 'bearer' };
  const onError = error => errors.push(error.message);
  page.on('pageerror', onError);
  await page.addInitScript(tokens => {
    localStorage.setItem('ergoquipt.tokens', JSON.stringify(tokens));
    sessionStorage.removeItem('ergoquipt.tokens');
    const Native = window.WebSocket;
    window.WebSocket = class extends Native {
      constructor(url, protocols) {
        if (String(url).includes('/ws/v1/sessions/')) {
          const socket = { send(value) { window.__recoverySocketToken = JSON.parse(value).token; }, close() { this.onclose?.(); } };
          queueMicrotask(() => socket.onopen?.());
          return socket;
        }
        super(url, protocols);
      }
    };
  }, old);
  await page.route('http://127.0.0.1:8000/**', async route => {
    const request = route.request(), path = request.url().replace('http://127.0.0.1:8000', '').split('?')[0];
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    const auth = request.headers().authorization;
    if (path.startsWith('/api/v1/analytics/')) return route.fulfill({ status: 503, headers, json: { detail: 'Analytics not part of preview fixture' } });
    calls.push({ path, auth });
    if (path.endsWith('/auth/refresh')) {
      refreshes++;
      if (request.postDataJSON().refresh_token !== old.refresh_token) throw new Error('Incorrect refresh credential');
      await page.waitForTimeout(200);
      return route.fulfill({ headers, json: next });
    }
    if (expired && auth === 'Bearer ' + old.access_token) return route.fulfill({ status: 401, headers, json: { detail: 'Invalid bearer token' } });
    if (path.endsWith('/frame')) {
      const first = path.includes('/camera-1/');
      if (down && first) return route.fulfill({ status: 503, headers, json: { detail: 'Camera unavailable' } });
      frame++;
      return route.fulfill({ headers, contentType: 'image/svg+xml', body: `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="#335863"/><path d="M0 270H640M160 0V360M480 0V360" stroke="#91bbc6"/><text x="32" y="52" fill="white" font-size="24">Camera test frame ${frame}</text></svg>` });
    }
    let data = [];
    if (path === '/health') data = { status: 'ok' };
    else if (path.endsWith('/auth/me')) data = { id: 'preview-test', full_name: 'Preview test' };
    else if (path.endsWith('/camera-nodes')) data = [1, 2, 3].map(id => ({ id: 'camera-' + id, cam_id: 'CAM_0' + id,
      status: down && id === 1 ? 'offline' : 'online', metadata_json: { health: { camera_available: true } } }));
    else if (path.endsWith('/sessions')) data = [{ id: 'session', session_code: 'SESSION_TEST', status: 'created', metadata_json: { camera_node_ids: ['CAM_01', 'CAM_02', 'CAM_03'] } }];
    return route.fulfill({ headers, json: data });
  });
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const preview = id => page.getByRole('group', { name: `CAM_0${id} live camera`, exact: true });
  const state = async (id, expected) => {
    await page.waitForFunction(({ id, expected }) => document.querySelector(`[aria-label="CAM_0${id} live camera"]`)?.dataset.status === expected, { id, expected });
    statuses.push([id, expected]);
  };
  try {
    await page.goto('http://127.0.0.1:5173');
    await page.getByRole('button', { name: 'Live Assessment', exact: true }).click();
    for (const id of [1, 2, 3]) await state(id, 'live');
    const dimensions = await preview(1).boundingBox();
    down = true;
    await state(1, 'reconnecting');
    const frozen = await preview(1).locator('img').getAttribute('src');
    assert(frozen, 'Failed request removed the last frame');
    await preview(1).getByText(/not live/).waitFor();
    await page.waitForTimeout(1800);
    assert(await preview(1).locator('img').getAttribute('src') === frozen, 'Frozen frame changed during outage');
    assert(await preview(2).getAttribute('data-status') === 'live', 'One failing camera interrupted another');
    for (const width of [1120, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      assert(!await preview(1).evaluate(el => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1), 'Loading overlay overflows');
      await page.screenshot({ path: `tmp/preview-reconnecting-${width}.png`, fullPage: true });
    }
    await state(1, 'offline');
    assert(await preview(1).locator('img').getAttribute('src') === frozen, 'Long outage removed documentation frame');
    await preview(1).getByText('Camera connection lost', { exact: true }).waitFor();
    down = false;
    await state(1, 'live');
    const restored = await preview(1).boundingBox();
    assert(restored.height > 0 && dimensions.height > 0, 'Preview collapsed');
    // Expire the server-side access credential while all three image loops and API polling run.
    expired = true;
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('ergoquipt.tokens')).access_token === 'preview-new');
    for (const id of [1, 2, 3]) await state(id, 'live');
    await page.waitForFunction(() => window.__recoverySocketToken === 'preview-new');
    assert(refreshes === 1, `Concurrent token renewal ran ${refreshes} times`);
    assert(await page.evaluate(() => sessionStorage.getItem('ergoquipt.tokens')) === null, 'Persistent login changed storage');
    assert(await page.getByRole('button', { name: 'Logout', exact: true }).isVisible(), 'Refresh logged the operator out');
    assert(!await page.getByText('Invalid bearer token', { exact: true }).count(), 'Raw bearer error leaked into UI');
    assert(!errors.length, errors.join('; '));
    return { passed: true, statuses, refreshes, requests: calls.length };
  } finally {
    page.off('pageerror', onError);
    await page.goto('about:blank');
    await page.unrouteAll({ behavior: 'wait' });
  }
}
