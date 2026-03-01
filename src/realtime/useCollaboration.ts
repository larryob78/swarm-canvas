'use client'

import { useEffect, useRef } from 'react'
import { useCanvasStore, AGENT_COLORS } from './store'
import { connectYjs, setAwareness, onAwarenessChange, getAwarenessStates, getClientId } from './yjsDoc'
import type { SceneDocument } from '../model/types'

const USER_COLORS = ['#FF6B9D', '#00D4FF', '#FFB800', '#00FF88', '#B388FF', '#FF8A65']

function getRandomColor() {
  return USER_COLORS[Math.floor(Math.random() * USER_COLORS.length)]
}

export function useCollaboration() {
  const { doc, setDoc, addLog, setAgentCursors } = useCanvasStore()
  const colorRef = useRef(getRandomColor())
  const clientId = getClientId()
  const lastDocVersion = useRef(doc.version)
  const isApplyingRemote = useRef(false)

  useEffect(() => {
    // Connect to Yjs WebSocket server
    const provider = connectYjs('swarm-canvas-v1')
    const ydoc = provider?.doc

    if (!ydoc) return

    // Set local presence
    setAwareness({
      clientId,
      name: `User ${clientId.slice(5, 9)}`,
      cursor: null,
      color: colorRef.current,
      isAgent: false,
    })

    // Shared document state via Yjs map
    const yDoc = ydoc.getMap<string>('document')

    // When remote doc changes, update our store
    const handleDocChange = () => {
      if (isApplyingRemote.current) return
      const remoteDocStr = yDoc.get('scene')
      if (remoteDocStr) {
        try {
          const remoteDoc: SceneDocument = JSON.parse(remoteDocStr)
          const localDoc = useCanvasStore.getState().doc
          // Only apply if remote is newer
          if (remoteDoc.version > localDoc.version) {
            isApplyingRemote.current = true
            setDoc(remoteDoc)
            isApplyingRemote.current = false
            addLog(`↓ Received doc update v${remoteDoc.version} from collaborator`)
          }
        } catch (e) {
          console.warn('[Collab] Failed to parse remote doc:', e)
        }
      }
    }

    yDoc.observe(handleDocChange)

    // Watch awareness for remote cursors
    const unsubAwareness = onAwarenessChange(() => {
      const states = getAwarenessStates()
      const remoteCursors: typeof AGENT_COLORS extends Record<string, string> ? {
        agentId: string; x: number; y: number; color: string; active: boolean
      }[] : never[] = []

      states.forEach((state, id) => {
        const user = state?.user
        if (!user || user.clientId === clientId) return
        if (user.cursor && user.isAgent) {
          remoteCursors.push({
            agentId: user.agentId || user.name,
            x: user.cursor.x,
            y: user.cursor.y,
            color: user.color || '#fff',
            active: true,
          })
        }
      })

      if (remoteCursors.length > 0) {
        const currentCursors = useCanvasStore.getState().agentCursors
        // Merge remote agent cursors with local ones
        const localAgentIds = new Set(currentCursors.map(c => c.agentId))
        const merged = [
          ...currentCursors,
          ...remoteCursors.filter(c => !localAgentIds.has(c.agentId))
        ]
        setAgentCursors(merged)
      }
    })

    return () => {
      yDoc.unobserve(handleDocChange)
      unsubAwareness()
    }
  }, [])

  // Push local doc changes to Yjs
  useEffect(() => {
    if (doc.version === lastDocVersion.current) return
    if (isApplyingRemote.current) return

    lastDocVersion.current = doc.version

    const provider = connectYjs('swarm-canvas-v1')
    const ydoc = provider?.doc
    if (!ydoc) return

    const yDoc = ydoc.getMap<string>('document')
    ydoc.transact(() => {
      yDoc.set('scene', JSON.stringify(doc))
    })
  }, [doc])

  // Broadcast local mouse cursor
  const broadcastCursor = (x: number, y: number) => {
    setAwareness({ cursor: { x, y } })
  }

  return { broadcastCursor, clientId, color: colorRef.current }
}
