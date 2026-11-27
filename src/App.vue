<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import gsap from 'gsap'

/* ---------------------------------------------------------------
   Constants
---------------------------------------------------------------- */

const MAPS_URL = 'https://maps.app.goo.gl/yTYz19sizcYkpaMx5'
const TIME_ZONE = 'Asia/Dhaka'
const COUNTDOWN_TARGET = new Date('2026-12-24T19:00:00+06:00').getTime()

const couple = [
  {
    id: 'groom',
    roleKey: 'groom',
    relationKey: 'sonOf',
    name: 'Eng. Mihir Abrar',
    parents: ['Ashik A Rasul Khurrom', 'Ismot Ashik Surma'],
  },
  {
    id: 'bride',
    roleKey: 'bride',
    relationKey: 'daughterOf',
    name: 'Arifa Islam Ritu',
    parents: ['Md. Anarul Islam', 'Parvin Islam'],
  },
]

/* Dates are real timestamps; weekday, day and month are derived with Intl
   so they can never drift from the actual calendar. */
const weddingEvents = [
  {
    key: 'holud',
    start: '2026-12-24T19:00:00+06:00',
    name: { en: 'Gaye Holud', bn: 'গায়ে হলুদ' },
    short: { en: 'Gaye Holud', bn: 'গায়ে হলুদ' },
    time: { en: '7:00 PM', bn: 'সন্ধ্যা ৭:০০' },
    note: { en: 'Day one of three', bn: 'তিন দিনের প্রথম দিন' },
  },
  {
    key: 'nikah',
    start: '2026-12-25T13:00:00+06:00',
    name: { en: 'Biye / Nikah', bn: 'বিয়ে / নিকাহ' },
    short: { en: 'Biye', bn: 'বিয়ে' },
    time: { en: '1:00 PM', bn: 'দুপুর ১:০০' },
    note: { en: 'Day two of three', bn: 'তিন দিনের দ্বিতীয় দিন' },
  },
  {
    key: 'reception',
    start: '2026-12-26T19:00:00+06:00',
    name: { en: 'Reception / Boubhat', bn: 'রিসেপশন / বৌভাত' },
    short: { en: 'Reception', bn: 'বৌভাত' },
    time: { en: '7:00 PM', bn: 'সন্ধ্যা ৭:০০' },
    note: { en: 'Day three of three', bn: 'তিন দিনের তৃতীয় দিন' },
  },
]

const messages = {
  en: {
    languageLabel: 'Language',
    special: 'A special invitation',
    openInvitation: 'Tap to untie the ribbon',
    continue: 'Explore the invitation',
    withLove: 'With love',
    monthYear: 'December 2026',
    together: 'Together with their families',
    invitation: 'Wedding invitation',
    pleasure: 'request the pleasure of your company',
    weddingDate: '24 – 26 December 2026',
    intro:
      'With the blessings of Almighty Allah and our beloved families, we warmly invite you to celebrate the union of our hearts.',
    venueName: 'Khalek Talukder',
    countdownTitle: 'Until Gaye Holud begins',
    countdownDone: 'The celebrations have begun',
    countdownGroup: 'Time remaining until Gaye Holud',
    days: 'Days',
    hours: 'Hours',
    minutes: 'Minutes',
    seconds: 'Seconds',
    couple: 'The bride & groom',
    story: 'Two families, one journey',
    groom: 'The groom',
    bride: 'The bride',
    sonOf: 'Son of',
    daughterOf: 'Daughter of',
    events: 'Wedding celebrations',
    schedule: 'Schedule of events',
    eventTabs: 'Wedding events',
    location: 'Location & directions',
    directions: 'Open in Google Maps',
    venueDescription:
      'All three ceremonies, Gaye Holud, Biye and Reception, will be held at Khalek Talukder.',
    blessing:
      'May Allah bless this union with love, harmony and barakah. Your presence and duas will make our days complete.',
    thanks: 'Thank you for celebrating with us.',
    backToCover: 'Back to the cover',
  },
  bn: {
    languageLabel: 'ভাষা',
    special: 'বিশেষ আমন্ত্রণ',
    openInvitation: 'ফিতা খুলতে স্পর্শ করুন',
    continue: 'আমন্ত্রণটি দেখুন',
    withLove: 'ভালোবাসায়',
    monthYear: 'ডিসেম্বর ২০২৬',
    together: 'পরিবারের পক্ষ থেকে সাদর আমন্ত্রণ',
    invitation: 'বিবাহের আমন্ত্রণ',
    pleasure: 'আপনার উপস্থিতি একান্তভাবে কাম্য',
    weddingDate: '২৪ – ২৬ ডিসেম্বর ২০২৬',
    intro:
      'মহান আল্লাহর রহমতে এবং আমাদের প্রিয়জনদের দোয়ায়, আমরা আপনাকে আমাদের হৃদয়ের মিলনোৎসবে আন্তরিকভাবে আমন্ত্রণ জানাচ্ছি।',
    venueName: 'খালেক তালুকদার',
    countdownTitle: 'গায়ে হলুদ শুরু হতে বাকি',
    countdownDone: 'উৎসব শুরু হয়ে গেছে',
    countdownGroup: 'গায়ে হলুদ শুরু হতে বাকি সময়',
    days: 'দিন',
    hours: 'ঘণ্টা',
    minutes: 'মিনিট',
    seconds: 'সেকেন্ড',
    couple: 'বর ও কনে',
    story: 'দুই পরিবার, এক পথচলা',
    groom: 'বর',
    bride: 'কনে',
    sonOf: 'সুপুত্র',
    daughterOf: 'সুকন্যা',
    events: 'বিয়ের অনুষ্ঠান',
    schedule: 'অনুষ্ঠানসূচি',
    eventTabs: 'বিয়ের অনুষ্ঠানসমূহ',
    location: 'স্থান ও দিকনির্দেশনা',
    directions: 'গুগল ম্যাপে দেখুন',
    venueDescription:
      'গায়ে হলুদ, বিয়ে ও বৌভাত—তিনটি অনুষ্ঠানই খালেক তালুকদারে অনুষ্ঠিত হবে।',
    blessing:
      'আল্লাহ এই মিলনে ভালোবাসা, সম্প্রীতি ও বরকত দান করুন। আপনার উপস্থিতি ও দোয়া আমাদের আনন্দ পূর্ণ করবে।',
    thanks: 'আমাদের আনন্দে অংশ নেওয়ার জন্য আপনাকে ধন্যবাদ।',
    backToCover: 'কভারে ফিরে যান',
  },
}

/* ---------------------------------------------------------------
   State
---------------------------------------------------------------- */

const language = ref('en')
const view = ref('cover') // 'cover' | 'site'
const isOpening = ref(false)
const opened = ref(false)
const activeEvent = ref(0)
const remainingSeconds = ref(0)

/* Template refs. The cover is destroyed and re-created when the user
   leaves and returns, so these are always re-bound to fresh elements. */
const openButton = ref(null)
const continueButton = ref(null)
const bowEl = ref(null)
const ribbonHorizontal = ref(null)
const ribbonVertical = ref(null)
const messageEl = ref(null)
const siteRoot = ref(null)
const tabEls = []

let timeline = null
let countdownTimer = null

/* ---------------------------------------------------------------
   Derived content
---------------------------------------------------------------- */

const t = computed(() => messages[language.value])
const locale = computed(() => (language.value === 'bn' ? 'bn-BD' : 'en-GB'))

function formatDate(date, options) {
  return new Intl.DateTimeFormat(locale.value, {
    timeZone: TIME_ZONE,
    ...options,
  }).format(date)
}

const events = computed(() =>
  weddingEvents.map((event) => {
    const date = new Date(event.start)
    const lang = language.value

    return {
      key: event.key,
      name: event.name[lang],
      short: event.short[lang],
      time: event.time[lang],
      note: event.note[lang],
      weekday: formatDate(date, { weekday: 'long' }),
      day: formatDate(date, { day: 'numeric' }),
      monthYear: formatDate(date, { month: 'long', year: 'numeric' }),
      shortDate: formatDate(date, { day: 'numeric', month: 'short' }),
    }
  })
)

const currentEvent = computed(() => events.value[activeEvent.value])

const countdownDone = computed(() => remainingSeconds.value <= 0)

const countdownItems = computed(() => {
  const total = remainingSeconds.value
  const pad = new Intl.NumberFormat(locale.value, {
    minimumIntegerDigits: 2,
    useGrouping: false,
  })

  return [
    { key: 'days', value: pad.format(Math.floor(total / 86400)), label: t.value.days },
    { key: 'hours', value: pad.format(Math.floor((total % 86400) / 3600)), label: t.value.hours },
    { key: 'minutes', value: pad.format(Math.floor((total % 3600) / 60)), label: t.value.minutes },
    { key: 'seconds', value: pad.format(total % 60), label: t.value.seconds },
  ]
})

/* ---------------------------------------------------------------
   Language
---------------------------------------------------------------- */

function setLanguage(code) {
  language.value = code
}

watch(
  language,
  (code) => {
    document.documentElement.lang = code
  },
  { immediate: true }
)

/* ---------------------------------------------------------------
   Countdown
---------------------------------------------------------------- */

function updateCountdown() {
  remainingSeconds.value = Math.max(
    0,
    Math.floor((COUNTDOWN_TARGET - Date.now()) / 1000)
  )
}

/* ---------------------------------------------------------------
   Opening sequence (GSAP)
---------------------------------------------------------------- */

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function killTimeline() {
  if (timeline) {
    timeline.kill()
    timeline = null
  }
}

function finishOpening() {
  if (opened.value) return

  opened.value = true
  nextTick(() => continueButton.value?.focus({ preventScroll: true }))
}

function buildTimeline() {
  const targets = [
    openButton.value,
    continueButton.value,
    bowEl.value,
    ribbonHorizontal.value,
    ribbonVertical.value,
    messageEl.value,
  ]

  if (targets.some((target) => !target)) return null

  const tl = gsap.timeline({
    paused: true,
    defaults: { ease: 'power2.inOut' },
    onComplete: finishOpening,
  })

  tl
    // The prompt steps aside.
    .to(openButton.value, { autoAlpha: 0, y: 6, duration: 0.35, ease: 'power1.out' }, 0)
    // The bow loosens, lifts and drifts away.
    .to(
      bowEl.value,
      {
        yPercent: -28,
        rotation: -9,
        scale: 0.88,
        autoAlpha: 0,
        duration: 0.95,
        transformOrigin: '50% 50%',
        ease: 'power2.in',
      },
      0.1
    )
    // Ribbons slide out of the card in opposite directions.
    .to(ribbonHorizontal.value, { xPercent: 108, duration: 1.15, ease: 'power3.inOut' }, 0.5)
    .to(ribbonVertical.value, { yPercent: -108, duration: 1.15, ease: 'power3.inOut' }, 0.5)
    // The invitation text surfaces.
    .fromTo(
      messageEl.value,
      { autoAlpha: 0, y: 14 },
      { autoAlpha: 1, y: 0, duration: 1, ease: 'power2.out' },
      1.2
    )
    // Finally the Continue button appears.
    .fromTo(
      continueButton.value,
      { autoAlpha: 0, y: 10 },
      { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power2.out' },
      2.1
    )

  return tl
}

function openInvitation() {
  if (isOpening.value || view.value !== 'cover') return

  isOpening.value = true
  killTimeline()
  timeline = buildTimeline()

  if (!timeline) {
    finishOpening()
    return
  }

  if (prefersReducedMotion()) {
    // Jump straight to the final state; events are suppressed by progress(),
    // so finish explicitly.
    timeline.progress(1)
    finishOpening()
    return
  }

  timeline.play()
}

/* ---------------------------------------------------------------
   Navigation between cover and website
---------------------------------------------------------------- */

function enterWebsite() {
  if (!opened.value) return

  killTimeline()
  view.value = 'site'
}

function returnToCover() {
  killTimeline()
  opened.value = false
  isOpening.value = false
  view.value = 'cover'
}

function scrollToTop() {
  window.scrollTo(0, 0)
}

function focusEnteredView() {
  if (view.value === 'cover') {
    openButton.value?.focus({ preventScroll: true })
  } else {
    siteRoot.value?.focus({ preventScroll: true })
  }
}

/* ---------------------------------------------------------------
   Event tabs
---------------------------------------------------------------- */

function selectEvent(index) {
  activeEvent.value = index
}

function onTabKeydown(keyboardEvent, index) {
  const last = weddingEvents.length - 1
  const targets = {
    ArrowRight: index + 1,
    ArrowDown: index + 1,
    ArrowLeft: index - 1,
    ArrowUp: index - 1,
    Home: 0,
    End: last,
  }

  if (!(keyboardEvent.key in targets)) return

  keyboardEvent.preventDefault()

  const next = (targets[keyboardEvent.key] + weddingEvents.length) % weddingEvents.length
  activeEvent.value = next
  nextTick(() => tabEls[next]?.focus())
}

/* ---------------------------------------------------------------
   Lifecycle
---------------------------------------------------------------- */

onMounted(() => {
  updateCountdown()
  countdownTimer = window.setInterval(updateCountdown, 1000)
})

onBeforeUnmount(() => {
  killTimeline()

  if (countdownTimer) {
    window.clearInterval(countdownTimer)
    countdownTimer = null
  }
})
</script>

<template>
  <div class="app">
    <!-- Language switch: available on the cover and on the website -->
    <div class="language-switch" role="group" :aria-label="t.languageLabel">
      <button
        type="button"
        lang="en"
        :aria-pressed="language === 'en'"
        @click="setLanguage('en')"
      >
        EN
      </button>
      <button
        type="button"
        lang="bn"
        :aria-pressed="language === 'bn'"
        @click="setLanguage('bn')"
      >
        বাংলা
      </button>
    </div>

    <Transition
      name="view"
      mode="out-in"
      @after-leave="scrollToTop"
      @after-enter="focusEnteredView"
    >
      <!-- ===========================================================
           COVER
      ============================================================ -->
      <main v-if="view === 'cover'" key="cover" class="cover">
        <div class="cover-stage">
          <header class="cover-heading">
            <p class="label">{{ t.special }}</p>
            <h1 class="cover-names">Mihir <span>&amp;</span> Ritu</h1>
            <p class="cover-date">{{ t.weddingDate }}</p>
          </header>

          <div class="invitation-card ornate-frame">
            <span class="corner corner-tl" aria-hidden="true"></span>
            <span class="corner corner-tr" aria-hidden="true"></span>
            <span class="corner corner-bl" aria-hidden="true"></span>
            <span class="corner corner-br" aria-hidden="true"></span>

            <div ref="messageEl" class="invitation-message">
              <p class="label invitation-eyebrow">{{ t.together }}</p>
              <h2 class="invitation-title">{{ t.invitation }}</h2>

              <div class="divider" aria-hidden="true"><span></span></div>

              <p class="invitation-name">Eng. Mihir Abrar</p>
              <p class="invitation-and" aria-hidden="true">&amp;</p>
              <p class="invitation-name">Arifa Islam Ritu</p>

              <p class="invitation-pleasure">{{ t.pleasure }}</p>
              <p class="label invitation-date">{{ t.weddingDate }}</p>
            </div>

            <div class="ribbon-layer" aria-hidden="true">
              <div ref="ribbonHorizontal" class="ribbon ribbon-horizontal"></div>
              <div ref="ribbonVertical" class="ribbon ribbon-vertical"></div>
            </div>

            <div class="bow-anchor" aria-hidden="true">
              <img
                ref="bowEl"
                class="bow"
                src="/images/textures/lavender-bow.png"
                alt=""
                decoding="async"
              />
            </div>
          </div>

          <div class="cover-controls">
            <button
              ref="openButton"
              type="button"
              class="button"
              :disabled="isOpening"
              @click="openInvitation"
            >
              {{ t.openInvitation }}
            </button>

            <button
              ref="continueButton"
              type="button"
              class="button button-filled continue-button"
              :disabled="!opened"
              @click="enterWebsite"
            >
              {{ t.continue }}
            </button>
          </div>

          <p class="cover-footer label">
            <span>{{ t.withLove }}</span>
            <span class="diamond" aria-hidden="true"></span>
            <span>{{ t.monthYear }}</span>
          </p>
        </div>
      </main>

      <!-- ===========================================================
           WEBSITE
      ============================================================ -->
      <main v-else key="site" ref="siteRoot" class="website" tabindex="-1">
        <!-- Hero -->
        <header class="hero">
          <div class="sheet ornate-frame">
            <span class="corner corner-tl" aria-hidden="true"></span>
            <span class="corner corner-tr" aria-hidden="true"></span>
            <span class="corner corner-bl" aria-hidden="true"></span>
            <span class="corner corner-br" aria-hidden="true"></span>

            <p class="bismillah" lang="ar" dir="rtl">
              بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
            </p>

            <p class="label">{{ t.invitation }}</p>

            <p class="lead">{{ t.intro }}</p>

            <h1 class="hero-names">
              <span class="hero-name">Eng. Mihir Abrar</span>
              <span class="hero-amp">&amp;</span>
              <span class="hero-name">Arifa Islam Ritu</span>
            </h1>

            <div class="divider" aria-hidden="true"><span></span></div>

            <p class="hero-date">{{ t.weddingDate }}</p>
            <p class="hero-venue">{{ t.venueName }}</p>

            <div class="countdown-block">
              <p class="label">
                {{ countdownDone ? t.countdownDone : t.countdownTitle }}
              </p>

              <div class="countdown" role="group" :aria-label="t.countdownGroup">
                <div v-for="item in countdownItems" :key="item.key" class="countdown-item">
                  <strong>{{ item.value }}</strong>
                  <span>{{ item.label }}</span>
                </div>
              </div>
            </div>
          </div>
        </header>

        <!-- Couple -->
        <section class="section couple-section" aria-labelledby="couple-title">
          <div class="section-inner">
            <div class="section-head">
              <p class="label">{{ t.couple }}</p>
              <h2 id="couple-title" class="section-title">{{ t.story }}</h2>
            </div>

            <div class="couple-grid">
              <template v-for="(person, index) in couple" :key="person.id">
                <div v-if="index === 1" class="couple-amp" aria-hidden="true">&amp;</div>

                <article class="person ornate-frame">
                  <p class="label">{{ t[person.roleKey] }}</p>
                  <h3 class="person-name">{{ person.name }}</h3>
                  <div class="divider" aria-hidden="true"><span></span></div>
                  <p class="person-relation">{{ t[person.relationKey] }}</p>
                  <p class="person-parent">{{ person.parents[0] }}</p>
                  <p class="person-parent-amp" aria-hidden="true">&amp;</p>
                  <p class="person-parent">{{ person.parents[1] }}</p>
                </article>
              </template>
            </div>
          </div>
        </section>

        <!-- Events -->
        <section class="section events-section" aria-labelledby="events-title">
          <div class="section-inner">
            <div class="section-head">
              <p class="label">{{ t.events }}</p>
              <h2 id="events-title" class="section-title">{{ t.schedule }}</h2>
            </div>

            <div class="event-tabs" role="tablist" :aria-label="t.eventTabs">
              <button
                v-for="(event, index) in events"
                :id="`event-tab-${event.key}`"
                :key="event.key"
                :ref="(el) => { tabEls[index] = el }"
                type="button"
                role="tab"
                class="event-tab"
                aria-controls="event-panel"
                :aria-selected="activeEvent === index"
                :tabindex="activeEvent === index ? 0 : -1"
                @click="selectEvent(index)"
                @keydown="onTabKeydown($event, index)"
              >
                <span class="event-tab-name">{{ event.short }}</span>
                <span class="event-tab-date">{{ event.shortDate }}</span>
              </button>
            </div>

            <Transition name="event" mode="out-in">
              <article
                id="event-panel"
                :key="currentEvent.key"
                class="event-card ornate-frame"
                role="tabpanel"
                tabindex="0"
                :aria-labelledby="`event-tab-${currentEvent.key}`"
              >
                <span class="corner corner-tl" aria-hidden="true"></span>
                <span class="corner corner-tr" aria-hidden="true"></span>
                <span class="corner corner-bl" aria-hidden="true"></span>
                <span class="corner corner-br" aria-hidden="true"></span>

                <p class="label">{{ currentEvent.note }}</p>
                <h3 class="event-name">{{ currentEvent.name }}</h3>

                <div class="divider" aria-hidden="true"><span></span></div>

                <p class="event-weekday">{{ currentEvent.weekday }}</p>
                <p class="event-day">{{ currentEvent.day }}</p>
                <p class="event-month">{{ currentEvent.monthYear }}</p>
                <p class="event-time">{{ currentEvent.time }}</p>
                <p class="event-venue">{{ t.venueName }}</p>
              </article>
            </Transition>
          </div>
        </section>

        <!-- Venue -->
        <section class="section venue-section" aria-labelledby="venue-title">
          <div class="venue-panel ornate-frame">
            <p class="label">{{ t.location }}</p>
            <h2 id="venue-title" class="venue-title">{{ t.venueName }}</h2>
            <div class="divider" aria-hidden="true"><span></span></div>
            <p class="venue-description">{{ t.venueDescription }}</p>
            <a
              class="button button-filled"
              :href="MAPS_URL"
              target="_blank"
              rel="noopener noreferrer"
            >
              {{ t.directions }}
            </a>
          </div>
        </section>

        <!-- Footer -->
        <footer class="site-footer">
          <div class="footer-inner">
            <p class="bismillah footer-blessing" lang="ar" dir="rtl">
              بَارَكَ ٱللَّٰهُ لَكُمَا
            </p>

            <p class="footer-message">{{ t.blessing }}</p>
            <p class="footer-thanks">{{ t.thanks }}</p>

            <div class="divider" aria-hidden="true"><span></span></div>

            <p class="footer-names">Mihir <span>&amp;</span> Ritu</p>
            <p class="label footer-date">{{ t.weddingDate }}</p>

            <button type="button" class="button" @click="returnToCover">
              {{ t.backToCover }}
            </button>
          </div>
        </footer>
      </main>
    </Transition>
  </div>
</template>