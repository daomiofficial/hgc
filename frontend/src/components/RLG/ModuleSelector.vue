<template>
  <div :class="index > 0 ? 'q-mt-md' : ''">
    <bar-module v-if="type === 'bar'" :id="id" />
    <vitals-module v-else-if="type === 'vitals'" :id="id" />
    <ticker-module v-else-if="type === 'ticker'" :id="id" />
    <timer-module v-else-if="type === 'timer'" :id="id" />
    <quests-module v-else-if="type === 'quests'" :id="id" />
    <daily-quests-module v-else-if="type === 'dailies'" :id="id" />
    <sleep-module v-else-if="type === 'sleep'" :id="id" />
    <note-module v-else-if="type === 'note'" :id="id" />
    <today-opener-module v-else-if="type === 'today-opener'" :id="id" />
    <today-bars-module v-else-if="type === 'today-bars'" :id="id" />
    <today-goals-module v-else-if="type === 'today-goals'" :id="id" />
    <today-data-module v-else-if="type === 'today-data'" :id="id" />
    <today-quote-module v-else-if="type === 'today-quote'" :id="id" />
    <today-random-module v-else-if="type === 'today-random'" :id="id" />
    <today-quick-module v-else-if="type === 'today-quick'" :id="id" />
    <today-focus-module v-else-if="type === 'today-focus'" :id="id" />
    <today-achievements-module v-else-if="type === 'today-achievements'" :id="id" />
    <!--<inventory-module v-else-if="type === 'inventory'" :id="id" />-->
  </div>
</template>

<script setup>
import TickerModule from '@/components/RLG/modules/TickerModule.vue'
import TimerModule from '@/components/RLG/modules/TimerModule.vue'
import QuestsModule from '@/components/RLG/modules/QuestsModule.vue'
import DailyQuestsModule from '@/components/RLG/modules/DailiesModule.vue'
import SleepModule from '@/components/RLG/modules/SleepModule.vue'
import NoteModule from '@/components/RLG/modules/NoteModule.vue'
import BarModule from '@/components/RLG/modules/BarModule.vue'
import VitalsModule from '@/components/RLG/modules/VitalsModule.vue'
import TodayOpenerModule from '@/components/dailies/TodayOpenerModule.vue'
import TodayBarsModule from '@/components/dailies/TodayBarsModule.vue'
import TodayGoalsModule from '@/components/dailies/TodayGoalsModule.vue'
import TodayDataModule from '@/components/dailies/TodayDataModule.vue'
import TodayQuoteModule from '@/components/dailies/TodayQuoteModule.vue'
import TodayRandomModule from '@/components/dailies/TodayRandomModule.vue'
import TodayQuickModule from '@/components/dailies/TodayQuickModule.vue'
import TodayFocusModule from '@/components/dailies/TodayFocusModule.vue'
import TodayAchievementsModule from '@/components/dailies/TodayAchievementsModule.vue'

defineProps({
  type: {
    type: String,
    required: true
  },
  id: {
    type: [String, Number],
    required: true
  },
  data: {
    type: Array,
    required: true
  },
  index: {
    type: String,
    required: true
  }
})
</script>
