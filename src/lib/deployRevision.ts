import fs from 'fs'
import path from 'path'

export interface DeployRevision {
  repo: 'cyphertrade-api' | 'cyphertrade-app'
  branch: string
  commit: string
  committed_at: string | null
  built_at: string | null
}

const processStartedAt = new Date().toISOString()

/**
 * Production images do not contain .git unless the host checkout is mounted.
 * ct-build-app can also stamp DEPLOY_*. Local `next dev` reads the checkout.
 */
export function readWebRevision(root = process.cwd()): DeployRevision {
  const fromEnv = fromEnvironment()
  if (fromEnv.commit !== '') return fromEnv

  const fromGit = fromGitCheckout(root)
  if (fromGit === null) {
    return productionStart(fromEnv)
  }

  if (fromEnv.built_at) {
    fromGit.built_at = fromEnv.built_at
  }

  return productionStart(fromGit)
}

function productionStart(revision: DeployRevision): DeployRevision {
  if (revision.built_at || process.env.NODE_ENV !== 'production') {
    return revision
  }

  return { ...revision, built_at: processStartedAt }
}

function fromEnvironment(): DeployRevision {
  return {
    repo: 'cyphertrade-app',
    branch: readEnv('DEPLOY_BRANCH') || 'unknown',
    commit: readEnv('DEPLOY_COMMIT'),
    committed_at: readEnv('DEPLOY_COMMITTED_AT') || null,
    built_at: readEnv('DEPLOY_BUILT_AT') || null,
  }
}

function fromGitCheckout(root: string): DeployRevision | null {
  const git = gitDirectory(root)
  if (git === null) return null

  let head = ''
  try {
    head = fs.readFileSync(path.join(git, 'HEAD'), 'utf8').trim()
  } catch {
    return null
  }

  let branch = 'detached'
  let sha = ''
  if (head.startsWith('ref: ')) {
    const ref = head.slice(5).trim()
    branch = ref.replace(/^refs\/heads\//, '') || 'unknown'
    sha = shaForRef(git, ref)
  } else if (/^[0-9a-f]{40}$/i.test(head)) {
    sha = head
  }

  if (sha === '') return null

  return {
    repo: 'cyphertrade-app',
    branch,
    commit: sha.slice(0, 7),
    committed_at: reflogTime(path.join(git, 'logs', 'HEAD')),
    built_at: null,
  }
}

function gitDirectory(root: string): string | null {
  const git = path.join(root, '.git')
  if (!fs.existsSync(git)) return null
  if (fs.statSync(git).isDirectory()) return git

  const line = fs.readFileSync(git, 'utf8').trim()
  const match = line.match(/^gitdir:\s*(.+)$/)
  if (!match) return null
  const target = path.isAbsolute(match[1]) ? match[1] : path.resolve(root, match[1])
  return fs.existsSync(target) && fs.statSync(target).isDirectory() ? target : null
}

function shaForRef(git: string, ref: string): string {
  const loose = path.join(git, ref)
  if (fs.existsSync(loose) && fs.statSync(loose).isFile()) {
    const sha = fs.readFileSync(loose, 'utf8').trim()
    return /^[0-9a-f]{40}$/i.test(sha) ? sha.toLowerCase() : ''
  }

  const packed = path.join(git, 'packed-refs')
  if (!fs.existsSync(packed)) return ''
  for (const line of fs.readFileSync(packed, 'utf8').split('\n')) {
    if (!line.endsWith(' ' + ref)) continue
    const sha = line.split(' ')[0]?.trim() ?? ''
    if (/^[0-9a-f]{40}$/i.test(sha)) return sha.toLowerCase()
  }
  return ''
}

function reflogTime(file: string): string | null {
  if (!fs.existsSync(file)) return null
  const lines = fs.readFileSync(file, 'utf8').trim().split('\n')
  const line = lines[lines.length - 1] ?? ''
  const match = line.match(/ (\d{9,}) [+-]\d{4}/)
  if (!match) return null
  return new Date(Number(match[1]) * 1000).toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' }).replace(' ', 'T') + '+05:30'
}

function readEnv(key: string): string {
  const value = process.env[key]
  return typeof value === 'string' ? value.trim() : ''
}
