/**
 * Gemeinsamer Sprung-Helfer für die Heute-Module.
 *
 * Interne Ziele laufen über den Router (nur Whitelist aus `todayTargets`),
 * externe Ziele ausschließlich http(s) mit `noopener,noreferrer`. Ungültige
 * oder unbekannte Ziele werden ignoriert (Rückgabe `false`).
 */

import {useRouter} from 'vue-router'

import {resolveTodayTarget} from '@/data/dailies/todayTargets'

export function useTodayJump() {
  const router = useRouter()

  function jumpTo(rawTarget) {
    const target = resolveTodayTarget(rawTarget)

    if (!target) {
      return false
    }

    if (target.kind === 'external') {
      window.open(target.url, target.target || '_blank', target.rel)
      return true
    }

    Promise.resolve(router.push(target.to)).catch(() => {})
    return true
  }

  return {
    jumpTo,
    resolveTodayTarget
  }
}
