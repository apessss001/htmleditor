import { describe, it, expect } from 'vitest'
import { sanitize } from '../utils/sanitize'

describe('sanitize', () => {
  it('passes safe HTML unchanged in structure', () => {
    const html = '<p>Hello <strong>world</strong></p>'
    const result = sanitize(html)
    expect(result).toContain('<strong>world</strong>')
    expect(result).toContain('<p>')
  })

  it('removes <script> tags', () => {
    const html = '<p>Text</p><script>alert("xss")</script>'
    expect(sanitize(html)).not.toContain('<script>')
    expect(sanitize(html)).not.toContain('alert')
  })

  it('removes on* attributes', () => {
    const html = '<p onclick="alert(1)">Click me</p>'
    expect(sanitize(html)).not.toContain('onclick')
  })

  it('removes javascript: hrefs', () => {
    const html = '<a href="javascript:alert(1)">click</a>'
    expect(sanitize(html)).not.toContain('javascript:')
  })

  it('keeps safe hrefs', () => {
    const html = '<a href="https://example.com">link</a>'
    const result = sanitize(html)
    expect(result).toContain('href="https://example.com"')
  })

  it('removes disallowed tags but keeps text content', () => {
    const html = '<div><marquee>Hello</marquee></div>'
    const result = sanitize(html)
    expect(result).not.toContain('<marquee>')
    expect(result).toContain('Hello')
  })

  it('removes <style> tags', () => {
    const html = '<style>body { display: none }</style><p>Hi</p>'
    expect(sanitize(html)).not.toContain('<style>')
    expect(sanitize(html)).not.toContain('display: none')
  })

  it('keeps img with safe src', () => {
    const html = '<img src="https://example.com/img.png" alt="test" />'
    const result = sanitize(html)
    expect(result).toContain('src="https://example.com/img.png"')
    expect(result).toContain('alt="test"')
  })

  it('removes img with javascript: src', () => {
    const html = '<img src="javascript:alert(1)" />'
    expect(sanitize(html)).not.toContain('javascript:')
  })

  it('adds rel=noopener on external links', () => {
    const html = '<a href="https://example.com">link</a>'
    expect(sanitize(html)).toContain('rel="noopener noreferrer"')
  })

  it('handles empty string', () => {
    expect(sanitize('')).toBe('')
  })

  it('handles nested allowed tags', () => {
    const html = '<ul><li><strong>item</strong></li></ul>'
    const result = sanitize(html)
    expect(result).toContain('<ul>')
    expect(result).toContain('<li>')
    expect(result).toContain('<strong>')
  })
})
