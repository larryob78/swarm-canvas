#!/usr/bin/env node
/**
 * Yjs WebSocket server for swarm-canvas collaboration
 * Handles y-websocket protocol messages for real-time CRDT sync
 */

const http = require('http')
const WebSocket = require('ws')

const PORT = 1234

// In-memory rooms: roomName -> { docs: Map<clientId, Uint8Array>, clients: Set<ws> }
const rooms = new Map()

function getRoom(name) {
  if (!rooms.has(name)) {
    rooms.set(name, { clients: new Set(), updates: [] })
  }
  return rooms.get(name)
}

const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200)
    res.end(JSON.stringify({ status: 'ok', rooms: rooms.size }))
    return
  }
  res.writeHead(404)
  res.end()
})

const wss = new WebSocket.Server({ server })

wss.on('connection', (ws, req) => {
  const roomName = req.url?.slice(1) || 'default'
  const room = getRoom(roomName)
  room.clients.add(ws)

  console.log(`[WS] Client connected to room: "${roomName}" (${room.clients.size} total)`)

  // Send existing updates to new client
  if (room.updates.length > 0) {
    room.updates.forEach(update => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(update)
      }
    })
  }

  ws.on('message', (message) => {
    // Broadcast to all other clients in same room
    room.clients.forEach(client => {
      if (client !== ws && client.readyState === WebSocket.OPEN) {
        client.send(message)
      }
    })

    // Store updates (simple append log - good enough for demo)
    // In production you'd use y-leveldb or similar persistence
    if (room.updates.length > 100) room.updates.shift() // cap at 100
    room.updates.push(message)
  })

  ws.on('close', () => {
    room.clients.delete(ws)
    console.log(`[WS] Client disconnected from "${roomName}" (${room.clients.size} remaining)`)
    if (room.clients.size === 0) {
      // Keep room data for reconnects, but log it
      console.log(`[WS] Room "${roomName}" is now empty`)
    }
  })

  ws.on('error', (err) => {
    console.warn(`[WS] Client error in "${roomName}":`, err.message)
  })
})

server.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════╗
║  SWARM CANVAS · WebSocket Server     ║
║  ws://localhost:${PORT}                 ║
║  http://localhost:${PORT}/health         ║
╚══════════════════════════════════════╝
  `)
})

process.on('SIGTERM', () => { server.close(); process.exit(0) })
process.on('SIGINT', () => { server.close(); process.exit(0) })
