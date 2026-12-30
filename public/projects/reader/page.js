const $ = (selector, root = document) => root.querySelector(selector)
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)]
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value))

/* The link from config.js. One without an address is text, not a dead link. */
const web = window.READER_LINKS?.web
for (const entry of $$('[data-link="web"]')) {
  if (web) entry.href = web
  else entry.replaceWith('Coming soon')
}

/*
 * The first screen. Scroll is the only clock: the phone rises and settles, the words drift up and soften, and each
 * sheet moves by its own depth. Then the screen in the phone scrolls a little. Layout is measured on resize only.
 */
const hero = $('.hero')
const wall = $('.wall p')
const title = $('h1')
const more = $('.more')
const phone = $('.phone')
const strip = $('.strip')
/* How far each sheet travels, in screens, and how much it keeps drifting once the phone has settled. */
const DEPTH = [['.a', 0.36, 0.05], ['.b', 0.46, 0.03], ['.c', 1.12, 0.14], ['.d', 0.9, 0.1]]
const sheets = DEPTH.map(([name, depth, drift]) => ({ node: $(`.sheet${name}`), depth, drift }))
/* The share of the held scroll in which the phone rises. */
const RISE = 0.62
let size = null
let target = 0
let shown = 0
let frame = 0
let then = 0

function measure() {
  if (!document.documentElement.classList.contains('motion')) return
  const screen = $('.stage').offsetHeight
  const width = document.documentElement.clientWidth
  const settled = phone.offsetTop
  /* At rest, its top third is above the bottom edge, or less where the button needs the room. */
  const peek = Math.max(screen - phone.offsetHeight / 3, more.offsetTop + more.offsetHeight + 28)
  size = {
    screen,
    held: hero.offsetHeight - screen,
    travel: peek - settled,
    settled,
    titleFoot: title.offsetTop + title.offsetHeight,
    moreFoot: more.offsetTop + more.offsetHeight,
    scroll: phone.offsetWidth * 0.9,
    /* Which words each sheet could pass under: the lede is narrow, and only sheets near the middle reach it. */
    sheets: sheets.map(({ node }) => ({ top: node.offsetTop, central: Math.abs(node.offsetLeft + node.offsetWidth / 2 - width / 2) - node.offsetWidth / 2 < $('p', more).offsetWidth / 2 })),
  }
  wake()
}

function paint(y) {
  const { screen, held, travel, settled, titleFoot, moreFoot, scroll, sheets: at } = size
  const through = clamp(y / held)
  const rise = 1 - (1 - clamp(through / RISE)) ** 1.7
  const after = clamp((through - RISE) / (1 - RISE))
  const top = settled + travel * (1 - rise)
  const moved = travel * rise
  phone.style.transform = `translate3d(0, ${(travel * (1 - rise)).toFixed(2)}px, 0) scale(${(0.95 + 0.05 * rise).toFixed(4)})`

  /* The words go up at under half the phone's pace, and are gone before it reaches them. */
  const drift = moved * 0.42
  const titleSeen = clamp((top - (titleFoot - drift) - 8) / 170) * (1 - clamp((rise - 0.3) / 0.4))
  title.style.transform = `translate3d(0, ${-drift.toFixed(2)}px, 0)`
  title.style.opacity = titleSeen.toFixed(3)
  const moreSeen = clamp((top - (moreFoot - drift) + 4) / 30) * (1 - clamp((rise - 0.55) / 0.3))
  more.style.transform = title.style.transform
  more.style.opacity = moreSeen.toFixed(3)
  more.style.visibility = moreSeen < 0.05 ? 'hidden' : ''
  wall.style.transform = `translate3d(0, ${(-through * screen * 0.09).toFixed(2)}px, 0)`

  sheets.forEach(({ node, depth, drift: further }, index) => {
    const offset = (1 - rise) * depth * screen - after * further * screen
    const y = at[index].top + offset
    /* A sheet never shows under words that can still be read: it fades in as they leave. */
    const words = Math.max(clamp((y - ((at[index].central ? moreFoot : titleFoot) - drift)) / 60), 1 - Math.max(titleSeen, at[index].central ? moreSeen : 0))
    node.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0)`
    node.style.opacity = (words * (depth < 0.6 ? 0.9 : 1)).toFixed(3)
  })
  strip.style.transform = `translate3d(0, ${(-after * scroll).toFixed(2)}px, 0)`
}

/* A light easing towards the scroll, about a tenth of a second behind it at most. */
function tick(now) {
  const step = then ? Math.min(64, now - then) : 16
  then = now
  shown += (target - shown) * (1 - Math.exp(-step / 70))
  if (Math.abs(target - shown) < 0.4) shown = target
  paint(shown)
  frame = shown === target ? 0 : requestAnimationFrame(tick)
  if (!frame) then = 0
}
const wake = () => (frame ||= requestAnimationFrame(tick))

function motion() {
  const on = !calm.matches
  window.READER_ON = true
  document.documentElement.classList.toggle('motion', on)
  if (!on) {
    cancelAnimationFrame(frame)
    frame = 0
    size = null
    for (const node of [title, more, phone, strip, wall, ...sheets.map((sheet) => sheet.node)]) node.removeAttribute('style')
    return
  }
  target = shown = scrollY
  measure()
  if (size) paint(shown)
  document.documentElement.classList.add('painted')
}
addEventListener('scroll', () => {
  if (!size) return
  target = Math.min(scrollY, size.held)
  wake()
}, { passive: true })
addEventListener('resize', measure)
calm.addEventListener('change', motion)
motion()
document.fonts.ready.then(measure)

/* The note, read aloud by the app's natural voice: one clip to a sentence, made ahead of time. Never unasked. */
const CLIPS = [[5.463,"bmkolhdncdkb505zryihsbkheibbc6200"],[3.172,"dbgjqjbf42hi6dg2000"],[3.92,"0dr4mlg01ns5i8lf8a9c7000"],[2.606,"ddymribcfbde2100"],[3.804,"0dzxjgdlm42alfzrfdc9100"],[4.106,"fvglqmogfenie8shah5bf8100"],[7.113,"gmivkd5kfonfdeeb00gh9f107gxhjfcted6i7ib7300"],[3.591,"9uqtvob80ivlmnbm897000"],[1.665,"5utmmb5000"],[2.51,"3ozojdbjjci8000"]]
const BARS = 56
const RATES = [1, 1.25, 1.5, 0.8]
const player = $('.player')
const sentences = $$('.note [data-s]')
const starts = []
let total = 0
for (const [seconds] of CLIPS) {
  starts.push(total)
  total += seconds
}
const audio = new Audio()
const ahead = new Audio()
ahead.preload = 'auto'
let current = -1
let playing = false
let following = true
let rate = 0
let pulse = 0
let inNote = false

const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
const src = (index) => `assets/note/${index}.m4a`
const at = (time) => Math.max(0, starts.findLastIndex((start) => start <= time + 0.01))

/* The whole note's loudness, as the app draws it. */
const loud = CLIPS.flatMap(([, levels]) => [...levels].map((level) => parseInt(level, 36) / 35))
const path = Array.from({ length: BARS }, (_, bar) => {
  const part = loud.slice(Math.floor((bar * loud.length) / BARS), Math.floor(((bar + 1) * loud.length) / BARS))
  const height = 0.1 + 0.9 * Math.min(1, (part.reduce((sum, value) => sum + value, 0) / part.length) * 2.2)
  return `M${bar * 4 + 2} ${16 - height * 14}v${height * 28}`
}).join('')
$('.wave svg').setAttribute('viewBox', `0 0 ${BARS * 4} 32`)
for (const line of $$('.wave path')) line.setAttribute('d', path)
$('.wave').setAttribute('aria-valuemax', String(CLIPS.length - 1))

function progress() {
  const now = current < 0 ? 0 : starts[current] + Math.min(audio.currentTime || 0, CLIPS[current][0])
  const left = clock((total - now) / RATES[rate])
  $('.elapsed').textContent = clock(now / RATES[rate])
  $('.left').textContent = `-${left}`
  $('.title small').textContent = current < 0 ? `Listen, ${left}` : `${left} left`
  $('.wave .heard').style.clipPath = `inset(0 ${100 - (now / total) * 100}% 0 0)`
  $('.wave').setAttribute('aria-valuenow', String(Math.max(0, current)))
  $('.wave').setAttribute('aria-valuetext', `${clock(now)} of ${clock(total)}`)
  $('.ring circle + circle').style.strokeDashoffset = String(138.2 * (1 - now / total))
  if (playing && !calm.matches) {
    const level = current < 0 ? 0 : parseInt(CLIPS[current][1][Math.floor(audio.currentTime * 6)] ?? '0', 36) / 35
    $$('.meter i').forEach((bar, index) => (bar.style.scale = `1 ${Math.min(1, [0.3, 0.5, 0.4, 0.25][index] + level * [0.7, 1, 0.9, 0.6][index])}`))
    pulse = requestAnimationFrame(progress)
  }
}

function state(next) {
  playing = next
  player.classList.toggle('playing', playing)
  for (const button of $$('.player .play')) button.setAttribute('aria-label', playing ? 'Pause' : 'Play')
  cancelAnimationFrame(pulse)
  if (!playing) for (const bar of $$('.meter i')) bar.style.scale = ''
  progress()
  seen()
}

function mark() {
  sentences.forEach((sentence, index) => sentence.classList.toggle('speaking', index === current))
}

/* Keeps the sentence in a comfortable band, moving only when it has left it. */
function reveal(force) {
  const sentence = sentences[current]
  if (!sentence || !(force || following)) return
  const box = sentence.getBoundingClientRect()
  const top = innerHeight * 0.16
  const bottom = player.getBoundingClientRect().top - 40
  if (!force && box.top >= top && box.bottom <= bottom) return
  scrollBy({ top: box.top - innerHeight * 0.32, behavior: calm.matches ? 'auto' : 'smooth' })
}

function follow(on) {
  following = on
  $('.jump').classList.toggle('lit', !on)
}

function load(index) {
  current = index
  audio.src = src(index)
  audio.playbackRate = RATES[rate]
  if (index + 1 < CLIPS.length) ahead.src = src(index + 1)
  mark()
}

function play() {
  player.dataset.state = 'open'
  state(true)
  /* A clip that cannot be played leaves the player paused, ready for another try. */
  audio.play().catch((error) => error.name !== 'AbortError' && state(false))
  reveal()
}
function pause() {
  audio.pause()
  state(false)
}
function toggle() {
  if (playing) return pause()
  if (current < 0) load(0)
  follow(true)
  play()
}
function goTo(index, resume = playing) {
  load(clamp(index, 0, CLIPS.length - 1))
  if (resume) play()
  else progress()
}
function stop() {
  pause()
  current = -1
  audio.removeAttribute('src')
  mark()
  player.dataset.state = 'small'
  follow(true)
  progress()
  seen()
  $('.mini .play').focus({ preventScroll: true })
}

audio.addEventListener('ended', () => {
  if (current + 1 < CLIPS.length) return goTo(current + 1, true)
  state(false)
  current = -1
  mark()
  player.dataset.state = 'small'
  progress()
  seen()
})

/* The player is there while the note is, and for as long as it is reading. */
function seen() {
  player.classList.toggle('away', !inNote && !playing)
}
new IntersectionObserver(([entry]) => {
  inNote = entry.isIntersecting
  seen()
}, { rootMargin: '0px 0px -25% 0px' }).observe($('.note'))
player.hidden = false
player.classList.add('away')

for (const button of $$('.player .play')) button.addEventListener('click', toggle)
$('.title').addEventListener('click', toggle)
$('.close').addEventListener('click', stop)
$('.back').addEventListener('click', () => {
  const to = at(starts[current] + audio.currentTime - 10)
  goTo(to)
})
$('.on').addEventListener('click', () => goTo(Math.max(current + 1, at(starts[current] + audio.currentTime + 15))))
$('.speed').addEventListener('click', ({ currentTarget }) => {
  rate = (rate + 1) % RATES.length
  audio.playbackRate = RATES[rate]
  currentTarget.textContent = `${RATES[rate]}×`
  currentTarget.setAttribute('aria-label', `Reading speed, ${RATES[rate]}×`)
  progress()
})
$('.speed').setAttribute('aria-label', 'Reading speed, 1×')
$('.jump').addEventListener('click', () => {
  follow(true)
  reveal(true)
})
$('.wave').addEventListener('click', (event) => {
  const box = event.currentTarget.getBoundingClientRect()
  goTo(at(clamp((event.clientX - box.x) / box.width) * total))
})
$('.wave').addEventListener('keydown', (event) => {
  const to = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: CLIPS.length - 1 }[event.key]
  if (to === undefined) return
  event.preventDefault()
  goTo(to)
})
/* A tap on a sentence reads on from there. */
sentences.forEach((sentence, index) => sentence.addEventListener('click', () => {
  if (getSelection().toString()) return
  follow(true)
  goTo(index, true)
}))
/* The reader's own scrolling is left alone. */
for (const type of ['wheel', 'touchmove']) addEventListener(type, (event) => playing && !player.contains(event.target) && follow(false), { passive: true })
addEventListener('keydown', (event) => playing && ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(event.key) && !player.contains(event.target) && follow(false))
progress()
seen()

// Reader view comparison, and put the idle player away once the note is behind you.
{
  const range = document.querySelector('.compare input');
  range?.addEventListener('input', () => range.parentNode.style.setProperty('--x', range.value + '%'));
  const player = document.querySelector('.player'), note = document.getElementById('note');
  if (player && note) new IntersectionObserver(([e]) => player.classList.toggle('past', !e.isIntersecting && e.boundingClientRect.bottom < 0)).observe(note);
}
