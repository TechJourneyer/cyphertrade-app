import { apiGet, apiList, apiPut } from './client'

export interface CockpitOption {
  value: string
  label: string
}

export interface CockpitSetting {
  key: string
  label: string
  description: string
  type: 'integer' | 'decimal' | 'enum'
  value: string
  default: string
  unit: string | null
  min: number | null
  max: number | null
  options: CockpitOption[] | null
  modified: boolean
}

export interface CockpitGroup {
  id: string
  title: string
  settings: CockpitSetting[]
}

export interface CockpitSection {
  id: string
  title: string
  groups: CockpitGroup[]
}

export interface CockpitSettingsPayload {
  sections: CockpitSection[]
}

export interface CockpitChange {
  key: string
  value: string
}

export interface CockpitLogChange {
  key: string
  label: string
  old_value: string | null
  new_value: string
}

export interface CockpitLogBatch {
  batch_id: string
  comment: string | null
  user_name: string | null
  created_at: string | null
  changes: CockpitLogChange[]
}

export function getSettings(): Promise<CockpitSettingsPayload> {
  return apiGet<CockpitSettingsPayload>('/cockpit/settings')
}

export function saveSettings(body: { comment?: string; changes: CockpitChange[] }): Promise<CockpitSettingsPayload> {
  return apiPut<CockpitSettingsPayload>('/cockpit/settings', body)
}

export function listLogs(page = 1) {
  return apiList<CockpitLogBatch>('/cockpit/logs', { page, per_page: 20 })
}
