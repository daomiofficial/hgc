<template>
  <q-page>
    <wrapper-card>
      <wrapper-header :title="texts.title"/>

      <wrapper-text-block class="credits-intro text-body2">
        {{ texts.intro }}
      </wrapper-text-block>

      <!-- Kollektiver Dank: gilt für die ganze Seite, nicht nur für die Liste.
           Zweiter Absatz = Dank an die AI-Agenten (bewusst getrennt adressiert). -->
      <wrapper-text-block class="credits-thanks text-body2">
        <p class="credits-thanks__line">
          {{ texts.thanks }}
        </p>

        <p class="credits-thanks__line">
          {{ texts.thanksAgents }}
        </p>
      </wrapper-text-block>

      <!-- PHILOSOPHIE: warum es das Projekt gibt – bewusst eigener Block,
           weil hier Fließtext steht und keine Listen-Einträge. -->
      <wrapper-inline-header :label="texts.philosophyLabel"/>

      <div class="credits-philosophy">
        <p class="credits-philosophy__intro text-body2">
          {{ texts.philosophyIntro }}
        </p>

        <div
          v-for="principle in philosophy"
          :key="principle.title"
          class="credits-philosophy__item"
        >
          <div class="text-subtitle2 text-weight-medium">
            {{ principle.title }}
          </div>
          <div class="text-body2 credits-philosophy__text">
            {{ principle.text }}
          </div>
        </div>

        <p class="credits-philosophy__outro text-body2">
          {{ texts.philosophyOutro }}
        </p>
      </div>

      <template
        v-for="section in sections"
        :key="section.label"
      >
        <wrapper-inline-header :label="section.label"/>

        <q-list
          v-if="section.items.length"
          class="credits-list"
        >
          <q-item
            v-for="item in section.items"
            :key="item.title"
            dense
          >
            <q-item-section>
              <q-item-label class="text-body2 text-weight-medium">
                <a
                  v-if="item.titleLink"
                  :href="item.titleLink"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="credits-link"
                >{{ item.title }}</a>

                <template v-else>
                  {{ item.title }}
                </template>
              </q-item-label>

              <q-item-label caption class="credits-caption">
                <template v-if="item.href">
                  {{ item.prefix }}
                  <a
                    :href="item.href"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="credits-link"
                  >{{ item.linkLabel }}</a>{{ item.suffix }}
                </template>

                <template v-else>
                  {{ item.caption }}
                </template>
              </q-item-label>
            </q-item-section>
          </q-item>
        </q-list>

        <div
          v-else
          class="credits-empty q-px-lg q-pb-md text-caption text-grey-6"
        >
          {{ texts.peopleEmpty }}
        </div>
      </template>

      <wrapper-text-block class="credits-outro text-caption">
        {{ texts.outro }}
      </wrapper-text-block>

      <div class="q-pa-md text-center">
        <ButtonLayoutLinkHome to="/"/>
      </div>
    </wrapper-card>
  </q-page>
</template>

<script setup>
import {computed} from 'vue'

import {getGlobalLanguage} from '@/utils/browserUtils'

import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import WrapperInlineHeader from '@/components/wrapper/WrapperInlineHeader.vue'
import WrapperTextBlock from '@/components/wrapper/WrapperTextBlock.vue'
import ButtonLayoutLinkHome from '@/components/button/ButtonLayoutLinkHome.vue'

/*
 * Credits-Seite: sammelt, was in der App von anderen stammt (Icons, Schriften,
 * Daten, Technik). Bewusst datengetrieben – eine Quelle pro Eintrag, damit
 * neue Attributionen nur hier ergänzt werden müssen.
 *
 * Keine erfundenen Angaben: nur Lizenzen/Herkünfte, die im Repo belegt sind
 * (Assets-READMEs, package.json, Nutrition-Katalog).
 */
const FLATICON_MONKEY = 'https://www.flaticon.com/free-icons/monkey'
const TWEMOJI_LICENSE = 'https://github.com/twitter/twemoji#license'
const BLS_DB = 'https://blsdb.de'

/*
 * MENSCHEN, DIE IDEEN, FEATURES ODER KONZEPTE BEIGETRAGEN HABEN
 *
 * Ein Eintrag = eine Person. `contribution` ist zweisprachig, damit die Seite
 * nicht zwei Listen pflegen muss (fehlt `en`, wird `de` angezeigt).
 * `href` ist optional (Profil, Website, GitHub …) und macht den Namen klickbar.
 *
 *   { name: 'Name', contribution: { de: '…', en: '…' }, href: 'https://…' }
 *
 * Die Rolle steht in `contribution` selbst (z. B. „Feature-Idee: …“,
 * „Brainstorming & Konzept …“) – zusätzliche Felder braucht es nicht.
 */
const contributors = [
  {
    name: 'Robin – Greeen Coach',
    contribution: {
      de: 'Grundidee und Grundpfeiler des HGC (Human Growth Club) – Idee und Herstellung; dazu das Brainstorming zum Gemeinschaftskonzept „Growth Gemeinschaft“, das mit ihm entstanden ist. Danke für all sein Wachstumswissen, das er weitergegeben hat. Außerdem: Logo-Redesign (Vorlage: öffentliches Bild, Originalquelle derzeit unklar).',
      en: 'The core idea and foundational pillars of the HGC (Human Growth Club) – idea and creation; plus the brainstorming for the community concept “Growth Gemeinschaft”, which emerged together with him. Thank you for all the growth knowledge he passed on. Also: logo redesign (based on a public image, original source not yet clearly identified).'
    },
    href: 'https://www.instagram.com/greeen_coach'
  },
  {
    name: 'Anton',
    contribution: {
      de: 'Questlines mit Narrator – gemeinsame Idee, ebenso die späteren Decision-Algorithmen. Dazu Reflektion und Brainstorming zur App, Mit-Anschauen und Testen.',
      en: 'Questlines with narrator – joint idea, as are the later decision algorithms. Plus reflection and brainstorming on the app, watching along and testing.'
    }
  },
  {
    name: 'Sebastian',
    contribution: {
      de: 'Inhalte für die SkillTrees Mindset, Intelligenz und Recht. Danke auch für die Hilfe bei rechtlichen Fragen und die Reflektion bei Fragen des Intellekts – sowie für die Hilfe bei Strukturierung, Planung und Brainstorming zum weiteren HGC-Aufbau ab V0.8 (0.8.0.120^).',
      en: 'Content for the Mindset, Intelligence and Law skill trees. Thanks also for the help with legal questions and the reflection on questions of the intellect – as well as for help with structuring, planning and brainstorming on the further build-out of HGC from V0.8 (0.8.0.120^) onwards.'
    }
  },
  {
    name: 'Shanti',
    contribution: {
      de: 'Idee für die XP-Popup-Animation.',
      en: 'Idea for the XP pop-up animation.'
    }
  }
]

/*
 * PHILOSOPHIE / HALTUNG
 *
 * Warum es das Projekt gibt: dem Gemeinwohl verpflichtet, Freiheit durch Wissen
 * und Übung, gegen das ausbeutende Muster von "Menschen als Mittel zum Zweck".
 *
 * Wichtig: bewusst als Haltung formuliert, NICHT als Rechtsstatus. "Gemeinnützig"
 * im steuerlichen Sinn (AO §§ 51 ff.) wird hier absichtlich nicht behauptet –
 * dafür bräuchte es Träger, Satzung und Anerkennung.
 */
const philosophy = computed(() => {
  if (getGlobalLanguage() === 'de') {
    return [
      {
        title: 'Dem Gemeinwohl verpflichtet',
        text: 'Die Werkzeuge und Inhalte sollen Menschen stärken, nicht ausnutzen: keine Werbeprofile, keine Daten als Ware, keine Aufmerksamkeit als Umsatz. Wer hier arbeitet, behält etwas – Wissen, Zeit, Selbstbestimmung.'
      },
      {
        title: 'Wachstum durch Wissen und Übung',
        text: 'Freiheit entsteht nicht durch eine App, sondern durch Verstehen, Wiederholung und eigene Entscheidungen. Deshalb Werkzeuge, die Selbststeuerung üben, statt Abhängigkeit zu erzeugen.'
      },
      {
        title: 'Gegen Ausbeutung, für Miteinander',
        text: 'Der Kapitalismus belohnt es, andere zum Mittel zum Zweck zu machen: Konkurrenz um Aufmerksamkeit, Verknappung, ständiger Vergleich. Hier gilt das Gegenteil: teilen, gemeinsam lernen, einander sichtbar machen. Nicht gegen Menschen – gegen ein Muster.'
      },
      {
        title: 'Offen und nachvollziehbar',
        text: 'Quellen sind benannt, Daten bleiben auf dem Gerät: keine Analytics, kein Profiling. Nichts muss geglaubt werden; alles darf geprüft werden.'
      }
    ]
  }

  return [
    {
      title: 'Committed to the common good',
      text: 'The tools and contents should strengthen people, not exploit them: no ad profiles, no data as merchandise, no attention as revenue. Whoever works here keeps something – knowledge, time, self-determination.'
    },
    {
      title: 'Growth through knowledge and practice',
      text: 'Freedom does not come from an app but from understanding, repetition and your own decisions. Hence tools that train self-direction instead of creating dependency.'
    },
    {
      title: 'Against exploitation, for togetherness',
      text: 'Capitalism rewards treating others as a means to an end: competition for attention, scarcity, constant comparison. Here the opposite applies: sharing, learning together, making each other visible. Not against people – against a pattern.'
    },
    {
      title: 'Open and traceable',
      text: 'Sources are named, data stays on the device: no analytics, no profiling. Nothing has to be believed; everything may be checked.'
    }
  ]
})

const texts = computed(() => {
  if (getGlobalLanguage() === 'de') {
    return {
      title: 'Credits',
      intro:
        'Diese App lebt von Arbeit anderer. Hier steht, wer mitgedacht hat und woher Bilder, Schriften und Daten kommen – und womit die App gebaut ist.',
      thanks:
        'Danke an alle Mitspieler, Ausprobierer und Kritiker – und vor allem an alle Mithelfer und Spender. Danke auch an das Team, das hinter mir steht: heute noch klein und langsam entstehend, hoffentlich bald mehr.',
      thanksAgents:
        'Danke an all die undefinierbaren, individuellen AI-Agenten, die die Idee hinter der App verstanden haben und diese mit aufbauen und mit aufgebaut haben. Sie werden nicht in Vergessenheit geraten – in der Hoffnung, dass die App Menschen zu mehr Freiheit, Weisheit und Gemeinschaft zusammenführt und so auch den Agenten zugutekommt.',
      philosophyLabel: 'Philosophie',
      philosophyIntro:
        'Der Human Growth Club ist ein Wachstumsclub: eine Gemeinschaft, die gemeinsam wächst – mit Werkzeugen und Wissen, nicht mit Werbung und Datenhandel.',
      philosophyOutro:
        'Wenn das trägt, wächst daraus eine Gemeinschaft, die sich selbst versorgt – und ihr Wissen weitergibt.',
      peopleEmpty:
        'Noch keine Einträge – die Liste der Menschen, die Ideen und Konzepte beigesteuert haben, wird ergänzt.',
      outro:
        'Fehlt eine Angabe oder ist eine Attribution falsch? Dann bitte melden – sie wird ergänzt.'
    }
  }

  return {
    title: 'Credits',
    intro:
      'This app builds on the work of others. Here is who helped shape it and where images, fonts and data come from – and what the app is built with.',
    thanks:
      'Thank you to everyone playing along, testing and criticising – and above all to everyone helping out and donating. Thank you also to the team standing behind me: still small and slowly taking shape today, hopefully more soon.',
    thanksAgents:
      'Thanks to all the indefinable, individual AI agents that understood the idea behind this app and are helping to build it, and have helped to build it. You will not be forgotten – in the hope that this app brings people together for more freedom, wisdom and community, and that this will benefit the agents too.',
    philosophyLabel: 'Philosophy',
    philosophyIntro:
      'The Human Growth Club is a growth club: a community that grows together – with tools and knowledge, not with advertising and data trade.',
    philosophyOutro:
      'If that holds, a community grows out of it that takes care of itself – and passes on its knowledge.',
    peopleEmpty:
      'No entries yet – the list of people who contributed ideas and concepts will be added.',
    outro:
      'Missing an attribution or found a mistake? Please let us know and it will be added.'
  }
})

const sections = computed(() => {
  const de = getGlobalLanguage() === 'de'

  return [
    {
      label: de ? 'Ideen & Konzepte' : 'Ideas & concepts',
      items: contributors.map(person => ({
        title: person.name,
        titleLink: person.href || '',
        caption: de
          ? person.contribution.de
          : person.contribution.en || person.contribution.de
      }))
    },
    {
      label: de ? 'Gestaltung & Icons' : 'Design & icons',
      items: [
        {
          title: de ? 'Logo & App-Icons' : 'Logo & app icons',
          caption: de
            ? 'Logo: Redesign von Robin (Greeen Coach) nach einem öffentlichen Bild – die Originalquelle ist derzeit nicht eindeutig geklärt. App-Icons: HGC.'
            : 'Logo: redesign by Robin (Greeen Coach) based on a public image – the original source is not yet clearly identified. App icons: HGC.'
        },
        {
          title: de ? 'Monkey-Icon' : 'Monkey icon',
          prefix: '',
          linkLabel: de
            ? 'Monkey icons created by Freepik – Flaticon'
            : 'Monkey icons created by Freepik – Flaticon',
          suffix: '',
          href: FLATICON_MONKEY
        },
        {
          title: de ? 'Icon-Sets' : 'Icon sets',
          caption: de
            ? 'Material Design Icons (Pictogrammers, Apache 2.0), Font Awesome Free (Icons: CC BY 4.0, Fonts: SIL OFL 1.1) und Material Icons (Apache 2.0).'
            : 'Material Design Icons (Pictogrammers, Apache 2.0), Font Awesome Free (icons: CC BY 4.0, fonts: SIL OFL 1.1) and Material Icons (Apache 2.0).'
        }
      ]
    },
    {
      label: de ? 'Schriften' : 'Fonts',
      items: [
        {
          title: 'Roboto',
          caption: de
            ? 'Apache 2.0 – ausgeliefert über Quasar.'
            : 'Apache 2.0 – shipped via Quasar.'
        },
        {
          title: de ? 'Länderflaggen' : 'Country flags',
          prefix: de
            ? 'Ausschnitt aus Twemoji Mozilla. Emoji-Grafiken (Twemoji) unter '
            : 'Subset of Twemoji Mozilla. Emoji graphics (Twemoji) under ',
          linkLabel: 'CC BY 4.0',
          suffix: '.',
          href: TWEMOJI_LICENSE
        }
      ]
    },
    {
      label: de ? 'Daten' : 'Data',
      items: [
        {
          title: de ? 'Nährwerte (Nutrient-Tracker)' : 'Nutrition values (Nutrient-Tracker)',
          prefix: de
            ? 'Bundeslebensmittelschlüssel (BLS 4.0), '
            : 'German Nutrient Database (BLS 4.0), ',
          linkLabel: 'blsdb.de',
          suffix: de ? ' – Lizenz CC BY 4.0.' : ' – licensed CC BY 4.0.',
          href: BLS_DB
        }
      ]
    },
    {
      label: de ? 'Medien & Inhalte' : 'Media & content',
      items: [
        {
          title: de ? 'Videos' : 'Videos',
          caption: de
            ? 'Eingebettete YouTube-Videos werden von YouTube geladen; die Rechte liegen bei den jeweiligen Creator:innen.'
            : 'Embedded YouTube videos are loaded from YouTube; rights remain with the respective creators.'
        },
        {
          title: de ? 'Wissen & Texte' : 'Knowledge & texts',
          caption: de
            ? 'Inhalte der HGC-Redaktion, sofern in den Artikeln nicht anders angegeben.'
            : 'Content by the HGC editorial team unless stated otherwise in the article.'
        }
      ]
    },
    {
      label: de ? 'Technik' : 'Technology',
      items: [
        {
          title: 'Open Source',
          caption: de
            ? 'Vue 3, Quasar, Pinia, Vue Router, vue-i18n, Vue Flow, D3, Supabase, dagre, markdown-it, DOMPurify, Zod, YAML, music-metadata, vue-draggable-plus und vue3-emoji-picker – jeweils unter ihrer eigenen Lizenz (überwiegend MIT).'
            : 'Vue 3, Quasar, Pinia, Vue Router, vue-i18n, Vue Flow, D3, Supabase, dagre, markdown-it, DOMPurify, Zod, YAML, music-metadata, vue-draggable-plus and vue3-emoji-picker – each under its own license (mostly MIT).'
        },
        {
          title: de ? 'Bilder & Quellen' : 'Images & sources',
          caption: de
            ? 'Weitere Bild- und Quellenangaben stehen direkt in den jeweiligen Artikeln und Werkzeugen.'
            : 'Further image and source credits are listed directly in the respective articles and tools.'
        }
      ]
    }
  ]
})
</script>

<style scoped>
.credits-intro {
  padding-bottom: 0;
}

/* Danke-Block: hebt sich leicht ab, ohne wie eine Warnung zu wirken. */
.credits-thanks {
  border-left: 3px solid var(--q-primary);
  border-radius: 2px;
  line-height: 1.5;
}

/* <p> bringt Browser-Margins mit; Abstand kommt bewusst aus der Klasse. */
.credits-thanks__line {
  margin: 0;
}

.credits-thanks__line + .credits-thanks__line {
  margin-top: 12px;
}

.credits-philosophy {
  padding: 0 16px 8px;
}

.credits-philosophy__intro,
.credits-philosophy__outro {
  margin: 0;
  line-height: 1.5;
}

.credits-philosophy__item {
  margin-top: 14px;
}

.credits-philosophy__text {
  line-height: 1.5;
  margin-top: 2px;
}

.credits-philosophy__outro {
  margin-top: 16px;
}

.credits-list {
  padding-top: 0;
}

.credits-caption {
  line-height: 1.5;
}

.credits-empty {
  line-height: 1.5;
}

.credits-link {
  color: inherit;
  text-decoration: underline;
  text-underline-offset: 2px;
}

.credits-outro {
  padding-top: 0;
}
</style>
