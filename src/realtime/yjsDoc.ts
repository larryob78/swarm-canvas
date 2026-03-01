'use client'

import * as Y from 'yjs'
import { WebsocketProvider } from 'y-websocket'

// Singleton doc + provider per browser session
let _ydoc: Y.Doc | null = null
let _provider: WebsocketProvider | null = null
let _clientId: string | null = null

export function getClientId(): string {
  if (!_clientId) {
    _clientId = `user-${Math.random().toString(36).slice(2, 8)}`
  }
  return _clientId
}

export function getYDoc(): Y.Doc {
  if (!_ydoc) {
    _ydoc = new Y.Doc()
  }
  return _ydoc
}

export function getProvider(): WebsocketProvider | null {
  return _provider
}

export function connectYjs(roomName = 'swarm-canvas-default'): WebsocketProvider {
  if (_provider) return _provider

  const ydoc = getYDoc()

  try {
    _provider = new WebsocketProvider(
      'ws://localhost:1234',
      roomName,
      ydoc,
      { connect: true }
    )

    _provider.on('status', (event: { status: string }) => {
      console.log('[Yjs] Status:', event.status)
    })
  } catch (e) {
    console.warn('[Yjs] WebSocket connection failed, running in offline mode:', e)
  }

  return _provider!
}

export function disconnectYjs() {
  if (_provider) {
    _provider.destroy()
    _provider = null
  }
  if (_ydoc) {
    _ydoc.destroy()
    _ydoc = null
  }
}

// Shared awareness map for cursors and presence
export interface AwarenessState {
  clientId: string
  name: string
  cursor: { x: number; y: number } | null
  color: string
  agentId?: string
  isAgent?: boolean
}

export function setAwareness(state: Partial<AwarenessState>) {
  if (!_provider?.awareness) return
  _provider.awareness.setLocalStateField('user', {
    ...(_provider.awareness.getLocalState()?.user || {}),
    ...state,
  })
}

export function getAwarenessStates(): Map<number, { user: AwarenessState }> {
  if (!_provider?.awareness) return new Map()
  return _provider.awareness.getStates() as Map<number, { user: AwarenessState }>
}

export function onAwarenessChange(cb: () => void): () => void {
  if (!_provider?.awareness) return () => {}
  _provider.awareness.on('change', cb)
  return () => _provider?.awareness?.off('change', cb)
}
