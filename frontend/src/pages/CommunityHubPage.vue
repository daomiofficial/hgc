<template>
  <q-page>
    <wrapper-card>
      <wrapper-header title="Community Hub" />

      <wrapper-text-block class="text-body2">
        Kuratierte Skilltrees herunterladen. Der Download erzeugt immer eine
        eigene Kopie mit neuen IDs; Fortschritt und Tree-Design bleiben erhalten,
        globale User-Einstellungen werden nicht übernommen.
      </wrapper-text-block>

      <div class="community-hub__tabs">
        <BtnTabs
          v-model="activeTab"
          :options="tabOptions"
          spread
        />
      </div>

      <div
        v-if="activeTab === 'trees'"
        class="community-hub__list"
      >
        <q-card
          v-for="entry in entries"
          :key="entry.id"
          class="community-hub__card"
        >
          <q-card-section>
            <div class="community-hub__card-head">
              <div>
                <div class="community-hub__title">
                  {{ entry.title }}
                </div>

                <div class="community-hub__meta">
                  Community · v{{ entry.version }}
                </div>
              </div>

              <q-btn
                unelevated
                no-caps
                color="primary"
                icon="mdi-download"
                label="Download"
                :loading="downloadingId === entry.id"
                @click="requestDownload(entry)"
              >
                <q-tooltip>Als neue Kopie importieren</q-tooltip>
              </q-btn>
            </div>

            <p class="community-hub__description">
              {{ entry.description }}
            </p>

            <div class="community-hub__tags">
              <q-chip
                v-for="tag in entry.tags"
                :key="tag"
                dense
                square
                size="10px"
                color="primary"
                text-color="white"
              >
                {{ tag }}
              </q-chip>
            </div>
          </q-card-section>
        </q-card>
      </div>

      <div
        v-if="!isLoggedIn"
        class="community-hub__login-hint"
      >
        Download nur mit Konto. Beim Klick öffnet sich die Anmeldung.
      </div>
    </wrapper-card>

    <q-dialog v-model="loginOpen">
      <q-card class="community-hub__login-card">
        <q-card-section>
          <div class="text-subtitle1 text-weight-bold">
            Anmelden zum Download
          </div>
          <div class="text-caption community-hub__login-caption">
            E-Mail und Passwort (bestehendes Konto oder Neuanlage).
          </div>
        </q-card-section>

        <q-card-section class="q-gutter-y-sm">
          <q-input
            v-model="loginEmail"
            dense
            outlined
            label="E-Mail"
            type="email"
            autocomplete="email"
            @keyup.enter="submitLogin"
          />

          <q-input
            v-model="loginPassword"
            dense
            outlined
            label="Passwort"
            type="password"
            autocomplete="current-password"
            @keyup.enter="submitLogin"
          />

          <div
            v-if="loginError"
            class="text-negative text-caption"
          >
            {{ loginError }}
          </div>
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            flat
            dense
            no-caps
            label="Abbrechen"
            @click="cancelLogin"
          />

          <q-btn
            unelevated
            dense
            no-caps
            color="primary"
            label="Anmelden"
            :loading="loginLoading"
            :disable="!loginEmail.trim() || !loginPassword"
            @click="submitLogin"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import {computed, onMounted, ref} from 'vue'
import {Notify} from 'quasar'
import {useRouter} from 'vue-router'

import BtnTabs from '@/components/general/BtnTabs.vue'
import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import WrapperTextBlock from '@/components/wrapper/WrapperTextBlock.vue'
import {COMMUNITY_SKILLTREES} from '@/data/community/communitySkillTrees'
import {downloadCommunitySkillTree} from '@/services/skilltree/communityDownload'
import {getSessionEmail, signInOrSignUp} from '@/services/sync/syncService'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'

const router = useRouter()
const settings = useSkillTreeSettingsStore()

const entries = COMMUNITY_SKILLTREES
const activeTab = ref('trees')
const tabOptions = [{label: 'Trees', value: 'trees'}]

const currentEmail = ref('')
const isLoggedIn = computed(() => Boolean(currentEmail.value))

const downloadingId = ref(null)
const pendingEntry = ref(null)

const loginOpen = ref(false)
const loginEmail = ref('')
const loginPassword = ref('')
const loginError = ref('')
const loginLoading = ref(false)

async function refreshSession() {
  currentEmail.value = (await getSessionEmail()) ?? ''
}

onMounted(refreshSession)

async function requestDownload(entry) {
  await refreshSession()

  if (!isLoggedIn.value) {
    pendingEntry.value = entry
    loginEmail.value = ''
    loginPassword.value = ''
    loginError.value = ''
    loginOpen.value = true
    return
  }

  await runDownload(entry)
}

async function runDownload(entry) {
  downloadingId.value = entry.id

  try {
    const result = downloadCommunitySkillTree(entry)

    settings.activeSkillTreeId = result.id
    settings.markSkillTreeUsed(result.id)

    Notify.create({
      type: 'positive',
      message: `„${result.title}“ importiert (Community v${result.version}).`,
      timeout: 2600
    })

    router.push('/skill-tree')
  } catch (error) {
    console.error('Community-Download fehlgeschlagen', error)

    Notify.create({
      type: 'negative',
      message: 'Community-Tree konnte nicht importiert werden.',
      timeout: 3000
    })
  } finally {
    downloadingId.value = null
  }
}

async function submitLogin() {
  if (loginLoading.value) {
    return
  }

  const email = loginEmail.value.trim().toLowerCase()
  const password = loginPassword.value

  if (!email || !password) {
    return
  }

  loginLoading.value = true
  loginError.value = ''

  try {
    await signInOrSignUp(email, password)
    await refreshSession()
    loginOpen.value = false
    loginPassword.value = ''

    const entry = pendingEntry.value
    pendingEntry.value = null

    if (entry) {
      await runDownload(entry)
    }
  } catch (error) {
    loginError.value = 'Anmeldung fehlgeschlagen. Bitte prüfen.'
    console.error('Community-Login fehlgeschlagen', error)
  } finally {
    loginLoading.value = false
  }
}

function cancelLogin() {
  loginOpen.value = false
  loginPassword.value = ''
  pendingEntry.value = null
  loginError.value = ''
}
</script>

<style scoped lang="scss">
.community-hub__tabs {
  margin: 8px 0 12px;
}

.community-hub__list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.community-hub__card {
  border: 1px solid rgba(127, 127, 127, 0.25);
  border-radius: 12px;

  background: color-mix(in srgb, currentColor 3%, transparent);
}

.community-hub__card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.community-hub__title {
  font-size: 16px;
  font-weight: 700;
}

.community-hub__meta {
  font-size: 11px;

  opacity: 0.6;
}

.community-hub__description {
  margin: 8px 0;

  font-size: 13px;
  line-height: 1.45;

  opacity: 0.8;
}

.community-hub__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.community-hub__login-hint {
  margin-top: 10px;

  font-size: 11px;

  opacity: 0.6;
}

.community-hub__login-card {
  width: min(380px, 92vw);
}

.community-hub__login-caption {
  margin-top: 2px;

  opacity: 0.65;
}
</style>
