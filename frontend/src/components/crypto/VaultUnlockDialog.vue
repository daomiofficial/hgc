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
            {{ $t('vaultUnlock.title') }}
          </div>

          <div class="text-caption text-grey-6">
            {{ $t('vaultUnlock.descriptionBefore') }}
            <strong>{{ $t('vaultUnlock.password') }}</strong>
            {{ $t('vaultUnlock.descriptionAfter') }}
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
          :label="$t('vaultUnlock.password')"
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
              :aria-label="showPassword ? $t('vaultUnlock.hidePassword') : $t('vaultUnlock.showPassword')"
              @click="showPassword = !showPassword"
            />
          </template>
        </q-input>
      </q-card-section>

      <q-card-actions align="right">
        <q-btn
          flat
          no-caps
          :label="$t('vaultUnlock.later')"
          @click="cancel"
        />

        <q-btn
          unelevated
          no-caps
          color="primary"
          :label="$t('vaultUnlock.unlock')"
          :loading="busy"
          @click="submit"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {ref} from 'vue'
import {useI18n} from 'vue-i18n'

import {
  closeVaultUnlock,
  submitVaultUnlock,
  useVaultUnlock
} from '@/composables/useVaultUnlock'

const {t} = useI18n({useScope: 'global'})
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
      errorMessage.value = t('vaultUnlock.unlockFailed')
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
