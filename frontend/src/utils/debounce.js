/**
 * -------------------------------------------------------------------------
 * Debounce
 *
 * Beschreibung:
 * Verzögert den Aufruf von `fn`, bis `wait` Millisekunden ohne weiteren
 * Aufruf vergangen sind. Praktisch für Auto-Saves: viele schnelle
 * Mutationen (z. B. Drag-Listen) erzeugen sonst ebenso viele Schreib-
 * vorgänge.
 *
 * `flush()` führt einen wartenden Aufruf sofort aus (Seitenwechsel,
 * Tab wird versteckt), `cancel()` verwirft ihn.
 * -------------------------------------------------------------------------
 */

export function debounce (fn, wait = 400) {
  let timer = null
  let args = null

  function run () {
    timer = null

    const pendingArgs = args
    args = null

    if (pendingArgs) {
      fn(...pendingArgs)
    }
  }

  function debounced (...nextArgs) {
    args = nextArgs

    if (timer) {
      clearTimeout(timer)
    }

    timer = setTimeout(run, wait)
  }

  debounced.flush = () => {
    if (!timer) {
      return
    }

    clearTimeout(timer)
    run()
  }

  debounced.cancel = () => {
    if (timer) {
      clearTimeout(timer)
    }

    timer = null
    args = null
  }

  return debounced
}
