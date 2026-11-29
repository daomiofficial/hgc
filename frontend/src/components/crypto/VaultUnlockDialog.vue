<template>
  <q-dialog
    v-model="unlockOpen"
    persistent
  >
    <q-card class="vault-unlock">
      <q-card-section class="vault-unlock__head">
        <q-icon
          name="mdi-lock-alert"
          size="28px"
          color="primary"
        />

        <div class="vault-unlock__text">
          <div class="text-subtitle1">
            Daten-Tresor entsperren
          </div>

          <div class="text-caption text-grey-6">
            Storyline, Journal und Fokus-Tripel sind verschlüsselt. Gib dein
            <strong>Login-Passwort</strong> ein – daraus wird der Schlüssel
            lokal neu abgeleitet (kein zusätzlicher Schlüssel, kein Upload).
            Danach läuft der Sync automatisch weiter.
          </div>
        </div>
      </q-card-section>

      <q-card-section class="q-pt-none">
        <q-input
          v-model="password"
          :type="showPassword ? 'text' : 'password'"
          outlined
          dense
          autofocus
          label="Login-Passwort"
          autocomplete="current-password"
          :error="Boolean(errorMessage)"
          :error-message="errorMessage"
          @keyup.enter="submit"
        >
          <template #append>
            <q-btn
              flat
              round
              dense
              :icon="showPassword ? 'mdi-eye-off' : 'mdi-eye'"
              :aria-label="showPassword ? 'Passwort verbergen' : 'Passwort anzeigen'"
              @click="showPassword = !showPassword"
            />
          </template>
        </q-input>
      </q-card-section>

      <q-card-actions align="right">
        <q-btn
          flat
          no-caps
          label="Später"
          @click="cancel"
        />

        <q-btn
          unelevated
          no-caps
          color="primary"
          label="Entsperren"
          :loading="busy"
          @click="submit"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {ref} from 'vue'

import {
  closeVaultUnlock,
  submitVaultUnlock,
  useVaultUnlock
} from '@/composables/useVaultUnlock'

const {unlockOpen} = useVaultUnlock()

const password = ref('')
const showPassword = ref(false)
const busy = ref(false)
const errorMessage = ref('')

async function submit() {
  if (busy.value) {
    return
  }

  busy.value = true
  errorMessage.value = ''

  try {
    const unlocked = await submitVaultUnlock(password.value)

    if (!unlocked) {
      errorMessage.value = 'Passwort konnte den Tresor nicht entsperren.'
      return
    }

    password.value = ''
    showPassword.value = false
  } finally {
    busy.value = false
  }
}

function cancel() {
  password.value = ''
  errorMessage.value = ''
  closeVaultUnlock()
}
</script>

<style scoped>
.vault-unlock {
  width: min(440px, 92vw);
}

.vault-unlock__head {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.vault-unlock__text {
  min-width: 0;
}
</style>
