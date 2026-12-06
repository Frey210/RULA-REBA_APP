async page => {
  // Documentation only: all API traffic is intercepted; no real account or Pi is used.
  await page.goto('about:blank');
  await page.unrouteAll({ behavior: 'wait' });
  await page.setViewportSize({ width: 1280, height: 900 });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const cameras = [1, 2, 3].map(n => ({ id: 'demo-camera-' + n, cam_id: 'CAM_0' + n,
    hostname: 'ergosight-cam0' + n, status: 'online', paired_at: '2026-12-06T01:00:00Z',
    metadata_json: { display_name: ['Area Perakitan', 'Area Pengemasan', 'Area Inspeksi'][n - 1],
      device_id: 'demo-device-' + n, edge_base_url: 'http://10.55.' + n + '.1:8765', health: { camera_available: true, ready: true } } }));
  const workers = [{ id: 'demo-worker', name: 'Budi (Demo)', employee_number: 'DEMO-001', department: 'Produksi', position: 'Operator', is_active: true }];
  let status = 'review_pending';
  const session = () => ({ id: 'demo-session', session_code: 'SESSION_DEMO_001', status,
    notes: 'Demonstrasi assessment - bukan hasil pengukuran', started_at: '2026-12-06T02:00:00Z', stopped_at: '2026-12-06T02:10:00Z',
    metadata_json: { camera_node_ids: cameras.map(c => c.cam_id), edge_runs: Object.fromEntries(cameras.map(c => [c.cam_id, 'demo-run-' + c.cam_id])) } });
  const agg = { average: 4, peak: 5, samples: 20 };
  const event = { id: 'demo-event', session_id: 'demo-session', camera_node_id: cameras[0].id,
    session_worker_id: 'demo-sw', worker_id: workers[0].id, worker_name: workers[0].name, employee_number: 'DEMO-001', edge_worker_id: 'REID_0001',
    event_type: 'worker_observed', status: 'resolved', severity: 'info', started_at: '2026-12-06T02:01:00Z', ended_at: '2026-12-06T02:02:00Z', duration_ms: 60000,
    score_type: 'reba', score: 5, risk_level: 'medium', confidence: .94, metadata_json: {}, reviewed_assessment_types: [] };
  const angles = { neck: 25, trunk: 40, ua_l: 35, ua_r: 30, la_l: 85, la_r: 90, leg_l: 10, leg_r: 12, wrist_l: 8, wrist_r: 10 };
  const detail = { id: event.id, angles, assessment_quality: { status: 'good', limitations: ['2d_single_camera', 'wrist_twist_requires_review'] },
    provisional_scores: { rula: { score: 4, risk: 'medium', breakdown: { neck: 2, trunk: 3 } }, reba: { score: 5, risk: 'medium', breakdown: { neck: 2, trunk: 3 } } },
    reviews: [], snapshots: [{ id: 'demo-photo', snapshot_type: 'posture', captured_at: event.started_at, content_url: '/api/v1/demo-photo', metadata: { source: 'verified_source_frame' } }] };
  const report = { id: 'demo-report', session_id: 'demo-session', report_type: 'session', status: 'ready', generated_at: '2026-12-06T02:20:00Z',
    metadata_json: { session_code: 'SESSION_DEMO_001', worker_count: 1, event_count: 1, reviewed_assessment_count: 2, photo_count: 1 },
    download_url: '/api/v1/reports/demo-report/download', excel_url: '/api/v1/reports/demo-report/excel', archive_url: '/api/v1/reports/demo-report/archive' };
  const illustration = '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="#e5ecef"/><path d="M0 280H640M100 280V360M540 280V360" stroke="#bccbd3" stroke-width="2"/><rect x="80" y="120" width="130" height="160" fill="#cad8de"/><rect x="440" y="170" width="130" height="110" fill="#cad8de"/><rect x="260" y="50" width="150" height="265" fill="none" stroke="#168d71" stroke-width="2"/><circle cx="325" cy="93" r="27" fill="#728a99"/><path d="M320 123L345 205L310 265L295 312M345 205L375 260L385 312M320 135L275 170L290 210M320 135L370 162L400 190" fill="none" stroke="#728a99" stroke-width="20" stroke-linecap="round"/><path d="M320 123L345 205L310 265L295 312M345 205L375 260L385 312M320 135L275 170L290 210M320 135L370 162L400 190" fill="none" stroke="#e9c84b" stroke-width="3"/><text x="18" y="28" font-family="Arial" font-size="16" fill="#365768">DEMO - ilustrasi pose, bukan foto pengukuran</text><text x="265" y="43" font-family="Arial" font-size="12" fill="#168d71">REID_0001</text></svg>';
  await page.addInitScript(() => {
    window.ergoquipt = { discoverDevices: async () => [1, 2, 3].map(n => ({ cam_id: 'CAM_0' + n, device_id: 'demo-device-' + n,
      hostname: 'ergosight-cam0' + n, address: '10.55.' + n + '.1', port: 8765, status: 'idle', paired: true, baseUrl: 'http://10.55.' + n + '.1:8765' })) };
    const Native = window.WebSocket;
    window.WebSocket = class extends Native {
      constructor(url, protocols) {
        if (String(url).includes(':8000/ws/')) {
          const socket = { send() {}, close() {} }; window.__manualSocket = socket;
          queueMicrotask(() => socket.onopen?.()); return socket;
        }
        super(url, protocols);
      }
    };
  });
  await page.route('http://127.0.0.1:8000/**', async route => {
    const request = route.request(), path = request.url().replace('http://127.0.0.1:8000', '').split('?')[0];
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    let data;
    if (path.endsWith('/frame') || path === '/api/v1/demo-photo') return route.fulfill({ headers, contentType: 'image/svg+xml', body: illustration });
    if (path === '/health') data = { status: 'ok' };
    else if (path.endsWith('/auth/me')) data = { id: 'manual-demo', full_name: 'Operator Demo', email: 'operator@example.com' };
    else if (path === '/api/v1/camera-nodes' || path.endsWith('/reconnect')) data = path.endsWith('/reconnect') ? cameras[0] : cameras;
    else if (path === '/api/v1/workers') data = workers;
    else if (path.includes('/enrollment-images')) data = [];
    else if (path === '/api/v1/sessions') data = [session()];
    else if (path.endsWith('/workers')) data = cameras.map((c, i) => ({ id: 'demo-sw-' + i, session_id: 'demo-session', camera_node_id: c.id,
      edge_worker_id: 'REID_0001', run_id: 'demo-run-' + c.cam_id, tracking_id: 1, worker_id: 'demo-worker', worker_name: workers[0].name, employee_number: 'DEMO-001', identity_status: 'confirmed' }));
    else if (path.endsWith('/summary')) data = { session_id: 'demo-session', worker_count: 1, event_count: 1, high_risk_event_count: 0,
      high_risk_duration_ms: 0, reviewed_event_count: 0, workers: [{ session_worker_id: 'demo-sw', worker_name: workers[0].name, edge_worker_id: 'REID_0001', high_risk_duration_ms: 0, rula: agg, reba: agg }] };
    else if (path.endsWith('/events')) data = [event];
    else if (path.endsWith('/events/demo-event')) data = detail;
    else if (path === '/api/v1/reports') data = [report];
    else if (path.startsWith('/api/v1/analytics/')) data = { period_days: 7, session_count: 1, worker_count: 1, completed_session_count: 0,
      high_risk_event_count: 0, high_risk_duration_ms: 0, reviewed_assessment_count: 0, rula: agg, reba: agg, top_workers: [], top_sessions: [], daily_trend: [], worst_events: [] };
    else if (path.endsWith('/network/status')) data = { wifi: { connection: 'WiFi-Lokasi-Demo', address: '192.168.10.81/24' },
      ethernet: { connection: 'ERGoSIGHT Direct LAN', address: '10.55.1.1/24' }, hotspot: false, provisioning: { state: 'idle' }, ethernet_mode: { available: true, mode: 'direct', pending: false, target: 'direct' } };
    else if (path.endsWith('/network/wifi')) data = { networks: [{ ssid: 'WiFi-Lokasi-Demo', signal: 90, security: 'WPA2', connected: true }] };
    else if (path === '/api/v1/device-pairings') data = { pairing_id: 'demo-code', pairing_code: '123456', expires_at: '2026-12-06T03:00:00Z' };
    else if (path.endsWith('/start')) { status = 'running'; data = session(); }
    else if (path.endsWith('/stop')) { status = 'review_pending'; data = session(); }
    else if (path.endsWith('/operator-heartbeat')) return route.fulfill({ status: 204, headers });
    else return route.fulfill({ status: 404, headers, json: { detail: 'Not part of manual fixture: ' + path } });
    return route.fulfill({ headers, json: data });
  });
  const shot = async (name, locator) => {
    await page.waitForTimeout(400);
    await (locator || page).screenshot({ path: 'docs/manual/screenshots/' + name + '.png' });
  };
  await page.goto('http://127.0.0.1:5173');
  await page.evaluate(() => { sessionStorage.clear(); localStorage.clear(); });
  await page.reload();
  await page.getByRole('textbox', { name: 'Email', exact: true }).fill('operator@example.com');
  await shot('01-login');
  await page.getByRole('button', { name: 'Sign Up', exact: true }).click();
  await page.getByRole('textbox', { name: 'Email', exact: true }).fill('operator@example.com');
  await page.getByRole('textbox', { name: 'Username', exact: true }).fill('operator_demo');
  await page.getByRole('textbox', { name: 'Full Name', exact: true }).fill('Operator Demo');
  await shot('02-signup');
  await page.evaluate(() => sessionStorage.setItem('ergoquipt.tokens', JSON.stringify({ access_token: 'manual-demo', refresh_token: 'manual-demo' })));
  await page.reload();
  await page.getByRole('main').getByRole('heading', { name: 'Dashboard', exact: true }).waitFor();
  await shot('03-dashboard');
  await page.getByRole('button', { name: 'Devices', exact: true }).click();
  await page.getByRole('button', { name: 'Scan LAN', exact: true }).click();
  await page.getByText('10.55.1.1', { exact: true }).waitFor();
  await page.getByLabel('Backend URL sent to Raspberry Pi', { exact: true }).fill('http://10.55.1.125:8000');
  await page.getByRole('button', { name: 'Create pairing code', exact: true }).click();
  await page.getByText('123456', { exact: true }).waitFor();
  await shot('04-devices');
  await shot('17-discovery', page.locator('.panel').filter({ has: page.getByRole('heading', { name: 'Discovered Devices', exact: true }) }));
  await page.getByRole('button', { name: 'Network setup', exact: true }).first().click();
  await page.getByRole('combobox', { name: 'Ethernet mode', exact: true }).waitFor();
  await shot('05-network', page.getByRole('dialog'));
  await page.getByRole('combobox', { name: 'Ethernet mode', exact: true }).click();
  await page.getByRole('option', { name: 'Location router / switch (DHCP)', exact: true }).click();
  await shot('06-location', page.getByRole('dialog'));
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('button', { name: 'Workers', exact: true }).click();
  await page.getByLabel('Name', { exact: true }).fill('Siti (Demo)');
  await page.getByLabel('Employee number', { exact: true }).fill('DEMO-002');
  await page.getByLabel('Department', { exact: true }).fill('Produksi');
  await page.getByLabel('Position', { exact: true }).fill('Operator');
  await shot('07-workers');
  await shot('18-enrollment', page.locator('.enrollmentSection').first());
  await page.getByRole('button', { name: 'Live Assessment', exact: true }).click();
  await page.locator('.cameraStream').first().waitFor();
  await shot('08-preview');
  await page.getByRole('button', { name: 'New session', exact: true }).click();
  await shot('09-new-session', page.getByRole('dialog'));
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  status = 'running';
  await page.reload();
  await page.getByRole('button', { name: 'Live Assessment', exact: true }).click();
  await page.waitForFunction(() => Boolean(window.__manualSocket?.onmessage));
  const emit = () => page.evaluate(angles => {
    for (let n = 1; n <= 3; n++) {
      const cam_id = 'CAM_0' + n;
      window.__manualSocket.onmessage({ data: JSON.stringify({ event_type: 'session_detection', cam_id,
        session_id: 'SESSION_DEMO_001', run_id: 'demo-run-' + cam_id, timestamp: Date.now(), frame_id: Date.now(),
        detections: [{ worker_id: 'REID_0001', tracking_id: 1, confidence: .94, reid_confidence: .89,
          bbox: [260, 50, 150, 265], keypoints: { format: 'coco17', points: [] },
          metadata: { angles, rula: { score: 4, risk: 'medium' }, reba: { score: 5, risk: 'medium' }, assessment_quality: { status: 'good' } } }] }) });
    }
  }, angles);
  await emit();
  await page.locator('.cameraLiveSummary').first().getByText('25 deg', { exact: true }).waitFor();
  await shot('10-live-wall');
  await page.getByRole('button', { name: 'Assign workers for CAM_01', exact: true }).click();
  await emit();
  await shot('11-assign');
  await page.getByRole('button', { name: 'Stop session', exact: true }).click();
  await page.getByRole('button', { name: 'Session Review', exact: true }).click();
  await page.getByAltText('Event posture evidence').waitFor();
  await shot('12-review');
  await shot('13-review-parameters', page.locator('.assessmentSection'));
  await page.getByRole('tab', { name: 'RULA', exact: true }).click();
  await shot('14-rula-parameters', page.locator('.assessmentSection'));
  await page.getByRole('button', { name: 'Reports', exact: true }).click();
  await page.getByRole('button', { name: 'Download ZIP', exact: true }).first().waitFor();
  await shot('15-reports');
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await shot('16-history');
  if (errors.length) throw new Error(errors.join('; '));
  await page.goto('about:blank');
  await page.unrouteAll({ behavior: 'wait' });
  return { screenshots: 18, errors, data: 'Isolated demonstration fixtures; not physical assessment evidence' };
}
