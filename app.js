(() => {
  const DEFAULT_WEBHOOK = "https://script.google.com/macros/s/AKfycbzlNkDZJpg7jbOt0OoEbh38ZmHg4Zu647uE78CvuBgo3fLk_6akeFLp5x1KJCHd9_PD/exec";
  const STORE_KEY = "nf_am_portal_settings_v1";
  const $ = (id) => document.getElementById(id);

  let attachedResume = null;
  let selectedExps = new Set();

  function loadSettings() {
    try {
      return JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
    } catch (_) {
      return {};
    }
  }

  function saveSettings(obj) {
    localStorage.setItem(STORE_KEY, JSON.stringify(obj));
  }

  function showToast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.remove("hidden");
    setTimeout(() => t.classList.add("hidden"), 3000);
  }

  function applyTheme(mode) {
    const isLight = mode === "light";
    document.documentElement.classList.toggle("light", isLight);
    $("themeToggleBtn").textContent = isLight ? "🌙 Dark" : "☀ Light";
    const s = loadSettings();
    s.theme = mode;
    saveSettings(s);
  }

  function resolveRefFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const raw = (params.get("ref") || "").trim().toLowerCase();
    const map = {
      jc: "JC CANIZARES (DIRECT QR)",
      tarp: "TARPAULIN QR (JC)",
      calendar: "POCKET CALENDAR QR (JC)",
      fb: "FB ADS / SOCIAL (JC)"
    };
    return map[raw] || (raw ? raw.toUpperCase() : "");
  }

  function initAttribution() {
    const settings = loadSettings();
    const fromUrl = resolveRefFromUrl();
    const sourceVal = fromUrl || settings.defaultRef || "JC CANIZARES";
    $("sourceTag").value = sourceVal;
    if (fromUrl) {
      $("channelBadge").textContent = `Source: ${fromUrl}`;
    }
    $("webhookUrlInput").value = settings.webhookUrl || DEFAULT_WEBHOOK;
    $("defaultRefInput").value = settings.defaultRef || "JC CANIZARES";
    applyTheme(settings.theme || "dark");
  }

  function handleFile(file) {
    if (!file) return;
    if (file.size > 7 * 1024 * 1024) {
      showToast("File too large (max 7 MB)");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      attachedResume = {
        name: file.name,
        mime: file.type || "application/octet-stream",
        b64: String(reader.result || "")
      };
      $("resumeFileName").textContent = file.name;
      $("resumeFileMeta").textContent = `${Math.max(1, Math.round(file.size / 1024))} KB • Attached`;
      $("resumeEmptyState").classList.add("hidden");
      $("resumeAttachedState").classList.remove("hidden");
      showToast("Resume attached");
    };
    reader.readAsDataURL(file);
  }

  function wireControls() {
    $("themeToggleBtn").addEventListener("click", () => {
      const next = document.documentElement.classList.contains("light") ? "dark" : "light";
      applyTheme(next);
    });

    $("privacyModalBtn").addEventListener("click", () => $("privacyModal").classList.remove("hidden"));
    $("closePrivacyBtn").addEventListener("click", () => $("privacyModal").classList.add("hidden"));

    $("settingsModalBtn").addEventListener("click", () => $("settingsModal").classList.remove("hidden"));
    $("closeSettingsBtn").addEventListener("click", () => $("settingsModal").classList.add("hidden"));
    $("saveSettingsBtn").addEventListener("click", () => {
      const s = loadSettings();
      s.webhookUrl = ($("webhookUrlInput").value || DEFAULT_WEBHOOK).trim();
      s.defaultRef = ($("defaultRefInput").value || "JC CANIZARES").trim().toUpperCase();
      saveSettings(s);
      if (!$("sourceTag").value.trim()) $("sourceTag").value = s.defaultRef;
      $("settingsModal").classList.add("hidden");
      showToast("Portal settings saved");
    });
    $("resetSettingsBtn").addEventListener("click", () => {
      $("webhookUrlInput").value = DEFAULT_WEBHOOK;
      $("defaultRefInput").value = "JC CANIZARES";
      saveSettings({ theme: document.documentElement.classList.contains("light") ? "light" : "dark" });
      showToast("Settings reset to default");
    });

    // Dropzone handlers
    const dz = $("resumeDropzone");
    $("resumeFileInput").addEventListener("change", (e) => handleFile(e.target.files[0]));
    dz.addEventListener("dragover", (e) => { e.preventDefault(); dz.classList.add("dragover"); });
    dz.addEventListener("dragleave", () => dz.classList.remove("dragover"));
    dz.addEventListener("drop", (e) => {
      e.preventDefault();
      dz.classList.remove("dragover");
      if (e.dataTransfer.files && e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
    });
    $("clearResumeBtn").addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      attachedResume = null;
      $("resumeFileInput").value = "";
      $("resumeAttachedState").classList.add("hidden");
      $("resumeEmptyState").classList.remove("hidden");
    });

    // Segmented selectors
    $("sexGroup").addEventListener("click", (e) => {
      const b = e.target.closest("[data-sex]");
      if (!b) return;
      $("sexGroup").querySelectorAll(".seg-btn").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      $("sexInput").value = b.dataset.sex;
    });

    $("leadGroup").addEventListener("click", (e) => {
      const b = e.target.closest("[data-lead]");
      if (!b) return;
      $("leadGroup").querySelectorAll(".seg-btn").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      $("leadInput").value = b.dataset.lead;
      $("pillStep2").classList.add("active");
    });

    $("cityQuickPills").addEventListener("click", (e) => {
      const b = e.target.closest("[data-city]");
      if (!b) return;
      $("cityQuickPills").querySelectorAll(".pick-chip").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      $("cityInput").value = b.dataset.city === "Other" ? "" : b.dataset.city;
      if (b.dataset.city === "Other") $("cityInput").focus();
    });

    $("expChips").addEventListener("click", (e) => {
      const b = e.target.closest("[data-exp]");
      if (!b) return;
      const val = b.dataset.exp;
      if (selectedExps.has(val)) {
        selectedExps.delete(val);
        b.classList.remove("active");
      } else {
        selectedExps.add(val);
        b.classList.add("active");
      }
      $("pillStep2").classList.add("active");
    });

    $("amApplicationForm").addEventListener("submit", handleSubmit);
    $("copySummaryBtn").addEventListener("click", async () => {
      await navigator.clipboard.writeText($("summaryPreview").textContent || "");
      showToast("Application summary copied!");
    });
    $("newAppBtn").addEventListener("click", () => {
      $("successCard").classList.add("hidden");
      $("amApplicationForm").classList.remove("hidden");
      $("amApplicationForm").reset();
      selectedExps.clear();
      $("expChips").querySelectorAll(".pick-chip").forEach((x) => x.classList.remove("active"));
      $("clearResumeBtn").click();
      initAttribution();
      $("pillStep2").classList.remove("active");
      $("pillStep3").classList.remove("active");
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  function showErr(msg) {
    const b = $("formErrorBanner");
    b.textContent = msg;
    b.classList.remove("hidden");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    $("formErrorBanner").classList.add("hidden");

    const fullName = ($("fullName").value || "").trim().toUpperCase();
    const age = ($("age").value || "").trim();
    const sex = $("sexInput").value || "Male";
    const phone = ($("phone").value || "").trim();
    const facebook = ($("facebook").value || "").trim();
    const city = ($("cityInput").value || "").trim();
    const barangay = ($("barangay").value || "").trim();
    const email = ($("email").value || "").trim();

    if (!fullName || !age || !phone || !facebook || !city) {
      showErr("Please fill in Full Name, Age, Mobile Number, Facebook, and City.");
      return;
    }
    if (!$("privacyConsent").checked) {
      showErr("Please confirm the R.A. 10173 Data Privacy consent box.");
      return;
    }

    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const refId = `AM-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;

    const expStr = Array.from(selectedExps).join(", ") || "General / Open";
    const payload = {
      action: "am_apply",
      refId,
      fullName,
      age,
      sex,
      phone,
      city,
      barangay,
      facebook,
      email,
      willingToLead: $("leadInput").value,
      experience: expStr,
      yearsExp: $("yearsExp").value,
      pksSchedule: $("pksSchedule").value,
      notes: ($("notes").value || "").trim(),
      sourceTag: ($("sourceTag").value || "JC CANIZARES").trim().toUpperCase(),
      resumeName: attachedResume ? attachedResume.name : "",
      resumeMime: attachedResume ? attachedResume.mime : "",
      resumeBase64: attachedResume ? attachedResume.b64 : ""
    };

    const btn = $("submitAppBtn");
    btn.disabled = true;
    btn.textContent = "Uploading to Drive & Sheet...";

    try {
      const webhookUrl = ($("webhookUrlInput").value || DEFAULT_WEBHOOK).trim();
      await fetch(webhookUrl, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      });

      const summary = [
        `NORTH FORBES REALTY — AREA MANAGER APPLICATION`,
        `Ref ID: ${refId}`,
        `Name: ${fullName} (${age}, ${sex})`,
        `Mobile: ${phone} | FB: ${facebook}`,
        `Area: ${barangay ? `${city} (${barangay})` : city}`,
        `Lead Team: ${payload.willingToLead}`,
        `Experience: ${expStr} (${payload.yearsExp})`,
        `PKS Batch: ${payload.pksSchedule}`,
        `Resume: ${attachedResume ? attachedResume.name : "Answered Quick Form Only"}`,
        `Source: ${payload.sourceTag}`
      ].join("\n");

      $("refIdBadge").textContent = refId;
      $("summaryPreview").textContent = summary;
      $("amApplicationForm").classList.add("hidden");
      $("successCard").classList.remove("hidden");
      $("pillStep3").classList.add("active");
      showToast("Application submitted cleanly!");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      showErr("Submission failed: " + err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "Submit AM Application →";
    }
  }

  initAttribution();
  wireControls();
})();
