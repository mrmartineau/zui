import type { MenuItemRegistration } from './types'

const TYPEAHEAD_RESET_MS = 500

// Ignores case and accents by the rules of the user's language, so "e" finds
// "Éditer".
const collator = new Intl.Collator(undefined, { sensitivity: 'base' })

export function getMenuItemText(item: MenuItemRegistration) {
  return (item.textValue ?? item.element?.textContent ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .normalize('NFC')
}

export interface MenuTypeaheadState {
  buffer: string
  timestamp: number
}

export function appendTypeaheadCharacter(
  state: MenuTypeaheadState,
  character: string,
  now = Date.now(),
): MenuTypeaheadState {
  const buffer = now - state.timestamp > TYPEAHEAD_RESET_MS ? '' : state.buffer
  // No label starts with a space, so a space only continues a search
  if (!buffer && !character.trim()) return { buffer: '', timestamp: now }
  return { buffer: `${buffer}${character}`, timestamp: now }
}

export function findTypeaheadMatch(
  items: MenuItemRegistration[],
  buffer: string,
  currentId?: string | null,
) {
  const enabledItems = items.filter((item) => !item.disabled)
  if (enabledItems.length === 0 || !buffer) return null

  const currentIndex = enabledItems.findIndex((item) => item.id === currentId)
  const findFrom = (start: number, text: string) => {
    const query = text.normalize('NFC')
    return (
      [...enabledItems.slice(start), ...enabledItems.slice(0, start)].find(
        (item) =>
          collator.compare(
            getMenuItemText(item).slice(0, query.length),
            query,
          ) === 0,
      ) ?? null
    )
  }

  // One letter moves on to the next match. More letters narrow the search, so
  // the current item stays while it still matches.
  if (buffer.length > 1) {
    const match = findFrom(Math.max(currentIndex, 0), buffer)
    if (match) return match
    // The same letter again ("sss") steps through the items that start with it
    if ([...buffer].some((char) => collator.compare(char, buffer[0]) !== 0)) {
      return null
    }
  }
  return findFrom(currentIndex + 1, buffer[0])
}
