<!--
  `/quests` – zeigt ausschließlich den Haupt-Questlog aus dem RLG.
  Die Wahl liegt in `rlg.settings.mainQuestLogId` (Sync, geräteübergreifend).
-->
<template>
  <QuestLogPage
    :setting-key="MAIN_QUEST_LOG_SETTING"
    :select-label="$t('RLGPage.quests.mainQuestLog')"
    :empty-label="$t('RLGPage.quests.noQuestLog')"
  />
</template>

<script setup>
import QuestLogPage from '@/components/RLG/QuestLogPage.vue'
import {MAIN_QUEST_LOG_SETTING} from '@/composables/useQuestLogs'

defineOptions({name: 'QuestsPage'})
</script>
