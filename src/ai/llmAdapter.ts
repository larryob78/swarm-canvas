export interface LLM {
  completeJSON(prompt: string): Promise<unknown>
}

// Deterministic mock - works with no API keys
export class MockLLM implements LLM {
  async completeJSON(prompt: string): Promise<unknown> {
    // Parse what's being asked based on keywords
    await new Promise(r => setTimeout(r, 200)) // simulate latency
    
    if (prompt.includes('decompose') || prompt.includes('steps')) {
      const instruction = prompt.match(/instruction: "(.+?)"/)?.[1] || ''
      return {
        steps: [
          { agent: 'CreativeDirector', task: 'Update copy for: ' + instruction },
          { agent: 'Layout', task: 'Adjust layout for: ' + instruction },
          { agent: 'Type', task: 'Optimize typography for: ' + instruction },
          { agent: 'BrandGuardian', task: 'Enforce brand rules for: ' + instruction },
        ]
      }
    }

    if (prompt.includes('CreativeDirector')) {
      return {
        agentId: 'CreativeDirector',
        cursor: { x: 200, y: 300 },
        ops: [],
        notes: ['Will update headline and subline copy']
      }
    }

    return { agentId: 'Unknown', cursor: { x: 0, y: 0 }, ops: [], notes: [] }
  }
}

// Anthropic adapter - stub (safe, no key exposure)
export class AnthropicLLM implements LLM {
  private apiKey: string
  constructor(apiKey: string) { this.apiKey = apiKey }
  
  async completeJSON(prompt: string): Promise<unknown> {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 2048,
        messages: [{ role: 'user', content: prompt + '\n\nRespond with valid JSON only.' }],
      })
    })
    const data = await res.json()
    const text = data.content?.[0]?.text || '{}'
    return JSON.parse(text.replace(/```json|```/g, '').trim())
  }
}

// OpenAI adapter - stub
export class OpenAILLM implements LLM {
  private apiKey: string
  constructor(apiKey: string) { this.apiKey = apiKey }

  async completeJSON(prompt: string): Promise<unknown> {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${this.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: [
          { role: 'system', content: 'You are a design agent. Respond with valid JSON only.' },
          { role: 'user', content: prompt },
        ],
        response_format: { type: 'json_object' },
      })
    })
    const data = await res.json()
    return JSON.parse(data.choices?.[0]?.message?.content || '{}')
  }
}

export function createLLM(): LLM {
  if (process.env.ANTHROPIC_API_KEY) return new AnthropicLLM(process.env.ANTHROPIC_API_KEY)
  if (process.env.OPENAI_API_KEY) return new OpenAILLM(process.env.OPENAI_API_KEY)
  return new MockLLM()
}
