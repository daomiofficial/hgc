<!--
  Questboard – Demo einer „Anschlagtafel".

  Bewusst als Design-Test angelegt: Kork-Pinnwand mit Holzrahmen, Zetteln,
  Pins und Klebeband. Die Inhalte sind statisch (keine Buchung, kein Store).
-->
<template>
  <q-page>
    <wrapper-card>
      <wrapper-header title="Questboard">
        <template #actions>
          <!-- Haupt-Zugriffspunkt: der Haupt-Questlog auf `/quests`. -->
          <q-btn
            class="toolbar-btn"
            color="primary"
            unelevated
            no-caps
            icon="mdi-format-list-checks"
            :label="mainQuestLog?.title || $t('RLGPage.quests.title')"
            :aria-label="$t('RLGPage.quests.mainQuestLog')"
            to="/quests"
          >
            <q-tooltip :delay="300">
              {{ $t('RLGPage.quests.mainQuestLog') }}
            </q-tooltip>
          </q-btn>
        </template>
      </wrapper-header>

      <div class="questboard">
        <div class="questboard__board">
          <q-card
            v-for="note in notes"
            :key="note.id"
            flat
            class="questboard__note"
            :class="`questboard__note--${note.tone}`"
            :style="{
              '--tilt': `${note.tilt}deg`,
              '--note-width': `${note.width}px`
            }"
          >
            <span
              v-if="note.fix === 'pin'"
              class="questboard__pin"
            />
            <span
              v-else
              class="questboard__tape"
            />

            <div class="questboard__note-title">{{ note.title }}</div>
            <p class="questboard__note-text">{{ note.text }}</p>

            <div class="questboard__note-meta">{{ note.meta }}</div>
          </q-card>
        </div>
      </div>
    </wrapper-card>
  </q-page>
</template>

<script setup>
import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import {useQuestLogs} from '@/composables/useQuestLogs'

const {mainQuestLog} = useQuestLogs()

const notes = [
  {
    id: 'today',
    title: 'Heute',
    text: '3 Tasks offen · 1 Walk · Abendroutine',
    meta: 'Tagesanfang',
    tone: 'warm',
    tilt: -2.4,
    width: 210,
    fix: 'pin'
  },
  {
    id: 'walk',
    title: '20 Min Walk',
    text: 'Raus an die Luft, danach Mastery buchen.',
    meta: 'Bewegung',
    tone: 'mint',
    tilt: 1.8,
    width: 190,
    fix: 'tape'
  },
  {
    id: 'breath',
    title: 'Breathwork',
    text: '10 Minuten Box-Breathing vor dem Journal.',
    meta: 'Skill',
    tone: 'plain',
    tilt: -1.2,
    width: 200,
    fix: 'pin'
  },
  {
    id: 'water',
    title: 'Wasser',
    text: 'Glas am Schreibtisch leeren, bevor der nächste Block startet.',
    meta: 'Notiz',
    tone: 'blue',
    tilt: 2.6,
    width: 230,
    fix: 'tape'
  },
  {
    id: 'week',
    title: 'Wochenziel',
    text: '5 × Bewegung, 3 × Wissen, 1 × Release.',
    meta: 'Planung',
    tone: 'warm',
    tilt: -3.1,
    width: 220,
    fix: 'pin'
  },
  {
    id: 'idea',
    title: 'Idee',
    text: 'Questboard später mit echten Quests füttern.',
    meta: 'Backlog',
    tone: 'mint',
    tilt: 1.4,
    width: 200,
    fix: 'tape'
  }
]
</script>

<style scoped>
.questboard {
  padding: 0 16px 20px;
}

/* Kork + Holzrahmen: Rahmen über Border, Kork über Verläufe + Rauschen. */
.questboard__board {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  align-items: flex-start;

  min-height: 420px;
  padding: 26px 22px;

  border: 10px solid #8b5e34;
  border-radius: 14px;

  background:
    url("data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='120'%20height='120'%3E%3Cfilter%20id='n'%3E%3CfeTurbulence%20type='fractalNoise'%20baseFrequency='0.9'%20numOctaves='3'/%3E%3CfeColorMatrix%20type='saturate'%20values='0'/%3E%3C/filter%3E%3Crect%20width='100%25'%20height='100%25'%20filter='url(%23n)'%20opacity='0.18'/%3E%3C/svg%3E") center / 120px 120px,
    radial-gradient(120% 90% at 30% 20%, #c98f5a 0%, #b0763f 45%, #8f5a2c 100%);

  box-shadow:
    inset 0 0 24px rgba(60, 32, 12, 0.45),
    inset 0 0 0 2px rgba(255, 226, 180, 0.25),
    0 10px 24px rgba(0, 0, 0, 0.35);
}

.questboard__note {
  position: relative;

  width: min(var(--note-width, 210px), 100%);
  padding: 14px 14px 12px;

  border-radius: 3px;

  background: #fdf6e3;
  color: #2f2a22;

  box-shadow:
    0 6px 14px rgba(0, 0, 0, 0.35),
    0 1px 0 rgba(255, 255, 255, 0.6) inset;

  transform: rotate(var(--tilt, 0deg));

  transition:
    transform 0.22s ease,
    box-shadow 0.22s ease;
}

.questboard__note:hover {
  transform: rotate(0deg) translateY(-4px);

  box-shadow:
    0 14px 26px rgba(0, 0, 0, 0.45),
    0 1px 0 rgba(255, 255, 255, 0.6) inset;
}

.questboard__note--warm {
  background: linear-gradient(180deg, #fdf6e3 0%, #f7ebcf 100%);
}

.questboard__note--mint {
  background: linear-gradient(180deg, #f2fbf1 0%, #e3f4e0 100%);
}

.questboard__note--blue {
  background: linear-gradient(180deg, #f0f7fd 0%, #e0eefa 100%);
}

.questboard__note-title {
  margin-bottom: 6px;

  font-family: Georgia, 'Times New Roman', serif;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.questboard__note-text {
  margin: 0 0 10px;

  font-size: 12.5px;
  line-height: 1.45;
}

.questboard__note-meta {
  font-size: 9px;
  letter-spacing: 0.12em;
  text-transform: uppercase;

  opacity: 0.55;
}

/* Pin: kleiner Metallkopf mit Lichtpunkt. */
.questboard__pin {
  position: absolute;
  top: -7px;
  left: 50%;

  width: 14px;
  height: 14px;

  border-radius: 50%;

  background:
    radial-gradient(circle at 34% 30%, #ffffff 0%, #e5c07b 28%, #b3341f 70%, #6d1a0e 100%);

  transform: translateX(-50%);

  box-shadow:
    0 2px 3px rgba(0, 0, 0, 0.45),
    0 0 0 1px rgba(0, 0, 0, 0.25);
}

/* Klebeband: halbtransparenter Streifen, leicht schief. */
.questboard__tape {
  position: absolute;
  top: -9px;
  left: 50%;

  width: 64px;
  height: 18px;

  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.55) 0%,
    rgba(226, 214, 178, 0.5) 100%
  );

  transform: translateX(-50%) rotate(-2deg);

  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.18);

  opacity: 0.9;
}

@media (max-width: 599px) {
  .questboard__board {
    padding: 20px 14px;
    gap: 14px;
  }

  .questboard__note {
    width: 100%;
  }
}
</style>
