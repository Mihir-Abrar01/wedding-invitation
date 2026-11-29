<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import gsap from 'gsap'

/* ---------------------------------------------------------------
   Constants
---------------------------------------------------------------- */

const MAPS_URL =
  'https://www.google.com/maps/place/kaifeng+restaurant+menu/data=!4m2!3m1!1s0x39ff90051c9425c5:0x4f74aaf71412c258?sa=X&ved=1t:242&ictx=111'
const TIME_ZONE = 'Asia/Dhaka'
const BOW_SRC = `${import.meta.env.BASE_URL}images/textures/lavender-bow.png`
const LOGO_SRC = `${import.meta.env.BASE_URL}images/ar-monogram.webp`
const COUNTDOWN_TARGET = new Date('2026-12-26T19:00:00+06:00').getTime()

const couple = [
  {
    id: 'groom',
    roleKey: 'groom',
    relationKey: 'sonOf',
    name: 'Engr. Mihir Abrar',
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

/* The date is a real timestamp; weekday, day and month are derived with
   Intl so they can never drift from the actual calendar. */
const reception = {
  start: '2026-12-26T19:00:00+06:00',
  name: { en: 'Wedding Reception', bn: 'রিসেপশন / বৌভাত' },
  time: { en: '7:00 PM', bn: 'সন্ধ্যা ৭:০০' },
}

const messages = {
  en: {
    languageLabel: 'Language',
    special: 'A special invitation',
    openInvitation: 'Tap to untie the ribbon',
    continue: 'Explore the invitation',
    together: 'Wedding Reception of',
    invitation: 'And We created you in pairs — Surah An-Naba (78:8)',
    pleasure: 'request the pleasure of your company',
    intro:
      'With the blessings of Almighty Allah and our beloved families, we warmly invite you to celebrate their wedding reception.',
    venueName: ' New Kaifeng Chinese Restaurant',
    countdownTitle: 'Until the reception begins',
    countdownDone: 'The celebration has begun',
    countdownGroup: 'Time remaining until the reception',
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
    receptionLabel: 'Reception details',
    receptionTitle: 'Join us for the reception',
    location: 'Location & directions',
    directions: 'View Location on Google Maps',
    venueDescription:
      'The wedding reception will be held at New Kaifeng Chinese Restaurant.',
    blessing:
      'May Allah bless this union with love, harmony and barakah. Your presence and duas will make our day complete.',
    thanks: 'We humbly request your prayers and blessings.',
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
    invitation: 'আর আমি তোমাদেরকে জোড়ায় জোড়ায় সৃষ্টি করেছি — সূরা আন-নাবা (৭৮:৮)',
    pleasure: 'আপনার উপস্থিতি একান্তভাবে কাম্য',
    weddingDate: '২৬ ডিসেম্বর ২০২৬',
    intro:
      'মহান আল্লাহর রহমতে এবং আমাদের প্রিয়জনদের দোয়ায়, আমরা আপনাকে আমাদের বিবাহ সংবর্ধনায় আন্তরিকভাবে আমন্ত্রণ জানাচ্ছি।',
    venueName: 'New Kaifeng Chinese Restaurant',
    countdownTitle: 'রিসেপশন শুরু হতে বাকি',
    countdownDone: 'উৎসব শুরু হয়ে গেছে',
    countdownGroup: 'রিসেপশন শুরু হতে বাকি সময়',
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
    receptionLabel: 'অনুষ্ঠানের বিবরণ',
    receptionTitle: 'আমাদের সংবর্ধনায় আপনাকে স্বাগত',
    location: 'স্থান ও দিকনির্দেশনা',
    directions: 'গুগল ম্যাপে অবস্থান দেখুন',
    venueDescription:
      'বিবাহ সংবর্ধনা New Kaifeng Chinese Restaurant-এ অনুষ্ঠিত হবে।',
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
const remainingSeconds = ref(0)

/* Template refs. The cover is destroyed and re-created when the user
   leaves and returns, so these are always re-bound to fresh elements. */
const openButton = ref(null)
const continueButton = ref(null)
const logoEl = ref(null)
const bowEl = ref(null)
const ribbonHorizontal = ref(null)
const ribbonVertical = ref(null)
const messageEl = ref(null)
const siteRoot = ref(null)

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

const receptionDetails = computed(() => {
  const date = new Date(reception.start)
  const lang = language.value

  return {
    name: reception.name[lang],
    time: reception.time[lang],
    weekday: formatDate(date, { weekday: 'long' }),
    day: formatDate(date, { day: 'numeric' }),
    monthYear: formatDate(date, { month: 'long', year: 'numeric' }),
  }
})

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
    logoEl.value,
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
    // The printed monogram fades as the ribbons that covered it leave.
    .to(logoEl.value, { autoAlpha: 0, duration: 0.9, ease: 'power1.out' }, 0.6)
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
            <h1 class="cover-names">Abrar <span>&amp;</span> Ritu</h1>
            <p class="cover-date">{{ t.weddingDate }}</p>
          </header>

          <div class="invitation-card ornate-frame" :class="{ 'is-opening': isOpening }">
            <span class="corner corner-tl" aria-hidden="true"></span>
            <span class="corner corner-tr" aria-hidden="true"></span>
            <span class="corner corner-bl" aria-hidden="true"></span>
            <span class="corner corner-br" aria-hidden="true"></span>

            <div ref="messageEl" class="invitation-message">
              <p class="label invitation-eyebrow">{{ t.together }}</p>
              <div class="divider" aria-hidden="true"><span></span></div>

              <p class="invitation-name">Engr. Mihir Abrar</p>
              <p class="invitation-and" aria-hidden="true">&amp;</p>
              <p class="invitation-name">Arifa Islam Ritu</p>

              <p class="invitation-pleasure">{{ t.pleasure }}</p>
              <p class="label invitation-date">{{ t.weddingDate }}</p>
            </div>

            <img
              ref="logoEl"
              class="card-logo"
              :src="LOGO_SRC"
              width="900"
              height="632"
              alt=""
              decoding="async"
            />

            <div class="ribbon-layer" aria-hidden="true">
              <div
                ref="ribbonHorizontal"
                class="ribbon ribbon-horizontal"
                @click="openInvitation"
              ></div>
              <div
                ref="ribbonVertical"
                class="ribbon ribbon-vertical"
                @click="openInvitation"
              ></div>
            </div>

            <div class="bow-anchor" aria-hidden="true">
              <img
                ref="bowEl"
                class="bow"
                @click="openInvitation"
                :src="BOW_SRC"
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

            <p class="quran-verse">{{ t.invitation }}</p>

            <p class="lead">{{ t.intro }}</p>

            <h1 class="hero-names">
              <span class="hero-name">Engr. Mihir Abrar</span>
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

        <!-- Reception -->
        <section class="section reception-section" aria-labelledby="reception-title">
          <div class="section-inner">
            <div class="section-head">
              <p class="label">{{ t.receptionLabel }}</p>
              <h2 id="reception-title" class="section-title">{{ t.receptionTitle }}</h2>
            </div>

            <article class="event-card ornate-frame">
              <span class="corner corner-tl" aria-hidden="true"></span>
              <span class="corner corner-tr" aria-hidden="true"></span>
              <span class="corner corner-bl" aria-hidden="true"></span>
              <span class="corner corner-br" aria-hidden="true"></span>

              <h3 class="event-name">{{ receptionDetails.name }}</h3>

              <div class="divider" aria-hidden="true"><span></span></div>

              <p class="event-weekday">{{ receptionDetails.weekday }}</p>
              <p class="event-day">{{ receptionDetails.day }}</p>
              <p class="event-month">{{ receptionDetails.monthYear }}</p>
              <p class="event-time">{{ receptionDetails.time }}</p>
              <p class="event-venue">{{ t.venueName }}</p>
            </article>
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
              <svg class="button-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path
                  d="M12 2.5a7 7 0 0 0-7 7c0 5.2 7 12 7 12s7-6.8 7-12a7 7 0 0 0-7-7Zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Z"
                  fill="currentColor"
                />
              </svg>
              <span>{{ t.directions }}</span>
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

            <div class="footer-names">
  <span class="footer-signoff">With Best Regards,</span>
  <span class="footer-family">Khurrom's Family</span>
</div>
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