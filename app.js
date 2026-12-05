"use strict";

const config = window.BIRTHDAY_CONFIG;
const byId = (id) => document.getElementById(id);
let ownerPreview = ["localhost", "127.0.0.1"].includes(window.location.hostname)
  && new URLSearchParams(window.location.search).get("preview") === "1";
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const dateFormatter = new Intl.DateTimeFormat("id-ID", { dateStyle: "full", timeZone: "Asia/Jakarta" });
const formatDate = (date) => dateFormatter.format(new Date(date + "T12:00:00+07:00"));
const formatTime = (time) => time.replace(":", ".") + " WIB";
const validTime = (time) => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time);
const dateLabel = formatDate(config.date);
const form = byId("reply-form");
const slots = byId("time-slots");
const customTime = byId("custom-time");
const note = byId("note");
const formStatus = byId("form-status");
const outfitForm = byId("outfit-form");
const outfitStatus = byId("outfit-status");
const outfitSummary = byId("outfit-summary");
const shoes = byId("twin-shoes").textContent;
const submit = byId("send-reply");
const next = byId("open-album");
const sendLabel = "Kirim ke " + config.sender + " 💌";
let sending = false;
let sent = false;

document.title = "Untuk " + config.recipient;
byId("birthday-age").textContent = "ke-" + config.age + ", sayang!";
byId("birthday-message").textContent = config.message;
byId("signature").textContent = config.sender;
submit.textContent = sendLabel;

for (const [id, value] of [["countdown-date", config.birthday], ["cover-date", config.birthday], ["birthday-date", config.birthday], ["invite-date", config.date], ["reply-date", config.date]]) {
  const time = byId(id);
  time.dateTime = value;
  time.textContent = formatDate(value);
}

for (const field of ["location", "agenda"]) {
  const value = config[field].trim();
  if (value) {
    byId(field).textContent = value;
    byId(field + "-row").hidden = false;
    byId("date-details").hidden = false;
  }
}
if (config.photo.trim()) {
  const photo = byId("photo");
  photo.addEventListener("error", () => { photo.hidden = true; });
  photo.src = config.photo.trim();
  photo.hidden = false;
}

function showPage(current, page, heading) {
  current.hidden = true;
  page.hidden = false;
  page.classList.add("arrive");
  window.scrollTo({ top: 0, behavior: "instant" });
  byId(heading).focus({ preventScroll: true });
}

const countdown = byId("countdown");
const cover = byId("cover");
const openLetter = byId("open-letter");
const opensAt = Date.parse(config.birthday + "T00:00:00+07:00");
let countdownTimer;

function updateCountdown() {
  clearTimeout(countdownTimer);
  const remaining = opensAt - Date.now();
  if (ownerPreview || remaining <= 0) {
    document.removeEventListener("visibilitychange", updateCountdown);
    window.removeEventListener("pageshow", updateCountdown);
    openLetter.disabled = false;
    showPage(countdown, cover, "cover-title");
    return;
  }

  const seconds = Math.ceil(remaining / 1000);
  byId("countdown-days").textContent = Math.floor(seconds / 86400);
  byId("countdown-hours").textContent = String(Math.floor(seconds / 3600) % 24).padStart(2, "0");
  byId("countdown-minutes").textContent = String(Math.floor(seconds / 60) % 60).padStart(2, "0");
  byId("countdown-seconds").textContent = String(seconds % 60).padStart(2, "0");
  countdownTimer = setTimeout(updateCountdown, remaining % 1000 || 1000);
}

async function verifyPublishedPreview() {
  const { origin, pathname, hash } = window.location;
  if (origin !== "https://gan-gan12.github.io" || pathname !== "/untuk-pipit/") return false;

  const key = new URLSearchParams(hash.slice(1)).get("preview");
  if (!key || !/^[a-f0-9]{64}$/.test(key)) return false;

  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
  const keyHash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  return keyHash === config.ownerPreviewKeyHash;
}

async function startCountdown() {
  if (!ownerPreview) ownerPreview = await verifyPublishedPreview().catch(() => false);
  document.addEventListener("visibilitychange", updateCountdown);
  window.addEventListener("pageshow", updateCountdown);
  updateCountdown();
}

startCountdown();

openLetter.addEventListener("click", () => {
  if (openLetter.disabled || cover.hidden) return;
  openLetter.disabled = true;
  cover.classList.add("opening");
  setTimeout(() => {
    showPage(cover, byId("letter"), "birthday-title");
  }, reducedMotion.matches ? 0 : 680);
});

async function celebrate() {
  const confetti = byId("confetti");
  const colors = ["var(--wine)", "var(--butter)", "#eba0b0", "var(--rose)", "#eb9d7c"];
  const staticConfetti = reducedMotion.matches;
  const columns = 8;
  const rows = 6;
  const piecesPerBurst = columns * rows;
  const burstCount = staticConfetti ? 1 : 5;
  for (let i = 0; i < piecesPerBurst * burstCount; i += 1) {
    const piece = document.createElement("i");
    const column = i % columns;
    const row = Math.floor(i / columns) % rows;
    const burst = Math.floor(i / piecesPerBurst);
    piece.style.setProperty("--confetti-color", colors[i % colors.length]);
    piece.style.setProperty("--x", ((column + Math.random()) / columns * 96 - 48) + "vw");
    piece.style.setProperty("--y", ((row + Math.random()) / rows * 96 - 48) + "dvh");
    piece.style.setProperty("--spin", (Math.random() * 900 - 450) + "deg");
    piece.style.setProperty("--delay", burst * 950 + "ms");
    confetti.append(piece);
  }
  if (staticConfetti) {
    await new Promise((resolve) => setTimeout(resolve, 450));
  } else {
    const animations = confetti.getAnimations({ subtree: true });
    await Promise.allSettled(animations.map((animation) => animation.finished));
  }
  confetti.replaceChildren();
}

byId("blow-candle").addEventListener("click", async (event) => {
  const candle = event.currentTarget;
  if (candle.disabled) return;
  candle.disabled = true;
  candle.setAttribute("aria-label", "Lilinnya sudah padam");
  candle.querySelector(".flame").hidden = true;
  byId("wish-status").textContent = "Semoga doanya terkabul, sayang! ✨";
  await celebrate();
  next.disabled = false;
});

const album = byId("album");
const albumTitle = byId("album-title");
const albumFrame = byId("album-frame");
const albumPhoto = byId("album-photo");
const albumError = byId("album-error");
const albumPrevious = byId("album-previous");
const albumNext = byId("album-next");
const albumContinue = byId("album-continue");
const albumSlides = config.albumSections.flatMap(({ title, photos }) =>
  photos.map((photo) => ({ title, photo }))
);
const lastAlbumIndex = albumSlides.length - 1;
let albumIndex = -1;
let swipeStart;

function showAlbumPhoto(index) {
  if (index < 0 || index > lastAlbumIndex || index === albumIndex) return;
  albumIndex = index;
  const { title, photo } = albumSlides[index];
  const file = String(photo).padStart(2, "0");
  if (albumTitle.textContent !== title) albumTitle.textContent = title;
  albumError.hidden = true;
  albumPhoto.hidden = false;
  albumPhoto.src = "./assets/photos/" + file + ".jpg";
  const focusedControl = document.activeElement;
  albumPrevious.disabled = index === 0;
  albumNext.disabled = index === lastAlbumIndex;
  albumContinue.hidden = index !== lastAlbumIndex;
  if (focusedControl === albumNext && albumNext.disabled) albumContinue.focus();
  if (focusedControl === albumContinue && albumContinue.hidden) albumNext.focus();
  if (focusedControl === albumPrevious && albumPrevious.disabled) albumNext.focus();
}

albumPhoto.addEventListener("load", () => {
  if (!reducedMotion.matches) albumPhoto.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240 });
});
albumPhoto.addEventListener("error", () => {
  albumPhoto.hidden = true;
  albumError.hidden = false;
});

next.addEventListener("click", () => {
  if (next.disabled || byId("letter").hidden) return;
  showAlbumPhoto(0);
  showPage(byId("letter"), album, "album");
});
albumPrevious.addEventListener("click", () => showAlbumPhoto(albumIndex - 1));
albumNext.addEventListener("click", () => showAlbumPhoto(albumIndex + 1));
albumContinue.addEventListener("click", () => {
  if (!album.hidden && albumIndex === lastAlbumIndex) showPage(album, byId("invite"), "invite-title");
});
albumContinue.addEventListener("pointerup", (event) => {
  if (event.pointerType !== "touch" || !event.isPrimary) return;
  const target = document.elementFromPoint(event.clientX, event.clientY);
  if (albumContinue.contains(target)) albumContinue.click();
});

album.addEventListener("keydown", (event) => {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  event.preventDefault();
  showAlbumPhoto(albumIndex + (event.key === "ArrowRight" ? 1 : -1));
});

albumFrame.addEventListener("pointerdown", (event) => {
  if (event.pointerType !== "touch" || !event.isPrimary) return;
  swipeStart = event;
});
albumFrame.addEventListener("pointerup", (event) => {
  if (swipeStart?.pointerId !== event.pointerId) return;
  const horizontal = event.clientX - swipeStart.clientX;
  const vertical = event.clientY - swipeStart.clientY;
  swipeStart = undefined;
  if (Math.abs(horizontal) >= 45 && Math.abs(horizontal) > Math.abs(vertical)) {
    showAlbumPhoto(albumIndex + (horizontal < 0 ? 1 : -1));
  }
});
albumFrame.addEventListener("pointercancel", () => {
  swipeStart = undefined;
});

const decline = byId("decline");
decline.addEventListener("click", () => {
  const area = byId("no-area").getBoundingClientRect();
  const button = decline.getBoundingClientRect();
  const padding = 6;
  const right = Math.max(0, area.width - button.width - padding);
  const inset = button.height / 2 + padding;
  const viewportTop = inset - area.top;
  const viewportBottom = document.documentElement.clientHeight - area.top - inset;
  const fitViewport = (y) => Math.min(Math.max(y, viewportTop), viewportBottom);
  const rows = new Set([fitViewport(inset), fitViewport(area.height - inset)]);
  const positions = [];
  const columns = new Set([0, right / 2, right]);
  for (const x of columns) {
    for (const y of rows) {
      const distance = Math.hypot(x + area.left - button.left, y + area.top - button.top - button.height / 2);
      if (distance >= 12) positions.push({ x, y });
    }
  }
  if (!positions.length) return;
  const { x, y } = positions[Math.floor(Math.random() * positions.length)];
  decline.style.setProperty("--no-x", x / area.width * 100 + "%");
  decline.style.setProperty("--no-y", y / area.height * 100 + "%");
});

window.addEventListener("resize", () => {
  decline.style.removeProperty("--no-x");
  decline.style.removeProperty("--no-y");
});

byId("accept").addEventListener("click", () => {
  showPage(byId("invite"), form, "form-title");
});

const whatsapp = config.whatsapp.replace(/\D/g, "");

function setShareActions(message) {
  const link = byId("wa-yes");
  if (whatsapp) {
    link.href = "https://wa.me/" + whatsapp + "?text=" + encodeURIComponent(message);
    link.hidden = false;
  }

  const copy = byId("copy-yes");
  copy.onclick = async () => {
    const status = copy.closest(".response").querySelector(".copy-status");
    try {
      await navigator.clipboard.writeText(message);
      status.textContent = "Balasan disalin 💛";
    } catch {
      status.textContent = message;
    }
  };
}

for (const value of [...new Set(config.timeSlots.filter(validTime)), "custom"]) {
  const label = document.createElement("label");
  const input = document.createElement("input");
  const text = document.createElement("span");
  label.className = "slot";
  input.type = "radio";
  input.name = "slot";
  input.value = value;
  text.textContent = value === "custom" ? "Jam lain" : value.replace(":", ".");
  label.append(input, text);
  slots.append(label);
}

function chosenSlot() {
  return form.querySelector('input[name="slot"]:checked')?.value ?? "";
}

function chosenTime() {
  const slot = chosenSlot();
  return slot === "custom" ? customTime.value : slot;
}

function updateTimeFields() {
  const isCustom = chosenSlot() === "custom";
  byId("custom-field").hidden = !isCustom;
  customTime.required = isCustom;
  formStatus.textContent = "";
  slots.removeAttribute("aria-invalid");
  customTime.removeAttribute("aria-invalid");
}

function chosenDressCode() {
  return outfitForm.elements.namedItem("dress-code").value;
}

function updateOutfitSummary() {
  const time = chosenTime();
  const dressCode = chosenDressCode();
  const complete = validTime(time) && Boolean(dressCode);
  outfitSummary.hidden = !complete;
  submit.disabled = !complete;
  outfitStatus.textContent = "";
  if (!complete) return;

  const message = note.value.trim();
  byId("summary-date").textContent = dateLabel;
  byId("summary-time").textContent = formatTime(time);
  byId("summary-dress-code").textContent = dressCode;
  byId("summary-shoes").textContent = shoes;
  byId("summary-note").textContent = message;
  byId("summary-note-row").hidden = !message;
}

form.addEventListener("input", updateTimeFields);
updateTimeFields();

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (form.hidden) return;

  const time = chosenTime();
  if (!validTime(time)) {
    formStatus.textContent = chosenSlot() === "custom" ? "Isi jam yang kamu mau dulu, ya." : "Pilih jamnya dulu, ya.";
    const target = chosenSlot() === "custom" ? customTime : slots.querySelector("input");
    target.setAttribute("aria-invalid", "true");
    target.focus();
    return;
  }

  updateOutfitSummary();
  showPage(form, outfitForm, "outfit-title");
});

outfitForm.addEventListener("input", updateOutfitSummary);
byId("back-to-time").addEventListener("click", () => {
  if (!outfitForm.hidden && !sending) showPage(outfitForm, form, "form-title");
});

outfitForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (outfitForm.hidden || sending || sent) return;

  const time = chosenTime();
  const dressCode = chosenDressCode();
  if (!validTime(time) || !dressCode) return;

  const endpoint = config.formspreeEndpoint.trim();
  if (!ownerPreview && !/^https:\/\/formspree\.io\/f\/[a-z0-9]+\/?$/i.test(endpoint)) {
    outfitStatus.textContent = "Pengiriman email sedang belum tersedia. Kabari " + config.sender + " kalau rencananya sudah cocok, ya.";
    return;
  }

  sending = true;
  const controls = outfitForm.querySelectorAll("input, button");
  controls.forEach((control) => { control.disabled = true; });
  submit.textContent = "Lagi dikirim…";
  outfitStatus.textContent = "Sedang mengirim rencana date.";

  try {
    if (ownerPreview) {
      byId("success-title").textContent = "Simulasi berhasil 💛 Rencana date sudah lengkap.";
    } else {
      const message = note.value.trim();
      const payload = new FormData();
      payload.set("Nama", config.recipient);
      payload.set("Jawaban", "Mau");
      payload.set("Tanggal", dateLabel);
      payload.set("Jam", formatTime(time));
      payload.set("Dress code", dressCode);
      payload.set("Sepatu", shoes);
      if (message) payload.set("Catatan", message);

      const response = await fetch(endpoint, {
        method: "POST",
        body: payload,
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(15000)
      });
      const result = await response.json();
      if (!response.ok || result.ok !== true) throw new Error("Balasan tidak diterima.");
    }

    sent = true;
    outfitStatus.textContent = "";
    byId("sent-time").textContent = dateLabel + " · " + formatTime(time);
    setShareActions("Aku mau ngedate sama kamu 💛 " + dateLabel + ", jam " + formatTime(time) + ".\n"
      + "Dress code: " + dressCode + "\nSepatu: " + shoes);
    showPage(outfitForm, byId("success"), "success-title");
  } catch (error) {
    outfitStatus.textContent = error.name === "TimeoutError"
      ? "Belum dapat konfirmasi. Kalau perlu, kamu bisa coba kirim lagi."
      : "Balasannya belum terkirim. Coba lagi, ya.";
    submit.textContent = "Coba lagi";
  } finally {
    sending = false;
    controls.forEach((control) => { control.disabled = sent; });
  }
});
