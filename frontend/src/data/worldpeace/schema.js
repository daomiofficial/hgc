// Zod-Schema für die Struktur eines Weltfriedens-Nodes.
//
// `stance` ist bewusst ein Enum und kein Freitext: erstens lässt sich
// eine Position damit farbig markieren, zweitens ist das die Voraussetzung,
// um später mehrere Nodes themenübergreifend vergleichen zu können.

import {z} from 'zod'

export const stanceSchema = z.enum(['pro', 'contra', 'neutral'])

// Quellen im Fließtext (Parteien-Stellungnahmen) — optional.
const partySourceSchema = z.url().optional()

// Quellen bei Fakten — Pflicht, weil ein Fakt ohne Quelle nichts wert ist.
const factSourceSchema = z.object({
  title: z.string().min(1),
  publisher: z.string().optional(),
  url: z.url(),
  date: z.string().optional()
})

export const partyPositionSchema = z.object({
  party: z.string().min(1),
  stance: stanceSchema,
  argument: z.string().optional().default(''),
  source: partySourceSchema
})

export const factSchema = z.object({
  claim: z.string().min(1),
  source: factSourceSchema
})

export const statusSchema = z.object({
  text: z.string().min(1),
  lastChecked: z.string().optional()
})

// Das Frontmatter einer Node-Datei. Der Erklärungs-Text selbst steht
// NICHT hier, sondern als Markdown-Body unter dem Frontmatter.
export const worldPeaceNodeFrontmatterSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  position: z.object({
    x: z.number(),
    y: z.number()
  }),
  size: z.number().int().positive().optional().default(120),
  summary: z.string().optional(),
  status: statusSchema.optional(),
  parties: z.array(partyPositionSchema).optional().default([]),
  facts: z.array(factSchema).optional().default([])
})

export const parseNodeFrontmatter = data =>
  worldPeaceNodeFrontmatterSchema.safeParse(data)
