/**
 * Font catalog from fontsource.org + dynamic loader via jsDelivr CDN.
 * Each entry maps display name → fontsource package id.
 */

export interface FontEntry {
  name:     string
  id:       string
  category: 'sans-serif' | 'serif' | 'monospace' | 'display'
}

export const FONTS: FontEntry[] = [
  // Sans-serif
  { name: 'Inter',            id: 'inter',             category: 'sans-serif' },
  { name: 'Roboto',           id: 'roboto',            category: 'sans-serif' },
  { name: 'Open Sans',        id: 'open-sans',         category: 'sans-serif' },
  { name: 'Lato',             id: 'lato',              category: 'sans-serif' },
  { name: 'Montserrat',       id: 'montserrat',        category: 'sans-serif' },
  { name: 'Poppins',          id: 'poppins',           category: 'sans-serif' },
  { name: 'Nunito',           id: 'nunito',            category: 'sans-serif' },
  { name: 'Raleway',          id: 'raleway',           category: 'sans-serif' },
  { name: 'Source Sans 3',    id: 'source-sans-3',     category: 'sans-serif' },
  { name: 'Ubuntu',           id: 'ubuntu',            category: 'sans-serif' },
  { name: 'Space Grotesk',    id: 'space-grotesk',     category: 'sans-serif' },
  { name: 'DM Sans',          id: 'dm-sans',           category: 'sans-serif' },
  { name: 'Outfit',           id: 'outfit',            category: 'sans-serif' },
  // Serif
  { name: 'Playfair Display', id: 'playfair-display',  category: 'serif'      },
  { name: 'Merriweather',     id: 'merriweather',      category: 'serif'      },
  { name: 'Lora',             id: 'lora',              category: 'serif'      },
  { name: 'PT Serif',         id: 'pt-serif',          category: 'serif'      },
  { name: 'Crimson Pro',      id: 'crimson-pro',       category: 'serif'      },
  // Monospace
  { name: 'Fira Code',        id: 'fira-code',         category: 'monospace'  },
  { name: 'JetBrains Mono',   id: 'jetbrains-mono',    category: 'monospace'  },
  { name: 'Source Code Pro',  id: 'source-code-pro',   category: 'monospace'  },
  // Display / decorative
  { name: 'Pacifico',         id: 'pacifico',          category: 'display'    },
  { name: 'Lobster',          id: 'lobster',           category: 'display'    },
  { name: 'Righteous',        id: 'righteous',         category: 'display'    },
]

const _loaded = new Set<string>()

/** Inject a fontsource CSS link (via jsDelivr) the first time a font is requested */
export function loadFont(id: string): void {
  if (_loaded.has(id) || typeof document === 'undefined') return
  _loaded.add(id)
  const link  = document.createElement('link')
  link.rel    = 'stylesheet'
  link.href   = `https://cdn.jsdelivr.net/npm/@fontsource/${id}/index.css`
  document.head.appendChild(link)
}

/** Font stack string suitable for font-family CSS */
export function fontStack(entry: FontEntry): string {
  const fallback =
    entry.category === 'monospace' ? 'monospace'
    : entry.category === 'serif'   ? 'serif'
    : 'sans-serif'
  return `'${entry.name}', ${fallback}`
}
