import { NextRequest, NextResponse } from 'next/server'
import { runOrchestrator, runSwarmVariants } from '@/src/ai/orchestrator'
import type { SceneDocument } from '@/src/model/types'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { doc, instruction, variants = false, count = 3 }:
      { doc: SceneDocument; instruction: string; variants?: boolean; count?: number } = body

    if (!doc || !instruction) {
      return NextResponse.json({ error: 'Missing doc or instruction' }, { status: 400 })
    }

    const logs: string[] = []
    const onProgress = (msg: string) => { logs.push(msg) }

    if (variants) {
      const results = await runSwarmVariants(doc, instruction, count, onProgress)
      return NextResponse.json({ results, logs })
    } else {
      const result = await runOrchestrator(doc, instruction, 0, onProgress)
      return NextResponse.json({ result, logs })
    }
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
