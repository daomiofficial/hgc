<!--
  `/achievements` (`/erfolge`) – Erfolgs-Übersicht.

  Zeigt den Standard-Fortschritt aus `data/profile/profileAchievements.js`
  + `useCharacterStats` (gleiche Wahrheit wie Profil und Heute-Modul).
  Ein Pflege-Bereich ist bewusst nur ein Platzhalter/Hinweis (Phase 2);
  es gibt keinen eigenen Storage-Key und keine erfundene Persistenz.
-->
<template>
  <q-page>
    <WrapperCard>
      <WrapperHeader :title="$t('Achievements.page.title')"/>

      <WrapperTextBlock class="achievements-page__intro text-body2">
        {{ $t('Achievements.page.intro') }}
      </WrapperTextBlock>

      <WrapperInlineHeader :label="$t('Achievements.page.progressLabel')"/>

      <div class="achievements-page__list">
        <ProfileAchievementsView :stats="stats"/>
      </div>

      <WrapperInlineHeader :label="$t('Achievements.page.manageLabel')"/>

      <WrapperTextBlock class="achievements-page__hint text-body2">
        {{ $t('Achievements.page.manageHint') }}
      </WrapperTextBlock>

      <div class="q-px-md q-pb-md text-center">
        <ButtonLayoutLinkHome to="/dailies"/>
      </div>
    </WrapperCard>
  </q-page>
</template>

<script setup>
import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import WrapperInlineHeader from '@/components/wrapper/WrapperInlineHeader.vue'
import WrapperTextBlock from '@/components/wrapper/WrapperTextBlock.vue'
import ProfileAchievementsView from '@/components/profile/ProfileAchievementsView.vue'
import ButtonLayoutLinkHome from '@/components/button/ButtonLayoutLinkHome.vue'

import {useCharacterStats} from '@/composables/useCharacterStats'

const {stats} = useCharacterStats()
</script>

<style scoped lang="scss">
.achievements-page__intro,
.achievements-page__hint {
  padding: 0 16px 12px;
}

.achievements-page__list {
  padding: 4px 16px 12px;
}

@media (max-width: 600px) {
  .achievements-page__intro,
  .achievements-page__hint {
    padding: 0 12px 12px;
  }

  .achievements-page__list {
    padding: 4px 12px 12px;
  }
}
</style>
