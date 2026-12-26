import markdown from '../../resources/resume.md?raw'

export interface Section {
  title: string
  dates?: string
  paragraphs: string[]
  bullets: string[]
}

/** The `##` headings in order, with the `###` headings under each. */
export const resumeOutline: { heading: string; entries: string[] }[] = []

/** Splits resume.md into sections keyed by heading text (any level). */
function parse(source: string) {
  const sections = new Map<string, Section>()
  let current: Section | undefined
  for (const raw of source.split('\n')) {
    const line = raw.trim()
    const heading = line.match(/^(#+) (.+)$/)
    if (heading) {
      if (heading[1] === '##') resumeOutline.push({ heading: heading[2], entries: [] })
      if (heading[1] === '###') resumeOutline.at(-1)!.entries.push(heading[2])
      current = { title: heading[2], paragraphs: [], bullets: [] }
      sections.set(current.title, current)
    } else if (!line || !current) continue
    else if (line.startsWith('- ')) current.bullets.push(line.slice(2))
    else if (/^\*[^*]*\d{4}[^*]*\*$/.test(line)) current.dates = line.slice(1, -1)
    else current.paragraphs.push(line)
  }
  return sections
}

const sections = parse(markdown)

// Interests are one comma-separated line, such as "Tennis, Rock Climbing (aggressively mediocre)".
// Give each its own section. Commas inside brackets do not count.
for (const interest of sections
  .get('Interests')
  ?.paragraphs.join(' ')
  .match(/(?:\([^)]*\)+|[^,(])+/g) ?? []) {
  const [, title, detail] = interest.trim().match(/^([^(]+?)\s*(?:\((.*)\))?$/)!
  const text = detail?.replace(/^e\.g\. /, 'For example, ')
  resumeOutline.find((o) => o.heading === 'Interests')!.entries.push(title)
  sections.set(title, {
    title,
    paragraphs: [text ? text[0].toUpperCase() + text.slice(1) : 'Ask me about it!'],
    bullets: [],
  })
}

export function resumeSection(title: string): Section {
  const section = sections.get(title)
  if (!section) throw new Error(`resume.md has no heading "${title}"`)
  return section
}
