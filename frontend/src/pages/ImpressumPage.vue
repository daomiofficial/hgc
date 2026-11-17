<template>
  <legal-text-page :content="content()"/>
</template>

<script setup>
/*
 * Impressum – Text in `data/legal.js` (impressumContent).
 * Die [TODO]-Stellen (Name, Anschrift, E-Mail) müssen vor dem Livegang
 * gefüllt werden; der Entwurfs-Hinweis verschwindet dann.
 */
import {getGlobalLanguage} from '@/utils/browserUtils'
import {impressumContent} from '@/data/legal'
import LegalTextPage from '@/components/legal/LegalTextPage.vue'

const content = () => impressumContent[getGlobalLanguage() === 'de' ? 'de' : 'en']
</script>
