/**
 * iOS-style emoji picker popup.
 * showEmojiPicker(anchor, onPick) — renders a floating panel anchored below
 * the given element and calls onPick(emoji) when the user selects one.
 */

interface EmojiCategory {
  id:     string
  icon:   string
  title:  string
  emojis: string[]
}

const CATEGORIES: EmojiCategory[] = [
  {
    id: 'smileys', icon: '😊', title: 'Caritas',
    emojis: [
      '😀','😃','😄','😁','😆','😅','🤣','😂','🙂','🙃','😉','😊','😇',
      '🥰','😍','🤩','😘','😗','😚','😙','🥲','😋','😛','😜','🤪','😝',
      '🤑','🤗','🤭','🤫','🤔','🤐','🤨','😐','😑','😶','😏','😒','🙄',
      '😬','🤥','😌','😔','😪','🤤','😴','😷','🤒','🤕','🤢','🤮','🤧',
      '🥵','🥶','🥴','😵','🤯','🤠','🥸','😎','🤓','🧐','😕','😟','🙁',
      '☹️','😮','😯','😲','😳','🥺','😦','😧','😨','😰','😥','😢','😭',
      '😱','😖','😣','😞','😓','😩','😫','🥱','😤','😡','😠','🤬','😈',
      '👿','💀','☠️','💩','🤡','👹','👺','👻','👽','👾','🤖',
    ],
  },
  {
    id: 'people', icon: '👋', title: 'Gestos',
    emojis: [
      '👋','🤚','✋','🖐️','👌','🤌','✌️','🤞','🤟','🤘','🤙',
      '👈','👉','👆','🖕','👇','☝️','👍','👎','✊','👊','🤛','🤜',
      '👏','🙌','👐','🤲','🤝','🙏','✍️','💅','🤳','💪','🦾',
      '🦵','🦶','👂','🦻','👃','👀','👁️','👅','👄',
      '👶','🧒','👦','👧','🧑','👱','👨','🧔','👩','🧓','👴','👵',
      '🧑‍⚕️','👨‍⚕️','👩‍⚕️','🧑‍💻','👨‍💻','👩‍💻','🧑‍🎨','👨‍🎨','👩‍🎨',
    ],
  },
  {
    id: 'animals', icon: '🐶', title: 'Animales',
    emojis: [
      '🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼','🐨','🐯','🦁','🐮','🐷',
      '🐸','🐵','🙈','🙉','🙊','🐒','🐔','🐧','🐦','🦅','🦆','🦉','🦇',
      '🐺','🐗','🐴','🦄','🐝','🪱','🐛','🦋','🐌','🐞','🐜','🦟','🦗',
      '🕷️','🦂','🐢','🐍','🦎','🦕','🐙','🦑','🦀','🐠','🐟','🐬','🐳',
      '🦈','🐊','🐅','🐆','🦓','🐘','🦛','🦏','🐪','🦒','🦘','🦬','🐄',
      '🐎','🐑','🦙','🐐','🦌','🐕','🐩','🦮','🐈','🐓','🦃','🦜','🐇',
    ],
  },
  {
    id: 'food', icon: '🍎', title: 'Comida',
    emojis: [
      '🍏','🍎','🍐','🍊','🍋','🍌','🍉','🍇','🍓','🫐','🍒','🍑','🥭',
      '🍍','🥥','🥝','🍅','🫒','🥑','🍆','🥦','🥬','🥒','🌶️','🧄','🧅',
      '🥔','🍠','🥐','🥯','🍞','🥖','🫓','🧀','🥚','🍳','🧈','🥞','🧇',
      '🥓','🥩','🍗','🍖','🌭','🍔','🍟','🍕','🫔','🌮','🌯','🥙','🥗',
      '🍲','🍛','🍜','🍝','🍣','🍱','🍤','🍙','🍚','🍦','🍧','🍨','🍩',
      '🍪','🎂','🍰','🧁','🥧','🍫','🍬','🍭','🍯','☕','🍵','🧃','🥤',
      '🧋','🍺','🍻','🥂','🍷','🥃','🍸','🍹','🥄','🍴','🥢',
    ],
  },
  {
    id: 'activities', icon: '⚽', title: 'Actividades',
    emojis: [
      '⚽','🏀','🏈','⚾','🥎','🎾','🏐','🏉','🥏','🎱','🏓','🏸','🥊',
      '🥋','🥅','⛳','🎣','🤿','🎽','🛹','🛼','🛷','⛸️','🥌','🎿','⛷️',
      '🏂','🪂','🏋️','🤼','🤸','⛹️','🏊','🚴','🏆','🥇','🥈','🥉','🏅',
      '🎖️','🎪','🤹','🎭','🎨','🎬','🎤','🎧','🎼','🎹','🥁','🪘',
      '🎷','🎺','🎸','🪗','🎻','🎲','♟️','🎯','🎳','🎮','🕹️','🎰',
    ],
  },
  {
    id: 'travel', icon: '✈️', title: 'Viajes',
    emojis: [
      '🚗','🚕','🚙','🚌','🏎️','🚓','🚑','🚒','🛻','🚚','🚛','🚜',
      '🏍️','🛵','🚲','🛴','🚏','⛽','🚨','🚥','🚦','🚧','⚓','⛵',
      '🛶','🚤','🛳️','🚢','✈️','🛩️','🚁','🛰️','🚀','🛸',
      '🎡','🎢','🏗️','🏠','🏡','🏢','🏥','🏦','🏨','🏪','🏫','🏬',
      '🏭','🏯','🏰','💒','🗼','🗽','⛪','🕌','⛩️','🌅','🌄','🌠',
      '🎇','🎆','🌇','🌆','🏙️','🌃','🌌','🌍','🌎','🌏','🪐','🌋',
    ],
  },
  {
    id: 'objects', icon: '💡', title: 'Objetos',
    emojis: [
      '⌚','📱','💻','⌨️','🖥️','🖨️','🖱️','💾','💿','📀','📷','📸',
      '📹','🎥','📺','📻','🎙️','📡','🔋','🔌','💡','🔦','🕯️','🪔',
      '🛏️','🛋️','🚿','🛁','🧴','🧼','🧹','🧺','🧻','🪣','🧽','🧰',
      '🔧','🔩','⚙️','🪛','🔨','🛠️','🔗','🪝','🧲','⚗️','🧪','🧬',
      '🔭','🔬','💊','💉','🩺','🩻','🩼','🚪','🪑','🖼️','🎁','🎀',
      '🎊','🎉','🎈','📦','📝','✏️','🔍','🔒','🔓','💰','💎','⚖️',
    ],
  },
  {
    id: 'symbols', icon: '❤️', title: 'Símbolos',
    emojis: [
      '❤️','🧡','💛','💚','💙','💜','🖤','🤍','🤎','💔','❤️‍🔥','❤️‍🩹',
      '❣️','💕','💞','💓','💗','💖','💘','💝','💟',
      '⭐','🌟','✨','💫','⚡','🔥','💥','❄️','🌈','☀️','🌤️','⛅',
      '☁️','🌧️','⛈️','🌩️','🌨️','🌪️','🌊','🌙','☄️','🌈',
      '💯','✅','❌','⭕','⛔','🚫','❗','❓','‼️','💢','♨️','⚠️',
      '♻️','✔️','➕','➖','➗','✖️','💲','©️','®️','™️',
      '🔅','🔆','🔇','🔊','📣','♠️','♣️','♥️','♦️','🎵','🎶',
      '🏧','♿','🚹','🚺','🚼','🚻','🛗','ℹ️','🔤','🆗','🆙','🆒',
    ],
  },
]

// ─── State ───────────────────────────────────────────────────────────────────

let _picker: HTMLElement | null = null

function _close(): void {
  if (_picker) {
    _picker.remove()
    _picker = null
    document.removeEventListener('mousedown', _onOutside)
  }
}

function _onOutside(e: MouseEvent): void {
  if (_picker && !_picker.contains(e.target as Node)) _close()
}

// ─── Public API ───────────────────────────────────────────────────────────────

export function showEmojiPicker(
  anchor: HTMLElement,
  onPick: (emoji: string) => void,
): void {
  _close()

  const picker = document.createElement('div')
  picker.className = 'he-emoji-picker'

  // ── Tabs ──────────────────────────────────────────────────────────────────
  const tabBar = document.createElement('div')
  tabBar.className = 'he-ep-tabs'

  // ── Grid ──────────────────────────────────────────────────────────────────
  const grid = document.createElement('div')
  grid.className = 'he-ep-grid'

  const renderCategory = (id: string): void => {
    grid.innerHTML = ''
    const cat = CATEGORIES.find((c) => c.id === id)!
    for (const emoji of cat.emojis) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'he-ep-emoji'
      btn.textContent = emoji
      btn.addEventListener('mousedown', (e) => e.preventDefault())
      btn.addEventListener('click', (e) => {
        e.stopPropagation()
        onPick(emoji)
        _close()
      })
      grid.appendChild(btn)
    }
    tabBar.querySelectorAll<HTMLElement>('.he-ep-tab').forEach((t) => {
      t.classList.toggle('he-active', t.dataset.catId === id)
    })
  }

  for (const cat of CATEGORIES) {
    const tab = document.createElement('button')
    tab.type = 'button'
    tab.className = 'he-ep-tab'
    tab.title = cat.title
    tab.textContent = cat.icon
    tab.dataset.catId = cat.id
    tab.addEventListener('mousedown', (e) => e.preventDefault())
    tab.addEventListener('click', (e) => {
      e.stopPropagation()
      renderCategory(cat.id)
    })
    tabBar.appendChild(tab)
  }

  picker.appendChild(tabBar)
  picker.appendChild(grid)
  document.body.appendChild(picker)
  _picker = picker

  // ── Position — always anchored to the button (position:fixed, viewport coords)
  const rect = anchor.getBoundingClientRect()
  const pw   = 320
  const ph   = picker.offsetHeight || 300

  // Prefer opening below; flip above if it would clip the bottom
  const top = (rect.bottom + 6 + ph <= window.innerHeight)
    ? rect.bottom + 6
    : rect.top - ph - 6

  // Align left edge with button; shift left if it clips the right edge
  const left = Math.min(rect.left, window.innerWidth - pw - 8)

  picker.style.top  = `${Math.max(8, top)}px`
  picker.style.left = `${Math.max(8, left)}px`

  renderCategory(CATEGORIES[0].id)

  setTimeout(() => {
    document.addEventListener('mousedown', _onOutside)
  }, 0)
}
