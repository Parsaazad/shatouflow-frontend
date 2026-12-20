const SEEN_PREFIX = "shatou-seen-notifs:";

const PRESETS = {
  assignment: { title: "وظیفه جدید", notes: [523.25, 659.25, 783.99], gap: 0.08, dur: 0.2, gain: 0.15, filter: 2200, vibrate: [28, 36, 70] },
  day_task: { title: "یادآوری وظیفه", notes: [392.0, 523.25, 659.25], gap: 0.1, dur: 0.22, gain: 0.15, filter: 1800, vibrate: [40, 30, 40] },
  follow_due: { title: "یادآوری پیگیری", notes: [440.0, 554.37, 659.25], gap: 0.11, dur: 0.24, gain: 0.14, filter: 1600, vibrate: [50, 40, 50] },
  deadline: { title: "نزدیک شدن مهلت", notes: [466.16, 415.3, 523.25], gap: 0.09, dur: 0.2, gain: 0.16, filter: 1400, vibrate: [70, 40, 70, 40, 110] },
  delayed: { title: "تأخیر در وظیفه", notes: [196.0, 233.08, 174.61], gap: 0.12, dur: 0.26, gain: 0.16, filter: 900, vibrate: [90, 50, 90, 50, 140] },
  overdue: { title: "تأخیر در وظیفه", notes: [196.0, 233.08, 174.61], gap: 0.12, dur: 0.26, gain: 0.16, filter: 900, vibrate: [90, 50, 90, 50, 140] },
  overdu: { title: "تأخیر در وظیفه", notes: [196.0, 233.08, 174.61], gap: 0.12, dur: 0.26, gain: 0.16, filter: 900, vibrate: [90, 50, 90, 50, 140] },
  blocker: { title: "مسدودی", notes: [185.0, 220.0, 164.81], gap: 0.1, dur: 0.24, gain: 0.15, filter: 800, vibrate: [80, 40, 80] },
  mention: { title: "پیام جدید", notes: [880.0, 1174.66], gap: 0.06, dur: 0.14, gain: 0.12, filter: 2800, vibrate: [24] },
  completion: { title: "تکمیل کار", notes: [392.0, 493.88, 587.33, 784.0], gap: 0.07, dur: 0.18, gain: 0.13, filter: 2400, vibrate: [20, 24, 20] },
  approval: { title: "تأیید حساب", notes: [523.25, 698.46, 880.0], gap: 0.09, dur: 0.2, gain: 0.14, filter: 2000, vibrate: [36, 30, 60] },
  info: { title: "اعلان شاتوفلو", notes: [659.25, 783.99], gap: 0.08, dur: 0.16, gain: 0.12, filter: 2000, vibrate: [30] },
  inactive_timer: { title: "تایمر متوقف", notes: [349.23, 293.66], gap: 0.1, dur: 0.2, gain: 0.13, filter: 1200, vibrate: [50, 30, 50] },
};

const listeners = new Set();
let audioCtx = null;
let lastPlayed = 0;

function presetOf(type) {
  return PRESETS[type] || PRESETS.info;
}

export function kindOf(item) {
  const type = String(item?.type || "").toLowerCase();
  if (PRESETS[type]) return type;
  const title = String(item?.title || "");
  if (title.includes("یادآور") || title.includes("امروز")) return item?.type === "follow_due" ? "follow_due" : "day_task";
  if (title.includes("مهلت")) return "deadline";
  if (title.includes("تأخیر") || title.includes("تاخیر")) return "delayed";
  if (title.includes("مسدود")) return "blocker";
  if (title.includes("تکمیل")) return "completion";
  if (title.includes("ثبت‌نام") || title.includes("تأیید")) return "approval";
  if (title.includes("سؤال") || title.includes("گفت‌وگو") || title.includes("پیام")) return "mention";
  if (title.includes("وظیفه")) return "assignment";
  return "info";
}

export function onNotifyToast(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function unlockNotifyAudio() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === "suspended") audioCtx.resume();
  } catch {
    /* ignore */
  }
}

function playTone(preset) {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return false;
  try {
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const now = audioCtx.currentTime;
    const master = audioCtx.createGain();
    const filter = audioCtx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = preset.filter;
    filter.Q.value = 0.85;
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(preset.gain, now + 0.02);
    master.connect(filter);
    filter.connect(audioCtx.destination);
    preset.notes.forEach((freq, index) => {
      const start = now + index * preset.gap;
      const osc = audioCtx.createOscillator();
      const shimmer = audioCtx.createOscillator();
      const env = audioCtx.createGain();
      const mix = audioCtx.createGain();
      osc.type = "sine";
      shimmer.type = "triangle";
      osc.frequency.setValueAtTime(freq, start);
      shimmer.frequency.setValueAtTime(freq * 2, start);
      mix.gain.value = 0.18;
      env.gain.setValueAtTime(0.0001, start);
      env.gain.exponentialRampToValueAtTime(1, start + 0.018);
      env.gain.exponentialRampToValueAtTime(0.0001, start + preset.dur);
      osc.connect(env);
      shimmer.connect(mix);
      mix.connect(env);
      env.connect(master);
      osc.start(start);
      shimmer.start(start);
      osc.stop(start + preset.dur + 0.04);
      shimmer.stop(start + preset.dur + 0.04);
    });
    const end = now + preset.notes.length * preset.gap + preset.dur + 0.08;
    master.gain.setTargetAtTime(0.0001, end, 0.04);
    return true;
  } catch {
    return false;
  }
}

function vibrate(pattern) {
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch {
    /* ignore */
  }
}

export function announceNotification(item) {
  if (!item) return;
  lastPlayed = Date.now();
  const kind = kindOf(item);
  const preset = presetOf(kind);
  playTone(preset);
  vibrate(preset.vibrate);
  listeners.forEach((fn) => fn({
    id: item.id || `${kind}-${lastPlayed}`,
    kind,
    title: item.title || preset.title,
    message: item.message || "",
    link: item.link || (item.task_id ? `/tasks/${item.task_id}` : ""),
    urgent: Boolean(item.is_urgent),
  }));
}

export function loadSeen(userId) {
  try {
    const raw = sessionStorage.getItem(SEEN_PREFIX + userId);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

export function saveSeen(userId, seen) {
  try {
    sessionStorage.setItem(SEEN_PREFIX + userId, JSON.stringify([...seen].slice(-240)));
  } catch {
    /* ignore */
  }
}

export function markExistingSeen(userId, rows) {
  const seen = loadSeen(userId);
  if (seen.size === 0) {
    rows.forEach((row) => seen.add(row.id));
    saveSeen(userId, seen);
  }
  return seen;
}
