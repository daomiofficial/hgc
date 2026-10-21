// Lädt alle Markdown-Nodes aus ./nodes, parst das YAML-Frontmatter,
// validiert es mit zod und baut daraus Vue-Flow-Nodes.
//
// Ein fehlerhafter Node wirft im DEV hart mit klarer Meldung, damit
// Tippfehler auffallen, bevor committet wird.

import {parse as parseYaml} from 'yaml'
import {parseNodeFrontmatter} from './schema'

const modules = import.meta.glob('./nodes/*.md', {
  eager: true,
  query: '?raw',
  import: 'default'
})

// Frontmatter = Block zwischen zwei --- Zeilen. Alles danach ist der Body.
const parseFrontmatter = raw => {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(raw)

  if (!match) {
    return {data: {}, body: raw}
  }

  return {
    data: parseYaml(match[1]) ?? {},
    body: match[2]
  }
}

const buildNode = (filename, raw) => {
  const {data, body} = parseFrontmatter(raw)
  const result = parseNodeFrontmatter(data)

  if (!result.success) {
    const issues = result.error.issues
      .map(issue => `  - ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n')

    throw new Error(
      `Ungültiger Weltfriedens-Node in "${filename}":\n${issues}`
    )
  }

  const node = result.data

  return {
    id: node.id,
    type: 'worldPeace',
    position: node.position,
    data: {
      label: node.label,
      summary: node.summary,
      explanation: body.trim(),
      status: node.status,
      parties: node.parties,
      facts: node.facts
    },
    style: {
      width: `${node.size}px`,
      height: `${node.size}px`
    }
  }
}

export const worldPeaceMarkdownNodes = Object.entries(modules)
  .map(([filename, raw]) => buildNode(filename, raw))
  .sort((a, b) => a.id.localeCompare(b.id))
