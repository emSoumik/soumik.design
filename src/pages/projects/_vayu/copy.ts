// every word on the page, both layouts. the brief and the sources: _drafts/vayu-case/brief.md, facts.md
export const LINKS = { app: 'https://vayu.soumik.design', devpost: 'https://devpost.com/software/vayu-ro0jfd', github: 'https://github.com/emSoumik/vayu', brief: 'https://figbuild2026.devpost.com/', soumik: 'https://x.com/soumikkhalder', shardul: 'https://x.com/pracosm' };
export const hero = {
  text: 'A phone app I designed and built. It shows the air right now, how it changes through tomorrow night, and which way to walk or cycle.',
  short: 'The air right now, and a cleaner way to walk or cycle.', mine: 'I designed and built it.', began: 'It began as a watch idea for ',
};
export const facts = {
  role: 'Product design and build', when: 'March to December 2026', data: 'India’s official stations and Open-Meteo’s model',
  // the one place the teammate is named, by soumik's call
  who: 'Who did what',
  team: [
    { name: 'Soumik Halder', face: 'soumik', href: LINKS.soumik, did: 'I came up with the idea and built the routes. Later I designed and built a separate app for live air quality, on my own.' },
    { name: 'Shardul N', face: 'shardul', href: LINKS.shardul, did: 'My teammate for FigBuild 2026. Built the initial design language and produced the film.' },
  ],
};
export const cover = 'The app itself, in three cities. Press a phone to bring it forward, then turn the hours.';
export const film = { cap: 'Our FigBuild film, March 2026. Turn the sound on.', chapters: [[0, 'The street'], [27, 'Your body knows'], [41, 'Designing for India'], [82, 'Vayu'], [92, 'The app and the watch']] as [number, string][] };
export const problem = {
  // figbuild's own words, exact. the claim that bad air makes chemoreception stronger has no source, so it stays out
  title: 'The problem statement',
  brief: ['“Design a tool that tracks, measures, visualizes or quantifies ', 'an aspect of human sensory experience', '. Within the tool, provide the ability to detect, enhance, or manipulate those same sensory inputs.”'],
  from: 'FigBuild 2026', by: ', Figma’s student', what: 'design-a-thon',
  word: 'We picked chemoreception',
  sense: 'Your body senses carbon dioxide building up in your blood and makes you breathe harder. A smartwatch can already read some of the signs, like your heart rate.',
  say: ['Going from point A to point B, we have ', 'no clue which route is the healthiest', ' for us.'],
  text: 'I walk and take public transport across the city every day, and I never knew what the air on the way was like. Maps mostly compare roads by time, so a road full of traffic and a road past a park look the same.',
  who: 'We designed it for daily commuters, people who exercise outside, and people with asthma.',
  // each checked at its source on 30 dec 2026. the figures are the papers' own averages
  found: 'What the research says',
  facts: [
    ['On busier routes, walkers and cyclists met ', '55% more ultrafine particles', ' on\u00a0average.', 'Route review, 2021', 'https://www.frontiersin.org/journals/sustainable-cities/articles/10.3389/frsc.2020.565733/full'],
    ['Along a main road in Delhi, walkers were in ', '40% more fine dust', ' on average than people away from it.', 'Delhi road study, 2015', 'https://www.sciencedirect.com/science/article/pii/S1352231015304556'],
    ['Even when there’s a lot of fine dust in the air, ', 'you may not notice anything', ' right away.', 'US EPA', 'https://www.epa.gov/particle-pollution-and-your-patients-health/particle-pollution-exposure'],
  ],
};
export const start = {
  title: 'It started with a tap on the wrist',
  text: ['Apple Watch warns you when a place gets too loud. You don’t open anything. It finds the problem and tells you.', 'We wanted that for the air, with a cleaner way one press later. So the first idea was a watch, and a health monitor on the phone next to it.'],
  left: 'Apple Watch’s Noise app. Picture: Apple', right: 'Our idea for the air, redrawn',
};
export const three = {
  title: 'Three versions',
  of: [
    { when: 'March, the concept', short: 'March', home: ['Every card shouts.', 'Each one has its own colour, so nothing comes first. You have to hunt for what matters.'], routes: ['Three loud answers.', 'The colours don’t say which way is better, and the map is busy before you’ve picked one.'] },
    { when: 'November, the first build', short: 'November', home: ['Calmer, but still a dashboard.', 'It ran on real air data. You still had to read six numbers to know if you could go out.'], routes: ['The colours mean something now.', 'Green is clean and red is bad. But the map is a small window, and the answer is a list under it.'] },
    { when: 'December, the app today', short: 'Now', home: ['One number, one sentence.', 'The sky takes the colour of the air. Turn the hours to look ahead.'], routes: ['The map gets the screen.', 'Minutes come first, because that’s what you give up for cleaner air.'] },
  ],
  cap: 'All three are redrawn, March and November in English only. Their numbers are from different days.',
};
export const learned = {
  title: 'What I changed, and why',
  // at is how far down the 852 screen it points, to how far in from the phone's side
  notes: [
    { side: 'l', at: 292, to: 104, say: 'One number comes first.', why: 'In March every card was loud, so the answer was hard to find.' },
    { side: 'l', at: 492, to: 34, say: 'One sentence says what it means.', why: 'In November you read six numbers and worked it out yourself.' },
    { side: 'r', at: 84, to: 60, say: 'The sky shows how the air is.', why: 'Icons, gauges and masks repeated the words, and made it look like any weather app.' },
    { side: 'r', at: 624, to: 26, say: 'Advice comes with a time.', why: '“Stay in” doesn’t help you plan a day. The cleanest two hours do.' },
  ],
  out: [
    ['Breathing rate and lung load are gone.', 'No sensor was behind them, only sample numbers. The watch stayed a concept.'],
    ['The five-step welcome is gone.', 'It kept you from the answer. Now it’s one screen: share a rough location or pick a place.'],
  ],
};
export const when = {
  title: 'When should I go out?', text: 'Vayu looks through tomorrow night and marks the cleanest hours, so you can plan around them.',
  cap: 'Drag along the line. Dots are the forecast.',
};
export const way = {
  title: 'Which way should I go?',
  text: 'The air data gave both of these ways the same 5.5. So Vayu also looks at the road itself. Trees and quiet paths bring the number down, traffic brings it up.',
  ask: 'Richmond Town to Vidhana Soudha, on foot.',
  names: { quick: 'Quickest', clean: 'Cleanest' },
  cap: 'What the app answered on 30 December 2026. PM2.5 is fine dust, in µg/m³. Both are estimates.', map: 'Map © OpenStreetMap contributors. Routes by openrouteservice and Valhalla.',
};
export const cut = {
  title: 'What I took out',
  quote: ['I dropped ', ['a five-step welcome', 0], ', ', ['rows of icons', 1], ' and ', ['gauges and masks', 2], '.'] as (string | [string, number])[],
  answers: [
    ['One screen is enough.', 'Share a rough location or pick a place, and you have your answer.'],
    ['The words already said it.', 'Rows of icons only repeated them.'],
    ['They could be any weather app.', 'The sky already shows you how the air is.'],
  ],
  hint: 'Press one to see why.',
};
export const end = {
  title: 'What I haven’t solved', ask: 'When is cleaner air worth a longer way?',
  text: 'On that walk, the cleaner way takes 15 minutes more. The air on it is a little better, but you also breathe it for longer. For now Vayu shows both and lets you choose.',
};
