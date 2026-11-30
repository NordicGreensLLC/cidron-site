/**
 * Cidron contact form — posts to Web3Forms as JSON.
 * Reads the access key from the hidden form field. Do not log the payload.
 */
(function () {
  var ENDPOINT = "https://api.web3forms.com/submit";
  var form = document.getElementById("cidron-contact-form");
  if (!form) return;

  var statusEl = form.querySelector("[data-contact-status]");
  var submitBtn = form.querySelector("[type='submit']");
  var goalSelect = form.querySelector("[name='goal']");
  var goalMoreWrap = form.querySelector(".goal-more");

  function str(value) {
    return value == null ? "" : String(value).trim();
  }

  function setStatus(type, message) {
    if (!statusEl) return;
    statusEl.hidden = false;
    statusEl.setAttribute("data-state", type || "");
    statusEl.textContent = message;
  }

  function setBusy(busy) {
    if (submitBtn) {
      submitBtn.disabled = !!busy;
      submitBtn.textContent = busy ? "Sending…" : "Send it over";
    }
    form.setAttribute("aria-busy", busy ? "true" : "false");
  }

  function showThanks() {
    setStatus(
      "ok",
      "Thanks — I got your message and I'll be in touch. If you need me another way, I'm at CidronDesigns@gmail.com."
    );
    form.reset();
    if (goalMoreWrap) goalMoreWrap.hidden = true;
  }

  function normalizeWebsite(value) {
    var url = str(value);
    if (!url) return "";
    if (/^\s*(javascript|data|vbscript|file):/i.test(url)) return "";
    if (!/^[a-z][a-z0-9+.-]*:/i.test(url)) url = "https://" + url;
    return url;
  }

  function goalAnswer(goal, more) {
    goal = str(goal);
    more = str(more);
    if (goal && more) return goal + " — " + more;
    return goal || more;
  }

  function toggleGoalMore() {
    if (!goalMoreWrap || !goalSelect) return;
    goalMoreWrap.hidden = goalSelect.value !== "Something else";
  }

  if (goalSelect) {
    goalSelect.addEventListener("change", toggleGoalMore);
    toggleGoalMore();
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    setStatus("", "");

    if (!form.reportValidity()) return;

    var data = new FormData(form);
    var name = str(data.get("name"));
    var email = str(data.get("email"));
    var phone = str(data.get("phone"));
    var business = str(data.get("business"));
    var website = normalizeWebsite(data.get("website"));
    var goal = goalAnswer(data.get("goal"), data.get("goal_more"));
    var timeline = str(data.get("timeline"));
    var budget = str(data.get("budget"));
    var key = str(data.get("access_key"));

    if (!name || !email || !phone || !business) {
      setStatus("error", "Please fill in your name, email, phone, and a bit about your business.");
      return;
    }
    if (key.length < 20) {
      setStatus("error", "The form is not connected yet. Please email CidronDesigns@gmail.com.");
      return;
    }

    // Question-shaped keys so the Web3Forms email reads as Q&A.
    var payload = {
      access_key: key,
      subject: "New Cidron contact from " + name.replace(/\n/g, " "),
      from_name: "Cidron website",
      replyto: email,
      botcheck: str(data.get("botcheck")),
      Name: name,
      Email: email,
      Phone: phone,
      "Tell me about your business": business
    };
    if (website) payload["Do you have a current website?"] = website;
    if (goal) payload["What's the main thing you want your site to do?"] = goal;
    if (timeline) payload["When are you hoping to have it done?"] = timeline;
    if (budget) payload["Do you have a rough budget in mind?"] = budget;

    setBusy(true);
    fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify(payload)
    })
      .then(function (res) {
        return res.json().then(function (json) {
          return { ok: res.ok, json: json };
        }).catch(function () {
          return { ok: res.ok, json: null };
        });
      })
      .then(function (result) {
        var json = result.json || {};
        if (json.success === true || (result.ok && json.success !== false)) {
          showThanks();
          return;
        }
        setStatus(
          "error",
          json.message || "Something went wrong. Please try again, or email CidronDesigns@gmail.com."
        );
      })
      .catch(function () {
        setStatus(
          "error",
          "Something went wrong. Please try again, or email CidronDesigns@gmail.com."
        );
      })
      .then(function () {
        setBusy(false);
      });
  });
})();
