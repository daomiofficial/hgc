<!--
  `/groceries` – zeigt ausschließlich den Einkaufs-Questlog aus dem RLG.
  Die Wahl liegt in `rlg.settings.mainGroceriesLogId` (Sync, geräteübergreifend).
-->
<template>
  <QuestLogPage
    :setting-key="GROCERIES_QUEST_LOG_SETTING"
    :select-label="$t('RLGPage.groceries.mainQuestLog')"
    :empty-label="$t('RLGPage.groceries.noQuestLog')"
  />
</template>

<script setup>
import QuestLogPage from '@/components/RLG/QuestLogPage.vue'
import {GROCERIES_QUEST_LOG_SETTING} from '@/composables/useQuestLogs'

defineOptions({name: 'GroceriesPage'})
</script>
