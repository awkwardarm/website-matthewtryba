// Unit tests for assets/stream-env.js. Run: node tests/stream-env.test.js
"use strict";
const assert = require("node:assert/strict");
const { detectEnv, diagnose, detailsText } = require("../assets/stream-env.js");

const UA = {
  iosChrome18: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.103 Mobile/15E148 Safari/604.1",
  iosSafari18: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_3_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.3 Mobile/15E148 Safari/604.1",
  // iOS 26 freezes the OS token at 18_6.
  iosChrome26: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/141.0.7390.41 Mobile/15E148 Safari/604.1",
  iosSafari26: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1",
  iosInstagram: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 337.0.3.23.54 (iPhone14,5; iOS 17_5; en_US; en; scale=3.00; 1170x2532; 618254044)",
  iosInstagram26: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 400.0.0.0.0 (iPhone16,2; iOS 26_0; en_US; en; scale=3.00; 1290x2796; 0)",
  fbAndroid: "Mozilla/5.0 (Linux; Android 14; SM-S918U Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/125.0.6422.165 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/468.1.0.56.78;]",
  androidChrome: "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  androidWebView: "Mozilla/5.0 (Linux; Android 13; Pixel 7 Build/TQ3A.230805.001; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.6099.230 Mobile Safari/537.36",
  winChrome: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  winChromeOld: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/90.0.4430.212 Safari/537.36",
  winEdge: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
  macChrome: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  macSafari26: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15",
  macSafari17: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Safari/605.1.15",
  firefoxMac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:133.0) Gecko/20100101 Firefox/133.0",
  firefoxWin: "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0",
  linuxChromium: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chromium/131.0.6778.85 Chrome/131.0.6778.85 Safari/537.36",
  linuxChromiumPlain: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  ipadSafariDesktop: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15",
};

const ALL_OK = { secure: true, audioDecoder: true, audioContext: true, audioWorklet: true, aac: true, aacError: null };
const NO_DECODER = { ...ALL_OK, audioDecoder: false, aac: null };
const NO_AAC = { ...ALL_OK, aac: false };
const INSECURE = { ...ALL_OK, secure: false };

let n = 0, failed = 0;
function t(name, fn) {
  n++;
  try { fn(); console.log("ok   " + name); }
  catch (e) { failed++; console.log("FAIL " + name + "\n     " + e.message); }
}
const d = (ua, checks, nav) => diagnose(detectEnv(ua, nav), checks);
const noEmDash = (r) => { for (const s of [r.title, r.hint]) assert.ok(!/—|–/.test(s), "dash in: " + s); };
const notToChrome = (r) => assert.ok(!/open (this|it|the link) in chrome/i.test(r.title + " " + r.hint) && !/Open in Chrome/.test(r.title + r.hint),
  "told to open Chrome: " + r.title + " / " + r.hint);

// ---------------------------------------------------------------- detection
t("iOS 18 Chrome detected", () => {
  const e = detectEnv(UA.iosChrome18);
  assert.equal(e.os, "ios"); assert.equal(e.osVersion, 18); assert.equal(e.browser, "chrome"); assert.equal(e.inApp, null);
});
t("iOS 18 Safari detected", () => {
  const e = detectEnv(UA.iosSafari18);
  assert.equal(e.os, "ios"); assert.equal(e.osVersion, 18); assert.equal(e.browser, "safari");
});
t("iOS 26 Safari uses Version/26 over frozen 18_6", () => {
  const e = detectEnv(UA.iosSafari26);
  assert.equal(e.osVersion, 26); assert.equal(e.osVersionFrozen, false);
});
t("iOS 26 Chrome flagged as possibly frozen", () => {
  const e = detectEnv(UA.iosChrome26);
  assert.equal(e.osVersion, 18); assert.equal(e.osVersionFrozen, true); assert.equal(e.browser, "chrome");
});
t("Instagram iOS is in-app", () => {
  const e = detectEnv(UA.iosInstagram);
  assert.equal(e.inApp, "instagram"); assert.equal(e.osVersion, 17);
});
t("Facebook Android is in-app webview", () => {
  const e = detectEnv(UA.fbAndroid);
  assert.equal(e.os, "android"); assert.equal(e.inApp, "facebook"); assert.equal(e.browser, "webview");
});
t("Android Chrome", () => {
  const e = detectEnv(UA.androidChrome);
  assert.equal(e.os, "android"); assert.equal(e.browser, "chrome"); assert.equal(e.inApp, null);
});
t("Android WebView is an unknown app", () => {
  const e = detectEnv(UA.androidWebView);
  assert.equal(e.browser, "webview"); assert.equal(e.inApp, "app");
});
t("Windows Chrome / Edge", () => {
  assert.deepEqual([detectEnv(UA.winChrome).os, detectEnv(UA.winChrome).browser, detectEnv(UA.winChrome).browserVersion], ["windows", "chrome", 131]);
  assert.equal(detectEnv(UA.winEdge).browser, "edge");
});
t("Mac Chrome / Safari 26 / Firefox", () => {
  assert.equal(detectEnv(UA.macChrome).browser, "chrome");
  const s = detectEnv(UA.macSafari26); assert.equal(s.os, "mac"); assert.equal(s.browser, "safari"); assert.equal(s.browserVersion, 26);
  assert.equal(detectEnv(UA.firefoxMac).browser, "firefox");
});
t("Linux Chromium", () => {
  const e = detectEnv(UA.linuxChromium);
  assert.equal(e.os, "linux"); assert.equal(e.browser, "chromium");
});
t("iPad in desktop mode is iOS via touch points", () => {
  const e = detectEnv(UA.ipadSafariDesktop, { platform: "MacIntel", maxTouchPoints: 5 });
  assert.equal(e.os, "ios"); assert.equal(e.device, "ipad"); assert.equal(e.osVersion, 18);
  assert.equal(detectEnv(UA.ipadSafariDesktop, { platform: "MacIntel", maxTouchPoints: 0 }).os, "mac");
});

// ---------------------------------------------------------------- advice
t("iOS 18 Chrome: update iOS, never Chrome", () => {
  const r = d(UA.iosChrome18, NO_DECODER);
  assert.equal(r.code, "ios18-crios-no-audiodecoder");
  assert.match(r.title, /needs iOS 26/); assert.match(r.hint, /Settings > General > Software Update/);
  assert.equal(r.action, "copy-link"); notToChrome(r); noEmDash(r);
});
t("iOS 18 Safari: update iOS", () => {
  const r = d(UA.iosSafari18, NO_DECODER);
  assert.equal(r.code, "ios18-safari-no-audiodecoder"); assert.match(r.title, /needs iOS 26/); notToChrome(r);
});
t("Frozen 18_6 UA shows as ios18.6 in the code", () => {
  assert.equal(d(UA.iosChrome26, NO_DECODER).code, "ios18.6-crios-no-audiodecoder");
});
t("iOS 26 Chrome / Safari: all set", () => {
  assert.equal(d(UA.iosChrome26, ALL_OK).ok, true);
  assert.equal(d(UA.iosSafari26, ALL_OK).code, "ios26-safari-ok");
});
t("iOS 26 Safari failing: no false 'needs iOS 26'", () => {
  const r = d(UA.iosSafari26, NO_DECODER);
  assert.doesNotMatch(r.title, /needs iOS 26/); notToChrome(r); noEmDash(r);
});
t("Instagram on iOS 17: update iOS (Safari would fail too)", () => {
  const r = d(UA.iosInstagram, NO_DECODER);
  assert.equal(r.code, "ios17-instagram-no-audiodecoder"); assert.match(r.title, /needs iOS 26/);
});
t("Instagram on iOS 26: open in Safari with the app's route", () => {
  assert.equal(detectEnv(UA.iosInstagram26).osVersion, 26);
  const r = d(UA.iosInstagram26, NO_DECODER);
  assert.equal(r.code, "ios26-instagram-no-audiodecoder");
  assert.equal(r.title, "Open this in Safari"); assert.match(r.hint, /Instagram/); assert.match(r.hint, /Open in Safari/);
  noEmDash(r);
});
t("Facebook Android: open in Chrome with route", () => {
  const r = d(UA.fbAndroid, NO_AAC);
  assert.equal(r.title, "Open this in Chrome"); assert.match(r.hint, /Facebook/); assert.match(r.hint, /•••/);
  assert.equal(r.code, "android14-facebook-no-aac");
});
t("Android WebView: open in Chrome", () => {
  const r = d(UA.androidWebView, NO_DECODER);
  assert.equal(r.title, "Open this in Chrome"); assert.equal(r.action, "copy-link");
});
t("Android Chrome failing: update Chrome, not open Chrome", () => {
  const r = d(UA.androidChrome, NO_AAC);
  notToChrome(r); assert.match(r.hint, /Play Store/);
});
t("Windows Chrome missing AAC: N edition note, try Edge", () => {
  const r = d(UA.winChrome, NO_AAC);
  assert.equal(r.code, "win-chrome-no-aac");
  assert.match(r.title, /Chrome on this computer can't play/); assert.match(r.hint, /Media Feature Pack/); assert.match(r.hint, /Edge/);
  notToChrome(r); noEmDash(r);
});
t("Windows Edge missing decoder: suggests Chrome as the alternative", () => {
  const r = d(UA.winEdge, NO_DECODER);
  assert.match(r.title, /Edge on this computer/); assert.match(r.hint, /try Chrome/);
});
t("Old Chrome: update Chrome", () => {
  const r = d(UA.winChromeOld, NO_DECODER);
  assert.equal(r.title, "Please update Chrome"); assert.equal(r.code, "win-chrome90-old"); notToChrome(r);
});
t("Mac Chrome failing: suggests Safari, not Chrome", () => {
  const r = d(UA.macChrome, NO_AAC);
  assert.match(r.hint, /Safari/); notToChrome(r);
});
t("Mac Chrome / Safari 26 all set", () => {
  assert.equal(d(UA.macChrome, ALL_OK).code, "mac-chrome-ok");
  assert.equal(d(UA.macSafari26, ALL_OK).title, "You're all set");
});
t("Old Mac Safari: open in Chrome", () => {
  const r = d(UA.macSafari17, NO_DECODER);
  assert.equal(r.title, "Open this in Chrome"); assert.equal(r.code, "mac-safari-no-audiodecoder");
});
t("Firefox: open in Chrome with copy link", () => {
  const r = d(UA.firefoxWin, NO_AAC);
  assert.equal(r.title, "Open this in Chrome"); assert.equal(r.action, "copy-link"); assert.equal(r.code, "win-firefox-no-aac");
  assert.equal(d(UA.firefoxMac, NO_DECODER).title, "Open this in Chrome");
});
t("Linux Chromium: install Google Chrome", () => {
  const r = d(UA.linuxChromium, NO_AAC);
  assert.match(r.title, /Chromium/); assert.match(r.hint, /Install Google Chrome/);
  const p = d(UA.linuxChromiumPlain, NO_AAC);
  assert.match(p.hint, /install Google Chrome instead/); notToChrome(p);
});
t("Insecure context comes first", () => {
  const r = d(UA.macChrome, INSECURE);
  assert.equal(r.failed, "insecure"); assert.equal(r.action, "open-https");
});
t("AAC check throwing is reported separately", () => {
  const r = d(UA.macChrome, { ...ALL_OK, aac: false, aacError: "TypeError" });
  assert.equal(r.failed, "aac-check-error");
});
t("Details text drops the room id", () => {
  const r = d(UA.iosChrome18, NO_DECODER);
  const txt = detailsText(r, NO_DECODER, UA.iosChrome18, { platform: "iPhone", maxTouchPoints: 5 },
    "https://www.matthewtryba.com/listen/?s=0123456789abcdef0123456789abcdef&debug=1");
  assert.ok(!txt.includes("0123456789abcdef")); assert.match(txt, /Page: https:\/\/www\.matthewtryba\.com\/listen\/\?debug=1/);
  assert.match(txt, /ios18-crios-no-audiodecoder/); assert.match(txt, /UA: Mozilla/);
});
t("No dashes in any advice copy", () => {
  for (const ua of Object.values(UA)) for (const c of [ALL_OK, NO_DECODER, NO_AAC, INSECURE]) noEmDash(d(ua, c));
});

console.log(`\n${n - failed}/${n} passed`);
process.exit(failed ? 1 : 0);
