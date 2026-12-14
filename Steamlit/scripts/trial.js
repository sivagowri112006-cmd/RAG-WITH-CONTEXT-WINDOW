/*
 * Trial Chat Pass Booking Form Validation & Submission (trial.html)
 * Validates inline on blur and submit, focuses first error, and renders success state.
 */
const form = document.getElementById("trial-form");
if (form) {
  const kidInput = document.getElementById("kid_name");
  const buddySelect = document.getElementById("buddy");
  const topicInput = document.getElementById("topic");
  const parentCheck = document.getElementById("parent_ok");
  const liveBox = document.getElementById("trial-live");
  const successCard = document.getElementById("trial-success");
  const launchLink = document.getElementById("trial-launch");
  const passDetails = document.getElementById("trial-pass-details");

  const validators = {
    kid_name: (v) => (v.trim().length >= 2 ? "" : "Please enter a nickname with at least 2 letters."),
    buddy: (v) => (v ? "" : "Please pick one of our four buddies."),
    topic: (v) => (v.trim().length >= 3 ? "" : "Tell us a fun topic or question (at least 3 letters)."),
    parent_ok: (_v, el) => (el.checked ? "" : "Ask a grown-up to tick the safe-chat permission box."),
  };

  function showError(fieldId, msg) {
    const input = document.getElementById(fieldId);
    const errEl = document.getElementById(`err-${fieldId}`);
    if (errEl) errEl.textContent = msg;
    if (input) input.setAttribute("aria-invalid", msg ? "true" : "false");
    return Boolean(msg);
  }

  function validateField(el) {
    const fn = validators[el.id];
    if (!fn) return false;
    const msg = fn(el.value || "", el);
    return showError(el.id, msg);
  }

  [kidInput, buddySelect, topicInput, parentCheck].forEach((el) => {
    el?.addEventListener("blur", () => validateField(el));
    el?.addEventListener("change", () => validateField(el));
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fields = [kidInput, buddySelect, topicInput, parentCheck];
    let firstInvalid = null;

    fields.forEach((el) => {
      const hasErr = validateField(el);
      if (hasErr && !firstInvalid) firstInvalid = el;
    });

    if (firstInvalid) {
      liveBox.textContent = "Please check the highlighted field before continuing.";
      firstInvalid.focus();
      return;
    }

    const silliness = form.querySelector('input[name="silliness"]:checked')?.value || "Super Goofy";
    liveBox.textContent = "Preparing your buddy pass...";

    try {
      const res = await fetch("/api/trial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kid_name: kidInput.value.trim(),
          buddy: buddySelect.value,
          silliness,
          topic: topicInput.value.trim(),
          parent_ok: parentCheck.checked,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const firstKey = Object.keys(data.errors || {})[0];
        if (firstKey) {
          showError(firstKey, data.errors[firstKey]);
          document.getElementById(firstKey)?.focus();
        }
        liveBox.textContent = "Please fix the form details and try again.";
        return;
      }

      const b = data.booking;
      form.hidden = true;
      successCard.hidden = false;
      passDetails.textContent = `${b.id}: ${b.kid_name} is paired with ${b.buddy} (${b.silliness} mode) to explore "${b.topic}".`;
      const qs = new URLSearchParams({
        buddy: b.buddy,
        silliness: b.silliness,
        topic: b.topic,
        kid: b.kid_name,
      });
      launchLink.href = `/index.html?${qs.toString()}#studio`;
      liveBox.textContent = "Buddy pass ready!";
    } catch {
      liveBox.textContent = "Could not reach the local server. Make sure python server.py is running.";
    }
  });
}
