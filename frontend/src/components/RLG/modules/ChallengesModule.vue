<template>
  <!-- SECTION: Header -->
  <q-card-section v-if="showHeader" class="row text-left q-pb-none">
    <div class="h-2 q-pl-sm">{{ $t('RLGPage.challenges.title') }}</div>

    <q-space />

    <!--&lt;!&ndash; Button: Add New Quest &ndash;&gt;-->
    <!--<q-btn flat round icon="add" @click="openAddChallengeDialog = true">-->
    <!--  <q-tooltip :delay="500">{{ $t('RLGPage.label.challenges.create')}}</q-tooltip>-->
    <!--</q-btn>-->

    <!--&lt;!&ndash; Button: Delete All Quests &ndash;&gt;-->
    <!--<q-btn flat round icon="delete" @click="deleteAllChallenges">-->
    <!--  <q-tooltip :delay="500">{{ $t('global.label.deleteall') }}</q-tooltip>-->
    <!--</q-btn>-->
  </q-card-section>

  <!-- SECTION: Challenges -->
  <q-card-section v-for="challenge in challenges" :key="challenge.name">
    <q-card flat bordered>
      <q-card-section class="q-pa-sm">
        {{ challenge.name }}
      </q-card-section>

      <q-separator />

      <q-card-section class="row q-pa-sm">

      <div class="col-2 q-pr-sm text-right">{{ challenge.playerOne.name }}</div>

      <div class="col-8 row no-wrap">
        <div class="bars bar1" :style="'width:' + challenge.playerOne.percentage + '%'" />

        <div class="bars bar2" :style="'width:' + challenge.playerTwo.percentage + '%'" />

        <q-tooltip>
          {{ challenge.playerOne.name + ': ' + challenge.playerOne.amount }}
          -
          {{ challenge.playerOne.percentage + '%' }}
          <br>
          {{ challenge.playerTwo.name + ': ' + challenge.playerTwo.amount }}
          -
          {{ challenge.playerTwo.percentage + '%' }}
        </q-tooltip>
      </div>

      <div class="col-2 q-pl-sm text-left">{{ challenge.playerTwo.name }}</div>

      </q-card-section>
    </q-card>
  </q-card-section>
</template>

<script setup>
import { ref } from 'vue'

// region PROPS

defineProps({
  showHeader: {
    type: Boolean,
    default: true
  }
})

// endregion

// region VARIABLES

// local
// const l1 = ref(500)
// const l2 = ref(100)
const challenges = ref([
  {
    name: 'Running in KM',
    playerOne: {
      name: 'Nico',
      amount: 40,
      percentage: 50
    },
    playerTwo: {
      name: 'Rob',
      amount: 240,
      percentage: 50
    }
  },
  {
    name: 'Wim Hof Rounds',
    playerOne: {
      name: 'Nico',
      amount: 4,
      percentage: 50
    },
    playerTwo: {
      name: 'Rob',
      amount: 3,
      percentage: 50
    }
  }
])

// endregion

// region LIFECYCLE HOOKS

for (const challenge of challenges.value) {
  const totalAmount = challenge.playerOne.amount + challenge.playerTwo.amount

  challenge.playerOne.percentage = totalAmount > 0
    ? Math.round((challenge.playerOne.amount / totalAmount) * 100)
    : 0
  challenge.playerTwo.percentage = totalAmount > 0
    ? Math.round((challenge.playerTwo.amount / totalAmount) * 100)
    : 0
}

// endregion
</script>

<style lang="scss" scoped>
/* https://jsfiddle.net/8pzqfb7k/5/ for reference */
.bars {
  margin-top: auto;
  margin-bottom: auto;
  height: 10px;
  border-radius: 3px;
}

.bar1 {
  background-color: green;
  box-shadow: 0 0 10px green;
  border: 1px solid green;
}
.bar2 {
  background-color: red;
  box-shadow: 0 0 10px red;
  border: 1px solid red;
}
</style>
