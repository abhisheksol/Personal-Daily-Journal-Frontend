export const cleanText = value => value == null || /^(none|null|undefined)$/i.test(String(value).trim()) ? '' : String(value).trim()

export function durationText(value) {
  const match = cleanText(value).match(/^(?:(\d+) )?(\d+):(\d{2}):(\d{2})(?:\.\d+)?$/)
  if (!match) return ''
  const hours = Number(match[1] || 0) * 24 + Number(match[2])
  return [[hours, 'hour'], [Number(match[3]), 'minute'], [Number(match[4]), 'second']]
    .filter(([n]) => n > 0).map(([n, label]) => `${n} ${label}${n === 1 ? '' : 's'}`).join(' ')
}
