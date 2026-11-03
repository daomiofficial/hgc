<template>
  <q-page>
    <wrapper-card class="text-center">
      <wrapper-info-text v-if="getGlobalLanguage() === 'de'">{{ $t('label.language.de.notavailable') }}</wrapper-info-text>

      <wrapper-header :title="$t('knowledge.home.title')"/>
      <wrapper-text-block class="q-my-sm">
        The knowledge hub features pages with summarized knowledge about growth and self
        development topics, for you to learn and grow from.
        <br><br>
        Knowledge Pages:
        <div class="q-pa-sm">
          <q-tree
            dense
            :nodes="treeNodes"
            node-key="label"
            v-model:selected="selected"
          />
        </div>
      </wrapper-text-block>
    </wrapper-card>
  </q-page>
</template>

<script setup>
import { reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import WrapperTextBlock from '@/components/wrapper/WrapperTextBlock.vue'
import WrapperInfoText from '@/components/wrapper/WrapperInfoText.vue'
import { getGlobalLanguage } from '@//utils/browserUtils'

// VARIABLES
// framework
const router = useRouter()
// models
const treeNodes = reactive([
  { label: '🫀🫁 Anatomy Tool 💪🛠️', route: '/knowledge/anatomy' },
  { label: 'Introduction to Breathwork', route: '/knowledge/breathwork' },
  { label: 'Introduction to NSDR', route: '/knowledge/nsdr' },
  { label: 'Introduction to Yoga', route: '/knowledge/yoga' },
  { label: 'Introduction to Meditation', route: '/knowledge/meditation' },
  { label: 'Brand Connections (for Activism!)', route: '/knowledge/brand-connections' },
  { label: '🌐 Empfohlene Quellen 🔗', route: '/knowledge/recommended-sources' },
  { label: '🌐 Quellen 🔗', route: '/knowledge/sources' }
])
const selected = ref('')

// LIFECYCLE HOOKS
watch(() => selected.value, (newVal) => {
  if (newVal) {
    for (const node of treeNodes) {
      if (node.label === newVal) {
        router.push(node.route)
      }
    }
  }
})
</script>
