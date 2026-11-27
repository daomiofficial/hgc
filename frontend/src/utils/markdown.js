/**
 * Markdown rendern (Journal, später weitere Textflächen).
 *
 * `html: false` verhindert rohes HTML in der Quelle; `DOMPurify` bereinigt
 * das Ergebnis zusätzlich. Links werden als `rel`/`target` markiert.
 */

import MarkdownIt from 'markdown-it'
import DOMPurify from 'dompurify'

const md = new MarkdownIt({
  html: false,
  linkify: true,
  breaks: true
})

const defaultLinkOpen = md.renderer.rules.link_open ?? ((tokens, idx, options, env, self) => self.renderToken(tokens, idx, options))

md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  const token = tokens[idx]
  const targetIndex = token.attrIndex('target')

  if (targetIndex < 0) {
    token.attrPush(['target', '_blank'])
  } else {
    token.attrs[targetIndex][1] = '_blank'
  }

  token.attrSet('rel', 'noopener noreferrer')

  return defaultLinkOpen(tokens, idx, options, env, self)
}

/**
 * Rendert Markdown zu bereinigtem HTML.
 *
 * @param {string} text Markdown-Quelle
 * @returns {string} sicheres HTML
 */
export function renderMarkdown(text) {
  return DOMPurify.sanitize(md.render(String(text || '')))
}
