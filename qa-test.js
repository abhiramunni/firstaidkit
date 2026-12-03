/* FirstAidKit QA — headless jsdom, no external resources.
   Ground truth (hand-verified 3 Dec 2026):
   - Conditions: 8 cards (bleeding, burns, choking, fracture, fainting, bite, nosebleed, cpr).
   - Burns wizard: 5 steps; timer starts at 10:00; after ~2.2s shows 9:58 or 9:57.
   - CPR wizard: 4 steps; beat trainer toggles .on within ~1.2s at 545ms/beat (110/min).
   - Kit: 14 items; seeded 9 checked -> 64%; unchecking plasters -> 8/14 = 57%.
   - Gloves expiry 2026-12-31 is 28 days from 3 Dec 2026 -> "expires soon" flag.
   - Log: seeded 1 entry ("Small cut while chopping onions"); adding one -> 2.
   - Quiz answers: F, F, T, F, T, F; all six right -> 6/6, best saved 6.
   - Guides: 6. Helplines: tel:112 and tel:108 present.
   - Intro: present at boot; Skip hides it.
*/
const fs = require('fs');
const { JSDOM, VirtualConsole } = require('/home/hatch/workspace/publish/washkit/node_modules/jsdom');

const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', e => {
  const msg = e.detail && e.detail.stack ? e.detail.stack.split('\n')[0] : e.message;
  if (/getContext|canvas/i.test(msg)) return; // jsdom canvas limitation, app guards ctx===null
  errors.push('jsdomError: ' + msg);
});
vc.on('error', e => errors.push('console.error: ' + e));

const dom = new JSDOM(html, {
  url: 'https://example.com/',
  runScripts: 'dangerously',
  virtualConsole: vc,
  beforeParse(window) {
    window.confirm = () => true;
    window.prompt = () => null;
    if (window.Element && window.Element.prototype) {
      window.Element.prototype.scrollIntoView = function () {};
    }
  }
});
const { window } = dom;
const { document } = window;
const sleep = ms => new Promise(r => setTimeout(r, ms));

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; }
  else { fail++; console.log('FAIL: ' + name + (extra !== undefined ? ' :: ' + extra : '')); }
}
function text(id) { const el = document.getElementById(id); return el ? el.textContent.trim() : null; }
function click(el) { el.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true })); }
function input(el, val) {
  el.value = val;
  el.dispatchEvent(new window.Event('input', { bubbles: true }));
}
function change(el, val) {
  el.value = val;
  el.dispatchEvent(new window.Event('change', { bubbles: true }));
}

(async () => {
  await sleep(150);

  // --- intro ---
  check('intro present at boot', !!document.getElementById('intro'));
  check('intro title FirstAidKit', document.querySelector('#intro h1').textContent.replace(/\s+/g,'') === 'FirstAidKit');
  click(document.getElementById('introSkip'));
  await sleep(50);
  check('intro hides on skip', document.getElementById('intro').classList.contains('hide'));

  // --- emergency strip ---
  check('emergency strip has tel:112', !!document.querySelector('#emerg a[href="tel:112"]'));
  check('emergency strip has tel:108', !!document.querySelector('#emerg a[href="tel:108"]'));

  // --- triage board ---
  var cards = document.querySelectorAll('#board .cond');
  check('board has 8 condition cards', cards.length === 8, 'got ' + cards.length);
  var names = Array.from(cards).map(c => c.querySelector('h3').textContent);
  check('board has CPR card', names.includes('Not breathing — CPR'));
  check('board has burns card', names.includes('Burns & scalds'));
  check('board has choking card', names.includes('Choking'));

  // --- burns wizard + timer ---
  click(Array.from(cards).find(c => c.querySelector('h3').textContent === 'Burns & scalds'));
  await sleep(50);
  check('wizard opens', document.getElementById('wizard').classList.contains('open'));
  check('wizard title Burns & scalds', text('wzTitle') === 'Burns & scalds');
  check('burns wizard has 5 steps', document.querySelectorAll('#wzSteps li').length === 5);
  check('burn timer starts 10:00', text('burnTime') === '10:00');
  check('burn warn mentions butter', text('wzWarn').includes('butter') || text('wzWarn').includes('Do NOT'));
  click(document.getElementById('burnStart'));
  await sleep(2200);
  var t = text('burnTime');
  check('burn timer counts down', t === '9:58' || t === '9:57', 'got ' + t);
  click(document.getElementById('burnStart')); // pause
  click(document.getElementById('wzNext'));
  await sleep(30);
  check('wizard advances to step 2', document.querySelectorAll('#wzSteps li.done').length === 1);
  // finish all steps
  click(document.getElementById('wzNext'));
  click(document.getElementById('wzNext'));
  click(document.getElementById('wzNext'));
  click(document.getElementById('wzNext'));
  await sleep(30);
  check('wizard finishes all 5 steps', document.querySelectorAll('#wzSteps li.done').length === 5);
  check('next button shows done state', text('wzNext').includes('All steps done'));
  click(document.getElementById('wzRestart'));
  await sleep(30);
  check('wizard restart resets steps', document.querySelectorAll('#wzSteps li.done').length === 0);

  // --- CPR beat trainer ---
  click(Array.from(cards).find(c => c.querySelector('h3').textContent === 'Not breathing — CPR'));
  await sleep(50);
  check('CPR wizard has 4 steps', document.querySelectorAll('#wzSteps li').length === 4);
  check('beat trainer present', !!document.getElementById('beatDot'));
  click(document.getElementById('beatStart'));
  await sleep(1200);
  var beatStates = [];
  for (let i = 0; i < 4; i++) { beatStates.push(document.getElementById('beatDot').classList.contains('on')); await sleep(300); }
  check('beat dot toggles', beatStates.includes(true) && beatStates.includes(false), JSON.stringify(beatStates));
  click(document.getElementById('beatStart')); // stop
  click(document.getElementById('wzClose'));
  await sleep(30);
  check('wizard closes', !document.getElementById('wizard').classList.contains('open'));

  // --- kit shelf ---
  var rows = document.querySelectorAll('#kitList .kitRow');
  check('kit has 14 rows', rows.length === 14, 'got ' + rows.length);
  check('kit seeded 64%', text('kitPct') === '64%', 'got ' + text('kitPct'));
  check('kit verdict Nearly ready', text('kitVerdict') === 'Nearly ready', 'got ' + text('kitVerdict'));
  var expRows = document.querySelectorAll('#kitList .kitRow.exp');
  check('gloves flagged expires soon', expRows.length === 1, 'got ' + expRows.length);
  // uncheck plasters
  var plasters = Array.from(rows).find(r => r.textContent.includes('Adhesive plasters'));
  var cb = plasters.querySelector('input[type=checkbox]');
  cb.checked = false;
  cb.dispatchEvent(new window.Event('change', { bubbles: true }));
  await sleep(30);
  check('unchecking plasters -> 57%', text('kitPct') === '57%', 'got ' + text('kitPct'));
  // re-check to restore seed
  cb.checked = true;
  cb.dispatchEvent(new window.Event('change', { bubbles: true }));
  await sleep(30);
  check('re-checking restores 64%', text('kitPct') === '64%');
  // expiry date persists
  var stored = JSON.parse(window.localStorage.getItem('firstaidkit-v1'));
  check('kit state persists in localStorage', stored && stored.kit && stored.kit.plasters === true);

  // --- incident log ---
  var logItems = document.querySelectorAll('#logList li');
  check('log seeded with 1 entry', logItems.length === 1, 'got ' + logItems.length);
  check('seed entry is onion cut', logItems[0].textContent.includes('Small cut while chopping onions'));
  input(document.getElementById('logWhat'), 'Burned finger on kettle');
  input(document.getElementById('logNote'), 'Cooled 10 min, no blister.');
  click(document.getElementById('logAdd'));
  await sleep(30);
  check('adding log entry -> 2', document.querySelectorAll('#logList li').length === 2);
  var delBtns = document.querySelectorAll('#logList .del');
  click(delBtns[0]); // remove the new one (first in list)
  await sleep(30);
  check('removing log entry -> 1', document.querySelectorAll('#logList li').length === 1);

  // --- myth quiz ---
  check('quiz Q1 is butter myth', text('quizQ').includes('butter'));
  var answers = [false, false, true, false, true, false];
  for (let i = 0; i < 6; i++) {
    click(answers[i] ? document.getElementById('quizTrue') : document.getElementById('quizFalse'));
    await sleep(20);
    check('quiz Q' + (i+1) + ' feedback shown', text('quizFeed').length > 10);
    if (i < 5) click(document.getElementById('quizNext'));
    await sleep(20);
  }
  check('quiz all 6 correct', text('quizScore').includes('6 correct'), 'got ' + text('quizScore'));
  check('quiz best saved 6', text('quizBest').includes('6 / 6'), 'got ' + text('quizBest'));
  click(document.getElementById('quizNext')); // play again
  await sleep(20);
  check('quiz restarts at Q1', text('quizQ').startsWith('Q1.'));

  // --- guides + helplines ---
  check('6 guides rendered', document.querySelectorAll('#guideGrid .guide').length === 6);
  check('helpline table has 112', !!document.querySelector('.helpTable a[href="tel:112"]'));
  check('helpline table has poison centre', !!document.querySelector('.helpTable a[href="tel:01126593677"]'));

  // --- images embedded ---
  check('hero image embedded as base64', document.querySelector('.hero img').getAttribute('src').startsWith('data:image/webp;base64,'));
  check('flatlay image embedded as base64', document.querySelector('.band img').getAttribute('src').startsWith('data:image/webp;base64,'));

  // --- no uncaught errors ---
  check('zero uncaught JS errors', errors.length === 0, errors.join(' | '));

  console.log('\nQA: ' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('HARNESS ERROR: ' + (e && e.stack || e)); process.exit(1); });
