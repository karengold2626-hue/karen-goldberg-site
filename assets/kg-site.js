/* אתר משרד עו״ד קארן גולדברג – תפריט, תפריט נגישות וטעינת סרטונים בלחיצה בלבד.
   בלי ספריות חיצוניות. שום פנייה ל-YouTube לפני שהמבקר לוחץ על סרטון. */
(function () {
  'use strict';
  var d = document, root = d.documentElement;

  /* תפריט ראשי בנייד */
  var btn = d.querySelector('.menu-btn'), nav = d.getElementById('site-nav');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? 'סגירת התפריט' : 'פתיחת התפריט');
    });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); btn.focus(); }
    });
  }
  /* תת-תפריט תחומי עיסוק */
  d.querySelectorAll('.sub-toggle').forEach(function (t) {
    t.addEventListener('click', function () {
      var li = t.closest('.has-sub'), open = li.classList.toggle('open');
      t.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });
  d.addEventListener('click', function (e) {
    d.querySelectorAll('.has-sub.open').forEach(function (li) {
      if (!li.contains(e.target)) { li.classList.remove('open'); var t = li.querySelector('.sub-toggle'); if (t) t.setAttribute('aria-expanded', 'false'); }
    });
  });

  /* תפריט נגישות – ההגדרות נשמרות בדפדפן של המבקר בלבד */
  var KEY = 'kg-a11y', opts = { big: 'הגדלת טקסט', contrast: 'ניגודיות גבוהה', links: 'הדגשת קישורים', readable: 'גופן קריא' };
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
  Object.keys(opts).forEach(function (k) { if (saved[k]) root.classList.add('a11y-' + k); });
  var aBtn = d.createElement('button');
  aBtn.type = 'button'; aBtn.className = 'a11y-btn'; aBtn.setAttribute('aria-label', 'תפריט נגישות');
  aBtn.setAttribute('aria-expanded', 'false'); aBtn.setAttribute('aria-controls', 'a11y-panel');
  aBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm9 6.5-6 1.2V22h-2v-6h-2v6H9V9.7L3 8.5l.4-2L12 8l8.6-1.5z"/></svg>';
  var panel = d.createElement('div');
  panel.id = 'a11y-panel'; panel.className = 'a11y-panel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'תפריט נגישות');
  var html = '<h2>התאמות נגישות</h2>';
  Object.keys(opts).forEach(function (k) { html += '<button type="button" data-a11y="' + k + '" aria-pressed="' + (saved[k] ? 'true' : 'false') + '">' + opts[k] + '</button>'; });
  html += '<button type="button" data-a11y="reset">איפוס ההתאמות</button><a href="/הצהרת-נגישות-5/">הצהרת הנגישות של האתר</a>';
  panel.innerHTML = html;
  d.body.appendChild(aBtn); d.body.appendChild(panel);
  aBtn.addEventListener('click', function () {
    var open = panel.classList.toggle('open'); aBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) panel.querySelector('button').focus();
  });
  panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') { panel.classList.remove('open'); aBtn.setAttribute('aria-expanded', 'false'); aBtn.focus(); } });
  panel.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-a11y]'); if (!b) return;
    var k = b.getAttribute('data-a11y');
    if (k === 'reset') { saved = {}; Object.keys(opts).forEach(function (o) { root.classList.remove('a11y-' + o); }); panel.querySelectorAll('[aria-pressed]').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); }); }
    else { saved[k] = !saved[k]; root.classList.toggle('a11y-' + k, saved[k]); b.setAttribute('aria-pressed', saved[k] ? 'true' : 'false'); }
    try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (err) {}
  });

  /* סרטונים: תמונה מקומית עד לחיצה, ואז נגן במצב הפרטיות המוגבר של YouTube */
  d.querySelectorAll('button.thumb[data-yt]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.getAttribute('data-yt'); if (!/^[\w-]{11}$/.test(id)) return;
      var f = d.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&playsinline=1';
      f.title = b.getAttribute('data-title') || 'סרטון';
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.setAttribute('allowfullscreen', '');
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      b.replaceWith(f); f.focus();
    });
  });

  /* מפה: נטענת רק בלחיצה */
  d.querySelectorAll('button[data-map]').forEach(function (b) {
    b.addEventListener('click', function () {
      var f = d.createElement('iframe');
      f.src = b.getAttribute('data-map'); f.title = 'מפת הגעה למשרד'; f.loading = 'lazy';
      f.referrerPolicy = 'no-referrer-when-downgrade';
      b.parentNode.replaceChild(f, b);
    });
  });
})();
