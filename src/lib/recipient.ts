// This NC delivery prototype accepts US numbers, with an optional +1 prefix.
export function normalizeRecipientPhone(value: string): string | null {
  if (!/^\+?[\d\s().-]+$/.test(value.trim())) return null
  const digits = value.replace(/\D/g, '')
  const national = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits
  return /^[2-9]\d{2}[2-9]\d{6}$/.test(national) ? `+1${national}` : null
}
