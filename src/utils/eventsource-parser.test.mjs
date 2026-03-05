import { describe, it, expect } from 'vitest'
import { createParser } from './eventsource-parser.mjs'

function encode(str) {
  return new TextEncoder().encode(str)
}

describe('createParser', () => {
  it('parses a simple data event', () => {
    const events = []
    const parser = createParser((e) => events.push(e))
    parser.feed(encode('data: hello\n\n'))
    expect(events).toHaveLength(1)
    expect(events[0]).toMatchObject({ type: 'event', data: 'hello' })
  })

  it('parses multi-line data field', () => {
    const events = []
    const parser = createParser((e) => events.push(e))
    parser.feed(encode('data: line1\ndata: line2\n\n'))
    expect(events[0].data).toBe('line1\nline2')
  })

  it('parses event name field', () => {
    const events = []
    const parser = createParser((e) => events.push(e))
    parser.feed(encode('event: update\ndata: payload\n\n'))
    expect(events[0].event).toBe('update')
  })

  it('parses id field', () => {
    const events = []
    const parser = createParser((e) => events.push(e))
    parser.feed(encode('id: 42\ndata: msg\n\n'))
    expect(events[0].id).toBe('42')
  })

  it('emits reconnect-interval for retry field', () => {
    const events = []
    const parser = createParser((e) => events.push(e))
    parser.feed(encode('retry: 5000\n\n'))
    expect(events[0]).toMatchObject({ type: 'reconnect-interval', value: 5000 })
  })

  it('ignores comment lines', () => {
    const events = []
    const parser = createParser((e) => events.push(e))
    parser.feed(encode(': this is a comment\ndata: real\n\n'))
    expect(events).toHaveLength(1)
    expect(events[0].data).toBe('real')
  })

  it('handles \\r\\n line endings', () => {
    const events = []
    const parser = createParser((e) => events.push(e))
    parser.feed(encode('data: crlf\r\n\r\n'))
    expect(events[0].data).toBe('crlf')
  })

  it('handles chunked delivery across multiple feeds', () => {
    const events = []
    const parser = createParser((e) => events.push(e))
    parser.feed(encode('data: hel'))
    expect(events).toHaveLength(0)
    parser.feed(encode('lo\n\n'))
    expect(events).toHaveLength(1)
    expect(events[0].data).toBe('hello')
  })

  it('handles BOM at start', () => {
    const events = []
    const parser = createParser((e) => events.push(e))
    const bom = new Uint8Array([239, 187, 191])
    const rest = encode('data: bom-test\n\n')
    const chunk = new Uint8Array(bom.length + rest.length)
    chunk.set(bom)
    chunk.set(rest, bom.length)
    parser.feed(chunk)
    expect(events[0].data).toBe('bom-test')
  })

  it('parses meta field into extra array', () => {
    const events = []
    const parser = createParser((e) => events.push(e))
    parser.feed(encode('meta: {"usage":10}\ndata: x\n\n'))
    expect(events[0].extra).toBeDefined()
    expect(events[0].extra[0]).toHaveProperty('meta')
  })

  it('resets state cleanly', () => {
    const events = []
    const parser = createParser((e) => events.push(e))
    parser.feed(encode('data: first\n\n'))
    parser.reset()
    parser.feed(encode('data: second\n\n'))
    expect(events).toHaveLength(2)
    expect(events[1].data).toBe('second')
  })

  it('parses multiple events in a single chunk', () => {
    const events = []
    const parser = createParser((e) => events.push(e))
    parser.feed(encode('data: one\n\ndata: two\n\n'))
    expect(events).toHaveLength(2)
    expect(events[0].data).toBe('one')
    expect(events[1].data).toBe('two')
  })

  it('does not emit event for empty data', () => {
    const events = []
    const parser = createParser((e) => events.push(e))
    parser.feed(encode('\n\n'))
    expect(events).toHaveLength(0)
  })
})
