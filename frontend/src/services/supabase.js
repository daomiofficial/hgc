import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  import.meta.env.QCLI_SUPABASE_URL,
  import.meta.env.QCLI_SUPABASE_PUBLISHABLE_KEY
)
