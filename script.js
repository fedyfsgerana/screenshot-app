const $ = (id) => document.getElementById(id);

const cv = $("cv");
const ctx = cv.getContext("2d");
const sel = $("sel");

let mode = "monitor";
let delay = 0;
let original = null;
let cropping = false;
let selecting = false;
let start = null;
let box = null;
let busy = false;
let delArmed = false;
let delTimer = null;
let toastTimer = null;

const hints = {
  monitor: "Pilih Entire screen di dialog browser.",
  window: "Pilih jendela aplikasi yang ingin ditangkap.",
  browser: "Pilih tab browser yang ingin ditangkap.",
  area: "Ambil layar, lalu tarik kotak untuk memotong.",
};

const capColor = {
  monitor: "#534AB7",
  window: "#0F6E56",
  browser: "#185FA5",
  area: "#993C1D",
};

const isMobile = () => matchMedia("(max-width: 640px)").matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- UI helper ---------- */

function note(message) {
  const t = $("toast");
  t.textContent = message;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 3000);
}

function status(text, isBusy) {
  $("stTxt").textContent = text;
  $("dot").style.background = isBusy ? "#EF9F27" : "#1D9E75";
}

function flash(el) {
  el.classList.remove("flash");
  void el.offsetWidth;
  el.classList.add("flash");
}

function capLabel() {
  $("capTxt").textContent = isMobile() ? "Capture" : "Take screenshot";
}

function sync() {
  const has = !!original;
  $("cropBtn").disabled = !has || cropping;
  $("cropBtn").classList.toggle("on", cropping);
  $("resetBtn").disabled = !has;
  $("delBtn").disabled = !has || busy;
  $("copyBtn").disabled = !has;
  $("dlBtn").disabled = !has;
  $("cap").disabled = busy;
  $("cap").style.background = busy ? "#993C1D" : capColor[mode];
  $("cancelBtn").hidden = !cropping;
  $("delTxt").style.display = isMobile() && !delArmed ? "none" : "";
}

function showPreview() {
  $("empty").style.display = "none";
  $("wrap").style.display = "flex";
  $("dim").textContent = cv.width + " × " + cv.height + " px";
  sync();
}

/* ---------- Mode dan delay ---------- */

document.querySelectorAll(".md").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".md").forEach((x) => x.classList.remove("on"));
    btn.classList.add("on");
    flash(btn);
    mode = btn.dataset.mode;
    $("hint").textContent = hints[mode];
    sync();
    if (mode === "area" && original) startCrop();
  });
});

document.querySelectorAll("#delay .opt").forEach((opt) => {
  opt.addEventListener("click", () => {
    document.querySelectorAll("#delay .opt").forEach((x) => {
      x.classList.remove("on");
      x.setAttribute("aria-checked", "false");
    });
    opt.classList.add("on");
    opt.setAttribute("aria-checked", "true");
    flash(opt);
    delay = Number(opt.dataset.v);
  });
});

document.querySelectorAll(".tb").forEach((btn) => {
  if (btn.id === "delBtn") return;
  btn.addEventListener("click", () => {
    btn.classList.add("on");
    flash(btn);
    setTimeout(() => {
      if (btn.id !== "cropBtn" || !cropping) btn.classList.remove("on");
    }, 500);
  });
});

/* ---------- Capture ---------- */

function frameReady(video) {
  return new Promise((resolve) => {
    if (video.requestVideoFrameCallback) {
      video.requestVideoFrameCallback(() => resolve());
    } else if (video.readyState >= 2) {
      requestAnimationFrame(() => resolve());
    } else {
      video.addEventListener("loadeddata", () => resolve(), { once: true });
    }
  });
}

async function capture() {
  flash($("cap"));
  if (delArmed) disarm();

  if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
    note(
      isMobile()
        ? "Browser ponsel belum mendukung tangkap layar."
        : "Screen capture tidak tersedia. Buka lewat HTTPS atau localhost di Chrome/Edge.",
    );
    return;
  }

  stopCrop();
  busy = true;
  sync();
  status("Memilih sumber", true);
  $("capTxt").textContent = "Opening…";

  let stream;

  try {
    stream = await navigator.mediaDevices.getDisplayMedia({
      video: { displaySurface: mode === "area" ? "monitor" : mode },
      audio: false,
      selfBrowserSurface: "include",
    });

    const video = document.createElement("video");
    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;
    await video.play();

    for (let s = delay; s > 0; s--) {
      status("Capture " + s + "s", true);
      $("capTxt").textContent = s + "s";
      await wait(1000);
    }

    status("Capturing", true);
    await frameReady(video);

    cv.width = video.videoWidth;
    cv.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);

    const copy = document.createElement("canvas");
    copy.width = cv.width;
    copy.height = cv.height;
    copy.getContext("2d").drawImage(cv, 0, 0);
    original = copy;

    showPreview();
    note("Screenshot tersimpan di preview.");

    if (mode === "area") startCrop();
  } catch (error) {
    note(
      error.name === "NotAllowedError"
        ? "Akses layar dibatalkan atau diblokir."
        : "Gagal mengambil layar: " + error.message,
    );
  } finally {
    if (stream) stream.getTracks().forEach((t) => t.stop());
    busy = false;
    capLabel();
    if (!cropping) status("Ready");
    sync();
  }
}

/* ---------- Crop, reset, hapus ---------- */

function startCrop() {
  if (!original) return;
  cropping = true;
  $("stage").classList.add("crop");
  status("Cropping", true);
  note("Tarik di atas gambar untuk memilih area.");
  sync();
}

function stopCrop() {
  cropping = false;
  selecting = false;
  box = null;
  $("stage").classList.remove("crop");
  sel.style.display = "none";
  if (!busy) status("Ready");
  sync();
}

function resetImage() {
  if (!original) return;
  stopCrop();
  cv.width = original.width;
  cv.height = original.height;
  ctx.drawImage(original, 0, 0);
  showPreview();
  note("Gambar dikembalikan ke aslinya.");
}

function disarm() {
  delArmed = false;
  clearTimeout(delTimer);
  $("delTxt").textContent = "Hapus";
  $("delBtn").classList.remove("on");
  sync();
}

function deleteImage() {
  if (!original) return;

  if (!delArmed) {
    delArmed = true;
    $("delTxt").textContent = isMobile() ? "Yakin?" : "Yakin hapus?";
    $("delBtn").classList.add("on");
    sync();
    note("Klik sekali lagi untuk menghapus gambar.");
    delTimer = setTimeout(disarm, 3000);
    return;
  }

  disarm();
  stopCrop();
  original = null;
  cv.width = 0;
  cv.height = 0;
  $("wrap").style.display = "none";
  $("empty").style.display = "";
  $("dim").textContent = "No image";
  sync();
  note("Gambar dihapus.");
}

function point(e) {
  const r = cv.getBoundingClientRect();
  return {
    x: Math.max(0, Math.min(r.width, e.clientX - r.left)),
    y: Math.max(0, Math.min(r.height, e.clientY - r.top)),
  };
}

function placeSelection(l, t, w, h) {
  sel.style.left = cv.offsetLeft + l + "px";
  sel.style.top = cv.offsetTop + t + "px";
  sel.style.width = w + "px";
  sel.style.height = h + "px";
}

cv.addEventListener("pointerdown", (e) => {
  if (!cropping) return;
  start = point(e);
  selecting = true;
  box = null;
  sel.style.display = "block";
  placeSelection(start.x, start.y, 0, 0);
  cv.setPointerCapture(e.pointerId);
});

cv.addEventListener("pointermove", (e) => {
  if (!selecting) return;
  const p = point(e);
  box = {
    l: Math.min(start.x, p.x),
    t: Math.min(start.y, p.y),
    w: Math.abs(p.x - start.x),
    h: Math.abs(p.y - start.y),
  };
  placeSelection(box.l, box.t, box.w, box.h);
});

cv.addEventListener("pointerup", () => {
  if (!selecting) return;
  selecting = false;

  if (!box || box.w < 5 || box.h < 5) {
    sel.style.display = "none";
    return;
  }

  const r = cv.getBoundingClientRect();
  const sx = cv.width / r.width;
  const sy = cv.height / r.height;

  const x = Math.round(box.l * sx);
  const y = Math.round(box.t * sy);
  const w = Math.min(cv.width - x, Math.round(box.w * sx));
  const h = Math.min(cv.height - y, Math.round(box.h * sy));

  if (w <= 0 || h <= 0) return;

  const temp = document.createElement("canvas");
  temp.width = w;
  temp.height = h;
  temp.getContext("2d").drawImage(cv, x, y, w, h, 0, 0, w, h);

  cv.width = w;
  cv.height = h;
  ctx.drawImage(temp, 0, 0);

  stopCrop();
  showPreview();
  note("Area dipotong. Reset untuk kembali.");
});

cv.addEventListener("pointercancel", () => {
  selecting = false;
  sel.style.display = "none";
});

/* ---------- Copy dan download ---------- */

async function copyImage() {
  try {
    const blob = await new Promise((r) => cv.toBlob(r, "image/png"));
    if (!blob) throw new Error();
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    note("Disalin ke clipboard.");
  } catch {
    note("Copy tidak tersedia. Gunakan Download.");
  }
}

function downloadImage() {
  if (!original) return;

  const format = $("fmt").value;
  const out = document.createElement("canvas");
  out.width = cv.width;
  out.height = cv.height;

  const o = out.getContext("2d");
  if (format === "jpeg") {
    o.fillStyle = "#fff";
    o.fillRect(0, 0, out.width, out.height);
  }
  o.drawImage(cv, 0, 0);

  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  const ext = format === "jpeg" ? "jpg" : format;

  const link = document.createElement("a");
  link.download = "screenshot-" + stamp + "." + ext;
  link.href = out.toDataURL("image/" + format, 0.92);
  link.click();

  note("File diunduh.");
}

/* ---------- Event ---------- */

$("cap").addEventListener("click", capture);
$("cropBtn").addEventListener("click", startCrop);
$("cancelBtn").addEventListener("click", () => {
  stopCrop();
  note("Crop dibatalkan.");
});
$("resetBtn").addEventListener("click", resetImage);
$("delBtn").addEventListener("click", () => {
  flash($("delBtn"));
  deleteImage();
});
$("copyBtn").addEventListener("click", copyImage);
$("dlBtn").addEventListener("click", downloadImage);

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (cropping) {
      stopCrop();
      note("Crop dibatalkan.");
    }
    if (delArmed) disarm();
  }
  if (e.key === "Delete" && original && !busy) deleteImage();
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s" && original) {
    e.preventDefault();
    downloadImage();
  }
});

addEventListener("resize", () => {
  if (!busy) capLabel();
  sync();
});

capLabel();
sync();
