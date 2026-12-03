<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import gsap from 'gsap'
import PetalField from './components/PetalField.vue'
import RsvpGuestbook from './components/RsvpGuestbook.vue'
import { useBackgroundMusic } from './composables/useBackgroundMusic.js'

/* ---------------------------------------------------------------
   Constants
---------------------------------------------------------------- */

const MAPS_URL = 'https://maps.app.goo.gl/74bLJsGzpySt1E239'
const TIME_ZONE = 'Asia/Dhaka'
const BOW_SRC = `${import.meta.env.BASE_URL}images/textures/lavender-bow.png`
const LOGO_SRC = `${import.meta.env.BASE_URL}images/ar-monogram.webp`
const AUTO_ENTER_DELAY_MS = 3000
const MUSIC_SRC = `${import.meta.env.BASE_URL}audio/wedding-music.mp3`
const COUNTDOWN_TARGET = new Date('2026-12-25T00:00:00+06:00').getTime()
const whatsappRecipient = ref('8801715333999')
const rsvpName = ref('')
const rsvpGuests = ref('2')
const rsvpEvents = ref(['Gaye Holud (24 Dec)', 'Biye (25 Dec)', 'Reception (26 Dec)'])
const rsvpMessage = ref('')

function sendWhatsAppRsvp() {
  if (!rsvpName.value.trim()) return
  const lines = [
    'Wedding RSVP — Mihir & Ritu',
    `Name: ${rsvpName.value.trim()}`,
    `Guests: ${rsvpGuests.value}`,
    `Events: ${rsvpEvents.value.join(', ') || 'Not specified'}`,
    `Message: ${rsvpMessage.value.trim() || 'No additional message'}`,
  ]
  window.open(`https://wa.me/${whatsappRecipient.value}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener,noreferrer')
}

const couple = [
  {
    id: 'groom',
    roleKey: 'groom',
    relationKey: 'sonOf',
    name: 'Engr. Mihir Abrar',
    parents: ['Ashik A Rasul Khurrom', 'Ismot Ashik Surma'],
    address: 'Nirjan R/A, Khulna',
  },
  {
    id: 'bride',
    roleKey: 'bride',
    relationKey: 'daughterOf',
    name: 'Arifa Islam Ritu',
    parents: ['Md. Anarul Islam', 'Parvin Islam'],
    address: 'Amtola Bihari Colony more, Khulna',
  },
]

/* The date is a real timestamp; weekday, day and month are derived with
   Intl so they can never drift from the actual calendar. */
const reception = {
  start: '2026-12-26T19:00:00+06:00',
  name: { en: 'Wedding Reception', bn: 'রিসেপশন / বৌভাত' },
  time: { en: '7:00 PM', bn: 'সন্ধ্যা ৭:০০' },
}

const weddingEvents = [
  { id: 'gaye-holud', title: 'Gaye Holud', subtitle: 'গায়ে হলুদ', date: 'Thursday, 24 December 2026', start: '2026-12-24T18:30:00+06:00', end: '2026-12-24T21:30:00+06:00', time: '6:30 PM' },
  { id: 'biye', title: 'Biye (Wedding)', subtitle: 'শুভ বিবাহ', date: 'Friday, 25 December 2026', start: '2026-12-25T12:30:00+06:00', end: '2026-12-25T15:30:00+06:00', time: '12:30 PM' },
  { id: 'reception', title: 'Reception', subtitle: 'বৌভাত', date: 'Saturday, 26 December 2026', start: '2026-12-26T19:00:00+06:00', end: '2026-12-26T22:00:00+06:00', time: '7:00 PM' },
]

function downloadCalendarEvent(event) {
  const utcStamp = (value) => new Date(value).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
  const escapeIcs = (value) => value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mihir and Ritu//Wedding Invitation//EN',
    'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    `UID:${event.id}-mihir-ritu-2026@wedding-invitation`,
    `DTSTAMP:${utcStamp(new Date())}`,
    `DTSTART:${utcStamp(event.start)}`, `DTEND:${utcStamp(event.end)}`,
    `SUMMARY:${escapeIcs(event.title + ' — Mihir & Ritu')}`,
    `DESCRIPTION:${escapeIcs('You are invited to celebrate with Mihir and Ritu.')}`,
    `LOCATION:${escapeIcs('Khulna, Bangladesh')}`,
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n')
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${event.id}-mihir-ritu.ics`
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const messages = {
  en: {
    languageLabel: 'Language',
    special: 'A special invitation',
    openInvitation: 'Tap to untie the ribbon',
    continue: 'Explore the invitation',
    withLove: 'With love',
    monthYear: 'December 2026',
    together: 'Wedding Reception of',
    invitation: 'And We created you in pairs',
    verseReference: '— Surah An-Naba (78:8)',
    pleasure: 'request the pleasure of your company',
    intro:
      'With the blessings of Almighty Allah and our beloved families, we warmly invite you to celebrate their wedding reception.',
    venueName: 'New Kaifeng Chinese Restaurant',
    countdownTitle: 'Counting down to the big day',
    countdownDone: 'The big day is here',
    countdownGroup: 'Time remaining until the wedding day',
    scrollDown: 'Scroll Down · নিচে স্ক্রল করুন',
    days: 'Days',
    hours: 'Hours',
    minutes: 'Minutes',
    seconds: 'Seconds',
    couple: 'The bride & groom',
    addressLabel: 'Address',
    scheduleLabel: 'Wedding schedule',
    scheduleTitle: 'Three days of celebration',
    addToCalendar: 'Add to Calendar',
    rsvpWhatsapp: 'WhatsApp RSVP',
    recipientLabel: 'Send RSVP to',
    guestCountLabel: 'Number of guests',
    eventsLabel: 'Events attending',
    sendWhatsapp: 'Send RSVP via WhatsApp',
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
    signoff: 'With Best Regards,',
    musicPlay: 'Play background music',
    musicPause: 'Pause background music',
    musicUnavailable: 'Background music is unavailable',
    rsvp: {
      eyebrow: 'Confirm your presence',
      title: 'RSVP & Blessings',
      nameLabel: 'Your name',
      namePlaceholder: 'Your full name',
      required: '(required)',
      attendingLabel: 'Attending',
      optionAttending: 'Joyfully attending the Wedding Reception',
      optionDeclined: 'Unable to attend, sending my blessings',
      messageLabel: 'Blessings / Message',
      messagePlaceholder: 'Write your wishes for Abrar & Ritu…',
      send: 'Send Wishes',
      sending: 'Sending…',
      success: 'Thank you! Your wishes have been sent to the couple.',
      errorName: 'Please enter your name.',
      errorMessage: 'Please write a short message (at least 3 characters).',
      errorSend: 'Sorry, your wishes could not be sent. Please try again.',
      errorNotConfigured: 'The guestbook is not connected yet. Please try again later.',
      errorDuplicate: 'This message has already been sent.',
      errorWait: 'Please wait a few seconds before sending another message.',
      guestbookTitle: 'Guestbook Wishes',
      loading: 'Loading wishes…',
      loadError: 'The wishes could not be loaded right now.',
      retry: 'Try again',
      emptyTitle: 'No wishes yet',
      emptyText: 'Be the first to leave a blessing for the couple.',
      notConfiguredTitle: 'Guestbook coming soon',
      notConfiguredText: 'Wishes from family and friends will appear here.',
      badgeAttending: 'Attending',
      badgeDeclined: 'With blessings',
    },
  },
  bn: {
    languageLabel: 'ভাষা',
    special: 'বিশেষ আমন্ত্রণ',
    openInvitation: 'ফিতা খুলতে স্পর্শ করুন',
    continue: 'আমন্ত্রণটি দেখুন',
    withLove: 'ভালোবাসায়',
    monthYear: 'ডিসেম্বর ২০২৬',
    weddingDate: '২৬ ডিসেম্বর ২০২৬',
    together: 'পরিবারের পক্ষ থেকে সাদর আমন্ত্রণ',
    invitation: 'আর আমি তোমাদেরকে জোড়ায় জোড়ায় সৃষ্টি করেছি',
    verseReference: '— সূরা আন-নাবা (৭৮:৮)',
    pleasure: 'আপনার উপস্থিতি একান্তভাবে কাম্য',
    intro:
      'মহান আল্লাহর রহমতে এবং আমাদের প্রিয়জনদের দোয়ায়, আমরা আপনাকে আমাদের বিবাহ সংবর্ধনায় আন্তরিকভাবে আমন্ত্রণ জানাচ্ছি।',
    venueName: 'New Kaifeng Chinese Restaurant',
    countdownTitle: 'বড় দিনের কাউন্টডাউন',
    countdownDone: 'আজ সেই বিশেষ দিন',
    countdownGroup: 'বিয়ের দিন শুরু হতে বাকি সময়',
    scrollDown: 'নিচে স্ক্রল করুন',
    days: 'দিন',
    hours: 'ঘণ্টা',
    minutes: 'মিনিট',
    seconds: 'সেকেন্ড',
    couple: 'বর ও কনে',
    addressLabel: 'ঠিকানা',
    scheduleLabel: 'অনুষ্ঠানসূচি',
    scheduleTitle: 'তিন দিনের আয়োজন',
    addToCalendar: 'ক্যালেন্ডারে যোগ করুন',
    rsvpWhatsapp: 'হোয়াটসঅ্যাপে RSVP',
    recipientLabel: 'যাকে RSVP পাঠাবেন',
    guestCountLabel: 'অতিথির সংখ্যা',
    eventsLabel: 'যে অনুষ্ঠানে উপস্থিত থাকবেন',
    sendWhatsapp: 'হোয়াটসঅ্যাপে RSVP পাঠান',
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
    signoff: 'শুভেচ্ছান্তে,',
    musicPlay: 'ব্যাকগ্রাউন্ড মিউজিক চালু করুন',
    musicPause: 'ব্যাকগ্রাউন্ড মিউজিক বন্ধ করুন',
    musicUnavailable: 'ব্যাকগ্রাউন্ড মিউজিক পাওয়া যাচ্ছে না',
    rsvp: {
      eyebrow: 'আপনার উপস্থিতি নিশ্চিত করুন',
      title: 'আরএসভিপি ও দোয়া',
      nameLabel: 'আপনার নাম',
      namePlaceholder: 'আপনার পূর্ণ নাম',
      required: '(আবশ্যক)',
      attendingLabel: 'উপস্থিতি',
      optionAttending: 'আনন্দের সাথে বিবাহ সংবর্ধনায় উপস্থিত থাকব',
      optionDeclined: 'উপস্থিত থাকতে পারছি না, দোয়া রইল',
      messageLabel: 'দোয়া / বার্তা',
      messagePlaceholder: 'আবরার ও রিতুর জন্য আপনার শুভকামনা লিখুন…',
      send: 'শুভকামনা পাঠান',
      sending: 'পাঠানো হচ্ছে…',
      success: 'ধন্যবাদ! আপনার শুভকামনা পাঠানো হয়েছে।',
      errorName: 'অনুগ্রহ করে আপনার নাম লিখুন।',
      errorMessage: 'অনুগ্রহ করে একটি ছোট বার্তা লিখুন (কমপক্ষে ৩টি অক্ষর)।',
      errorSend: 'দুঃখিত, আপনার বার্তা পাঠানো যায়নি। আবার চেষ্টা করুন।',
      errorNotConfigured: 'গেস্টবুক এখনো সংযুক্ত হয়নি। অনুগ্রহ করে পরে চেষ্টা করুন।',
      errorDuplicate: 'এই বার্তাটি ইতিমধ্যে পাঠানো হয়েছে।',
      errorWait: 'আরেকটি বার্তা পাঠানোর আগে কিছুক্ষণ অপেক্ষা করুন।',
      guestbookTitle: 'অতিথিদের শুভকামনা',
      loading: 'শুভকামনা লোড হচ্ছে…',
      loadError: 'এই মুহূর্তে শুভকামনাগুলো লোড করা যাচ্ছে না।',
      retry: 'আবার চেষ্টা করুন',
      emptyTitle: 'এখনো কোনো শুভকামনা নেই',
      emptyText: 'দম্পতির জন্য প্রথম দোয়াটি আপনিই লিখুন।',
      notConfiguredTitle: 'গেস্টবুক শীঘ্রই আসছে',
      notConfiguredText: 'পরিবার ও বন্ধুদের শুভকামনা এখানে দেখা যাবে।',
      badgeAttending: 'উপস্থিত থাকবেন',
      badgeDeclined: 'দোয়াসহ',
    },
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

const music = useBackgroundMusic(MUSIC_SRC)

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
let autoEnterTimer = null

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
  scheduleAutoEnter()
}

/* Once the invitation is revealed and "Explore the invitation" is available,
   enter the website by itself after 3 seconds. It uses the same handler as the
   button, so a manual click simply gets there first. */
function clearAutoEnter() {
  if (autoEnterTimer) {
    window.clearTimeout(autoEnterTimer)
    autoEnterTimer = null
  }
}

function scheduleAutoEnter() {
  clearAutoEnter()
  autoEnterTimer = window.setTimeout(enterWebsite, AUTO_ENTER_DELAY_MS)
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
  // The tap on the ribbon is the visitor's first gesture, so audio may start.
  music.startFromGesture()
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
  // Runs once: the timer and the button share this handler, and after the
  // first call the view is no longer the cover.
  if (!opened.value || view.value !== 'cover') return

  clearAutoEnter()
  killTimeline()
  view.value = 'site'
}

function returnToCover() {
  clearAutoEnter()
  killTimeline()
  opened.value = false
  isOpening.value = false
  view.value = 'cover'
}

function scrollToTop() {
  window.scrollTo(0, 0)
}

function scrollToCouple() {
  document.getElementById('couple-section')?.scrollIntoView({
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    block: 'start',
  })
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
  clearAutoEnter()
  killTimeline()

  if (countdownTimer) {
    window.clearInterval(countdownTimer)
    countdownTimer = null
  }
})
</script>

<template>
  <div class="app">
    <PetalField />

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

    <button
      type="button"
      class="music-button"
      :class="{ 'is-playing': music.isPlaying.value, 'is-unavailable': music.hasError.value }"
      :aria-pressed="music.isPlaying.value"
      :aria-label="music.hasError.value ? t.musicUnavailable : music.isPlaying.value ? t.musicPause : t.musicPlay"
      :title="music.hasError.value ? t.musicUnavailable : music.isPlaying.value ? t.musicPause : t.musicPlay"
      :disabled="music.hasError.value"
      @click="music.toggle()"
    >
      <span v-if="music.isPlaying.value" class="music-bars" aria-hidden="true">
        <span></span><span></span><span></span>
      </span>
      <svg v-else class="music-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path
          d="M9 18V6.5l10-2V16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <circle cx="6.5" cy="18" r="2.5" fill="currentColor" />
        <circle cx="16.5" cy="16" r="2.5" fill="currentColor" />
      </svg>
    </button>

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
              class="button button-glow"
              :disabled="isOpening"
              @click="openInvitation"
            >
              {{ t.openInvitation }}
            </button>

            <button
              ref="continueButton"
              type="button"
              class="button button-filled button-glow continue-button"
              :disabled="!opened"
              @click="enterWebsite"
            >
              {{ t.continue }}
            </button>
          </div>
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
            <p class="quran-reference">{{ t.verseReference }}</p>

            <p class="lead">{{ t.intro }}</p>

            <h1 class="hero-names">
              <span class="hero-name">Engr. Mihir Abrar</span>
              <span class="hero-amp">&amp;</span>
              <span class="hero-name">Arifa Islam Ritu</span>
            </h1>

            <div class="divider" aria-hidden="true"><span></span></div>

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

        <div class="scroll-cue-wrap">
          <button type="button" class="scroll-cue" @click="scrollToCouple">
            <span>{{ t.scrollDown }}</span>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
          </button>
        </div>

        <!-- Couple -->
        <section id="couple-section" class="section couple-section" aria-labelledby="couple-title">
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
                  <p class="person-address-label">{{ t.addressLabel }}</p>
                  <p class="person-address">{{ person.address }}</p>
                </article>
              </template>
            </div>
          </div>
        </section>

        <!-- Wedding schedule -->
        <section class="section schedule-section" aria-labelledby="schedule-title">
          <div class="section-inner">
            <div class="section-head">
              <p class="label">{{ t.scheduleLabel }}</p>
              <h2 id="schedule-title" class="section-title">{{ t.scheduleTitle }}</h2>
            </div>
            <div class="schedule-grid">
              <article v-for="event in weddingEvents" :key="event.id" class="schedule-card ornate-frame">
                <p class="label">{{ event.subtitle }}</p>
                <h3>{{ event.title }}</h3>
                <p class="schedule-date">{{ event.date }}</p>
                <p class="schedule-time">{{ event.time }} Onwards</p>
                <a :href="MAPS_URL" target="_blank" rel="noopener noreferrer" class="schedule-link">📍 Directions</a>
                <button type="button" class="button calendar-button" @click="downloadCalendarEvent(event)">
                  <svg class="button-icon" viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="3.5" y="5" width="17" height="16" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/>
                    <path d="M7.5 3v4M16.5 3v4M4 9h16M8 13h3m-3 4h3m3-4h2m-2 4h2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                  </svg>
                  {{ t.addToCalendar }}
                </button>
              </article>
            </div>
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
              class="button button-filled button-glow"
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

        <!-- WhatsApp RSVP -->
        <section class="section whatsapp-section" aria-labelledby="whatsapp-title">
          <div class="venue-panel ornate-frame whatsapp-panel">
            <p class="label">{{ t.rsvp.eyebrow }}</p>
            <h2 id="whatsapp-title" class="section-title">{{ t.rsvpWhatsapp }}</h2>
            <form class="whatsapp-form" @submit.prevent="sendWhatsAppRsvp">
              <label>{{ t.rsvp.nameLabel }} *
                <input v-model="rsvpName" required maxlength="80" autocomplete="name" placeholder="Your full name" />
              </label>
              <label>{{ t.recipientLabel }}
                <select v-model="whatsappRecipient">
                  <option value="8801715333999">Groom's Father — 01715333999</option>
                  <option value="8801798378450">Groom — 01798378450</option>
                </select>
              </label>
              <label>{{ t.guestCountLabel }}
                <select v-model="rsvpGuests">
                  <option value="1">1 Guest</option><option value="2">2 Guests</option><option value="3">3 Guests</option><option value="4">4 Guests</option><option value="5+">5+ Guests</option>
                </select>
              </label>
              <fieldset>
                <legend>{{ t.eventsLabel }}</legend>
                <label v-for="event in ['Gaye Holud (24 Dec)', 'Biye (25 Dec)', 'Reception (26 Dec)']" :key="event" class="event-check">
                  <input v-model="rsvpEvents" type="checkbox" :value="event" /> {{ event }}
                </label>
              </fieldset>
              <label>Message / শুভেচ্ছা
                <textarea v-model="rsvpMessage" rows="3" maxlength="400" placeholder="Write your wishes for Mihir & Ritu..."></textarea>
              </label>
              <button type="submit" class="button button-filled button-glow">{{ t.sendWhatsapp }}</button>
            </form>
          </div>
        </section>

        <!-- Supabase guestbook -->
        <RsvpGuestbook :copy="t.rsvp" :locale="locale" />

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
              <span class="footer-signoff">{{ t.signoff }}</span>
              <span class="footer-family">Khurrom's Family</span>
            </div>
            <p class="label footer-date">{{ t.weddingDate }}</p>

            <button type="button" class="button button-glow" @click="returnToCover">
              {{ t.backToCover }}
            </button>
          </div>
        </footer>
      </main>
    </Transition>
  </div>
</template>