import {
  createElement,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Settings,
  X,
  Menu,
  BookOpen,
  FlaskConical,
  Warehouse,
  Castle,
  Orbit,
  Coins,
  Save,
  RotateCcw,
  CircleHelp,
  Plus,
  Minus,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  Flame,
  Shield,
  Heart,
  Zap,
  Eye,
  Sparkles,
  Lock,
  Check,
  Compass,
  Move,
  Mouse,
  Footprints,
  Hourglass,
  Dna,
  Crown,
  ScrollText,
  Drama,
  Package,
  Skull,
  Gem,
  Star,
  House,
  Search,
  Telescope,
  Snowflake,
  Apple,
  Moon,
  Smile,
  Camera,
  Aperture,
  NotebookPen,
} from 'lucide'
const icons = {
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Settings,
  X,
  Menu,
  BookOpen,
  FlaskConical,
  Warehouse,
  Castle,
  Orbit,
  Coins,
  Save,
  RotateCcw,
  CircleHelp,
  Plus,
  Minus,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  Flame,
  Shield,
  Heart,
  Zap,
  Eye,
  Sparkles,
  Lock,
  Check,
  Compass,
  Move,
  Mouse,
  Footprints,
  Hourglass,
  Dna,
  Crown,
  ScrollText,
  Drama,
  Package,
  Skull,
  Gem,
  Star,
  House,
  Search,
  Telescope,
  Snowflake,
  Apple,
  Moon,
  Smile,
  Camera,
  Aperture,
  NotebookPen,
}
export const $ = (sel) => document.querySelector(sel)
export const icon = (key) =>
  createElement(icons[key], { width: 20, height: 20, 'stroke-width': 1.5, 'aria-hidden': true }).outerHTML
export const escape = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
export const cap = (s) => escape(s.charAt(0).toUpperCase() + s.slice(1))
export function btn(act, label, cls = '', disabled = false, title = '') {
  return `<button data-act="${escape(act)}" class="${cls}" ${disabled ? 'disabled' : ''} ${title ? `title="${escape(title)}" aria-label="${escape(title)}"` : ''}>${label}</button>`
}
export const ib = (act, glyph, label) => btn(act, icon(glyph), 'square', false, label)
export const stations = {
  market: ['Réserve', 'Warehouse', 'Marché & inventaire'],
  alchemy: ['Atelier', 'FlaskConical', 'Alchimie'],
  ritual: ['Rituel', 'Orbit', 'Cercle rituel'],
  habitat: ['Habitats', 'Castle', 'Confinement'],
  grimoire: ['Grimoire', 'BookOpen', 'Grimoire'],
  portal: ['Portail', 'Aperture', 'Les Failles'],
}
export const species = {
  biped: 'Bipède',
  quadruped: 'Quadrupède',
  floating: 'Spectre',
  arachnid: 'Arachnide',
  serpentine: 'Serpentiforme',
  flying: 'Volant',
  amorphous: 'Amorphe',
  articulated_object: 'Objet animé',
}
export const cell = (id) => ({ physical: 'Enclos physique', spectral: 'Chambre spectrale' })[id] || escape(id)
export const meter = (label, n) =>
  `<div class="stat"><label>${label}<b>${Math.round(n)} %</b></label><div><i style="width:${Math.round(n)}%"></i></div></div>`
export const options = (pairs, selected) =>
  pairs
    .map(
      ([v, k]) =>
        `<option value="${escape(v)}" ${String(v) === String(selected) ? 'selected' : ''}>${escape(k)}</option>`,
    )
    .join('')
export const field = (label, key, content) =>
  `<label class="field">${label}<select data-field="${key}">${content}</select></label>`
export const range = (name, label, value, min = 0, max = 100) =>
  `<label class="field">${label}<output>${value}</output><input data-range="${name}" type="range" min="${min}" max="${max}" value="${value}"></label>`
