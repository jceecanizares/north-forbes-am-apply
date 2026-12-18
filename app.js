(() => {
  const DEFAULT_WEBHOOK = "https://script.google.com/macros/s/AKfycbzlNkDZJpg7jbOt0OoEbh38ZmHg4Zu647uE78CvuBgo3fLk_6akeFLp5x1KJCHd9_PD/exec";
  const STORE_KEY = "nf_am_portal_settings_v1";
  const $ = (id) => document.getElementById(id);

  let attachedResume = null;
  let attachedIdPhoto = null;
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
    document.querySelectorAll("[data-set-theme]").forEach((b) => {
      b.classList.toggle("active", b.dataset.setTheme === (isLight ? "light" : "dark"));
    });
    const s = loadSettings();
    s.theme = mode;
    saveSettings(s);
  }

  function applyFontSize(sz) {
    const size = sz || "15.5px";
    document.documentElement.style.fontSize = size;
    document.querySelectorAll("[data-set-font]").forEach((b) => {
      b.classList.toggle("active", b.dataset.setFont === size);
    });
    const s = loadSettings();
    s.fontSize = size;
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
    const sourceVal = fromUrl || "JC CANIZARES";
    $("sourceTag").value = sourceVal;
    if (fromUrl) {
      $("channelBadge").textContent = `Source: ${sourceVal}`;
    }
    applyTheme(settings.theme || "dark");
    applyFontSize(settings.fontSize || "15.5px");
  }

  function handleResumeFile(file) {
    if (!file) return;
    if (file.size > 7 * 1024 * 1024) {
      showToast("Resume file too large (max 7 MB)");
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

  function handleIdPhotoFile(file) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast("ID photo too large (max 5 MB)");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      attachedIdPhoto = {
        name: file.name,
        mime: file.type || "image/jpeg",
        b64: dataUrl
      };
      $("idPhotoPreview").src = dataUrl;
      $("idPhotoName").textContent = file.name;
      $("idPhotoMeta").textContent = `${Math.max(1, Math.round(file.size / 1024))} KB • Attached`;
      $("idPhotoEmptyState").classList.add("hidden");
      $("idPhotoAttachedState").classList.remove("hidden");
      showToast("2×2 ID Photo attached");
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
    $("doneSettingsBtn").addEventListener("click", () => $("settingsModal").classList.add("hidden"));
    $("themeSettingGroup").addEventListener("click", (e) => {
      const b = e.target.closest("[data-set-theme]");
      if (b) applyTheme(b.dataset.setTheme);
    });
    $("fontSettingGroup").addEventListener("click", (e) => {
      const b = e.target.closest("[data-set-font]");
      if (b) applyFontSize(b.dataset.setFont);
    });

    // Role toggle (AM vs SC)
    $("roleGroup").addEventListener("click", (e) => {
      const b = e.target.closest("[data-role]");
      if (!b) return;
      $("roleGroup").querySelectorAll(".seg-btn").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      const role = b.dataset.role;
      $("roleInput").value = role;
      const isSC = role.includes("SC");
      $("amSponsorField").classList.toggle("hidden", !isSC);
      $("submitAppBtn").textContent = isSC ? "Submit SC Accreditation →" : "Submit AM Accreditation →";
    });

    // Auto-compute Age from DOB
    $("dob").addEventListener("change", () => {
      const val = $("dob").value;
      if (!val) return;
      const birth = new Date(val);
      const today = new Date();
      let age = today.getFullYear() - birth.getFullYear();
      const m = today.getMonth() - birth.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
      if (age >= 18 && age <= 85) $("age").value = String(age);
    });

    // Dropzone handlers
    const dz = $("resumeDropzone");
    $("resumeFileInput").addEventListener("change", (e) => handleResumeFile(e.target.files[0]));
    dz.addEventListener("dragover", (e) => { e.preventDefault(); dz.classList.add("dragover"); });
    dz.addEventListener("dragleave", () => dz.classList.remove("dragover"));
    dz.addEventListener("drop", (e) => {
      e.preventDefault();
      dz.classList.remove("dragover");
      if (e.dataTransfer.files && e.dataTransfer.files[0]) handleResumeFile(e.dataTransfer.files[0]);
    });
    $("clearResumeBtn").addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      attachedResume = null;
      $("resumeFileInput").value = "";
      $("resumeAttachedState").classList.add("hidden");
      $("resumeEmptyState").classList.remove("hidden");
    });

    // 2x2 ID Photo Dropzone
    const idz = $("idPhotoDropzone");
    $("idPhotoInput").addEventListener("change", (e) => handleIdPhotoFile(e.target.files[0]));
    idz.addEventListener("dragover", (e) => { e.preventDefault(); idz.classList.add("dragover"); });
    idz.addEventListener("dragleave", () => idz.classList.remove("dragover"));
    idz.addEventListener("drop", (e) => {
      e.preventDefault();
      idz.classList.remove("dragover");
      if (e.dataTransfer.files && e.dataTransfer.files[0]) handleIdPhotoFile(e.dataTransfer.files[0]);
    });
    $("clearIdPhotoBtn").addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      attachedIdPhoto = null;
      $("idPhotoInput").value = "";
      $("idPhotoAttachedState").classList.add("hidden");
      $("idPhotoEmptyState").classList.remove("hidden");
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
      showToast("Accreditation summary copied!");
    });
    $("newAppBtn").addEventListener("click", () => {
      $("successCard").classList.add("hidden");
      $("amApplicationForm").classList.remove("hidden");
      $("amApplicationForm").reset();
      selectedExps.clear();
      $("expChips").querySelectorAll(".pick-chip").forEach((x) => x.classList.remove("active"));
      $("clearResumeBtn").click();
      $("clearIdPhotoBtn").click();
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

    const role = $("roleInput").value || "Agency Manager (AM)";
    const isSC = role.includes("SC");
    const agencyManagerName = ($("agencyManagerName").value || "").trim().toUpperCase();
    const lastName = ($("lastName").value || "").trim().toUpperCase();
    const firstName = ($("firstName").value || "").trim().toUpperCase();
    const middleName = ($("middleName").value || "").trim().toUpperCase();
    const nickname = ($("nickname").value || "").trim();
    const fullName = [lastName, firstName, middleName].filter(Boolean).join(" ").trim();
    const dob = ($("dob").value || "").trim();
    const age = ($("age").value || "").trim();
    const sex = $("sexInput").value || "Male";
    const civilStatus = $("civilStatus").value || "Single";
    const licenseNo = ($("licenseNo").value || "").trim();
    const citizenship = ($("citizenship").value || "Filipino").trim();
    const homeAddress = ($("homeAddress").value || "").trim();
    const phone = ($("phone").value || "").trim();
    const facebook = ($("facebook").value || "").trim();
    const city = ($("cityInput").value || "").trim();
    const barangay = ($("barangay").value || "").trim();
    const tin = ($("tin").value || "").trim();
    const email = ($("email").value || "").trim();

    if (!lastName || !firstName || !age || !phone || !facebook || !city) {
      showErr("Please fill in Last Name, First Name, Age, Mobile Number, Facebook, and Town/City.");
      return;
    }
    if (isSC && !agencyManagerName) {
      showErr("Please enter the Name of your Agency Manager (or type John Edcee Canizares).");
      return;
    }
    if (!$("privacyConsent").checked) {
      showErr("Please confirm the R.A. 10173 Data Privacy consent box.");
      return;
    }

    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const prefix = isSC ? "SC" : "AM";
    const refId = `${prefix}-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;

    const expStr = Array.from(selectedExps).join(", ") || "General / Open";
    const eduSummary = `${$("eduAttainment").value} | ${($("eduCourse").value || "-").trim()} | ${($("eduSchool").value || "-").trim()} (${($("eduYearGraduated").value || "-").trim()})`;
    const histRows = [
      [1, $("histYear1").value, $("histComp1").value, $("histPos1").value, $("histAddr1").value],
      [2, $("histYear2").value, $("histComp2").value, $("histPos2").value, $("histAddr2").value]
    ]
      .filter((r) => r[1] || r[2])
      .map((r) => `${r[1] || "-"}: ${r[2] || "-"} (${r[3] || "-"}) - ${r[4] || "-"}`)
      .join(" ; ");

    const userNotes = ($("notes").value || "").trim();
    const combinedNotes = [
      `Role: ${role}${isSC ? ` | AM: ${agencyManagerName}` : ""}`,
      `DOB: ${dob || "-"} | Civil: ${civilStatus} | Citizenship: ${citizenship} | License: ${licenseNo || "N/A"} | TIN: ${tin || "N/A"}`,
      `Address: ${homeAddress || "-"}`,
      `Education: ${eduSummary}`,
      histRows ? `RE History: ${histRows}` : "",
      userNotes ? `Notes: ${userNotes}` : ""
    ].filter(Boolean).join("\n");

    const payload = {
      action: "am_apply",
      refId,
      role,
      agencyManagerName,
      fullName: `${lastName}, ${firstName}${middleName ? " " + middleName : ""}`,
      lastName,
      firstName,
      middleName,
      nickname,
      dob,
      age,
      sex,
      civilStatus,
      licenseNo,
      citizenship,
      homeAddress,
      city,
      barangay,
      tin,
      phone,
      facebook,
      email,
      eduSummary,
      reHistory: histRows,
      willingToLead: $("leadInput").value,
      experience: expStr,
      yearsExp: $("yearsExp").value,
      pksSchedule: $("pksSchedule").value,
      notes: combinedNotes,
      sourceTag: ($("sourceTag").value || "JC CANIZARES").trim().toUpperCase(),
      idPhotoName: attachedIdPhoto ? attachedIdPhoto.name : "",
      idPhotoBase64: attachedIdPhoto ? attachedIdPhoto.b64 : "",
      resumeName: attachedResume ? attachedResume.name : "",
      resumeMime: attachedResume ? attachedResume.mime : "",
      resumeBase64: attachedResume ? attachedResume.b64 : ""
    };

    const btn = $("submitAppBtn");
    btn.disabled = true;
    btn.textContent = "Uploading to Drive & Sheet...";

    try {
      await fetch(DEFAULT_WEBHOOK, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      });

      const summary = [
        `NORTH FORBES REALTY — ONE MAPANDAN MARKETPLACE ACCREDITATION`,
        `Ref ID: ${refId} | Role: ${role}${isSC ? ` (AM: ${agencyManagerName})` : ""}`,
        `Name: ${payload.fullName}${nickname ? ` ("${nickname}")` : ""} (${age}, ${sex}, ${civilStatus})`,
        `Mobile: ${phone} | FB: ${facebook}${email ? ` | Email: ${email}` : ""}`,
        `Address: ${[homeAddress, barangay, city].filter(Boolean).join(", ")}`,
        `Education: ${eduSummary}`,
        `Experience: ${expStr} (${payload.yearsExp})`,
        `PKS Batch: ${payload.pksSchedule}`,
        `Attachments: 2x2=${attachedIdPhoto ? attachedIdPhoto.name : "None"} | Resume=${attachedResume ? attachedResume.name : "None"}`,
        `Source: ${payload.sourceTag}`
      ].join("\n");

      $("refIdBadge").textContent = refId;
      $("summaryPreview").textContent = summary;
      $("amApplicationForm").classList.add("hidden");
      $("successCard").classList.remove("hidden");
      $("pillStep3").classList.add("active");
      showToast("Accreditation submitted cleanly!");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      showErr("Submission failed: " + err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = isSC ? "Submit SC Accreditation →" : "Submit AM Accreditation →";
    }
  }

  initAttribution();
  wireControls();
})();
