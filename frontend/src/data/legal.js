/*
 * Rechtstexte für /impressum und /datenschutz.
 *
 * Warum als Datenmodul: Das sind lange Fließtexte, die sich häufig ändern und
 * geprüft werden. Sie gehören nicht ins Template – hier kann man sie lesen und
 * ergänzen, ohne Vue-Struktur anzufassen.
 *
 * Regeln:
 * - `[TODO: …]` markiert Stellen, die VOR dem Livegang gefüllt werden müssen
 *   (Name, Anschrift, E-Mail, Region, Fristen, Behörde). Sie sind bewusst
 *   sichtbar, damit nichts versehentlich als vollständig gilt.
 * - Keine Angaben erfinden. Der Text beschreibt nur, was der Code tatsächlich
 *   tut (localStorage, IndexedDB-Handles, Supabase-Tabellen, E2EE-Chat,
 *   Share-Links, app_logs).
 * - Englisch ist eine Höflichkeitsübersetzung; verbindlich ist die deutsche
 *   Fassung. Das steht als Hinweis in beiden EN-Varianten.
 * - Kein Anspruch auf Rechtsgültigkeit: Text ist ein vorbereiteter Entwurf.
 */

export const impressumContent = {
  de: {
    title: 'Impressum',
    notice: 'Entwurf: Mit [TODO] markierte Stellen müssen vor dem Livegang ergänzt werden.',
    intro: 'Anbieterangaben für die HGC-Website und die HGC-App.',
    sections: [
      {
        heading: 'Angaben gemäß § 5 DDG',
        list: [
          '[TODO: Vor- und Nachname]',
          '[TODO: Straße und Hausnummer]',
          '[TODO: PLZ und Ort]',
          'Deutschland'
        ]
      },
      {
        heading: 'Kontakt',
        paragraphs: [
          'Für die schnelle elektronische Kontaktaufnahme genügt eine E-Mail-Adresse; eine Telefonnummer ist nicht vorgeschrieben.'
        ],
        list: [
          'E-Mail: [TODO: kontakt@…]',
          'Telefon: [optional – nur eintragen, wenn gewünscht]'
        ]
      },
      {
        heading: 'Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV',
        paragraphs: [
          '[TODO: Vor- und Nachname], Anschrift wie oben.'
        ]
      },
      {
        heading: 'Registereintrag und Umsatzsteuer-ID',
        paragraphs: [
          'Nur ausfüllen, wenn vorhanden – andernfalls diesen Abschnitt entfernen.'
        ],
        list: [
          'Vereins- oder Handelsregister: [TODO]',
          'Umsatzsteuer-Identifikationsnummer gemäß § 27 a UStG: [TODO]'
        ]
      },
      {
        heading: 'Verbraucherstreitbeilegung',
        paragraphs: [
          'Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.'
        ]
      },
      {
        heading: 'Haftung für Inhalte',
        paragraphs: [
          'Die Inhalte dieser Seiten werden mit Sorgfalt erstellt. Für Richtigkeit, Vollständigkeit und Aktualität können wir jedoch keine Gewähr übernehmen.',
          'Als Diensteanbieter sind wir für eigene Inhalte nach den allgemeinen Gesetzen verantwortlich. Eine Pflicht zur Überwachung übermittelter oder gespeicherter fremder Informationen besteht nicht; Verpflichtungen zur Entfernung oder Sperrung von Informationen nach den allgemeinen Gesetzen bleiben unberührt.'
        ]
      },
      {
        heading: 'Haftung für Links',
        paragraphs: [
          'Das Angebot enthält Links zu externen Websites Dritter, auf deren Inhalte wir keinen Einfluss haben. Für diese fremden Inhalte ist stets der jeweilige Anbieter verantwortlich. Zum Zeitpunkt der Verlinkung waren keine Rechtsverstöße erkennbar. Bei Bekanntwerden von Rechtsverstößen entfernen wir solche Links.'
        ]
      },
      {
        heading: 'Inhalte und Herkunft',
        paragraphs: [
          'Herkunft von Icons, Schriften und Daten sowie die Menschen, die zum Projekt beigetragen haben, sind unter „Credits“ (/credits) aufgeführt.'
        ]
      }
    ],
    outro: 'Stand: 17.11.2026 (Entwurf).'
  },

  en: {
    title: 'Imprint',
    notice: 'Draft: text marked [TODO] must be completed before going live. This is a courtesy translation; the German version is authoritative.',
    intro: 'Provider information for the HGC website and app.',
    sections: [
      {
        heading: 'Information pursuant to § 5 DDG',
        list: [
          '[TODO: first and last name]',
          '[TODO: street and house number]',
          '[TODO: postal code and city]',
          'Germany'
        ]
      },
      {
        heading: 'Contact',
        paragraphs: [
          'An email address is sufficient for fast electronic contact; a phone number is not mandatory.'
        ],
        list: [
          'Email: [TODO: contact@…]',
          'Phone: [optional – only if you want to publish one]'
        ]
      },
      {
        heading: 'Responsible for editorial content pursuant to § 18 (2) MStV',
        paragraphs: [
          '[TODO: first and last name], address as above.'
        ]
      },
      {
        heading: 'Register entry and VAT ID',
        paragraphs: [
          'Fill in only if applicable – otherwise remove this section.'
        ],
        list: [
          'Register of associations or commercial register: [TODO]',
          'VAT identification number pursuant to § 27 a UStG: [TODO]'
        ]
      },
      {
        heading: 'Consumer dispute resolution',
        paragraphs: [
          'We are neither willing nor obliged to participate in dispute resolution proceedings before a consumer arbitration board.'
        ]
      },
      {
        heading: 'Liability for content',
        paragraphs: [
          'The contents of these pages are created with care. However, we cannot guarantee accuracy, completeness or timeliness.',
          'As a service provider we are responsible for our own content under general law. There is no obligation to monitor transmitted or stored third-party information; obligations to remove or block information under general law remain unaffected.'
        ]
      },
      {
        heading: 'Liability for links',
        paragraphs: [
          'This offering contains links to external third-party websites whose contents we cannot influence. The respective provider is always responsible for those contents. No legal violations were apparent at the time of linking. If we become aware of violations, we will remove such links.'
        ]
      },
      {
        heading: 'Content and origins',
        paragraphs: [
          'The origins of icons, fonts and data, and the people who contributed to the project, are listed under “Credits” (/credits).'
        ]
      }
    ],
    outro: 'Status: 17 November 2026 (draft).'
  }
}

export const privacyContent = {
  de: {
    title: 'Datenschutz',
    notice: 'Entwurf: Mit [TODO] markierte Stellen müssen vor dem Livegang ergänzt werden.',
    intro:
      'Diese Erklärung beschreibt, welche Daten die HGC-App verarbeitet – lokal auf deinem Gerät und, nur wenn du willst, in der Cloud.',
    sections: [
      {
        heading: 'Verantwortlicher',
        paragraphs: [
          'Verantwortlich für die Datenverarbeitung im Sinne der DSGVO ist:'
        ],
        list: [
          '[TODO: Vor- und Nachname]',
          '[TODO: Straße und Hausnummer]',
          '[TODO: PLZ und Ort], Deutschland',
          'E-Mail: [TODO: kontakt@…]'
        ]
      },
      {
        heading: 'Kurzfassung',
        list: [
          'Die App ist lokal-first: Ohne Anmeldung verlassen deine Inhalte das Gerät nicht.',
          'Keine Analytics, kein Tracking, keine Werbung, kein Profiling.',
          'Synchronisiert wird nur, was du selbst anstößt.',
          'Chat-Nachrichten sind Ende-zu-Ende verschlüsselt; der Server sieht nur Geheimtext.'
        ]
      },
      {
        heading: 'Lokale Speicherung auf deinem Gerät',
        paragraphs: [
          'Die App speichert ihre Inhalte zuerst im Browser (localStorage): Einstellungen, Seitenaufbau, Trainings- und Quest-Statistiken, Videos, Workouts, Skilltrees, Ernährungseinträge, Musik-Metadaten und Ähnliches. Diese Daten verlassen dein Gerät nicht, solange du nicht synchronisierst oder ein Backup exportierst.',
          'Für lokale Video- und Musikordner speichert die App in IndexedDB nur Verweise auf die von dir ausgewählten Ordner (Directory Handles) – keine Kopien der Dateien.',
          'Eine zufällig erzeugte Geräte-ID (hgc-device-id) ordnet Änderungen diesem Gerät zu und wird weder exportiert noch synchronisiert.',
          'Diese Speicherung ist für die Funktion erforderlich und keine Einwilligung in Tracking (§ 25 Abs. 2 TDDDG). Löschen kannst du sie jederzeit über die Browser-Einstellungen oder den Admin-Reset in der App.'
        ]
      },
      {
        heading: 'Konto, Anmeldung und Sync (optional)',
        paragraphs: [
          'Die Anmeldung ist freiwillig und erfolgt mit E-Mail-Adresse und Passwort über Supabase Auth. Das Passwort wird von Supabase gehasht gespeichert und ist für uns nicht lesbar. Das Sitzungs-Token liegt im Browser; ein kurzer Auth-Cache (30 Sekunden) nur im Arbeitsspeicher.',
          'Nach der Anmeldung kannst du ausgewählte Bereiche zwischen Geräten abgleichen. Übertragen werden die Daten dieser Bereiche als JSON: Workout-Statistiken, Workout-Vorlagen, ToDo-Statistiken, Schlaf-Tracker (Schlaf-/Wach-Zeiten), Aktivitäten (Walk: Dauer/Distanz), RLG-Seite, RLG-Zusatzseiten (links/rechts), RLG-Einstellungen, Ernährung, Statistik-Ziele, Quellen, Skilltree-Inhalte, Skilltree-Einstellungen, Charakter-Profil, Questlines, Journal (Tagebuchtexte pro Tag inkl. Vorlage), user-eigene Sprachtexte und die Icon-Bibliothek (Favoriten/zuletzt genutzte Icons). Gespeichert wird das je Konto und Bereich getrennt in der Tabelle hgc_sync_docs.',
          'Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (Bereitstellung der von dir gewünschten Funktion). Ohne Anmeldung findet kein Upload statt.'
        ]
      },
      {
        heading: 'Freunde, Challenges und Chat',
        paragraphs: [
          'Mit einem Konto kannst du Freundschaften anlegen. Gespeichert werden Anzeigename, Freundescode und – falls gesetzt – ein Avatar (profiles) sowie die Freundschaftsbeziehung (friendships).',
          'Challenges speichern Titel, Ziel, Einheit, Status und die Beteiligten; Einträge bestehen aus Menge und einer optionalen Notiz bis 500 Zeichen. Sichtbar ist das für die beteiligten Konten, abgesichert über Row Level Security.',
          'Chat: Nachrichten werden in deinem Browser Ende-zu-Ende verschlüsselt. Der Server speichert nur Geheimtext und Initialisierungsvektor, nicht den Klartext. Grenzen dieser Demo-Fassung: ein Schlüsselpaar pro Browser und Gerät, kein Signal-Protokoll, keine Forward Secrecy – wer den Browser-Schlüssel verliert, kann ältere Nachrichten nicht mehr lesen. Nachrichten werden nach 30 Tagen nicht mehr ausgeliefert.'
        ]
      },
      {
        heading: 'Geteilte Links',
        paragraphs: [
          'Beim Teilen wird ein Schnappschuss der geteilten Inhalte als JSON gespeichert (share_payloads); der Link selbst liegt in share_links: Slug, Titel, Beschreibung, Art, Ablauf, Widerruf, Import-Zähler und letzter Zugriff.',
          'Links sind „unlisted“: nicht indexiert, aber für jeden mit dem Link erreichbar. Angemeldete Links bleiben bestehen, bis du sie widerrufst; Gast-Links laufen nach 30 Tagen ab und lassen sich über ein Verwaltungs-Token widerrufen.',
          'Für Gast-Links speichern wir zusätzlich einen gesalzenen Hash der IP-Adresse (kein Klartext), um Missbrauch zu begrenzen.'
        ]
      },
      {
        heading: 'Technische Protokolle',
        paragraphs: [
          'Fehler und wenige Produkt-Ereignisse werden in der Tabelle app_logs protokolliert: Quelle, Stufe, Ereignis, kurzer Kontext als JSON und – wenn angemeldet – die Konto-ID. Nachrichteninhalte, E-Mail-Adressen und Tokens gehören ausdrücklich nicht dazu.',
          'Zweck: Fehleranalyse und Sicherheit. Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO. Aufbewahrung: [TODO: Zeitraum festlegen, z. B. 30 Tage].'
        ]
      },
      {
        heading: 'Hosting und Empfänger',
        paragraphs: [
          'Die App wird als statische Website über Cloudflare Pages ausgeliefert. Dabei fallen technisch notwendige Server-Logdaten an (unter anderem IP-Adresse, Zeitpunkt, abgerufene Datei, User-Agent). Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (sicherer und stabiler Betrieb).',
          'Datenbank, Anmeldung und Echtzeit-Funktionen laufen bei Supabase ([TODO: Region und Anbieter-Sitz]). Supabase verarbeitet die Daten als Auftragsverarbeiter auf Grundlage eines Auftragsverarbeitungsvertrags.',
          'Eine Weitergabe zu Werbe- oder Analysezwecken findet nicht statt.'
        ]
      },
      {
        heading: 'Externe Inhalte',
        paragraphs: [
          'Videos von YouTube werden als eingebettete Player geladen. Erst beim Abspielen baut dein Browser eine Verbindung zu Google/YouTube auf; dabei können IP-Adresse und Geräteinformationen übertragen werden. Es gilt die Datenschutzerklärung von Google.',
          'Links zu Spotify, Instagram, Discord und anderen Angeboten öffnen erst nach deinem Klick eine externe Seite.',
          'Lokale Video- und Audiodateien werden ausschließlich auf deinem Gerät gelesen.'
        ]
      },
      {
        heading: 'Cookies und Tracking',
        paragraphs: [
          'Die App setzt keine Cookies zu Analyse-, Werbe- oder Marketingzwecken. Es gibt keine Analytics, kein Profiling und keine Weitergabe von Nutzungsprofilen. Für die Anmeldung nutzt Supabase technisch notwendige Speicherung im Browser.'
        ]
      },
      {
        heading: 'Speicherdauer',
        list: [
          'Lokale Daten: bis du sie löschst.',
          'Konto- und Sync-Daten: bis zur Löschung des Kontos; verknüpfte Datensätze werden mitgelöscht.',
          'Chat-Nachrichten: nach 30 Tagen nicht mehr abrufbar; endgültige Löschung [TODO: Aufräumjob einrichten].',
          'Gast-Share-Links: 30 Tage; angemeldete Links bis zum Widerruf.',
          'Technische Protokolle: [TODO: Zeitraum].'
        ]
      },
      {
        heading: 'Gesundheitsbezogene Angaben',
        paragraphs: [
          'Ernährungseinträge, Trainingsdaten, Schlafzeiten und Tagebuchtexte (Journal) können Rückschlüsse auf Gesundheit und persönliche Lebensumstände zulassen. Sie bleiben lokal und werden nur dann in die Cloud übertragen, wenn du den jeweiligen Bereich synchronisierst. [TODO: rechtliche Einordnung prüfen (Art. 9 DSGVO).]'
        ]
      },
      {
        heading: 'Deine Rechte',
        paragraphs: [
          'Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch (Art. 15–21 DSGVO). Eine erteilte Einwilligung kannst du jederzeit widerrufen.',
          'Dafür genügt eine Nachricht an [TODO: E-Mail]. Außerdem kannst du dich bei einer Datenschutz-Aufsichtsbehörde beschweren – zuständig ist in der Regel die Behörde deines Wohnsitzes oder unseres Sitzes [TODO: Behörde eintragen].'
        ]
      },
      {
        heading: 'Änderungen',
        paragraphs: [
          'Diese Erklärung wird angepasst, wenn sich Funktionen oder Rechtslage ändern. Stand: 17.11.2026 (Entwurf).'
        ]
      }
    ],
    outro:
      'Dieser Text ist ein vorbereiteter Entwurf und ersetzt keine Rechtsberatung.'
  },

  en: {
    title: 'Privacy',
    notice: 'Draft: text marked [TODO] must be completed before going live. This is a courtesy translation; the German version is authoritative.',
    intro:
      'This policy describes which data the HGC app processes – locally on your device and, only if you want it, in the cloud.',
    sections: [
      {
        heading: 'Controller',
        paragraphs: [
          'The controller for data processing within the meaning of the GDPR is:'
        ],
        list: [
          '[TODO: first and last name]',
          '[TODO: street and house number]',
          '[TODO: postal code and city], Germany',
          'Email: [TODO: contact@…]'
        ]
      },
      {
        heading: 'In short',
        list: [
          'The app is local-first: without signing in, your content does not leave the device.',
          'No analytics, no tracking, no advertising, no profiling.',
          'Only what you trigger is synchronised.',
          'Chat messages are end-to-end encrypted; the server only sees ciphertext.'
        ]
      },
      {
        heading: 'Local storage on your device',
        paragraphs: [
          'The app first stores its content in the browser (localStorage): settings, page layouts, training and quest statistics, videos, workouts, skill trees, nutrition entries, music metadata and similar. This data does not leave your device unless you synchronise or export a backup.',
          'For local video and music folders the app stores only references to the folders you selected (directory handles) in IndexedDB – not copies of the files.',
          'A randomly generated device ID (hgc-device-id) attributes changes to this device and is neither exported nor synchronised.',
          'This storage is required for the app to work and is not consent to tracking (§ 25 (2) TDDDG). You can delete it at any time via your browser settings or the admin reset in the app.'
        ]
      },
      {
        heading: 'Account, sign-in and sync (optional)',
        paragraphs: [
          'Signing in is voluntary and uses email address and password via Supabase Auth. The password is stored hashed by Supabase and is not readable for us. The session token is kept in the browser; a short auth cache (30 seconds) lives in memory only.',
          'After signing in you can sync selected areas between devices. The data of these areas is transferred as JSON: workout statistics, workout templates, to-do statistics, sleep tracker (sleep/wake times), activities (walk: duration/distance), RLG page, RLG additional pages (left/right), RLG settings, nutrition, statistics goals, sources, skill tree contents, skill tree settings, character profile, questlines, journal (daily diary texts including template), user-defined language texts and the icon library (favorites/recent icons). It is stored per account and area in the hgc_sync_docs table.',
          'Legal basis: Art. 6 (1) (b) GDPR (providing the feature you requested). Without signing in, no upload takes place.'
        ]
      },
      {
        heading: 'Friends, challenges and chat',
        paragraphs: [
          'With an account you can add friends. We store display name, friend code and – if set – an avatar (profiles) plus the friendship relation (friendships).',
          'Challenges store title, goal, unit, status and participants; entries consist of an amount and an optional note of up to 500 characters. This is visible to the participating accounts and protected by row level security.',
          'Chat: messages are end-to-end encrypted in your browser. The server stores only ciphertext and initialisation vector, not plaintext. Limits of this demo version: one key pair per browser and device, no Signal protocol, no forward secrecy – if the browser key is lost, older messages can no longer be read. Messages are no longer served after 30 days.'
        ]
      },
      {
        heading: 'Shared links',
        paragraphs: [
          'When you share, a snapshot of the shared content is stored as JSON (share_payloads); the link itself lives in share_links: slug, title, description, kind, expiry, revocation, import counter and last access.',
          'Links are “unlisted”: not indexed, but reachable by anyone with the link. Account links persist until you revoke them; guest links expire after 30 days and can be revoked with a management token.',
          'For guest links we additionally store a salted hash of the IP address (no plaintext) to limit abuse.'
        ]
      },
      {
        heading: 'Technical logs',
        paragraphs: [
          'Errors and a few product events are logged in the app_logs table: source, level, event, a short JSON context and – when signed in – the account ID. Message contents, email addresses and tokens are explicitly excluded.',
          'Purpose: error analysis and security. Legal basis: Art. 6 (1) (f) GDPR. Retention: [TODO: define period, e.g. 30 days].'
        ]
      },
      {
        heading: 'Hosting and recipients',
        paragraphs: [
          'The app is served as a static site via Cloudflare Pages. Technically necessary server logs are generated (including IP address, time, requested file, user agent). Legal basis: Art. 6 (1) (f) GDPR (secure and stable operation).',
          'Database, authentication and realtime features run on Supabase ([TODO: region and provider seat]). Supabase processes the data as a processor under a data processing agreement.',
          'No disclosure for advertising or analytics purposes takes place.'
        ]
      },
      {
        heading: 'External content',
        paragraphs: [
          'YouTube videos are loaded as embedded players. Only when you press play does your browser connect to Google/YouTube, which may transmit IP address and device information. Google’s privacy policy applies.',
          'Links to Spotify, Instagram, Discord and other services open an external page only after your click.',
          'Local video and audio files are read exclusively on your device.'
        ]
      },
      {
        heading: 'Cookies and tracking',
        paragraphs: [
          'The app sets no cookies for analytics, advertising or marketing. There is no analytics, no profiling and no sharing of usage profiles. For sign-in, Supabase uses technically necessary storage in the browser.'
        ]
      },
      {
        heading: 'Retention',
        list: [
          'Local data: until you delete it.',
          'Account and sync data: until the account is deleted; linked records are removed with it.',
          'Chat messages: no longer retrievable after 30 days; final deletion [TODO: set up cleanup job].',
          'Guest share links: 30 days; account links until revocation.',
          'Technical logs: [TODO: period].'
        ]
      },
      {
        heading: 'Health-related information',
        paragraphs: [
          'Nutrition entries, training data, sleep times and diary texts (journal) can allow conclusions about health and personal circumstances. They stay local and are only transferred to the cloud if you synchronise the respective area. [TODO: review legal classification (Art. 9 GDPR).]'
        ]
      },
      {
        heading: 'Your rights',
        paragraphs: [
          'You have the right to access, rectification, erasure, restriction of processing, data portability and objection (Art. 15–21 GDPR). Any consent given can be withdrawn at any time.',
          'A message to [TODO: email] is enough. You may also lodge a complaint with a data protection supervisory authority – usually the authority of your residence or of our seat [TODO: insert authority].'
        ]
      },
      {
        heading: 'Changes',
        paragraphs: [
          'This policy is updated when features or the legal situation change. Status: 17 November 2026 (draft).'
        ]
      }
    ],
    outro:
      'This text is a prepared draft and does not replace legal advice.'
  }
}
