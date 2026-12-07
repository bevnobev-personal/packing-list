const fmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })

/** "1 day", "5 days" */
export function daysLabel(days: number): string {
  return `${days} ${days === 1 ? 'day' : 'days'}`
}

/** "May 3 – May 7" */
export function formatDates(leave: string, back: string): string {
  const d = (s: string) => fmt.format(new Date(s + 'T00:00:00Z'))
  return `${d(leave)} – ${d(back)}`
}
