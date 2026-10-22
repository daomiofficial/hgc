import { configure } from 'quasar/wrappers'
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

/**
 * Versionsinfo für die Anzeige im Settings-Fuß (Versionslogik
 * x.x.x.x, Konzept 21.10.2026 – steht in TODO.md unter
 * "Versionslogik"):
 * - MAJOR.MINOR.PATCH aus package.json (einzige manuelle Quelle,
 *   Minor = Roadmap-Meilenstein V0.x)
 * - Build-Nummer = Anzahl der Commits (vollautomatisch, +1 pro
 *   Commit) – wird hier beim Start von dev/build eingefroren
 *
 * WICHTIG (CI): Cloudflare Pages klont nur EINEN Commit
 * (shallow clone). Dort zählt `git rev-list --count HEAD` sonst
 * immer 1 (falsch). Deshalb wird vor dem Zählen bei einem flachen
 * Repo einmal `git fetch --unshallow` versucht – danach ist die
 * Zahl überall identisch. Klappt das nicht, gibt es KEINE
 * Build-Nummer (Anzeige "V0.6.0") statt einer irreführenden 1.
 *
 * @returns {{version: string, build: number|null}}
 */
function readBuildInfo() {
  let version = '0.0.0'

  try {
    const pkgUrl = new URL('./package.json', import.meta.url)
    const pkg = JSON.parse(readFileSync(pkgUrl, 'utf8'))
    version = String(pkg.version ?? version)
  } catch (error) {
    // package.json nicht lesbar → Fallback-Version, kein Abbruch
    console.warn('Versionsinfo: package.json nicht lesbar –', error.message)
  }

  const build = readCommitCount()

  return {version, build}
}

/**
 * Ermittelt die Commit-Anzahl (= Build-Nummer) robust, auch im
 * flachen CI-Clone.
 *
 * Ablauf:
 * 1. Ist das Repo flach? (`git rev-parse --is-shallow-repository`)
 * 2. Falls ja: `git fetch --unshallow` versuchen (nur Metadaten,
 *    kein Einfluss auf den Build). Fehler werden geschluckt.
 * 3. `git rev-list --count HEAD` zählen.
 *
 * Ohne brauchbares git (kein Repo, kein Binary) → null, dann zeigt
 * die App nur die Version ohne Build-Nummer.
 *
 * @returns {number|null} Commit-Anzahl oder null
 */
function readCommitCount() {
  const run = (command) => execSync(command, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore']
  }).trim()

  try {
    // 1) Flacher Clone? (CI) – dann fehlt die Vorgeschichte.
    const shallow = run('git rev-parse --is-shallow-repository')

    if (shallow === 'true') {
      // 2) History nachladen – best effort, darf den Build nie stoppen.
      try {
        run('git fetch --unshallow --quiet')
      } catch {
        // Kein Netz / verboten → wir zählen trotzdem, was da ist.
      }
    }

    // 3) Zählen.
    const count = Number(run('git rev-list --count HEAD'))

    return Number.isFinite(count) && count > 0 ? count : null
  } catch {
    // Kein git (z.B. Build ohne .git) → Anzeige ohne Build-Nummer
    return null
  }
}

const appBuild = readBuildInfo()

export default configure(function () {
  return {
    boot: [
      'i18n',
      'axios'
    ],

    css: [
      'app.scss'
    ],

    extras: [
      'mdi-v7',
      'fontawesome-v7',
      'roboto-font',
      'material-icons',
      'material-icons-outlined'
    ],

    build: {
      vueRouterMode: 'history',

      // Versionszeile Vx.x.x.BUILD injizieren (siehe readBuildInfo)
      extendViteConf (viteConf) {
        viteConf.define = {
          ...viteConf.define,
          __APP_BUILD__: JSON.stringify(appBuild)
        }
      }
    },

    pwa: {
      // workboxMode: 'GenerateSW' // Workbox generates the service worker automatically
      workboxMode: 'InjectManifest', // Use our custom service worker and inject the precache manifest

      extendPWAInjectManifestOptions (cfg) {
        // Die Katalogdateien werden NICHT vom Service Worker gecacht.
        // Sie liegen offline in IndexedDB (services/nutrition/catalogCache.js)
        // und wären im Precache dieselben ~13 MB ein zweites Mal.
        // Damit ist IndexedDB die einzige Offline-Quelle für den Katalog.
        cfg.globIgnores = [].concat(cfg.globIgnores ?? [], [
          '**/data/nutrition-*.json'
        ])
      }
    },

    devServer: {
      server: {
        type: 'http'
      },
      port: 8081,
      open: true
    },

    framework: {
      config: {
        notify: {}
      },

      components: [
        'QVideo'
      ],

      plugins: [
        'Notify',
        'Dialog',
        'AppFullscreen'
      ]
    },
  }
})
