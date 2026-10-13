import {z} from 'zod'
import {RLG_BACKUP_FORMAT} from '@/types/rlgBackup'

export const RLGBackupSettingsSchema = z.object({
  mainHeaderActive: z.boolean(),
  dense: z.boolean(),
  moduleTitleSize: z.number(),
  modulesDense: z.boolean(),
  tickerModuleDense: z.boolean(),
})

export const RLGBackupV1Schema = z.object({
  format: z.literal(RLG_BACKUP_FORMAT),
  version: z.literal(1),
  createdAt: z.iso.datetime(),
  sections: z.object({
    pages: z.array(z.unknown()),
    settings: RLGBackupSettingsSchema,
  }),
})

export type ValidatedRLGBackupV1 = z.infer<typeof RLGBackupV1Schema>

export function validateRLGBackupV1(input: unknown) {
  return RLGBackupV1Schema.safeParse(input)
}
