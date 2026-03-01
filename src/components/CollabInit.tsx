'use client'

import { useEffect, useState } from 'react'
import { connectYjs, setAwareness, onAwarenessChange, getAwarenessStates, getClientId } from '../realtime/yjsDoc'
import { useCanvasStore } from '../realtime/store'
import type { SceneDocument } from '../model/types'

const USER_COLORS = ['#FF6B9D', '#00D4FF', '#FFB800', '#00FF88', '#B388FF', '#FF8A65']

export function useCollabPresence() {
  const [connectedCount, setConnectedCount] = useState(1)
  const [isConnected, setIsConnected] = useState(false)
  const { doc, setDoc, addLog } = useCanvasStore()
  const clientId = getClientId()

  useEffect(() => {
    const color = USER_COLORS[Math.floor(Math.random() * USER_COLORS.length)]
    
    let provider: ReturnType<typeof connectYjs> | null = null
    
    try {
      provider = connectYjs('swarm-canvas-v1')
      
      provider.on('status', ({ status }: { status: string }) => {
        setIsConnected(status === 'connected')
        if (status === 'connected') addLog('↔ WebSocket connected — multi-tab sync active')
      })

      setAwareness({
        clientId,
        name: `User ${clientId.slice(-4).toUpperCase()}`,
        cursor: null,
        color,
        isAgent: false,
      })

      const yDoc = provider.doc.getMap<string>('document')
      let lastAppliedVersion = doc.version

      // Listen for remote doc updates
      const handleRemoteDoc = () => {
        const remoteStr = yDoc.get('scene')
        if (!remoteStr) return
        try {
          const remote: SceneDocument = JSON.parse(remoteStr)
          if (remote.version > lastAppliedVersion) {
            lastAppliedVersion = remote.version
            setDoc(remote)
          }
        } catch {}
      }

      yDoc.observe(handleRemoteDoc)

      // Awareness changes → update connected count
      const unsubAwareness = onAwarenessChange(() => {
        const states = getAwarenessStates()
        setConnectedCount(states.size)
      })

      return () => {
        yDoc.unobserve(handleRemoteDoc)
        unsubAwareness()
      }
    } catch (e) {
      console.warn('[Collab] Connection failed, offline mode')
    }
  }, [])

  // Push local doc changes to Yjs
  useEffect(() => {
    try {
      const provider = connectYjs('swarm-canvas-v1')
      const yDoc = provider.doc.getMap<string>('document')
      provider.doc.transact(() => {
        yDoc.set('scene', JSON.stringify(doc))
      })
    } catch {}
  }, [doc.version])

  return { connectedCount, isConnected }
}
