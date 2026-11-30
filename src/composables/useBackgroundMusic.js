import { onBeforeUnmount, ref } from 'vue'

const STORAGE_KEY = 'wedding-music-preference'

function readPreference() {
  try {
    return window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function savePreference(value) {
  try {
    window.localStorage.setItem(STORAGE_KEY, value)
  } catch {
    // Storage can be unavailable (private mode); the preference is simply not kept.
  }
}

/* Looping background music.
 *
 * Browsers block audio that starts without a user gesture, so playback only
 * begins from `startFromGesture()` (called on the visitor's first tap) or from
 * `toggle()` (the music button). A single Audio object lives for the lifetime
 * of the app, so navigating between the cover and the website never restarts it.
 */
export function useBackgroundMusic(src, { volume = 0.55 } = {}) {
  const isPlaying = ref(false)
  const hasError = ref(false)

  let audio = null
  let started = false

  function ensureAudio() {
    if (audio) return audio

    audio = new Audio()
    audio.loop = true
    audio.preload = 'none'
    audio.volume = volume
    audio.src = src

    audio.addEventListener('play', () => {
      isPlaying.value = true
    })
    audio.addEventListener('pause', () => {
      isPlaying.value = false
    })
    audio.addEventListener('error', () => {
      isPlaying.value = false
      hasError.value = true
    })

    return audio
  }

  async function play() {
    const element = ensureAudio()

    try {
      await element.play()
      hasError.value = false
      savePreference('on')
    } catch (error) {
      // NotAllowedError means the browser wants another gesture; anything else
      // (missing file, unsupported format) is a real error.
      if (error?.name !== 'NotAllowedError' && error?.name !== 'AbortError') {
        hasError.value = true
      }
    }
  }

  function pause() {
    audio?.pause()
    savePreference('off')
  }

  function toggle() {
    if (isPlaying.value) {
      pause()
    } else {
      started = true
      play()
    }
  }

  /* Called on the first meaningful tap. Respects an earlier "off" choice. */
  function startFromGesture() {
    if (started || hasError.value) return

    started = true

    if (readPreference() !== 'off') {
      play()
    }
  }

  onBeforeUnmount(() => {
    if (audio) {
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
      audio = null
    }
  })

  return { isPlaying, hasError, toggle, startFromGesture }
}
