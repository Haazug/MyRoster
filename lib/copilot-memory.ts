export const MEMORY_LIMIT = 20

// "lembra-te que …", "remember that …", "ricorda che …", "souviens-toi que …", "recuerda que …"
export function memoryNote(content: string): string | null {
  const m = content.trim().match(/^(?:lembra-te|lembra|recorda-te|remember|ricorda|souviens-toi|rappelle-toi|recuerda|acu[eé]rdate)\b[\s,:;-]*(?:(?:que|that|che|de)\s+)?(.+)$/i)
  const note = m?.[1]?.trim().slice(0, 200)
  return note || null
}
