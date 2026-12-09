/*!
 * צ'טבוט סינון לידים לאתר משרד קארן גולדברג, עו״ד
 * הותאם לאתר karen-goldberg-law.com: צבעי האתר, פינה ימנית, בלי דיווח לפייסבוק.
 * לכיבוי: למחוק את שורת <script src="/goldberg-chatbot.js"> מהעמודים (כפתור הוואטסאפ הישן יחזור אוטומטית).
 * שואל את הפונה כמה שאלות קצרות, ובסוף פותח וואטסאפ עם סיכום מוכן לשליחה.
 * קובץ אחד, בלי ספריות חיצוניות. עובד בכל אתר (וורדפרס, הוסטינגר, וויקס וכו').
 *
 * הטמעה: להוסיף לפני </body>:
 *   <script src="goldberg-chatbot.js" defer></script>
 * או להדביק את כל הקובץ בתוך <script>...</script>.
 */
(function () {
  "use strict";

  // ===================== הגדרות - לערוך כאן =====================
  var CONFIG = {
    // מספר הוואטסאפ של המשרד בפורמט בינלאומי, בלי + ובלי 0 בהתחלה. למשל 0501234567 -> 972501234567
    whatsappNumber: "972542626426",
    officeName: "משרד קארן גולדברג, עו״ד",
    botName: "העוזרת הדיגיטלית",
    // כמה שניות אחרי טעינת הדף לפתוח בועת "היי, אפשר לעזור?" (0 = לא לפתוח)
    teaserDelaySeconds: 8,
    privacyUrl: "/מדיניות-פרטיות/", // קישור למדיניות הפרטיות באתר, אם יש
    colors: { primary: "#202629", accent: "#D0BB91", bg: "#ffffff", soft: "#FAF8F4" }
  };

  // תחומים ושאלת המשך לכל תחום
  var AREAS = [
    {
      id: "insolvency", label: "חדלות פירעון / חובות",
      followQ: "מה גובה החובות בערך?",
      followOptions: ["עד 100 אלף ₪", "100-300 אלף ₪", "מעל 300 אלף ₪", "לא בטוח/ה"]
    },
    {
      id: "execution", label: "הוצאה לפועל",
      followQ: "מה המצב כרגע?",
      followOptions: ["יש תיקים פתוחים", "יש עיקולים / הגבלות", "קיבלתי אזהרה", "אני הזוכה ורוצה לגבות"]
    },
    {
      id: "criminal", label: "משפט פלילי",
      followQ: "באיזה שלב נמצא העניין?",
      followOptions: ["זימון לחקירה", "אחרי חקירה", "הוגש כתב אישום", "אחר"]
    },
    {
      id: "family", label: "דיני משפחה",
      followQ: "במה מדובר?",
      followOptions: ["גירושין", "משמורת / מזונות", "הסכם ממון", "אחר"]
    },
    {
      id: "poa", label: "ייפוי כוח מתמשך / ירושה",
      followQ: "במה מדובר?",
      followOptions: ["ייפוי כוח מתמשך לעצמי", "ייפוי כוח לבן משפחה", "ירושה / צוואה", "אחר"]
    },
    {
      id: "other", label: "נושא אחר",
      followQ: null, followOptions: null
    }
  ];

  var URGENCY = ["דחוף - יש מועד בימים הקרובים", "בשבועות הקרובים", "רק בודק/ת אפשרויות"];
  // ===============================================================

  if (window.__goldbergChatLoaded) return;
  window.__goldbergChatLoaded = true;

  var state = { step: 0, area: null, detail: null, urgency: null, name: "", note: "" };
  var c = CONFIG.colors;

  var css = [
    ":host{all:initial}",
    "*{box-sizing:border-box;font-family:'Assistant','Heebo','Segoe UI',Arial,sans-serif}",
    ".launcher{position:fixed;bottom:20px;right:20px;width:62px;height:62px;border-radius:50%;border:2px solid " + c.accent + ";cursor:pointer;",
    "background:" + c.primary + ";color:#fff;box-shadow:0 6px 20px rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center;z-index:2147483000;transition:transform .2s}",
    ".launcher:hover{transform:scale(1.07)}",
    ".launcher svg{width:30px;height:30px}",
    ".dot{position:absolute;top:4px;left:4px;width:14px;height:14px;border-radius:50%;background:" + c.accent + ";border:2px solid #fff}",
    ".teaser{position:fixed;bottom:92px;right:20px;max-width:240px;background:#fff;color:#222;padding:12px 14px;border-radius:14px 14px 4px 14px;",
    "box-shadow:0 6px 20px rgba(0,0,0,.18);font-size:15px;line-height:1.4;direction:rtl;z-index:2147483000;cursor:pointer;animation:pop .3s ease}",
    ".teaser .x{float:left;margin-right:8px;color:#999;cursor:pointer;border:none;background:none;font-size:16px}",
    ".panel{position:fixed;bottom:92px;right:20px;width:360px;max-width:calc(100vw - 24px);height:540px;max-height:calc(100vh - 120px);",
    "background:" + c.bg + ";border-radius:18px;box-shadow:0 12px 40px rgba(0,0,0,.25);display:flex;flex-direction:column;overflow:hidden;direction:rtl;z-index:2147483001;animation:pop .25s ease}",
    "@media (max-width:480px){.panel{left:0;right:0;bottom:0;width:100vw;max-width:100vw;height:100%;max-height:100%;border-radius:0}.launcher{bottom:16px;right:16px}}",
    "@media (max-width:767px){.launcher{bottom:var(--kg-chat-bottom,16px)}.teaser{bottom:calc(var(--kg-chat-bottom,16px) + 72px)}}",
    "@keyframes pop{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}",
    ".head{background:" + c.primary + ";color:#fff;padding:14px 16px;display:flex;align-items:center;gap:10px}",
    ".avatar{width:40px;height:40px;border-radius:50%;background:" + c.accent + ";display:flex;align-items:center;justify-content:center;font-weight:700;font-size:18px;color:" + c.primary + "}",
    ".head .t{flex:1}.head b{display:block;font-size:16px}.head small{opacity:.8;font-size:12.5px}",
    ".close{background:none;border:none;color:#fff;font-size:22px;cursor:pointer;padding:4px 8px}",
    ".body{flex:1;overflow-y:auto;padding:16px;background:" + c.soft + ";display:flex;flex-direction:column;gap:10px}",
    ".msg{max-width:85%;padding:10px 13px;border-radius:14px;font-size:15px;line-height:1.45;white-space:pre-line;animation:pop .2s ease}",
    ".bot{background:#fff;color:#222;align-self:flex-start;border-bottom-right-radius:4px;box-shadow:0 1px 2px rgba(0,0,0,.06)}",
    ".user{background:" + c.primary + ";color:#fff;align-self:flex-end;border-bottom-left-radius:4px}",
    ".opts{display:flex;flex-wrap:wrap;gap:8px;align-self:flex-start}",
    ".opt{border:1.5px solid " + c.primary + ";background:#fff;color:" + c.primary + ";padding:8px 13px;border-radius:20px;font-size:14.5px;cursor:pointer;transition:all .15s}",
    ".opt:hover{background:" + c.primary + ";color:#fff}",
    ".typing{align-self:flex-start;background:#fff;padding:12px 16px;border-radius:14px}",
    ".typing span{display:inline-block;width:7px;height:7px;margin:0 2px;border-radius:50%;background:#aaa;animation:blink 1s infinite}",
    ".typing span:nth-child(2){animation-delay:.2s}.typing span:nth-child(3){animation-delay:.4s}",
    "@keyframes blink{0%,80%,100%{opacity:.3}40%{opacity:1}}",
    ".foot{padding:10px;border-top:1px solid #eee;background:#fff;display:flex;gap:8px}",
    ".foot input,.foot textarea{flex:1;border:1px solid #ddd;border-radius:10px;padding:10px;font-size:15px;direction:rtl;resize:none;outline:none}",
    ".foot input:focus,.foot textarea:focus{border-color:" + c.accent + "}",
    ".send{background:" + c.accent + ";color:" + c.primary + ";border:none;border-radius:10px;padding:0 16px;font-weight:700;cursor:pointer;font-size:15px}",
    ".skip{background:none;border:none;color:#777;cursor:pointer;font-size:13px;text-decoration:underline}",
    ".wa{background:#25d366;color:#fff;border:none;border-radius:24px;padding:12px 18px;font-size:16px;font-weight:700;cursor:pointer;display:flex;align-items:center;gap:8px;align-self:center;box-shadow:0 4px 12px rgba(37,211,102,.35)}",
    ".wa svg{width:22px;height:22px}",
    ".note{font-size:12px;color:#666;line-height:1.4;text-align:center;padding:0 6px}",
    ".note a{color:#666}",
    ".err{color:#b42318;font-size:13px;padding:0 10px 6px}"
  ].join("");

  var ICON_CHAT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
  var ICON_CLOSE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';
  var ICON_WA = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.2-.3-.2-.6-.4zM12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2z"/></svg>';

  // כפתור הוואטסאפ הצף הישן (Click to Chat) מוסתר כשהצ'אט פעיל, כדי שלא יהיו שני כפתורים צפים
  var hideOld = document.createElement("style");
  hideOld.textContent = "#ht-ctc-chat{display:none!important}";
  document.head.appendChild(hideOld);

  var host = document.createElement("div");
  host.id = "goldberg-chatbot";
  document.body.appendChild(host);
  var root = host.attachShadow ? host.attachShadow({ mode: "open" }) : host;
  var style = document.createElement("style");
  style.textContent = css;
  root.appendChild(style);

  var launcher = el("button", "launcher");
  launcher.setAttribute("aria-label", "פתיחת צ'אט");
  launcher.innerHTML = ICON_CHAT + '<span class="dot"></span>';
  root.appendChild(launcher);

  var panel = null, bodyEl = null, footEl = null, teaser = null, opened = false;

  launcher.addEventListener("click", function () { panel && panel.style.display !== "none" ? closePanel() : openPanel(); });

  if (CONFIG.teaserDelaySeconds > 0) {
    setTimeout(function () {
      if (opened) return;
      teaser = el("div", "teaser");
      teaser.innerHTML = '<button class="x" aria-label="סגירה">✕</button>היי 👋 יש לך שאלה משפטית? אפשר לכתוב לנו כאן בדיסקרטיות.';
      teaser.addEventListener("click", function (e) {
        if (e.target.classList.contains("x")) { removeTeaser(); return; }
        openPanel();
      });
      root.appendChild(teaser);
    }, CONFIG.teaserDelaySeconds * 1000);
  }

  function removeTeaser() { if (teaser) { teaser.remove(); teaser = null; } }

  function openPanel() {
    removeTeaser();
    opened = true;
    launcher.innerHTML = ICON_CLOSE;
    if (panel) { panel.style.display = "flex"; scroll(); return; }
    panel = el("div", "panel");
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "צ'אט עם " + CONFIG.officeName);
    panel.innerHTML =
      '<div class="head"><div class="avatar">ק</div><div class="t"><b>' + esc(CONFIG.officeName) + "</b><small>" +
      esc(CONFIG.botName) + ' · עונה מיד</small></div><button class="close" aria-label="סגירה">✕</button></div>' +
      '<div class="body"></div><div class="foot" style="display:none"></div>';
    root.appendChild(panel);
    bodyEl = panel.querySelector(".body");
    footEl = panel.querySelector(".foot");
    panel.querySelector(".close").addEventListener("click", closePanel);
    track("chat_open");
    start();
  }

  function closePanel() {
    if (panel) panel.style.display = "none";
    launcher.innerHTML = ICON_CHAT;
  }

  // ---------- זרימת השיחה ----------

  function start() {
    state.step = 1;
    botSay("שלום וברוכים הבאים ל" + CONFIG.officeName + " 🙂\nאשאל כמה שאלות קצרות כדי שנבין איך לעזור, ואז נעביר אותך לשיחה בוואטסאפ עם המשרד.", function () {
      botSay("באיזה תחום מדובר?", function () {
        options(AREAS.map(function (a) { return a.label; }), function (choice, i) {
          state.area = AREAS[i];
          track("chat_area", { area: state.area.id });
          askFollow();
        });
      });
    });
  }

  function askFollow() {
    if (!state.area.followQ) return askUrgency();
    botSay(state.area.followQ, function () {
      options(state.area.followOptions, function (choice) { state.detail = choice; askUrgency(); });
    });
  }

  function askUrgency() {
    botSay("עד כמה זה דחוף?", function () {
      options(URGENCY, function (choice) { state.urgency = choice; askName(); });
    });
  }

  function askName() {
    botSay("איך קוראים לך?", function () {
      textInput("שם מלא", false, function (val) {
        if (val.trim().length < 2) return "נא לכתוב שם";
        state.name = val.trim();
        askNote();
      });
    });
  }

  function askNote() {
    botSay("נעים מאוד " + state.name.split(" ")[0] + "!\nרוצה לכתוב במשפט-שניים במה מדובר? (לא חובה)\nאין צורך לפרט כאן מספרי תעודת זהות, פרטי חשבון או מסמכים.", function () {
      textInput("כמה מילים על המקרה...", true, function (val) {
        state.note = val.trim().slice(0, 500);
        finish();
      });
    });
  }

  function finish() {
    state.step = 99;
    track("chat_completed", { area: state.area.id, urgency: state.urgency });
    botSay("תודה! הכנתי סיכום קצר.\nבלחיצה על הכפתור ייפתח וואטסאפ עם ההודעה מוכנה, ונשאר רק ללחוץ \"שליחה\". נחזור אליך בהקדם.", function () {
      var btn = el("button", "wa");
      btn.innerHTML = ICON_WA + "<span>המשך לוואטסאפ</span>";
      btn.addEventListener("click", goWhatsApp);
      bodyEl.appendChild(btn);
      var note = el("div", "note");
      note.innerHTML = "השיחה בצ'אט אינה מהווה ייעוץ משפטי ואינה יוצרת יחסי עורך דין-לקוח. הפרטים נשלחים רק דרך הוואטסאפ שלך, ורק אם תבחר/י לשלוח." +
        (CONFIG.privacyUrl ? ' <a href="' + esc(CONFIG.privacyUrl) + '" target="_blank" rel="noopener">מדיניות פרטיות</a>' : "");
      bodyEl.appendChild(note);
      scroll();
    });
  }

  function buildMessage() {
    var lines = ["שלום, הגעתי מהאתר 👋", "", "שם: " + state.name, "תחום: " + state.area.label];
    if (state.detail) lines.push("פירוט: " + state.detail);
    lines.push("דחיפות: " + state.urgency);
    if (state.note) lines.push("", "במה מדובר: " + state.note);
    lines.push("", "אשמח שתחזרו אליי.");
    return lines.join("\n");
  }

  function goWhatsApp() {
    var url = "https://wa.me/" + CONFIG.whatsappNumber + "?text=" + encodeURIComponent(buildMessage());
    track("whatsapp_redirect", { area: state.area.id, urgency: state.urgency });
    var w = window.open(url, "_blank", "noopener");
    if (!w) window.location.href = url; // אם הדפדפן חסם חלון חדש (בעיקר במובייל)
  }

  // ---------- רכיבי ממשק ----------
  function botSay(text, then) {
    var t = el("div", "typing");
    t.innerHTML = "<span></span><span></span><span></span>";
    bodyEl.appendChild(t);
    scroll();
    setTimeout(function () {
      t.remove();
      addMsg("bot", text);
      if (then) then();
    }, Math.min(400 + text.length * 12, 1300));
  }

  function addMsg(who, text) {
    var m = el("div", "msg " + who);
    m.textContent = text;
    bodyEl.appendChild(m);
    scroll();
  }

  function options(list, onPick) {
    var wrap = el("div", "opts");
    list.forEach(function (label, i) {
      var b = el("button", "opt");
      b.textContent = label;
      b.addEventListener("click", function () {
        wrap.remove();
        addMsg("user", label);
        onPick(label, i);
      });
      wrap.appendChild(b);
    });
    bodyEl.appendChild(wrap);
    scroll();
  }


  function textInput(placeholder, optional, onSubmit) {
    footEl.style.display = "flex";
    footEl.innerHTML = "";
    var multi = optional;
    var inp = document.createElement(multi ? "textarea" : "input");
    if (multi) inp.rows = 2;
    inp.placeholder = placeholder;
    inp.maxLength = 500;
    var send = el("button", "send");
    send.textContent = "שליחה";
    footEl.appendChild(inp);
    footEl.appendChild(send);
    if (optional) {
      var skip = el("button", "skip");
      skip.textContent = "דילוג";
      footEl.appendChild(skip);
      skip.addEventListener("click", function () { done(""); });
    }
    var err = null;
    function submit() {
      var v = inp.value;
      if (!optional || v.trim()) {
        var problem = onSubmitCheck(v);
        if (problem) {
          if (!err) { err = el("div", "err"); footEl.parentNode.insertBefore(err, footEl); }
          err.textContent = problem;
          return;
        }
      }
      done(v);
    }
    function onSubmitCheck(v) { return optional ? null : (v.trim().length < 2 ? "נא לכתוב שם" : null); }
    function done(v) {
      if (err) err.remove();
      footEl.style.display = "none";
      footEl.innerHTML = "";
      if (v.trim()) { addMsg("user", v.trim()); }
      onSubmit(v);
    }
    send.addEventListener("click", submit);
    inp.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); }
    });
    setTimeout(function () { inp.focus(); }, 50);
  }


  function scroll() { if (bodyEl) bodyEl.scrollTop = bodyEl.scrollHeight; }
  function el(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]; }); }

  // מדידה: שולח אירועים ל-Google Analytics / Tag Manager אם יותקנו בעתיד. לא שולח פרטים אישיים, ובכוונה לא מדווח לפיקסל של פייסבוק (מדיניות הפרטיות).
  function track(name, data) {
    data = data || {};
    try {
      if (window.dataLayer) window.dataLayer.push(Object.assign({ event: "goldberg_" + name }, data));
      if (typeof window.gtag === "function") window.gtag("event", "goldberg_" + name, data);
      window.dispatchEvent(new CustomEvent("goldberg-chat", { detail: { name: name, data: data } }));
    } catch (e) { /* לא חוסם את הצ'אט */ }
  }
})();
