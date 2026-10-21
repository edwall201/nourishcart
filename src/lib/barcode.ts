// Preserve leading zeros in UPC-A, EAN-8, EAN-13 and GTIN-14 identifiers.
export function normalizeBarcode(value: string): string | null {
  const digits = value.trim()
  if (!/^(\d{8}|\d{12}|\d{13}|\d{14})$/.test(digits)) return null
  let sum = 0
  for (let i = digits.length - 2, weight = 3; i >= 0; i--, weight = weight === 3 ? 1 : 3) {
    sum += Number(digits[i]) * weight
  }
  if ((10 - sum % 10) % 10 !== Number(digits.at(-1))) return null
  // iOS can report UPC-A as EAN-13 with a leading zero.
  return digits.length > 12 ? digits.replace(/^0+(?=\d{12})/, '') : digits
}
