import {copyObject} from '@/data/RLG/dataUtils'

// >>> HELPER FUNCTIONS <<<
/**
 * Returns the Monday of the current week.
 */
function getCurrentWeekStart() {
  const date = new Date()
  const day = date.getDay()
  const difference = day === 0 ? -6 : 1 - day

  date.setDate(date.getDate() + difference)
  date.setHours(0, 0, 0, 0)

  return date
}

/**
 * Converts a date to a YYYY-MM-DD string.
 */
function formatDate(date) {
  return date.toISOString().split('T')[0]
}

/**
 * Returns a date string for a specific day of the current week.
 */
function getCurrentWeekDate(dayOffset) {
  const date = getCurrentWeekStart()
  date.setDate(date.getDate() + dayOffset)

  return formatDate(date)
}

// >>> DUMMY DAILY QUESTS <<<
const wednesday = getCurrentWeekDate(2)
const thursday = getCurrentWeekDate(3)
const friday = getCurrentWeekDate(4)

const dummyDailyQuests = [
  {
    id: crypto.randomUUID(),
    name: 'Morning Routine (7×/week)',
    description: 'Choose something small you want to do every day.',
    dailyTarget: 1,
    dailyGoalColorsEnabled: false,
    weeklyTarget: 7,
    valueInputActive: false,
    valueType: '',
    xpMode: 'difficulty',
    xpDifficulty: 'normal',
    xpMinutes: 0,
    completedDates: [
      wednesday,
      thursday,
      friday
    ],
    values: {}
  },
  {
    id: crypto.randomUUID,
    name: 'Jog (20 km/week)',
    description: 'Dailies can also track values like kilometers, minutes or repetitions.',
    dailyTarget: 5,
    dailyGoalColorsEnabled: true,
    weeklyTarget: 20,
    valueInputActive: true,
    valueType: 'KM',
    xpMode: 'duration',
    xpDifficulty: '',
    xpMinutes: 20,
    completedDates: [
      wednesday,
      thursday,
      friday
    ],
    values: {
      [wednesday]: 3,
      [thursday]: 7,
      [friday]: 5
    }
  }
]

// >>> VARIABLES <<<
const newQuest = {
  id: crypto.randomUUID(),
  name: '',
  description: '',
  checked: false,
  valueInputActive: false,
  valueXpMode: 'single', // 'single' = XP einmal per Checkbox | 'perCheck' = XP pro Zähler
  value: 0,
  difficulty: '',
  difficultyConfirmed: false,
  types: [],
  priority: 0,
  children: []
}

const newDaily = {
  id: crypto.randomUUID(),
  name: '',
  description: '',
  dailyTarget: 1,
  dailyGoalColorsEnabled: false,
  weeklyTarget: 7,
  valueInputActive: false,
  valueType: '',
  // XP: 'none' | 'difficulty' (Checkbox) | 'duration' (Minuten pro Ziel)
  xpMode: 'none',
  xpDifficulty: '',
  xpMinutes: 0,
  completedDates: [],
  values: {}
}

const newNote = {
  id: crypto.randomUUID(),
  title: '',
  note: null
}

const dummyData = {
  quests: {
    type: 'quests',
    id: crypto.randomUUID(),
    data: [{
      title: 'Quest Log',
      quests: [
        {
          id: crypto.randomUUID(),
          checked: false,
          name: 'Quest - Take 30 seconds to understand the RLG tool -> click to complete',
          description: 'A quest is a one-time task you want to complete.',
          valueInputActive: false,
          value: 0,
          difficulty: 'easy',
          difficultyConfirmed: true
        },
        {
          id: crypto.randomUUID(),
          checked: false,
          name: 'Quest - Create your first quest',
          description: 'Use the "+" button to create your own quest.',
          valueInputActive: false,
          value: 0,
          difficulty: 'normal',
          difficultyConfirmed: true
        },
        {
          id: crypto.randomUUID(),
          checked: false,
          name: 'Quest - Edit a quest',
          description: 'Right-click or touch and hold to edit.',
          valueInputActive: false,
          value: 0,
          difficulty: 'normal',
          difficultyConfirmed: true
        },
        {
          id: crypto.randomUUID(),
          checked: false,
          name: 'Reorder your quests',
          description: 'Unlock sorting with the lock button, then drag to reorder.',
          valueInputActive: false,
          value: 0,
          difficulty: 'hard',
          difficultyConfirmed: true
        },
        {
          id: crypto.randomUUID(),
          checked: false,
          name: 'Clean up your Quest Log',
          description: 'Unlock sorting and delete all example quests -> YAHOO YOU GOT IT!',
          valueInputActive: false,
          value: 0,
          difficulty: 'normal',
          difficultyConfirmed: true
        }
      ]
    }]
  },

  dailies: {
    type: 'dailies',
    id: crypto.randomUUID(),
    data: [{
      title: 'Dailies',
      dailyQuests: dummyDailyQuests
    }]
  },

  bar: {
    type: 'bar',
    id: crypto.randomUUID(),
    data: [{
      title: "Mana",
      barValue: 58,
      barColor: "#195169ff"
    }]
  },

  // Status-Bars (rechte Seite): XP + Mastery live aus der Statistik,
  // HP als Demo-Wert ohne Hintergrunddaten.
  vitals: {
    type: 'vitals',
    id: crypto.randomUUID(),
    data: [{
      title: 'Status',
      hp: 68,
      hpMax: 100
    }]
  },

  // Sleep-Tracker: eigener Store (hgc-sleep); hier nur die Modul-Hülle
  // mit Titel und Anzeige-Zeitraum für das Beispiel-Layout.
  sleep: {
    type: 'sleep',
    id: crypto.randomUUID(),
    data: [{
      title: 'Schlaf',
      rangeDays: 3
    }]
  },

  inventory: {
    type: 'inventory',
    id: crypto.randomUUID(),
    data: [{
      title: 'Inventory',
      items: [{
        id: crypto.randomUUID(),
        rarity: 'white',
        img: '/test_images/Bo-Kampfstab.jpg',
        name: 'Stick',
        description: 'In comparison. This could just be a normal ass stick! ' +
          'This probably maxes out at green or blue rarity, if it is useful to you!',
        stats: '(if: useful) Strength +, (if: useful) Defense +'
      }, {
        id: crypto.randomUUID(),
        rarity: 'green',
        img: '/test_images/health_potion.webp',
        name: 'Health Potion',
        description: 'A mixture of healthy ingredients, herbs and fruits to create a healthy tea.',
        stats: 'Energy +, Healthy Body +, Calmness +, Stomach ease +,' +
          'Hydration +, (if: freshly brewed) Warmth +, (if: aesthetic/tasty) Fun +, Hunger -'
      }, {
        id: crypto.randomUUID(),
        rarity: 'blue',
        img: '/test_images/Die-Prophezeiung-Von-Celestine-Book.jpeg',
        special: 'holy',
        name: 'Die Prophezeiungen von Celestine',
        description: 'Ein Buch über Erkenntnisse der Spiritualität und des Zusammenlebens.',
        restriction: 'Nur Menschen mit spirituellen Basiskenntnissen und offenem Weltbild '
          +
          'werden die Erkenntnisse verstehen und reflektieren und somit einen großen Nutzen '
          +
          'aus dem Buch ziehen können. Für alle anderen Menschen ist es einfach nur ein Roman.',
        stats: '(if: able to read) Spirituality +, Perspective +, Communications +, '
          +
          'Understanding +, > New Abilities! <'
      }, {
        id: crypto.randomUUID(),
        rarity: 'purple',
        img: '/test_images/48-Laws-Of-Power-Book.jpg',
        special: 'cursed',
        name: 'The 48 Laws Of Power',
        description: 'A very powerful book, that can teach strength but also lead to great corruption! '
          +
          'Treat with care!',
        restriction: 'Vorsicht! Nur Menschen mit Selbstbewusstsein, Reflektionsfähigkeit und Selbst-Beobachtungs-Gabe '
          +
          'werden dieses Buch mit der geringsten möglichen Korruption lesen können. Jeder Unsichere und '
          +
          'Machtbesessene Mensch wird zu Stärke finden, diese aber nur in der Korruption des Bösen nutzen können.',
        stats: '> Learned: 48 Laws Of Power! <, > Learned: Curse Of Corruption <, '
          +
          'Power ++, Manipulation +, Self-Esteem +, Control +, (if: unaware) Corruption ++,'
      }, {
        id: crypto.randomUUID(),
        rarity: 'orange',
        img: '/test_images/Bo-Kampfstab.jpg',
        special: 'bo_stick_fire',
        name: 'Magischer Kampfstab des Feuer',
        description: 'If an item like this would really exist, this would be a legendary item. '
          +
          'An item that is extremely powerful and useful could be declared "legendary" by you. But beware! '
          +
          'Use the "legendary" trait very incisive. You should be very sure, to declare an item legendary!',
        restriction: 'I deem it very likely, for an item of magic to exist in Real Life to have heavy restrictions to use! '
          +
          'Can you create fire from your hands?! Maybe you need to transcend to literal god level to do this.',
        stats: '> Learned: Ability of Fire! <, Strength +++, Defense +, Spirituality +, Magic Powers +, (if: unaware) Corruption +'
      }, {
        id: crypto.randomUUID,
        rarity: 'white',
        img: '/test_images/Bo-Kampfstab.jpg',
        name: 'Stick',
        description: 'In comparison. This could just be a normal ass stick! ' +
          'This probably maxes out at green or blue rarity, if it is useful to you!',
        stats: '(if: useful) Strength +, (if: useful) Defense +'
      }]
    }]
  }
}

// >>> FUNCTIONS <<<
/**
 * Creates a new quest with a unique ID.
 */
function getNewQuest() {
  const localNewQuest = copyObject(newQuest)
  localNewQuest.id = crypto.randomUUID()
  return localNewQuest
}

/**
 * Creates a new daily quest with a unique ID.
 */
function getNewDaily() {
  const localNewDaily = copyObject(newDaily)
  localNewDaily.id = crypto.randomUUID()
  return localNewDaily
}

/**
 * Creates a new note with a unique ID.
 */
function getNewNote() {
  const localNewNote = copyObject(newNote)
  localNewNote.id = crypto.randomUUID()
  return localNewNote
}

export {
  dummyData,
  getNewQuest,
  getNewDaily,
  getNewNote
}
