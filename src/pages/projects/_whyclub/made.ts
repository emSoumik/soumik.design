// april to november 2026, shared by the laptop's timeline (Made) and the phone's (phone/Year). r is the row on the laptop, out the side a short bar's name stands on. every date is the first or
// last commit on that piece in why-club's git log
export type Item = { n: string; a: string; b?: string; r: number; t: string; m?: string; out?: 'r' | 'l' };
// where each month starts across the picture: five equal months, may to november, each as wide as the phone standing over
// it. april's one piece starts at the left edge; june is the end of may and august the end of july
export const M = [['Apr', 3, 0], ['May', 4, 0], ['Jun', 5, .14], ['Jul', 6, .2], ['Aug', 7, .33], ['Sep', 8, .4], ['Oct', 9, .6], ['Nov', 10, .8]] as [string, number, number][];
const DAYS = [30, 31, 30, 31, 31, 30, 31, 25];
export const at = (s: string, end = 0) => { const [d, m] = s.split(' '), i = M.findIndex((x) => x[0] === m), from = M[i][2], to = M[i + 1]?.[2] ?? 1; return from + ((+d - 1 + end) / DAYS[i]) * (to - from); };
export const seen: Item[] = [
  { n: 'First pages', a: '9 Apr', b: '9 May', r: 0, out: 'r', t: 'Home, shop, bag, checkout and account.' },
  { n: 'Phone version', a: '7 May', b: '6 Jun', r: 1, out: 'r', t: 'A menu by your thumb, and scrolling that keeps up.' },
  { n: 'Sound and touch', a: '29 Jul', r: 0, out: 'r', t: 'Taps make a soft sound, and you feel a small buzz.' },
  { n: 'Version 2', a: '14 Sep', b: '18 Sep', r: 1, out: 'r', t: 'A full check of the old store, then new pages, type and colour.' },
  { n: 'The menu', a: '25 Sep', b: '14 Oct', r: 2, t: 'The bar by your thumb that grows into the menu.' },
  { n: 'Quick add', a: '10 Oct', b: '20 Oct', r: 0, out: 'r', t: 'Press + and pick a size without leaving the shop.' },
  { n: 'Loading screens', a: '10 Oct', b: '4 Nov', r: 3, t: 'From a pale outline to shapes that match the page.' },
  { n: 'Order ticket', a: '14 Oct', b: '29 Oct', r: 1, out: 'r', t: 'The ticket that changes as your parcel moves.' },
  { n: 'Buy bar', a: '29 Oct', b: '8 Nov', r: 2, out: 'r', t: 'The menu left the product page. Back, bag and Buy share one bar.' },
  { n: 'Faster taps', a: '20 Nov', b: '23 Nov', r: 3, out: 'l', t: 'Pages get ready before you press, and photos load only when they’re needed.' },
];
export const behind: Item[] = [
  { n: 'Orders and accounts', a: '9 Apr', b: '7 May', r: 0, m: 'convex', out: 'r', t: 'The database, and everything it has to remember about an order.' },
  { n: 'Payments', a: '6 May', b: '9 May', r: 1, m: 'razorpay', out: 'r', t: 'Razorpay and coupons, with every price checked on the server.' },
  { n: 'Sign in', a: '6 May', b: '22 May', r: 2, m: 'convex', out: 'r', t: 'With Google or a code by email, and a check that keeps bots out.' },
  { n: 'Guest orders', a: '22 Sep', b: '25 Sep', r: 0, m: 'convex', out: 'l', t: 'Buy without an account. Sign in later with a code by email and your orders are there.' },
  { n: 'Courier tracking', a: '14 Oct', b: '20 Oct', r: 1, m: 'shiprocket', out: 'r', t: 'Shiprocket’s scans move the ticket along.' },
  { n: 'Order emails', a: '15 Oct', b: '26 Oct', r: 2, m: 'convex', out: 'r', t: 'One at every stop, matching the ticket.' },
  { n: 'Checkout', a: '16 Oct', b: '7 Nov', r: 3, m: 'razorpay', t: 'Razorpay’s quick checkout, with cash on delivery. If a payment fails, you can try again.' },
  { n: 'Stock for each size', a: '20 Oct', r: 0, m: 'convex', out: 'r', t: 'The store knows how many of each size are left, so it can’t sell the last M twice.' },
];
// the story, a month at a time, from the first month with a store worth showing. bg: the page's own top colour, which safari
// gives the status bar; dark: white icons on it. the pictures are the store's real pages in that month, run from its git
// history at the size of an iphone's page (393 by 798, under the status bar)
export const months: { m: string; k: string; t: string; bg: string; dark?: boolean; alt: string }[] = [
  { m: 'May', k: 'May', t: 'It went from pretend screens to a store that could take a payment.', bg: '#e0ff3e', alt: 'A lime strip on top, a tall condensed headline beside the model, and a menu bar along the bottom.' },
  { m: 'July', k: 'Jul', t: 'A quieter month, spent on how a tap feels.', bg: '#010101', dark: true, alt: 'One model on a pale ground, with a quiet headline under her.' },
  { m: 'September', k: 'Sep', t: 'I checked the whole store, then designed it again.', bg: '#000', dark: true, alt: 'Version 2: a new typeface, the shirt’s name in large letters and a rounder menu bar.' },
  { m: 'October', k: 'Oct', t: 'The busiest month: finding a shirt, paying for it and waiting for it.', bg: '#9e9e9e', alt: 'Quick add open over the shop: photo, price and sizes.' },
  { m: 'November', k: 'Nov', t: 'One Buy bar, and pages that open faster.', bg: '#fff', alt: 'The product page with one bar at the foot: back, bag and Buy.' },
];
// what was new to see in a month (april's counts for may), as one line
export const fresh = (k: string) => { const n = seen.filter((i) => i.a.endsWith(k) || (k === 'May' && i.a.endsWith('Apr'))).map((i) => i.n); return `New: ${n.map((x, i) => (i ? x[0].toLowerCase() + x.slice(1) : x)).join(', ')}.`; };
