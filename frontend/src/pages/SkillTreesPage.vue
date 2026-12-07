<template>
  <q-page>
    <wrapper-card>
      <wrapper-header title="Skilltrees verwalten" />

      <wrapper-text-block class="text-body2">
        Skilltrees sortieren, ein- oder ausblenden, umbenennen und neue
        anlegen. Ein Klick auf den Namen öffnet den Tree im Skilltree-View.
      </wrapper-text-block>

      <div class="row justify-end q-mb-md">
        <q-btn
          class="toolbar-btn"
          flat
          dense
          no-caps
          icon="mdi-account-group-outline"
          label="Community Hub"
          @click="router.push('/community')"
        />
      </div>

      <SkillTreeManager
        variant="page"
        @select="openTree"
        @created="openTree"
      />
    </wrapper-card>
  </q-page>
</template>

<script setup>
import {useRouter} from 'vue-router'

import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import WrapperTextBlock from '@/components/wrapper/WrapperTextBlock.vue'
import SkillTreeManager from '@/components/skilltree/SkillTreeManager.vue'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'

const router = useRouter()
const settings = useSkillTreeSettingsStore()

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
