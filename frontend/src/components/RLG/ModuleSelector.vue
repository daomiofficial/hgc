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
