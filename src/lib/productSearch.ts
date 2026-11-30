function words(value: string) {
  return (value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).map((word) => {
    if (word.length > 4 && word.endsWith('ies')) return word.slice(0, -3) + 'y'
    if (/(ches|shes|xes|zes|sses)$/.test(word)) return word.slice(0, -2)
    if (word.length > 3 && word.endsWith('s') && !/(ss|us|is)$/.test(word)) return word.slice(0, -1)
    return word
  })
}

// Match whole words, so apple does not match pineapple, or pear match pearl.
export function matchesProductSearch(name: string, query: string) {
  if (!query.trim()) return true
  const queryWords = words(query)
  if (!queryWords.length) return false
  const nameWords = new Set(words(name))
  return queryWords.every((word) => nameWords.has(word))
}
