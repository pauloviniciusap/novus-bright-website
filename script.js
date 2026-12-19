(function () {
  const form = document.getElementById("quoteForm");
  const noticeOk = document.getElementById("noticeOk"); // optional, can exist but we won't use it
  const noticeErr = document.getElementById("noticeErr");
  const submitBtn = document.getElementById("submitBtn");
  const yearEl = document.getElementById("year");
  // Mobile menu toggle
  const hamburger = document.querySelector(".hamburger");
  const mobileMenu = document.getElementById("mobileMenu");

  if (hamburger && mobileMenu) {
    const setOpen = (open) => {
      hamburger.setAttribute("aria-expanded", String(open));
      hamburger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      mobileMenu.hidden = !open;
    };

    hamburger.addEventListener("click", () => {
      const isOpen = hamburger.getAttribute("aria-expanded") === "true";
      setOpen(!isOpen);
    });

    // Close after clicking a link
    mobileMenu.addEventListener("click", (e) => {
      if (e.target && e.target.matches("a")) setOpen(false);
    });

    // Close on Escape
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setOpen(false);
    });
  }


  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Keep campaign labels on internal navigation without cookies, referrers or click IDs.
  const params = new URLSearchParams(location.search);
  const campaign = new URLSearchParams();
  for (const key of ["utm_source", "utm_medium", "utm_campaign"]) {
    const value = params.get(key);
    if (value && /^[a-z0-9][a-z0-9_-]{0,63}$/i.test(value)) {
      campaign.set(key, value);
      const field = form?.elements.namedItem(key);
      if (field) field.defaultValue = value;
    }
  }

  if (campaign.size) {
    for (const anchor of document.querySelectorAll('a[href^="/"]')) {
      const target = new URL(anchor.href);
      if (target.origin !== location.origin) continue;
      campaign.forEach((value, key) => target.searchParams.set(key, value));
      anchor.href = target.href;
    }
  }

  if (!form) return;

  const services = new Map([
    ["standard", "Standard cleaning"],
    ["deep", "Deep cleaning"],
    ["move-out", "Move-out cleaning"],
    ["move-in", "Move-in cleaning"],
    ["office", "Small office cleaning"]
  ]);
  const selected = services.get(params.get("service"));
  const serviceInput = form.elements.namedItem("service_type");
  if (selected && !serviceInput.value) serviceInput.value = selected;

  // Links from the schedule comparison only suggest a frequency. Visitors can change it.
  const frequency = form.elements.namedItem("frequency");
  const requested = params.get("frequency");
  if (requested && !frequency.value) {
    const match = Array.from(frequency.options).find(option =>
      option.value.toLowerCase() === requested
    );
    if (match) frequency.value = match.value;
  }

  function show(el) {
    if (!el) return;
    el.style.display = "block";
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function hide(el) {
    if (!el) return;
    el.style.display = "none";
  }

  function requiredValue(name) {
    const el = form.querySelector(`[name="${name}"]`);
    return (el && String(el.value || "").trim()) || "";
  }

  // Netlify encode helper (application/x-www-form-urlencoded)
  function encodeForm(formEl) {
    const data = new URLSearchParams();
    new FormData(formEl).forEach((value, key) => data.append(key, value));
    return data.toString();
  }

  // Success modal
  function openModal() {
    const overlay = document.getElementById("modalOverlay");
    const closeBtn = document.getElementById("modalClose");
    if (!overlay) return;

    overlay.style.display = "flex";
    overlay.setAttribute("aria-hidden", "false");

    function close() {
      overlay.style.display = "none";
      overlay.setAttribute("aria-hidden", "true");
      document.removeEventListener("keydown", onKey);
    }

    function onKey(e) {
      if (e.key === "Escape") close();
    }

    overlay.addEventListener(
      "click",
      (e) => {
        if (e.target === overlay) close();
      },
      { once: true }
    );

    if (closeBtn) closeBtn.addEventListener("click", close, { once: true });
    document.addEventListener("keydown", onKey);

    if (closeBtn) closeBtn.focus();
  }



  form.addEventListener("submit", async (e) => {
    hide(noticeOk);
    hide(noticeErr);

    // Basic client-side required checks
    const must = ["name", "phone", "email", "address", "city", "service_type", "frequency"];
    const missing = must.filter((n) => !requiredValue(n));

    const consent = form.querySelector('[name="consent"]');
    if (!consent || !consent.checked) missing.push("consent");

    if (missing.length) {
      e.preventDefault();
      if (noticeErr) {
        noticeErr.textContent =
          "Please complete all required fields and accept the consent checkbox.";
        show(noticeErr);
      }
      return;
    }

    // Always submit via fetch to Netlify Forms, no redirect, no mailto
    e.preventDefault();

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Sending...";
    }

    try {
      const res = await fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: encodeForm(form),
      });

      if (!res.ok) throw new Error("Submission failed.");

      form.reset();
      openModal();
    } catch (err) {
      if (noticeErr) {
        noticeErr.textContent = "We couldn’t send your request. Please try again. For help, call (650) 425-0708.";
        show(noticeErr);
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = "Request a quote";
      }
    }
  });
})();
