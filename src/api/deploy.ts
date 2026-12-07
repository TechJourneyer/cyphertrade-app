import { apiGet } from './client'
import type { DeployRevision } from '@/lib/deployRevision'

export type { DeployRevision }

export function getDeployRevision(): Promise<DeployRevision> {
  return apiGet<DeployRevision>('/deploy/revision')
}
