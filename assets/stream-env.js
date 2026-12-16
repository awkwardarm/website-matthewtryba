/**
 * TRYBA Stream: environment detection and "what should this person do" advice.
 *
 * Shared by the listener (/listen/) and the pre-session check page (/listen/check/).
 * The two functions that decide anything, detectEnv() and diagnose(), are pure: they
 * take a user agent plus a few feature flags and return plain objects, so they can be
 * unit-tested in Node against real UA strings (tests/stream-env.test.js).
 *
 * Why the advice depends on the browser (LISTENER-UX.md §2, §6):
 *  - Every browser on iOS uses Safari's engine, so "open it in Chrome" cannot help an
 *    iPhone. Before iOS 26 no iOS browser has AudioDecoder; the only fixes are updating
 *    iOS or using a computer.
 *  - iOS 26 freezes the OS version in the UA at 18_6, so "iPhone OS 18_6" may really be
 *    iOS 26. Safari's "Version/26" is reliable; Chrome on iOS has no Version token. The
 *    feature check is the ground truth: AudioDecoder missing on iOS means iOS < 26.
 *  - In-app browsers (Instagram, Facebook, ...) are the usual reason a link fails on a
 *    phone; the fix is leaving the app, not switching brands.
 *  - Someone already in desktop Chrome must never be told to open Chrome.
 *
 * Works as a browser global (window.TrybaStreamEnv) and as a CommonJS module.
 */
(function (root) {
  "use strict";

  var CODEC = "mp4a.40.2";
  var CHROME_MIN = 94; // WebCodecs shipped in Chrome 94

  // ------------------------------------------------------------------ detection

  function num(s) { var n = parseInt(s, 10); return isNaN(n) ? null : n; }

  /**
   * @param {string} ua navigator.userAgent
   * @param {{platform?: string, maxTouchPoints?: number}} [nav]
   * @returns {{os, osVersion, device, browser, browserVersion, inApp, inAppName}}
   *   os: "ios" | "android" | "mac" | "windows" | "linux" | "chromeos" | "other"
   *   browser: "safari" | "chrome" | "edge" | "firefox" | "chromium" | "samsung" |
   *            "opera" | "webview" | "other"   (crios/edgios/fxios map to chrome/edge/firefox)
   *   inApp: an app key ("instagram", "facebook", ...) or null
   */
  function detectEnv(ua, nav) {
    ua = ua || "";
    nav = nav || {};
    var m;
    var env = { os: "other", osVersion: null, device: "computer", browser: "other",
                browserVersion: null, inApp: null };

    // ---- OS
    var iPadDesktopMode = /Macintosh/.test(ua) && (nav.maxTouchPoints || 0) > 1;
    if (/iPhone|iPod/.test(ua)) { env.os = "ios"; env.device = "iphone"; }
    else if (/iPad/.test(ua) || iPadDesktopMode) { env.os = "ios"; env.device = "ipad"; }
    else if (/Android/.test(ua)) { env.os = "android"; env.device = "phone"; }
    else if (/CrOS/.test(ua)) env.os = "chromeos";
    else if (/Windows/.test(ua)) env.os = "windows";
    else if (/Macintosh|Mac OS X/.test(ua)) env.os = "mac";
    else if (/Linux|X11/.test(ua)) env.os = "linux";

    if (env.os === "ios") {
      // Safari's Version/ token tracks the iOS release (and is not frozen on iOS 26).
      // CriOS/FxiOS/EdgiOS and in-app browsers only have the OS token.
      m = /(?:iPhone )?OS (\d+)[_.](\d+)/.exec(ua);
      var osTok = m ? num(m[1]) + num(m[2]) / 100 : null;
      m = /Version\/(\d+)/.exec(ua);
      var verTok = m ? num(m[1]) : null;
      // Some apps (Instagram, Facebook) report the real version in their own token: "iOS 26_0".
      m = /;\s*iOS (\d+)[_.]\d+/.exec(ua);
      if (!verTok && m) verTok = num(m[1]);
      env.osVersion = verTok && (!osTok || verTok >= Math.floor(osTok)) ? verTok
                    : osTok ? Math.floor(osTok) : null;
      // "18_6" with no Version token may be iOS 26 wearing the frozen UA.
      env.osVersionFrozen = !verTok && osTok !== null && Math.abs(osTok - 18.06) < 0.001;
    } else if (env.os === "android") {
      m = /Android (\d+)/.exec(ua);
      env.osVersion = m ? num(m[1]) : null;
    } else if (env.os === "mac") {
      m = /Mac OS X (\d+)[_.](\d+)/.exec(ua);
      env.osVersion = m ? m[1] + "." + m[2] : null; // frozen at 10.15.7 by most browsers
    }

    // ---- In-app browsers (checked before the browser brand: they also say "Safari").
    var apps = [
      ["instagram", /Instagram/],
      ["facebook", /FBAN|FBAV|FB_IAB|FBIOS/],
      ["messenger", /Messenger|MessengerForiOS|FBAN\/MessengerForiOS/],
      ["linkedin", /LinkedInApp/],
      ["gmail", /\bGmail\b/],
      ["google", /\bGSA\//],
      ["line", /\bLine\//],
      ["whatsapp", /WhatsApp/],
      ["tiktok", /TikTok|musical_ly|BytedanceWebview|trill_/],
      ["snapchat", /Snapchat/],
      ["twitter", /Twitter for iPhone|TwitterAndroid/],
      ["pinterest", /Pinterest/]
    ];
    for (var i = 0; i < apps.length; i++) {
      if (apps[i][1].test(ua)) {
        env.inApp = apps[i][0];
        // Messenger UAs also carry FBAN; prefer the more specific name.
        if (env.inApp === "facebook" && /Messenger/.test(ua)) env.inApp = "messenger";
        break;
      }
    }

    // ---- Browser brand
    if ((m = /CriOS\/(\d+)/.exec(ua))) { env.browser = "chrome"; env.browserVersion = num(m[1]); }
    else if ((m = /EdgiOS\/(\d+)/.exec(ua))) { env.browser = "edge"; env.browserVersion = num(m[1]); }
    else if ((m = /FxiOS\/(\d+)/.exec(ua))) { env.browser = "firefox"; env.browserVersion = num(m[1]); }
    else if ((m = /Edg(?:e|A)?\/(\d+)/.exec(ua))) { env.browser = "edge"; env.browserVersion = num(m[1]); }
    else if ((m = /(?:OPR|Opera)\/(\d+)/.exec(ua))) { env.browser = "opera"; env.browserVersion = num(m[1]); }
    else if ((m = /SamsungBrowser\/(\d+)/.exec(ua))) { env.browser = "samsung"; env.browserVersion = num(m[1]); }
    else if ((m = /Firefox\/(\d+)/.exec(ua))) { env.browser = "firefox"; env.browserVersion = num(m[1]); }
    else if ((m = /Chromium\/(\d+)/.exec(ua))) { env.browser = "chromium"; env.browserVersion = num(m[1]); }
    else if ((m = /Chrome\/(\d+)/.exec(ua))) {
      env.browser = env.os === "android" && /; wv\)/.test(ua) ? "webview" : "chrome";
      env.browserVersion = num(m[1]);
    }
    else if (/Safari\//.test(ua) && (m = /Version\/(\d+)/.exec(ua))) {
      env.browser = "safari"; env.browserVersion = num(m[1]);
    }
    else if (env.os === "ios" && /AppleWebKit/.test(ua)) env.browser = "webview";

    // A plain Android WebView inside some app we don't recognise.
    if (!env.inApp && env.browser === "webview" && env.os === "android") env.inApp = "app";
    return env;
  }

  // ------------------------------------------------------------------ checks

  /**
   * The local capability checks, in the order the player needs them. No network.
   * Resolves { secure, audioDecoder, audioContext, audioWorklet, aac, aacError }.
   */
  function runChecks(g) {
    g = g || root;
    var r = {
      // Localhost counts as secure in browsers; undefined (very old) counts as unknown, not failed.
      secure: g.isSecureContext !== false,
      audioDecoder: typeof g.AudioDecoder !== "undefined",
      audioContext: typeof (g.AudioContext || g.webkitAudioContext) !== "undefined",
      audioWorklet: typeof g.AudioWorkletNode !== "undefined",
      aac: null,
      aacError: null
    };
    if (!r.audioDecoder || typeof g.AudioDecoder.isConfigSupported !== "function") {
      return Promise.resolve(r);
    }
    return Promise.resolve()
      .then(function () {
        return g.AudioDecoder.isConfigSupported({ codec: CODEC, sampleRate: 48000, numberOfChannels: 2 });
      })
      .then(function (res) { r.aac = !!(res && res.supported); return r; },
            function (e) { r.aac = false; r.aacError = (e && e.name) || "error"; return r; });
  }

  /** The first check that failed, as a short slug, or null when all passed. */
  function failedCheck(c) {
    if (!c.secure) return "insecure";
    if (!c.audioDecoder) return "no-audiodecoder";
    if (!c.audioContext) return "no-audiocontext";
    if (!c.audioWorklet) return "no-audioworklet";
    if (c.aac === false) return c.aacError ? "aac-check-error" : "no-aac";
    if (c.aac !== true) return "no-aac";
    return null;
  }

  // ------------------------------------------------------------------ advice

  var APP_NAMES = {
    instagram: "Instagram", facebook: "Facebook", messenger: "Messenger", linkedin: "LinkedIn",
    gmail: "Gmail", google: "the Google app", line: "LINE", whatsapp: "WhatsApp",
    tiktok: "TikTok", snapchat: "Snapchat", twitter: "X", pinterest: "Pinterest", app: "this app"
  };

  function inAppRoute(app, target) {
    switch (app) {
      case "instagram": case "facebook": case "messenger":
        return "Tap the ••• in the top-right corner, then Open in " +
               (target === "Safari" ? "Safari" : "browser") + ".";
      case "gmail": case "linkedin": case "google": case "line": case "twitter": case "pinterest":
        return "Tap the ••• or share button at the top, then Open in " +
               (target === "Safari" ? "Safari" : "browser") + ".";
      case "tiktok": case "snapchat":
        return "Tap the share arrow, then Open in browser. Or copy the link and paste it into " + target + ".";
      default:
        return "Copy the link below and paste it into " + target + ".";
    }
  }

  function osTag(env) {
    switch (env.os) {
      case "ios": return env.osVersionFrozen ? "ios18.6" : "ios" + (env.osVersion || "");
      case "android": return "android" + (env.osVersion || "");
      case "windows": return "win";
      default: return env.os;
    }
  }

  function browserTag(env) {
    if (env.inApp) return env.inApp;
    if (env.os === "ios") {
      return { chrome: "crios", edge: "edgios", firefox: "fxios" }[env.browser] || env.browser;
    }
    return env.browser;
  }

  /**
   * Turn an environment plus check results into what the page shows.
   * @returns {{ok, code, failed, title, hint, action}}
   *   action: "copy-link" | "open-https" | null (the one primary button)
   */
  function diagnose(env, checks) {
    var failed = failedCheck(checks);
    var code = osTag(env) + "-" + browserTag(env) + "-" + (failed || "ok");
    var out = { ok: !failed, code: code, failed: failed, title: "", hint: "", action: null, copied: "Copied" };
    if (!failed) {
      out.title = "You're all set";
      out.hint = "When Matthew sends the stream link, open it in this browser and tap Play.";
      return out;
    }

    var phone = env.device === "iphone" ? "iPhone" : env.device === "ipad" ? "iPad" : "phone";

    // 1. Not https. Nothing else can be judged until this is fixed.
    if (failed === "insecure") {
      out.title = "This page needs a secure connection";
      out.hint = "Open the link that starts with https:// and it will work.";
      out.action = "open-https";
      return out;
    }

    // 2. iPhone / iPad. Every browser here is Safari underneath, so never suggest Chrome.
    if (env.os === "ios") {
      var knownOld = env.osVersion !== null && env.osVersion < 26 && !env.osVersionFrozen;
      var knownNew = env.osVersion !== null && env.osVersion >= 26;
      // Inside an app on what might be iOS 26: the app's browser is the likelier culprit.
      if (env.inApp && !knownOld) {
        out.title = "Open this in Safari";
        out.hint = "Sound doesn't work inside " + APP_NAMES[env.inApp] + ". " + inAppRoute(env.inApp, "Safari");
        out.action = "copy-link";
        out.copied = "Copied. Now paste it into Safari";
        return out;
      }
      if (!knownNew) {
        // AudioDecoder exists in every iOS 26 browser, so a failure here, unless the UA
        // proves iOS 26 (Safari's Version/26), means an older iOS.
        out.title = "Your " + phone + " needs iOS 26 to play this";
        out.hint = "Go to Settings > General > Software Update. Or open the link on a computer in Chrome.";
        out.action = "copy-link";
        return out;
      }
      out.title = "This " + phone + " can't play the stream right now";
      out.hint = "Close this tab and open the link again. If that doesn't work, open it on a computer in Chrome.";
      out.action = "copy-link";
      return out;
    }

    // 3. In-app browsers elsewhere (Android, mostly).
    if (env.inApp) {
      out.title = "Open this in Chrome";
      out.hint = "Sound doesn't work inside " + APP_NAMES[env.inApp] + ". " + inAppRoute(env.inApp, "Chrome");
      out.action = "copy-link";
      out.copied = "Copied. Now paste it into Chrome";
      return out;
    }

    var chromeLike = env.browser === "chrome" || env.browser === "edge";
    var name = env.browser === "edge" ? "Edge" : "Chrome";

    // 4. Already in Chrome or Edge.
    if (chromeLike) {
      if (env.browserVersion !== null && env.browserVersion < CHROME_MIN) {
        out.code = osTag(env) + "-" + env.browser + env.browserVersion + "-old";
        out.title = "Please update " + name;
        out.hint = env.os === "android"
          ? "Update " + name + " from the Play Store, then open the link again."
          : "Open " + name + "'s menu, choose Help > About " + (env.browser === "edge" ? "Microsoft Edge" : "Google Chrome") +
            ", let it update, then open the link again.";
        out.action = "copy-link";
        return out;
      }
      out.title = name + " on this " + (env.os === "android" ? "phone" : "computer") + " can't play the audio";
      if (env.os === "windows") {
        out.hint = "Update " + name + " and try again. On Windows N editions, install the Media Feature Pack from Microsoft first. Or try " +
                   (env.browser === "edge" ? "Chrome" : "Microsoft Edge") + ".";
      } else if (env.os === "mac") {
        out.hint = "Update " + name + " and try again, or open the link in Safari.";
      } else if (env.os === "linux") {
        out.hint = "Update " + name + " and try again. If this is Chromium, install Google Chrome instead.";
      } else if (env.os === "android") {
        out.hint = "Update " + name + " from the Play Store and try again, or open the link on a computer.";
      } else {
        out.hint = "Update " + name + " and try again, or open the link on another computer.";
      }
      out.action = "copy-link";
      return out;
    }

    // 5. Chromium (Linux, usually): no AAC without Google's codecs.
    if (env.browser === "chromium") {
      out.title = "Chromium can't play this audio";
      out.hint = "Install Google Chrome, then copy the link and open it there.";
      out.action = "copy-link";
      return out;
    }

    // 6. Firefox, older Safari, everything else: Chrome is the answer.
    out.title = "Open this in Chrome";
    out.hint = "This browser can't play Matthew's stream, but Chrome can. Copy the link and paste it into Chrome.";
    out.action = "copy-link";
    out.copied = "Copied. Now paste it into Chrome";
    return out;
  }

  /** The text behind "Copy details": enough for Matthew to see what happened, no room id. */
  function detailsText(diag, checks, ua, nav, href) {
    var url = "";
    try {
      var u = new URL(href);
      u.searchParams.delete("s");
      url = u.origin + u.pathname + (u.searchParams.toString() ? "?" + u.searchParams.toString() : "");
    } catch (_) { url = String(href || "").split("?")[0]; }
    nav = nav || {};
    return [
      "TRYBA Stream check: " + diag.code,
      "Failed: " + (diag.failed || "none"),
      "Checks: secure=" + checks.secure + " AudioDecoder=" + checks.audioDecoder +
        " AudioContext=" + checks.audioContext + " AudioWorklet=" + checks.audioWorklet +
        " aac=" + checks.aac + (checks.aacError ? " (" + checks.aacError + ")" : ""),
      "UA: " + ua,
      "Platform: " + (nav.platform || "-") + " touch=" + (nav.maxTouchPoints || 0),
      "Page: " + url
    ].join("\n");
  }

  // ------------------------------------------------------------------ DOM (browser only)

  /** Clipboard with a fallback for in-app browsers and http pages, where the API is missing. */
  function copyText(text) {
    if (root.navigator && navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return legacyCopy(text);
  }
  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (_) {}
      document.body.removeChild(ta);
      if (ok) resolve(); else reject(new Error("copy failed"));
    });
  }

  function button(label, doneLabel, getText, cls) {
    var b = document.createElement("button");
    b.className = cls || "stream-btn";
    b.type = "button";
    b.textContent = label;
    b.addEventListener("click", function () {
      copyText(getText()).then(function () { b.textContent = doneLabel; },
                               function () { b.textContent = "Couldn't copy. Press and hold the address bar to copy it."; });
    });
    return b;
  }

  /**
   * Fill an "unsupported" card: one sentence, one hint, one primary button, and a small
   * "Details for Matthew" line with the code and a Copy details button.
   * @param {{title: Element, hint: Element, actions: Element}} els
   * @param {object} diag  from diagnose()
   * @param {object} checks from runChecks()
   * @param {{copyUrl?: string}} [opts] the link the Copy link button copies
   */
  function render(els, diag, checks, opts) {
    opts = opts || {};
    if (els.title) els.title.textContent = diag.title;
    if (els.hint) { els.hint.textContent = diag.hint; els.hint.hidden = !diag.hint; }
    var a = els.actions;
    if (!a) return;
    a.innerHTML = "";
    var copyUrl = opts.copyUrl || location.href;
    if (diag.action === "copy-link") {
      a.appendChild(button("Copy link", diag.copied || "Copied", function () { return copyUrl; }));
    } else if (diag.action === "open-https") {
      var link = document.createElement("a");
      link.className = "stream-btn";
      link.href = "https://" + location.host + location.pathname + location.search;
      link.textContent = "Open the secure link";
      a.appendChild(link);
    }
    var nav = root.navigator || {};
    var details = detailsText(diag, checks, nav.userAgent || "", nav, location.href);
    var p = document.createElement("p");
    p.className = "stream-details";
    p.appendChild(document.createTextNode("Details for Matthew: "));
    var code = document.createElement("code");
    code.textContent = diag.code;
    p.appendChild(code);
    p.appendChild(document.createTextNode(" "));
    p.appendChild(button("Copy details", "Copied. Paste it in a text to Matthew",
                         function () { return details; }, "stream-details-btn"));
    a.appendChild(p);
  }

  /** Run the checks against this browser and return { env, checks, diag }. */
  function evaluate() {
    var nav = root.navigator || {};
    var env = detectEnv(nav.userAgent || "", { platform: nav.platform, maxTouchPoints: nav.maxTouchPoints });
    return runChecks(root).then(function (checks) {
      return { env: env, checks: checks, diag: diagnose(env, checks) };
    });
  }

  var api = { detectEnv: detectEnv, runChecks: runChecks, failedCheck: failedCheck,
              diagnose: diagnose, detailsText: detailsText, render: render,
              evaluate: evaluate, copyText: copyText, CODEC: CODEC };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.TrybaStreamEnv = api;
})(typeof window !== "undefined" ? window : globalThis);
