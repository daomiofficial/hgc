
let intervalId = null
let endTime = null
let remainingMs = 0
let currentRunId = 0

function stopInterval() {
  if (intervalId !== null) {
    clearInterval(intervalId)
    intervalId = null
  }
}

function checkTimer() {
  if (endTime === null) return

  remainingMs = Math.max(0, endTime - Date.now())

  if (remainingMs <= 0) {
    const runId = currentRunId

    stopInterval()
    endTime = null
    remainingMs = 0

    self.postMessage({
      type: 'finished',
      runId
    })

    return
  }

  self.postMessage({
    type: 'tick',
    runId: currentRunId,
    remainingSeconds: Math.ceil(remainingMs / 1000)
  })
}

self.onmessage = ({ data }) => {
  const { type, durationSeconds, runId } = data

  if (type === 'start') {
    stopInterval()

    currentRunId = runId
    remainingMs = Math.max(0, durationSeconds * 1000)
    endTime = Date.now() + remainingMs

    checkTimer()

    if (endTime !== null) {
      intervalId = setInterval(checkTimer, 250)
    }
  }

  if (type === 'pause' && runId === currentRunId) {
    if (endTime !== null) {
      remainingMs = Math.max(0, endTime - Date.now())
      endTime = null
      stopInterval()

      if (remainingMs <= 0) {
        remainingMs = 0

        self.postMessage({
          type: 'finished',
          runId
        })
      } else {
        self.postMessage({
          type: 'paused',
          runId,
          remainingSeconds: Math.ceil(remainingMs / 1000)
        })
      }
    }
  }

  if (type === 'resume' && runId === currentRunId) {
    if (endTime === null && remainingMs > 0) {
      endTime = Date.now() + remainingMs

      checkTimer()

      if (endTime !== null) {
        intervalId = setInterval(checkTimer, 250)
      }
    }
  }

  if (type === 'reset') {
    stopInterval()
    currentRunId = runId
    endTime = null
    remainingMs = 0
  }
}
