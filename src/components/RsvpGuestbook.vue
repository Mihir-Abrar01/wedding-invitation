<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import {
  MESSAGE_MAX,
  MESSAGE_MIN,
  NAME_MAX,
  cleanMessage,
  cleanName,
  createWish,
  fetchWishes,
  isGuestbookConfigured,
} from '../lib/guestbook.js'

const props = defineProps({
  copy: { type: Object, required: true },
  locale: { type: String, default: 'en-GB' },
})

const POLL_INTERVAL_MS = 45000
const SUBMIT_COOLDOWN_MS = 15000

/* ---------- Form state ---------- */

const form = reactive({
  name: '',
  attendance: 'attending',
  message: '',
  website: '', // honeypot: real visitors never see or fill this field
})
const errors = reactive({ name: '', message: '' })
const status = ref({ type: '', text: '' })
const isSubmitting = ref(false)

let lastSubmitAt = 0
let lastSubmitted = ''

const messageLength = computed(() => form.message.length)

function validate() {
  const name = cleanName(form.name)
  const message = cleanMessage(form.message)

  errors.name = name ? '' : props.copy.errorName
  errors.message = message.length >= MESSAGE_MIN ? '' : props.copy.errorMessage

  return { name, message, valid: !errors.name && !errors.message }
}

async function submitWish() {
  if (isSubmitting.value) return

  status.value = { type: '', text: '' }

  // Bots fill every field. Pretend it worked and send nothing.
  if (form.website) {
    status.value = { type: 'success', text: props.copy.success }
    return
  }

  const { name, message, valid } = validate()
  if (!valid) return

  if (!isGuestbookConfigured) {
    status.value = { type: 'error', text: props.copy.errorNotConfigured }
    return
  }

  const fingerprint = `${name}|${form.attendance}|${message}`

  if (fingerprint === lastSubmitted) {
    status.value = { type: 'error', text: props.copy.errorDuplicate }
    return
  }

  if (Date.now() - lastSubmitAt < SUBMIT_COOLDOWN_MS) {
    status.value = { type: 'error', text: props.copy.errorWait }
    return
  }

  isSubmitting.value = true

  try {
    const wish = await createWish({
      guestName: name,
      attendance: form.attendance,
      message,
    })

    lastSubmitAt = Date.now()
    lastSubmitted = fingerprint
    mergeWishes(wish ? [wish] : [])

    form.name = ''
    form.message = ''
    status.value = { type: 'success', text: props.copy.success }
  } catch {
    status.value = { type: 'error', text: props.copy.errorSend }
  } finally {
    isSubmitting.value = false
  }
}

/* ---------- Guestbook list ---------- */

const wishes = ref([])
const isLoading = ref(false)
const hasLoaded = ref(false)
const loadFailed = ref(false)

let pollTimer = 0
let controller = null

function mergeWishes(incoming) {
  const byId = new Map(wishes.value.map((wish) => [wish.id, wish]))

  for (const wish of incoming) {
    if (wish?.id) byId.set(wish.id, wish)
  }

  wishes.value = [...byId.values()].sort(
    (a, b) => new Date(b.created_at) - new Date(a.created_at)
  )
}

async function loadWishes({ silent = false } = {}) {
  if (!isGuestbookConfigured) {
    hasLoaded.value = true
    return
  }

  controller?.abort()
  controller = new AbortController()

  if (!silent) isLoading.value = true

  try {
    mergeWishes(await fetchWishes({ signal: controller.signal }))
    loadFailed.value = false
  } catch (error) {
    if (error?.name === 'AbortError') return
    if (!silent || !hasLoaded.value) loadFailed.value = true
  } finally {
    isLoading.value = false
    hasLoaded.value = true
  }
}

function poll() {
  if (!document.hidden) loadWishes({ silent: true })
}

onMounted(() => {
  loadWishes()
  pollTimer = window.setInterval(poll, POLL_INTERVAL_MS)
})

onBeforeUnmount(() => {
  window.clearInterval(pollTimer)
  controller?.abort()
})

const dateFormatter = computed(
  () => new Intl.DateTimeFormat(props.locale, { day: 'numeric', month: 'short', year: 'numeric' })
)

function formatWishDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : dateFormatter.value.format(date)
}

function attendanceLabel(value) {
  return value === 'attending' ? props.copy.badgeAttending : props.copy.badgeDeclined
}
</script>

<template>
  <section class="section rsvp-section" aria-labelledby="rsvp-title">
    <div class="section-inner rsvp-inner">
      <div class="section-head">
        <p class="label">{{ copy.eyebrow }}</p>
        <h2 id="rsvp-title" class="section-title">{{ copy.title }}</h2>
        <div class="divider" aria-hidden="true"><span></span></div>
      </div>

      <div class="rsvp-grid">
        <!-- RSVP form -->
        <form class="rsvp-panel rsvp-form ornate-frame" novalidate @submit.prevent="submitWish">
          <div class="field">
            <label for="rsvp-name">
              {{ copy.nameLabel }}
              <span class="required" aria-hidden="true">*</span>
              <span class="sr-only">{{ copy.required }}</span>
            </label>
            <input
              id="rsvp-name"
              v-model="form.name"
              type="text"
              name="name"
              autocomplete="name"
              :maxlength="NAME_MAX"
              :placeholder="copy.namePlaceholder"
              :aria-invalid="errors.name ? 'true' : 'false'"
              :aria-describedby="errors.name ? 'rsvp-name-error' : undefined"
              required
            />
            <p v-if="errors.name" id="rsvp-name-error" class="field-error">{{ errors.name }}</p>
          </div>

          <div class="field">
            <label for="rsvp-attending">
              {{ copy.attendingLabel }}
              <span class="required" aria-hidden="true">*</span>
              <span class="sr-only">{{ copy.required }}</span>
            </label>
            <div class="select-wrap">
              <select id="rsvp-attending" v-model="form.attendance" name="attendance" required>
                <option value="attending">{{ copy.optionAttending }}</option>
                <option value="declined">{{ copy.optionDeclined }}</option>
              </select>
            </div>
          </div>

          <div class="field">
            <label for="rsvp-message">
              {{ copy.messageLabel }}
              <span class="required" aria-hidden="true">*</span>
              <span class="sr-only">{{ copy.required }}</span>
            </label>
            <textarea
              id="rsvp-message"
              v-model="form.message"
              name="message"
              rows="4"
              :maxlength="MESSAGE_MAX"
              :placeholder="copy.messagePlaceholder"
              :aria-invalid="errors.message ? 'true' : 'false'"
              :aria-describedby="errors.message ? 'rsvp-message-error' : 'rsvp-message-count'"
              required
            ></textarea>
            <div class="field-foot">
              <p v-if="errors.message" id="rsvp-message-error" class="field-error">
                {{ errors.message }}
              </p>
              <p id="rsvp-message-count" class="field-count">{{ messageLength }} / {{ MESSAGE_MAX }}</p>
            </div>
          </div>

          <!-- Honeypot: hidden from people and assistive technology. -->
          <div class="hp-field" aria-hidden="true">
            <label for="rsvp-website">Website</label>
            <input id="rsvp-website" v-model="form.website" type="text" tabindex="-1" autocomplete="off" />
          </div>

          <button type="submit" class="button button-filled button-glow rsvp-submit" :disabled="isSubmitting">
            <svg class="button-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path
                d="M12 20.7 10.9 19.7C6.1 15.4 3 12.6 3 9.1 3 6.3 5.2 4.2 8 4.2c1.6 0 3.1.7 4 1.9.9-1.2 2.4-1.9 4-1.9 2.8 0 5 2.1 5 4.9 0 3.5-3.1 6.3-7.9 10.6L12 20.7Z"
                fill="currentColor"
              />
            </svg>
            <span>{{ isSubmitting ? copy.sending : copy.send }}</span>
          </button>

          <p
            v-if="status.text"
            class="form-status"
            :class="`is-${status.type}`"
            :role="status.type === 'error' ? 'alert' : 'status'"
          >
            {{ status.text }}
          </p>
        </form>

        <!-- Guestbook -->
        <div class="rsvp-panel guestbook ornate-frame">
          <h3 class="guestbook-title">{{ copy.guestbookTitle }}</h3>

          <div class="guestbook-body" tabindex="0" :aria-label="copy.guestbookTitle">
            <p v-if="isLoading && !hasLoaded" class="guestbook-note">{{ copy.loading }}</p>

            <div v-else-if="loadFailed && !wishes.length" class="guestbook-note">
              <p>{{ copy.loadError }}</p>
              <button type="button" class="button guestbook-retry" @click="loadWishes()">
                {{ copy.retry }}
              </button>
            </div>

            <div v-else-if="!isGuestbookConfigured && !wishes.length" class="guestbook-empty">
              <p class="guestbook-empty-title">{{ copy.notConfiguredTitle }}</p>
              <p>{{ copy.notConfiguredText }}</p>
            </div>

            <div v-else-if="hasLoaded && !wishes.length" class="guestbook-empty">
              <p class="guestbook-empty-title">{{ copy.emptyTitle }}</p>
              <p>{{ copy.emptyText }}</p>
            </div>

            <TransitionGroup v-else-if="hasLoaded" name="wish" tag="ul" class="wish-list">
              <li v-for="wish in wishes" :key="wish.id" class="wish">
                <div class="wish-head">
                  <p class="wish-name">{{ wish.guest_name }}</p>
                  <span class="wish-badge" :class="{ 'is-declined': wish.attendance !== 'attending' }">
                    {{ attendanceLabel(wish.attendance) }}
                  </span>
                </div>
                <p class="wish-message">{{ wish.message }}</p>
                <p class="wish-date">{{ formatWishDate(wish.created_at) }}</p>
              </li>
            </TransitionGroup>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
