(() => {
  "use strict";

  const root = document.documentElement;
  const i18n = window.PORTFOLIO_I18N || {};
  const languageButton = document.getElementById("langbtn");
  const themeButton = document.getElementById("themebtn");
  const dialog = document.getElementById("lightbox");
  const dialogImage = document.getElementById("lightbox-image");
  const dialogCaption = document.getElementById("lightbox-caption");
  const dialogClose = document.getElementById("lightbox-close");
  const description = document.querySelector('meta[name="description"]');
  const themeColor = document.querySelector('meta[name="theme-color"]');

  // Cache original English text once. Every translated string has a stable key.
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    element.dataset.en = element.dataset.en ?? element.textContent;
  });

  function safeStorageGet(key) {
    try { return window.localStorage.getItem(key); }
    catch { return null; }
  }

  function safeStorageSet(key, value) {
    try { window.localStorage.setItem(key, value); }
    catch { /* Storage may be unavailable in private or restricted contexts. */ }
  }

  const monthPattern = new RegExp(
    `\\b(${Object.keys(i18n.months || {}).sort((a, b) => b.length - a.length).join("|")})\\b`,
    "g"
  );

  function applyLanguage(language, persist = true) {
    const isArabic = language === "ar";
    root.lang = isArabic ? "ar" : "en";
    root.dir = isArabic ? "rtl" : "ltr";

    document.querySelectorAll("[data-i18n]").forEach((element) => {
      const english = element.dataset.en ?? element.textContent;
      let value = isArabic ? (i18n.strings?.[element.dataset.i18n] ?? english) : english;
      if (isArabic && monthPattern.source !== "(?:)") {
        value = value.replace(monthPattern, (month) => i18n.months?.[month] ?? month);
      }
      element.textContent = value;
    });

    document.querySelectorAll("img[data-i18n-alt]").forEach((image) => {
      const englishAlt = image.dataset.enAlt ?? image.alt;
      image.alt = isArabic
        ? (i18n.imageAlt?.[image.dataset.i18nAlt] ?? englishAlt)
        : englishAlt;
    });

    if (languageButton) {
      languageButton.textContent = isArabic ? "English" : "العربية";
      languageButton.setAttribute("aria-label", i18n.languageLabel?.[language] ?? (isArabic ? "تغيير اللغة" : "Switch language"));
      dialogClose?.setAttribute("aria-label", i18n.closeLabel?.[language] ?? (isArabic ? "إغلاق الصورة المكبرة" : "Close enlarged image"));
    }

    if (document.title) {
      document.title = isArabic ? (i18n.pageTitle || "ملف مالك أحمد محمد") : "Malek Ahmed Mohamed – Portfolio";
    }
    if (description) {
      description.content = isArabic
        ? (i18n.description || "ملف يعرض المشاركات والجوائز والبرامج والشهادات والأنشطة الفنية.")
        : "Portfolio highlighting debate, Model UN, science and writing competitions, academic programmes, certificates and performing arts.";
    }
    if (persist) safeStorageSet("lang", language);
    updateThemeButton();
  }

  function currentTheme() {
    const explicit = root.dataset.theme;
    if (explicit) return explicit;
    return window.matchMedia?.("(prefers-color-scheme: dark)")?.matches ? "dark" : "light";
  }

  function updateThemeButton() {
    if (!themeButton) return;
    const dark = currentTheme() === "dark";
    const language = root.lang === "ar" ? "ar" : "en";
    const action = dark ? "light" : "dark";
    const label = i18n.theme?.[action]?.[language] ?? (dark ? "Light mode" : "Dark mode");
    themeButton.textContent = label;
    themeButton.setAttribute("aria-label", label);
    themeButton.setAttribute("aria-pressed", String(dark));
    if (themeColor) themeColor.content = dark ? "#0e1823" : "#12263a";
  }

  function setTheme(theme) {
    root.dataset.theme = theme;
    safeStorageSet("theme", theme);
    updateThemeButton();
  }

  languageButton?.addEventListener("click", () => {
    applyLanguage(root.lang === "ar" ? "en" : "ar");
  });

  themeButton?.addEventListener("click", () => {
    setTheme(currentTheme() === "dark" ? "light" : "dark");
  });

  const savedTheme = safeStorageGet("theme");
  if (savedTheme === "dark" || savedTheme === "light") root.dataset.theme = savedTheme;
  else root.removeAttribute("data-theme");

  const savedLanguage = safeStorageGet("lang");
  applyLanguage(savedLanguage === "ar" ? "ar" : "en", false);
  updateThemeButton();

  window.matchMedia?.("(prefers-color-scheme: dark)")?.addEventListener?.("change", () => {
    if (!root.dataset.theme) updateThemeButton();
  });

  // Accessible native dialog: Escape closes it, focus is restored, and the
  // browser makes the background inert while it is open.
  let lastFocusedElement = null;
  let previousBodyOverflow = "";

  function closeLightbox() {
    if (dialog?.open) dialog.close();
  }

  document.querySelectorAll("main figure button[data-lb]").forEach((button) => {
    button.addEventListener("click", () => {
      const thumbnail = button.querySelector("img");
      if (!thumbnail || !dialog || typeof dialog.showModal !== "function") return;

      lastFocusedElement = button;
      dialogImage.src = thumbnail.dataset.full || thumbnail.currentSrc || thumbnail.src;
      dialogImage.alt = thumbnail.alt;
      const caption = button.closest("figure")?.querySelector("figcaption");
      dialogCaption.textContent = caption?.textContent.trim() || thumbnail.alt;
      previousBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      dialog.showModal();
      dialogClose?.focus();
    });
  });

  dialogClose?.addEventListener("click", closeLightbox);
  dialog?.addEventListener("click", (event) => {
    // Clicking the dark backdrop closes the dialog; clicking the image does not.
    if (event.target === dialog) closeLightbox();
  });
  dialog?.addEventListener("close", () => {
    document.body.style.overflow = previousBodyOverflow;
    lastFocusedElement?.focus();
    lastFocusedElement = null;
    dialogImage.removeAttribute("src");
    dialogImage.alt = "";
  });
})();
