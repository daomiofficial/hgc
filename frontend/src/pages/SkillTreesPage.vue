<template>
  <q-page>
    <wrapper-card>
      <wrapper-header :title="$t('SkillTree.manage.title')" />

      <wrapper-text-block class="text-body2">
        {{ $t('SkillTree.manage.intro') }}
      </wrapper-text-block>

      <div class="row justify-end q-mb-md">
        <q-btn
          class="toolbar-btn"
          flat
          dense
          no-caps
          icon="mdi-account-group-outline"
          :label="$t('SkillTree.manage.communityHub')"
          @click="router.push('/community')"
        />
      </div>

      <SkillTreeManager
        v-if="ready"
        variant="page"
        @select="openTree"
        @created="openTree"
      />
    </wrapper-card>
  </q-page>
</template>

<script setup>
import {onMounted, ref} from 'vue'
import {useRouter} from 'vue-router'

import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import WrapperTextBlock from '@/components/wrapper/WrapperTextBlock.vue'
import SkillTreeManager from '@/components/skilltree/SkillTreeManager.vue'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'

const router = useRouter()
const settings = useSkillTreeSettingsStore()
const skillTreeStore = useSkillTreeStore()
const ready = ref(false)

// Direkter Aufruf/Reload der Verwaltungsseite: Stores laden, bevor der
// Manager sie liest oder schreibt (sonst drohen Default-Überschreibungen).
onMounted(async () => {
  await Promise.all([
    settings.ensureLoaded(),
    skillTreeStore.ensureLoaded()
  ])

  ready.value = true
})

/**
 * Öffnet den gewählten (oder frisch angelegten) Tree im Skilltree-View.
 *
 * @param {string|{id: string}} tree Tree-ID oder `{id}`
 */
function openTree(tree) {
  const id = typeof tree === 'string' ? tree : tree?.id

  if (!id) {
    return
  }

  settings.activeSkillTreeId = id
  settings.markSkillTreeUsed(id)
  router.push('/skill-tree')
}
</script>
