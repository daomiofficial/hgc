<!--
  Design-Test: Storyline-History

  Spiegel der echten Chat-History (gleiche Klassen/Optik) mit jedem
  `kind` aus `storeStoryline` – inkl. neuer Trip-Reward-Karte, Toggle
  „Mehr anzeigen" und Questline-Chips. Keine echte History, keine Handler.
-->
<template>
  <div class="design-history">
    <div class="storyline__history">
      <template
        v-for="entry in entries"
        :key="entry.id"
      >
        <div class="design-history__kind">
          kind: {{ entry.kind }}<template v-if="entry.label"> · {{ entry.label }}</template>
        </div>

        <div
          v-if="entry.kind === 'session'"
          class="storyline__session-divider"
        >
          <div class="storyline__session-label">
            Tagesende · {{ entry.sessionEndAt }}
          </div>

          <div class="storyline__day-line">
            <span class="storyline__day-line-label">
              {{ entry.dayLabel || 'Datum' }}
            </span>
          </div>

          <div class="storyline__session-label">
            Tagesbeginn · {{ entry.sessionStartAt }}
          </div>
        </div>

        <div
          v-else-if="entry.kind === 'action' || entry.kind === 'start'"
          class="storyline__event"
        >
          <q-icon
            :name="entry.kind === 'start' ? 'mdi-play-circle-outline' : 'mdi-open-in-new'"
            size="14px"
          />

          <span class="storyline__event-text">{{ entry.text }}</span>

          <span class="storyline__event-time">{{ entry.time }}</span>
        </div>

        <div
          v-else-if="entry.kind === 'rewards'"
          class="storyline__entry storyline__entry--rewards"
        >
          <div class="storyline__reward-card">
            <!-- Level-Up: genaue Optik der Animation (Level X / Level Up!). -->
            <template v-if="entry.rewardsVariant === 'level'">
              <div class="storyline__reward-levelup">
                Level {{ entry.rewards.levelTo }}
              </div>

              <div class="storyline__reward-levelup-sub">
                Level Up!
              </div>
            </template>

            <div
              v-else
              class="storyline__reward-trip"
            >
              <div class="storyline__reward-trip-title">
                <q-icon
                  :name="titleIcon(entry)"
                  size="12px"
                />
                <span>{{ entry.rewardsTitle }}</span>
              </div>

              <div class="storyline__reward-trip-values">
                <RewardValue
                  v-if="entry.rewards.xp > 0"
                  type="xp"
                  :amount="entry.rewards.xp"
                />
                <RewardValue
                  v-if="entry.rewards.mastery > 0"
                  type="mastery"
                  :amount="entry.rewards.mastery"
                />
              </div>

              <div
                v-if="extraChips(entry).length"
                class="storyline__reward-chips storyline__reward-chips--secondary"
              >
                <span
                  v-for="chip in extraChips(entry)"
                  :key="chip.key"
                  class="storyline__reward-chip"
                  :class="`storyline__reward-chip--${chip.tone}`"
                >
                  <q-icon :name="chip.icon" size="14px"/>
                  {{ chip.text }}
                </span>
              </div>
            </div>

            <div
              v-if="hasDetails(entry)"
              class="storyline__reward-more"
            >
              <q-btn
                class="toolbar-btn hgc-more-toggle storyline__reward-more-btn"
                flat
                dense
                no-caps
                size="11px"
                color="primary"
                :label="isExpanded(entry.id) ? 'Weniger anzeigen' : 'Mehr anzeigen'"
                :icon-right="isExpanded(entry.id)
                  ? 'mdi-chevron-up'
                  : 'mdi-chevron-down'"
                @click="toggle(entry.id)"
              />
            </div>

            <div
              v-if="isExpanded(entry.id)"
              class="storyline__reward-details"
            >
              <div
                v-if="entry.rewardsSources?.length"
                class="storyline__reward-sources"
              >
                <span
                  v-for="source in entry.rewardsSources"
                  :key="source.label"
                  class="storyline__reward-source"
                >
                  {{ source.label }} · {{ source.xp }} XP · {{ source.mastery }} MP
                </span>
              </div>

              <div
                v-for="line in entry.breakdown ?? []"
                :key="line"
                class="storyline__reward-dev-line-text"
              >
                {{ line }}
              </div>
            </div>
          </div>
        </div>

        <div
          v-else-if="entry.kind === 'reward'"
          class="storyline__entry storyline__entry--rewards"
        >
          <div class="storyline__reward-card storyline__reward-card--activity">
            <div class="storyline__reward-heading storyline__reward-heading--quiet">
              <q-icon name="mdi-foot-print" size="12px"/>
              <span>Aktivität</span>
              <span class="storyline__reward-time">{{ entry.time }}</span>

              <q-icon
                name="mdi-close"
                size="12px"
                class="design-history__delete"
              />
            </div>

            <div class="storyline__reward-trip-values">
              <RewardValue
                v-if="entry.xp > 0"
                type="xp"
                :amount="entry.xp"
              />
              <RewardValue
                v-if="entry.mastery > 0"
                type="mastery"
                :amount="entry.mastery"
              />
            </div>

            <div class="storyline__reward-details-text">{{ entry.details }}</div>
          </div>
        </div>

        <div
          v-else
          class="storyline__entry"
          :class="entry.role === 'user'
            ? 'storyline__entry--user'
            : 'storyline__entry--narrator'"
        >
          <div
            v-if="entry.role !== 'user'"
            class="storyline__narrator-avatar"
          >
            <q-icon name="mdi-account-voice" size="24px" color="primary"/>
          </div>

          <div class="storyline__bubble">
            <div class="storyline__meta">
              <span class="storyline__narrator-name">{{ entry.name }}</span>
              <span class="storyline__event-time">{{ entry.time }}</span>

              <q-icon
                v-if="entry.role === 'user'"
                name="mdi-close"
                size="12px"
                class="design-history__delete"
              />
            </div>

            <div class="storyline__text">{{ entry.text }}</div>

            <div
              v-if="entry.options?.length"
              class="design-history__options"
            >
              <span
                v-for="option in entry.options"
                :key="option"
                class="design-history__option"
              >
                {{ option }}
              </span>
            </div>
          </div>

          <div
            v-if="entry.role === 'user'"
            class="storyline__user-avatar"
          >
            <q-icon name="mdi-account" size="24px"/>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import {ref} from 'vue'

import {buildQuestlineRewardChips} from '@/data/questlineRewardChips'
import RewardValue from '@/components/rewards/RewardValue.vue'

const expanded = ref(new Set())

function hasDetails(entry) {
  return Boolean(entry.rewardsSources?.length || entry.breakdown?.length)
}

/** Alle Chips außer XP/Mastery (die stehen groß als RewardValue) und Level
 *  (dafür gibt es die eigene Level-Up-Karte). */
function extraChips(entry) {
  return buildQuestlineRewardChips(entry.rewards)
    .filter(chip => !['xp', 'mastery', 'level'].includes(chip.key))
}

/** Titel-Icon der Reward-Karte: Ausflug = Pfad, Questline = Trophy. */
function titleIcon(entry) {
  if (entry.rewardsIcon) {
    return entry.rewardsIcon
  }

  return entry.rewardsVariant === 'trip'
    ? 'mdi-map-marker-path'
    : 'mdi-trophy-outline'
}

function isExpanded(id) {
  return expanded.value.has(id)
}

function toggle(id) {
  const next = new Set(expanded.value)

  if (next.has(id)) {
    next.delete(id)
  } else {
    next.add(id)
  }

  expanded.value = next
}

const entries = [
  {
    id: 'kind-message-narrator',
    kind: 'message',
    label: 'Narrator',
    role: 'narrator',
    name: 'Narrator',
    time: '09:12',
    text: 'Willkommen zurück. Bereit für den nächsten Schritt?'
  },
  {
    id: 'kind-message-user',
    kind: 'message',
    label: 'User',
    role: 'user',
    name: 'Du',
    time: '09:13',
    text: 'Heute wird ein guter Tag.'
  },
  {
    id: 'kind-options',
    kind: 'options',
    label: 'Antworten',
    role: 'narrator',
    name: 'Narrator',
    time: '09:14',
    text: 'Was möchtest du als Nächstes tun?',
    options: ['Loslegen', 'Später erinnern', 'Überspringen']
  },
  {
    id: 'kind-session',
    kind: 'session',
    label: 'Session-Trenner',
    sessionEndAt: '28.11.2026, 23:58',
    sessionStartAt: '29.11.2026, 08:05',
    dayLabel: '29.11.2026'
  },
  {
    id: 'kind-action',
    kind: 'action',
    label: 'Aktion',
    text: 'Journal geöffnet',
    time: '09:20'
  },
  {
    id: 'kind-start',
    kind: 'start',
    label: 'Questline-Start',
    text: 'Questline „Tagesstart“ gestartet · Trigger: App-Start',
    time: '09:21'
  },
  {
    id: 'kind-rewards-trip',
    kind: 'rewards',
    label: 'trip rewards',
    rewardsVariant: 'trip',
    rewardsTitle: 'Unterwegs gesammelt',
    rewards: {xp: 120, mastery: 45},
    rewardsSources: [
      {label: 'Push-ups', xp: 80, mastery: 20},
      {label: 'Quest', xp: 40, mastery: 25}
    ]
  },
  {
    id: 'kind-rewards-questline',
    kind: 'rewards',
    label: 'questline rewards',
    rewardsTitle: 'Diese Questline',
    rewards: {xp: 60, mastery: 15, levelFrom: 3, levelTo: 4},
    breakdown: [
      'Walk: 30 min × 4 = 120 XP',
      'Skill-Buchungen: +15 Mastery'
    ]
  },
  {
    id: 'kind-rewards-level',
    kind: 'rewards',
    label: 'level-up',
    rewardsVariant: 'level',
    rewards: {levelTo: 4}
  },
  {
    id: 'kind-reward',
    kind: 'reward',
    label: 'activity rewards',
    time: '09:30',
    xp: 20,
    details: '30 min · 4 XP/min'
  }
]
</script>

<style scoped>
.design-history {
  padding: 4px 0 8px;
}

.design-history__kind {
  margin: 10px 2px 2px;

  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;

  color: var(--q-primary);
  opacity: 0.6;
}

.design-history__delete {
  margin-left: 2px;

  color: var(--q-negative);
  opacity: 0.8;
}

.design-history__options {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;

  margin-top: 8px;
}

.design-history__option {
  padding: 2px 8px;

  border: 1px solid color-mix(in srgb, var(--q-primary) 40%, transparent);
  border-radius: 999px;

  font-size: 11px;
  color: var(--q-primary);
}

.storyline__history {
  display: flex;
  flex-direction: column;
  gap: 10px;

  max-width: 680px;
  margin: 0 auto;
  padding: 10px;

  border: 1px solid rgba(128, 128, 128, 0.25);
  border-radius: 12px;

  background: color-mix(in srgb, var(--q-primary) 4%, transparent);
}

.storyline__entry {
  display: flex;
}

.storyline__entry--user {
  justify-content: flex-end;
  align-items: flex-start;
  gap: 10px;

  width: 100%;
}

.storyline__entry--narrator {
  justify-content: flex-start;
  align-items: flex-start;
  gap: 10px;

  width: 100%;
}

.storyline__narrator-avatar,
.storyline__user-avatar {
  display: flex;
  flex: 0 0 44px;
  align-items: center;
  justify-content: center;

  width: 44px;
  height: 44px;

  border-radius: 50%;

  background: color-mix(in srgb, var(--q-primary) 10%, transparent);
}

.storyline__bubble {
  max-width: 84%;

  padding: 8px 12px;

  border: 1px solid color-mix(in srgb, currentColor 16%, transparent);
  border-radius: 12px;

  background: color-mix(in srgb, var(--q-primary) 8%, transparent);
}

.storyline__entry--narrator .storyline__bubble,
.storyline__entry--user .storyline__bubble {
  flex: 0 1 auto;
  max-width: min(84%, calc(100% - 54px));
}

.storyline__meta {
  display: flex;
  align-items: center;
  gap: 6px;

  margin-bottom: 3px;

  font-size: 13px;
}

.storyline__entry--user .storyline__meta {
  justify-content: flex-end;
}

.storyline__narrator-name {
  font-weight: 600;
}

.storyline__event-time {
  font-size: 10px;
  opacity: 0.6;
}

.storyline__meta .storyline__event-time {
  margin-left: auto;
}

.storyline__text {
  font-size: 13px;
  line-height: 1.4;
  white-space: pre-wrap;
}

.storyline__session-divider {
  display: flex;
  flex-direction: column;
  gap: 4px;

  padding: 4px 0;
}

.storyline__session-label {
  text-align: center;

  font-size: 11px;
  opacity: 0.6;
}

.storyline__session-line {
  border-top: 1px dashed color-mix(in srgb, currentColor 30%, transparent);
}

/* Tages-Trenner: Linie mit Datum-Chip in der Mitte. */
.storyline__day-line {
  display: flex;
  align-items: center;
  gap: 10px;
}

.storyline__day-line::before,
.storyline__day-line::after {
  content: '';

  flex: 1 1 auto;

  border-top: 1px dashed color-mix(in srgb, currentColor 30%, transparent);
}

.storyline__day-line-label {
  flex: 0 0 auto;

  font-size: 10px;
  letter-spacing: 0.12em;
  text-transform: uppercase;

  opacity: 0.55;
}

.storyline__event {
  display: flex;
  align-items: center;
  gap: 6px;

  padding: 2px 8px;

  font-size: 12px;
  opacity: 0.72;
}

.storyline__event-text {
  min-width: 0;
  overflow-wrap: anywhere;
}

.storyline__event .storyline__event-time {
  margin-left: auto;
}

.storyline__entry--rewards {
  justify-content: center;
}

.storyline__reward-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;

  max-width: min(84%, calc(100% - 54px));
  padding: 10px 14px;

  border: 1px solid color-mix(in srgb, var(--q-primary) 28%, transparent);
  border-radius: 12px;

  background: color-mix(in srgb, var(--q-primary) 9%, transparent);

  text-align: center;
}

.storyline__reward-card--activity {
  border-color: color-mix(in srgb, var(--q-primary) 22%, transparent);
}

.storyline__reward-heading {
  display: flex;
  align-items: center;
  gap: 5px;

  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.7;
}

/* Aktivitäts-Karte: gleiche leise Titel-Optik wie die Summary-Karten. */
.storyline__reward-heading--quiet {
  font-size: 9px;
  font-weight: 400;
  letter-spacing: 0.12em;
  opacity: 0.5;
}

.storyline__reward-time {
  margin-left: auto;

  font-size: 10px;
  font-weight: 400;
  letter-spacing: 0;
  text-transform: none;

  opacity: 0.6;
}

.storyline__reward-chips {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 5px;
}

.storyline__reward-chips--secondary {
  margin-top: 6px;
}

.storyline__reward-chip {
  display: inline-flex;
  align-items: center;
  gap: 3px;

  padding: 2px 8px;

  border: 1px solid color-mix(in srgb, currentColor 24%, transparent);
  border-radius: 999px;

  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
}

.storyline__reward-trip {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.storyline__reward-trip-title {
  display: inline-flex;
  align-items: center;
  gap: 4px;

  font-size: 9px;
  font-weight: 400;
  letter-spacing: 0.12em;
  text-transform: uppercase;

  color: currentColor;
  opacity: 0.5;
}

.storyline__reward-trip-values {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 24px;

  margin-top: 8px;
}

/* Level-Up-Karte: Farben der Level-Up-Animation, ohne Titel. */
.storyline__reward-levelup {
  --level-color: #ffb01c;
  --level-dark: #8c610f;

  font-size: 3.4rem;
  font-weight: 800;
  line-height: 1;
  white-space: nowrap;

  background: linear-gradient(
    180deg,
    #ffffff 0%,
    var(--level-color) 58%,
    var(--level-dark) 100%
  );
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;

  filter:
    drop-shadow(0 0 4px var(--level-color))
    drop-shadow(0 0 10px color-mix(in srgb, var(--level-color) 70%, transparent));

  animation: levelup-breathe 2.8s ease-in-out infinite;
  will-change: transform, filter;
}

/* „Atmen": Größe und Glow pulsieren gemeinsam. */
@keyframes levelup-breathe {
  0%,
  100% {
    transform: scale(0.96);

    filter:
      drop-shadow(0 0 3px var(--level-color))
      drop-shadow(0 0 8px color-mix(in srgb, var(--level-color) 45%, transparent));
  }

  50% {
    transform: scale(1.06);

    filter:
      drop-shadow(0 0 7px var(--level-color))
      drop-shadow(0 0 20px color-mix(in srgb, var(--level-color) 85%, transparent));
  }
}

@media (prefers-reduced-motion: reduce) {
  .storyline__reward-levelup,
  .storyline__reward-levelup-sub {
    animation: none;
  }
}

/* Untertitel wie `.floating-reward__sub` der Animation. */
/* Zweite Zeile im „Mastered"-Gold: Gold-Wash ohne Rahmen,
   dazu der pulsierende Gold-Glow (Shimmer). */
.storyline__reward-levelup-sub {
  margin-top: -2px;
  padding: 4px 14px;

  border-radius: 12px;

  background:
    radial-gradient(
      68% 130% at 24% -12%,
      rgba(255, 252, 232, 0.35) 0%,
      rgba(255, 240, 190, 0.12) 42%,
      transparent 70%
    ),
    linear-gradient(
      118deg,
      rgba(88, 64, 14, 0.55) 0%,
      rgba(150, 112, 26, 0.42) 24%,
      rgba(255, 244, 200, 0.32) 39%,
      rgba(190, 144, 16, 0.4) 51%,
      rgba(104, 78, 18, 0.5) 70%,
      rgba(214, 172, 66, 0.35) 86%,
      rgba(96, 72, 16, 0.55) 100%
    );

  font-size: 1.7rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;

  color: #ffb01c;
  text-shadow: 0 1px 2px rgba(88, 64, 14, 0.55);

  box-shadow: 0 0 16px rgba(246, 196, 83, 0.8);
  animation: levelup-badge-shimmer 5.5s ease-in-out infinite;
}

@keyframes levelup-badge-shimmer {
  0%,
  100% {
    box-shadow: 0 0 16px rgba(246, 196, 83, 0.8);
  }

  50% {
    box-shadow: 0 0 20px rgba(255, 216, 115, 0.9);
  }
}

.storyline__reward-more {
  display: flex;
  justify-content: center;

  margin-top: 4px;
}

.storyline__reward-more-btn {
  font-size: 10px;
}

.storyline__reward-details {
  width: 100%;
  margin-top: 6px;
  padding-top: 6px;

  border-top: 1px dashed color-mix(in srgb, currentColor 18%, transparent);

  font-size: 10px;
  line-height: 1.4;
  text-align: left;
  opacity: 0.72;
}

.storyline__reward-sources {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 2px;
}

.storyline__reward-source,
.storyline__reward-dev-line-text {
  display: block;

  white-space: normal;
  overflow-wrap: anywhere;
}

/* Aktivitäts-Karte: gleiche leise Titel-Optik wie die Summary-Karten. */
.storyline__reward-heading--quiet {
  font-size: 9px;
  font-weight: 400;
  letter-spacing: 0.12em;
  opacity: 0.5;
}

.storyline__reward-details-text {
  margin-top: 6px;

  font-size: 11px;
  opacity: 0.7;
}
</style>
