"use strict";

const config = window.BIRTHDAY_CONFIG;
const byId = (id) => document.getElementById(id);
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
const submit = byId("send-reply");
const next = byId("open-invite");
const sendLabel = "Kirim ke " + config.sender + " 💌";
let sending = false;
let sent = false;

document.title = "Untuk " + config.recipient;
byId("cover-name").textContent = config.recipient;
byId("birthday-age").textContent = "ke-" + config.age + ", sayang!";
byId("birthday-message").textContent = config.message;
byId("signature").textContent = config.sender;
submit.textContent = sendLabel;

for (const [id, value] of [["cover-date", config.birthday], ["birthday-date", config.birthday], ["invite-date", config.date]]) {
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

byId("open-letter").addEventListener("click", (event) => {
  event.currentTarget.disabled = true;
  byId("cover").classList.add("opening");
  setTimeout(() => {
    showPage(byId("cover"), byId("letter"), "birthday-title");
  }, reducedMotion.matches ? 0 : 680);
});

async function celebrate() {
  const confetti = byId("confetti");
  const colors = ["#b7506e", "#efb18c", "#c89046", "#7c2848", "#f0c678"];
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

next.addEventListener("click", () => {
  if (!next.disabled) showPage(byId("letter"), byId("invite"), "invite-title");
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

function updateSummary() {
  const time = chosenTime();
  const message = note.value.trim();
  byId("custom-field").hidden = chosenSlot() !== "custom";
  customTime.required = chosenSlot() === "custom";
  byId("summary-time").textContent = dateLabel + (validTime(time) ? " · " + formatTime(time) : " · Pilih jam dulu");
  byId("summary-note").textContent = message;
  byId("summary-note").hidden = !message;
  formStatus.textContent = "";
  slots.removeAttribute("aria-invalid");
  customTime.removeAttribute("aria-invalid");
}

form.addEventListener("input", updateSummary);
updateSummary();

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (sending || sent) return;

  const time = chosenTime();
  if (!validTime(time)) {
    formStatus.textContent = chosenSlot() === "custom" ? "Isi jam yang kamu mau dulu, ya." : "Pilih jamnya dulu, ya.";
    const target = chosenSlot() === "custom" ? customTime : slots.querySelector("input");
    target.setAttribute("aria-invalid", "true");
    target.focus();
    return;
  }

  const endpoint = config.formspreeEndpoint.trim();
  if (!/^https:\/\/formspree\.io\/f\/[a-z0-9]+\/?$/i.test(endpoint)) {
    formStatus.textContent = "Pengiriman email sedang belum tersedia. Kabari " + config.sender + " kalau jamnya sudah cocok, ya.";
    return;
  }

  const message = note.value.trim();
  const payload = new FormData();
  payload.set("Nama", config.recipient);
  payload.set("Jawaban", "Mau");
  payload.set("Tanggal", dateLabel);
  payload.set("Jam", formatTime(time));
  if (message) payload.set("Catatan", message);

  sending = true;
  const controls = form.querySelectorAll("input, textarea, button");
  controls.forEach((control) => { control.disabled = true; });
  submit.textContent = "Lagi dikirim…";
  formStatus.textContent = "Sedang mengirim pilihan jam.";

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      body: payload,
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(15000)
    });
    const result = await response.json();
    if (!response.ok || result.ok !== true) throw new Error("Balasan tidak diterima.");

    sent = true;
    formStatus.textContent = "";
    byId("sent-time").textContent = dateLabel + " · " + formatTime(time);
    setShareActions("Aku mau ngedate sama kamu 💛 " + dateLabel + ", jam " + formatTime(time) + ".");
    showPage(form, byId("success"), "success-title");
  } catch (error) {
    formStatus.textContent = error.name === "TimeoutError"
      ? "Belum dapat konfirmasi. Kalau perlu, kamu bisa coba kirim lagi."
      : "Balasannya belum terkirim. Coba lagi, ya.";
    submit.textContent = "Coba lagi";
  } finally {
    sending = false;
    controls.forEach((control) => { control.disabled = sent; });
  }
});
