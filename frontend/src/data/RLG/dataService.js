import { copyObject } from '@/data/RLG/dataUtils'

// >>> VARIABLES <<<
const newQuest = {
  id: 0,
  name: '',
  description: '',
  checked: false,
  valueInputActive: false,
  value: 0
}

const newDaily = {
  id: 0,
  name: '',
  description: '',
  valueInputActive: false,
  valueType: '',
  monday: false,
  tuesday: false,
  wednesday: false,
  thursday: false,
  friday: false,
  saturday: false,
  sunday: false
}

const newNote = {
  id: 0,
  title: '',
  note: null
}

const dummyData = {
  quests: {
    type: 'quests',
    id: 0,
    data: [{
      title: 'Quest Log',
      quests: [ // dummy quest list
        {
          id: 0,
          checked: false,
          name: 'Example (right click / touch hold)',
          description: 'This is the quest description, for further information.' +
            '\n\n' +
            '(Delete the quest via the button)',
          valueInputActive: false,
          value: 0
        }]
    }]
  },
  dailies: {
    type: 'dailies',
    id: 1,
    data: [{
      title: 'Dailies',
      dailyQuests: [{
        id: 0,
        name: 'Example',
        description: 'This is an example description, like for quests.',
        valueInputActive: false,
        valueType: '',
        monday: true,
        tuesday: false,
        wednesday: false,
        thursday: true,
        friday: false,
        saturday: false,
        sunday: true
      }, {
        id: 1,
        name: 'Example - Jog',
        description: 'You can also add custom values to every day!',
        valueInputActive: true,
        valueType: 'KM',
        monday: 3,
        tuesday: 0,
        wednesday: 42,
        thursday: 7,
        friday: 5,
        saturday: 210,
        sunday: 15
      }]
    }]
  },
  inventory: {
    type: 'inventory',
    id: 2,
    data: [{
      title: 'Inventory',
      items: [{
        id: 5,
        rarity: 'white',
        img: '/test_images/Bo-Kampfstab.jpg',
        name: 'Stick',
        description: 'In comparison. This could just be a normal ass stick! ' +
          'This probably maxes out at green or blue rarity, if it is useful to you!',
        stats: '(if: useful) Strength +, (if: useful) Defense +'
      }, {
        id: 0,
        rarity: 'green',
        img: '/test_images/health_potion.webp',
        name: 'Health Potion',
        description: 'A mixture of healthy ingredients, herbs and fruits to create a healthy tea.',
        stats: 'Energy +, Healthy Body +, Calmness +, Stomach ease +,' +
          'Hydration +, (if: freshly brewed) Warmth +, (if: aesthetic/tasty) Fun +, Hunger -'
      }, {
        id: 1,
        rarity: 'blue',
        img: '/test_images/Die-Prophezeiung-Von-Celestine-Book.jpeg',
        special: 'holy',
        name: 'Die Prophezeiungen von Celestine',
        description: 'Ein Buch über Erkenntnisse der Spiritualität und des Zusammenlebens.',
        restriction: 'Nur Menschen mit spirituellen Basiskenntnissen und offenem Weltbild ' +
          'werden die Erkenntnisse verstehen und reflektieren und somit einen großen Nutzen ' +
          'aus dem Buch ziehen können. Für alle anderen Menschen ist es einfach nur ein Roman.',
        stats: '(if: able to read) Spirituality +, Perspective +, Communications +, ' +
          'Understanding +, > New Abilities! <'
      }, {
        id: 2,
        rarity: 'purple',
        img: '/test_images/48-Laws-Of-Power-Book.jpg',
        special: 'cursed',
        name: 'The 48 Laws Of Power',
        description: 'A very powerful book, that can teach strength but also lead to great corruption! ' +
          'Treat with care!',
        restriction: 'Vorsicht! Nur Menschen mit Selbstbewusstsein, Reflektionsfähigkeit und Selbst-Beobachtungs-Gabe ' +
          'werden dieses Buch mit der geringsten möglichen Korruption lesen können. Jeder Unsichere und ' +
          'Machtbesessene Mensch wird zu Stärke finden, diese aber nur in der Korruption des Bösen nutzen können.',
        stats: '> Learned: 48 Laws Of Power! <, > Learned: Curse Of Corruption <, ' +
          'Power ++, Manipulation +, Self-Esteem +, Control +, (if: unaware) Corruption ++,'
      }, {
        id: 3,
        rarity: 'orange',
        img: '/test_images/Bo-Kampfstab.jpg',
        special: 'bo_stick_fire',
        name: 'Magischer Kampfstab des Feuer',
        description: 'If an item like this would really exist, this would be a legendary item. ' +
          'An item that is extremely powerful and useful could be declared "legendary" by you. But beware! ' +
          'Use the "legendary" trait very incisive. You should be very sure, to declare an item legendary!',
        restriction: 'I deem it very likely, for an item of magic to exist in Real Life to have heavy restrictions to use! ' +
          'Can you create fire from your hands?! Maybe you need to transcend to literal god level to do this.',
        stats: '> Learned: Ability of Fire! <, Strength +++, Defense +, Spirituality +, Magic Powers +, (if: unaware) Corruption +'
      }, {
        id: 4,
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
function getNewQuest () {
  const localNewQuest = copyObject(newQuest)
  localNewQuest.id = crypto.randomUUID()
  return localNewQuest
}

function getNewDaily () {
  const localNewDaily = copyObject(newDaily)
  localNewDaily.id = crypto.randomUUID()
  return localNewDaily
}

function getNewNote () {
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
