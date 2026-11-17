<template>
  <legal-text-page :content="content()"/>
</template>

<script setup>
/*
 * Datenschutzerklärung – Text in `data/legal.js` (privacyContent).
 * Beschreibt nur, was der Code tatsächlich tut (localStorage, IndexedDB-
 * Handles, Supabase-Tabellen, E2EE-Chat, Share-Links, app_logs).
 * Die [TODO]-Stellen (Verantwortlicher, Region, Fristen, Behörde) müssen
 * vor dem Livegang gefüllt werden.
 */
import {getGlobalLanguage} from '@/utils/browserUtils'
import {privacyContent} from '@/data/legal'
import LegalTextPage from '@/components/legal/LegalTextPage.vue'

const content = () => privacyContent[getGlobalLanguage() === 'de' ? 'de' : 'en']
</script>
