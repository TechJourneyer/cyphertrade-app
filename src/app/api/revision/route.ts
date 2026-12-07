import { NextResponse } from 'next/server'
import { readWebRevision } from '@/lib/deployRevision'

export const dynamic = 'force-dynamic'

export function GET() {
  return NextResponse.json({ data: readWebRevision() })
}
