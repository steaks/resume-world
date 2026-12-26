const TOKEN = /\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*/g

/** Renders the two bits of inline markdown resume.md uses: links and bold. */
export function Inline({ text }: { text: string }) {
  const parts: React.ReactNode[] = []
  let last = 0
  for (const match of text.matchAll(TOKEN)) {
    parts.push(text.slice(last, match.index))
    const [whole, label, url, bold] = match
    parts.push(
      url ? (
        <a key={match.index} href={url} target="_blank" rel="noreferrer">
          {label}
        </a>
      ) : (
        <strong key={match.index}>{bold}</strong>
      ),
    )
    last = match.index + whole.length
  }
  parts.push(text.slice(last))
  return parts
}
