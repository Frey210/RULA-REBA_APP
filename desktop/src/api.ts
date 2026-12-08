import { authenticatedFetch, freshAccessToken, assertResponseSession } from './authSession'
export type { AuthTokens } from './authSession'
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000'

export const currentAccessToken = (token: string) => freshAccessToken(API_BASE_URL, token)

export type CameraNode = {
  id: string
  cam_id: string
  hostname: string | null
  device_type: string | null
  status: string
  paired_at: string | null
  metadata_json: {
    display_name?: string
    edge_base_url?: string
    device_id?: string
    health?: { camera_available?: boolean; ready?: boolean; frame_age_ms?: number | null }
    [key: string]: unknown
  }
}

export type PairingToken = {
  pairing_id: string
  pairing_code: string
  expires_at: string
}

export type SessionRecord = {
  id: string
  session_code: string
  status: string
  started_at: string | null
  stopped_at: string | null
  notes: string | null
  metadata_json: {
    camera_node_ids?: string[]
    edge_runs?: Record<string, string>
    edge_start_results?: EdgeCommandResult[]
    edge_stop_results?: EdgeCommandResult[]
    [key: string]: unknown
  }
}

export type EdgeCommandResult = {
  cam_id: string
  status: string
  detail: string
}

export type WorkerRecord = {
  id: string
  employee_number: string | null
  name: string
  department: string | null
  position: string | null
  is_active: boolean
}

export type SessionWorkerRecord = {
  id: string
  session_id: string
  worker_id: string | null
  worker_name: string | null
  employee_number: string | null
  edge_worker_id: string
  camera_node_id: string | null
  run_id: string
  tracking_id: number | null
  identity_status: string
  reid_confidence: number | null
  confirmed_at: string | null
}

export type ErgonomicEventRecord = {
  id: string
  session_id: string
  camera_node_id: string
  session_worker_id: string
  worker_id: string | null
  worker_name: string | null
  employee_number: string | null
  edge_worker_id: string
  event_type: string
  status: string
  severity: string
  started_at: string
  ended_at: string | null
  duration_ms: number | null
  score_type: string | null
  score: number | null
  risk_level: string | null
  confidence: number | null
  metadata_json: Record<string, unknown>
  reviewed_assessment_types: string[]
}

export type ScoreAggregateRecord = {
  average: number | null
  peak: number | null
  samples: number
}

export type WorkerExposureSummaryRecord = {
  session_worker_id: string
  worker_id: string | null
  worker_name: string | null
  employee_number: string | null
  edge_worker_id: string
  first_seen_at: string | null
  last_seen_at: string | null
  detection_count: number
  high_risk_event_count: number
  sustained_event_count: number
  high_risk_duration_ms: number
  reviewed_event_count: number
  rula: ScoreAggregateRecord
  reba: ScoreAggregateRecord
}

export type SessionExposureSummaryRecord = {
  session_id: string
  worker_count: number
  event_count: number
  high_risk_event_count: number
  sustained_event_count: number
  high_risk_duration_ms: number
  reviewed_event_count: number
  workers: WorkerExposureSummaryRecord[]
}

export type RiskWorkerRecord = {
  worker_key: string
  worker_id: string | null
  worker_name: string
  employee_number: string | null
  session_count: number
  high_risk_event_count: number
  high_risk_duration_ms: number
  sustained_event_count: number
  rula: ScoreAggregateRecord
  reba: ScoreAggregateRecord
}

export type RiskSessionRecord = {
  session_id: string
  session_code: string
  notes: string | null
  status: string
  started_at: string | null
  worker_count: number
  high_risk_event_count: number
  high_risk_duration_ms: number
  peak_rula: number | null
  peak_reba: number | null
}

export type DailyExposureRecord = {
  day: string
  session_count: number
  worker_count: number
  high_risk_event_count: number
  high_risk_duration_ms: number
  peak_rula: number | null
  peak_reba: number | null
}

export type WorstEventRecord = {
  event_id: string
  session_id: string
  session_code: string
  session_worker_id: string
  worker_name: string
  event_type: string
  started_at: string
  duration_ms: number
  score_type: string | null
  score: number | null
  risk_level: string | null
  severity: string
  reviewed: boolean
}

export type ExposureOverviewRecord = {
  period_days: number
  session_count: number
  completed_session_count: number
  worker_count: number
  high_risk_event_count: number
  sustained_event_count: number
  high_risk_duration_ms: number
  reviewed_assessment_count: number
  rula: ScoreAggregateRecord
  reba: ScoreAggregateRecord
  top_workers: RiskWorkerRecord[]
  top_sessions: RiskSessionRecord[]
  daily_trend: DailyExposureRecord[]
  worst_events: WorstEventRecord[]
}

export type ReportRecord = {
  id: string
  session_id: string | null
  report_type: string
  status: string
  generated_by: string | null
  generated_at: string | null
  metadata_json: {
    session_code?: string
    event_count?: number
    worker_count?: number
    reviewed_assessment_count?: number
    [key: string]: unknown
  }
  download_url: string | null
  archive_url?: string | null
  excel_url?: string | null
}

export type EventReviewRecord = {
  angle_overrides: Record<string, number>
  id: string
  assessment_type: 'rula' | 'reba'
  assessment_status: string
  provisional_score: number | null
  provisional_risk_level: string | null
  score: number
  risk_level: string
  manual_inputs: Record<string, number>
  breakdown: Record<string, unknown>
  notes: string | null
  reviewed_by: string | null
  calculated_at: string
}

export type EventSnapshotRecord = {
  id: string
  snapshot_type: string
  captured_at: string
  content_url: string
  metadata: Record<string, unknown>
}

export type EventDetailRecord = {
  id: string
  angles: Record<string, number | null>
  assessment_quality: {
    status?: string
    measured_components?: number
    required_components?: number
    limitations?: string[]
    [key: string]: unknown
  }
  provisional_scores: Record<string, {
    score?: number
    risk?: string
    risk_level?: string
    breakdown?: Record<string, number>
  }>
  reviews: EventReviewRecord[]
  snapshots: EventSnapshotRecord[]
}

export type WorkerEnrollmentImage = {
  id: string
  worker_id: string
  view: 'front' | 'left' | 'right'
  content_type: string
  file_size: number
  width: number
  height: number
  quality_status: 'good' | 'review_needed' | string
  quality_details: {
    issues?: string[]
    metrics?: Record<string, number | string>
    [key: string]: unknown
  }
  updated_at: string
  image_url: string
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers = new Headers(options.headers)
  if (!(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  let response: Response
  try {
    response = await authenticatedFetch(API_BASE_URL, path, {
      ...options,
      headers,
    }, token)
  } catch (err) {
    if (err instanceof TypeError) {
      throw new Error(`Cannot reach backend at ${API_BASE_URL}. Start FastAPI or check CORS/network settings.`, {
        cause: err,
      })
    }
    throw err
  }

  if (!response.ok) {
    const detailText = await response.text()
    assertResponseSession(response)
    let message = detailText
    try {
      const parsed = JSON.parse(detailText) as { detail?: unknown }
      if (typeof parsed.detail === 'string') {
        message = parsed.detail
      } else if (Array.isArray(parsed.detail)) {
        message = parsed.detail.filter((item) => item && typeof item.msg === 'string')
          .map((item) => `${Array.isArray(item.loc) ? String(item.loc.at(-1)) + ': ' : ''}${item.msg}`)
          .join('; ') || 'Check the values you entered.'
      }
    } catch {
      message = detailText
    }
    throw new Error(message || `Request failed: ${response.status}`)
  }

  if (response.status === 204) {
    return undefined as T
  }

  const result = await response.json() as T
  assertResponseSession(response)
  return result
}

export async function apiBlob(path: string, token: string, signal?: AbortSignal): Promise<Blob> {
  const response = await authenticatedFetch(API_BASE_URL, path, {
    signal,
  }, token)
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { detail?: unknown } | null
    assertResponseSession(response)
    throw new Error(typeof body?.detail === 'string' ? body.detail : 'Download failed. Check the connection and try again.')
  }
  const blob = await response.blob()
  assertResponseSession(response)
  return blob
}

export function liveWebSocketUrl(sessionId: string): string {
  const base = API_BASE_URL.replace(/^http/, 'ws')
  return `${base}/ws/v1/sessions/${encodeURIComponent(sessionId)}/live`
}
