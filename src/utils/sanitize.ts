/**
 * Minimal HTML sanitizer using an allowlist of tags and attributes.
 * No external dependencies — uses the browser's own DOMParser.
 *
 * In Node / test environments where DOMParser is unavailable,
 * the function returns the string unchanged (for build-time safety).
 */

/** Tags that are safe to keep */
const ALLOWED_TAGS = new Set([
  'p', 'br', 'hr',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'strong', 'b', 'em', 'i', 'u', 's', 'strike',
  'a', 'img',
  'ul', 'ol', 'li',
  'blockquote', 'pre', 'code',
  'div', 'span',
  'table', 'thead', 'tbody', 'tr', 'th', 'td',
])

/** Attributes allowed on ANY tag */
const GLOBAL_ATTRS = new Set(['class', 'id', 'style', 'title', 'lang', 'dir'])

/** Attributes allowed on specific tags only */
const TAG_ATTRS: Record<string, Set<string>> = {
  a:    new Set(['href', 'target', 'rel']),
  img:  new Set(['src', 'alt', 'width', 'height', 'loading']),
  pre:  new Set(['data-lang']),
  code: new Set(['class']),   // language-xxx classes
  td:   new Set(['colspan', 'rowspan']),
  th:   new Set(['colspan', 'rowspan', 'scope']),
}

/** URL schemes we allow.
 *  data: is restricted to base64-encoded raster images only (no SVG — SVG can run scripts). */
const SAFE_PROTOCOLS = /^(https?:|mailto:|#|\/|data:image\/(png|jpeg|gif|webp|avif);base64,)/i

function cleanElement(el: Element): void {
  // Remove disallowed tags (keep their children)
  if (!ALLOWED_TAGS.has(el.tagName.toLowerCase())) {
    const parent = el.parentNode
    if (parent) {
      while (el.firstChild) parent.insertBefore(el.firstChild, el)
      parent.removeChild(el)
    }
    return
  }

  // Remove disallowed attributes
  const allowed = new Set([
    ...GLOBAL_ATTRS,
    ...(TAG_ATTRS[el.tagName.toLowerCase()] ?? []),
  ])

  const toRemove: string[] = []
  for (const attr of el.attributes) {
    if (!allowed.has(attr.name.toLowerCase())) {
      toRemove.push(attr.name)
      continue
    }
    // Sanitize href / src
    if (attr.name === 'href' || attr.name === 'src') {
      if (!SAFE_PROTOCOLS.test(attr.value.trim())) {
        toRemove.push(attr.name)
      }
    }
    // Strip event handlers embedded in style
    if (attr.name === 'style' && /expression\s*\(|javascript:/i.test(attr.value)) {
      toRemove.push(attr.name)
    }
  }
  toRemove.forEach((a) => el.removeAttribute(a))

  // Force safe rel on external links
  if (el.tagName.toLowerCase() === 'a') {
    const href = el.getAttribute('href') ?? ''
    if (href.startsWith('http')) {
      el.setAttribute('rel', 'noopener noreferrer')
    }
  }

  // Recurse into children
  const children = Array.from(el.children)
  children.forEach(cleanElement)
}

/**
 * Sanitize an HTML string.
 * Returns the sanitized string.
 */
export function sanitize(html: string): string {
  if (typeof DOMParser === 'undefined') return html // SSR / build

  const parser = new DOMParser()
  const doc = parser.parseFromString(`<body>${html}</body>`, 'text/html')
  const body = doc.body

  // Remove script / style elements entirely
  body.querySelectorAll('script, style, noscript, iframe, object, embed').forEach((el) => el.remove())

  const children = Array.from(body.children)
  children.forEach(cleanElement)

  return body.innerHTML
}
