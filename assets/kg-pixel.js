/* Meta Pixel – נטען רק אחרי שהמבקר לוחץ "אישור" בבאנר העוגיות (cookie-consent.js).
   מחליף את התוסף PixelYourSite של וורדפרס, שדרש jQuery. אותו מזהה פיקסל ואותו אירוע PageView.
   לא נשלחים לפייסבוק פרטי טופס, תוכן פנייה או מידע רגיש. */
(function (f, b, e, v, n, t, s) {
  if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
  if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
  t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
})(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '1795351224390131');
fbq('track', 'PageView');
