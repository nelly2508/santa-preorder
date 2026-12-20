(function () {
  const form = document.getElementById("waitlist-form");
  const status = document.getElementById("waitlist-status");
  const errorBox = document.getElementById("waitlist-error");
  const submit = document.getElementById("waitlist-submit");
  const pathField = document.getElementById("waitlist-path");
  const marketField = document.getElementById("waitlist-market");
  if (!form) return;

  const pagePath = document.body.getAttribute("data-path") || window.location.pathname || "/";
  const pageMarket = document.body.getAttribute("data-market") === "us" ? "us" : "uk";
  if (pathField) pathField.value = pagePath;
  if (marketField) marketField.value = pageMarket;

  function showError(message) {
    if (!errorBox) return;
    errorBox.hidden = false;
    errorBox.textContent = message;
  }

  function clearError() {
    if (!errorBox) return;
    errorBox.hidden = true;
    errorBox.textContent = "";
  }

  function showDone(message) {
    if (status) {
      status.hidden = false;
      status.textContent = message;
    }
    form.hidden = true;
  }

  const params = new URLSearchParams(window.location.search);
  if (params.get("joined") === "1") {
    showDone("You're on the list. Thank you. We will email you when Santa's workshop opens for Christmas 2027.");
  } else if (params.get("joined") === "already") {
    showDone("You're already on the 2027 list. Thank you. We will email you when ordering opens.");
  } else if (params.get("error") === "email") {
    showError("Please enter an email address we can write to.");
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    clearError();
    const email = String((form.elements.email && form.elements.email.value) || "").trim();
    const firstName = String((form.elements.firstName && form.elements.firstName.value) || "").trim();
    const company = String((form.elements.company && form.elements.company.value) || "").trim();
    if (!email || email.indexOf("@") < 1) {
      showError("Please enter an email address we can write to.");
      if (form.elements.email) form.elements.email.focus();
      return;
    }
    if (submit) submit.disabled = true;
    fetch("/api/waitlist", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        email: email,
        firstName: firstName,
        company: company,
        path: pagePath,
        market: pageMarket,
      }),
    }).then(function (response) {
      return response.json().then(function (body) {
        return { ok: response.ok, status: response.status, body: body || {} };
      }).catch(function () {
        return { ok: response.ok, status: response.status, body: {} };
      });
    }).then(function (result) {
      if (result.body && result.body.already) {
        showDone("You're already on the 2027 list. Thank you. We will email you when ordering opens.");
        return;
      }
      if (result.ok && result.body && result.body.ok) {
        showDone("You're on the list. Thank you. We will email you when Santa's workshop opens for Christmas 2027.");
        return;
      }
      if (result.status === 429) {
        showError("The list is busy just now. Please try again in a moment.");
        return;
      }
      showError((result.body && result.body.error) || "Please enter an email address we can write to.");
    }).catch(function () {
      showError("We could not save that just now. Please try again.");
    }).then(function () {
      if (submit) submit.disabled = false;
    });
  });
})();
