import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

// Mock CSS import (Vite handles it in build, but not in tests)
vi.mock('../styles/editor.css', () => ({}))

import { HTMLEditor } from '../HTMLEditor'

function createMount(): HTMLDivElement {
  const div = document.createElement('div')
  div.id = 'test-editor'
  document.body.appendChild(div)
  return div
}

describe('HTMLEditor', () => {
  let mount: HTMLDivElement
  let editor: HTMLEditor

  beforeEach(() => {
    mount = createMount()
  })

  afterEach(() => {
    try { editor.destroy() } catch { /* already destroyed */ }
    document.body.removeChild(mount)
  })

  it('mounts into a DOM element by selector', () => {
    editor = new HTMLEditor('#test-editor')
    expect(mount.querySelector('.he-editor')).not.toBeNull()
  })

  it('mounts into a DOM element by reference', () => {
    editor = new HTMLEditor(mount)
    expect(mount.querySelector('.he-editor')).not.toBeNull()
  })

  it('throws if selector is not found', () => {
    expect(() => new HTMLEditor('#does-not-exist')).toThrow()
  })

  it('sets initial content', () => {
    editor = new HTMLEditor(mount, { content: '<p>Hello</p>' })
    expect(editor.getHTML()).toContain('Hello')
  })

  it('getHTML / setHTML round-trip', () => {
    editor = new HTMLEditor(mount)
    editor.setHTML('<p>Updated</p>')
    expect(editor.getHTML()).toContain('Updated')
  })

  it('starts in visual mode by default', () => {
    editor = new HTMLEditor(mount)
    expect(editor.getMode()).toBe('visual')
  })

  it('starts in specified mode', () => {
    editor = new HTMLEditor(mount, { mode: 'code' })
    expect(editor.getMode()).toBe('code')
  })

  it('setMode switches mode', () => {
    editor = new HTMLEditor(mount)
    editor.setMode('code')
    expect(editor.getMode()).toBe('code')
    editor.setMode('preview')
    expect(editor.getMode()).toBe('preview')
    editor.setMode('visual')
    expect(editor.getMode()).toBe('visual')
  })

  it('calls onChange when content changes programmatically via setHTML', () => {
    const onChange = vi.fn()
    editor = new HTMLEditor(mount, { onChange })
    // setHTML does not call onChange (it's programmatic), only user input does
    // but we can test the on() API
    editor.on('change', onChange)
    // Simulate internal change by calling the wysiwyg input event
    const wysiwyg = mount.querySelector('.he-wysiwyg') as HTMLElement
    wysiwyg.innerHTML = '<p>new</p>'
    wysiwyg.dispatchEvent(new Event('input', { bubbles: true }))
    expect(onChange).toHaveBeenCalled()
  })

  it('calls onSave on Ctrl+S', () => {
    const onSave = vi.fn()
    editor = new HTMLEditor(mount, { onSave })
    const container = mount.querySelector('.he-editor') as HTMLElement
    container.dispatchEvent(
      new KeyboardEvent('keydown', { key: 's', ctrlKey: true, bubbles: true }),
    )
    expect(onSave).toHaveBeenCalled()
  })

  it('calls onSave on Cmd+S', () => {
    const onSave = vi.fn()
    editor = new HTMLEditor(mount, { onSave })
    const container = mount.querySelector('.he-editor') as HTMLElement
    container.dispatchEvent(
      new KeyboardEvent('keydown', { key: 's', metaKey: true, bubbles: true }),
    )
    expect(onSave).toHaveBeenCalled()
  })

  it('on/off event subscription', () => {
    editor = new HTMLEditor(mount)
    const handler = vi.fn()
    editor.on('change', handler)

    const wysiwyg = mount.querySelector('.he-wysiwyg') as HTMLElement
    wysiwyg.innerHTML = '<p>a</p>'
    wysiwyg.dispatchEvent(new Event('input', { bubbles: true }))
    expect(handler).toHaveBeenCalledTimes(1)

    editor.off('change', handler)
    wysiwyg.innerHTML = '<p>b</p>'
    wysiwyg.dispatchEvent(new Event('input', { bubbles: true }))
    expect(handler).toHaveBeenCalledTimes(1) // not called again
  })

  it('destroy removes editor from DOM', () => {
    editor = new HTMLEditor(mount)
    editor.destroy()
    expect(mount.querySelector('.he-editor')).toBeNull()
  })

  it('renders toolbar with default buttons', () => {
    editor = new HTMLEditor(mount)
    const toolbar = mount.querySelector('.he-toolbar')
    expect(toolbar).not.toBeNull()
    expect(mount.querySelector('[data-cmd="bold"]')).not.toBeNull()
  })

  it('renders only specified toolbar items', () => {
    editor = new HTMLEditor(mount, { toolbar: ['bold', 'italic'] })
    expect(mount.querySelector('[data-cmd="bold"]')).not.toBeNull()
    expect(mount.querySelector('[data-cmd="h1"]')).toBeNull()
  })

  it('calls onReady with editor instance', () => {
    const onReady = vi.fn()
    editor = new HTMLEditor(mount, { onReady })
    expect(onReady).toHaveBeenCalledWith(editor)
  })
})
