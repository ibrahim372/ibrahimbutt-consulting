/* IHB Consulting: site behaviour. No libraries.
   Edit the constants below to switch on analytics and ad conversion tracking. */

(function () {
  "use strict";

  // 1. Tracking. Leave empty until you have created the accounts.
  var GA_MEASUREMENT_ID = "";   // Google Analytics 4, for example "G-XXXXXXXXXX"
  var ADS_CONVERSION = "";      // Google Ads conversion, for example "AW-123456789/AbCdEfGhIjK"

  var gtagReady = false;
  function loadGoogleTag() {
    var id = GA_MEASUREMENT_ID || (ADS_CONVERSION ? ADS_CONVERSION.split("/")[0] : "");
    if (!id) return;
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(id);
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    if (GA_MEASUREMENT_ID) window.gtag("config", GA_MEASUREMENT_ID);
    if (ADS_CONVERSION) window.gtag("config", ADS_CONVERSION.split("/")[0]);
    gtagReady = true;
  }

  function track(eventName, params) {
    if (gtagReady && window.gtag) window.gtag("event", eventName, params || {});
  }
  function trackLeadConversion() {
    track("generate_lead");
    if (gtagReady && ADS_CONVERSION) window.gtag("event", "conversion", { send_to: ADS_CONVERSION });
  }

  loadGoogleTag();

  // 2. Footer year.
  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  // 3. Click tracking for direct contact links.
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a[data-track]") : null;
    if (!a) return;
    track("contact_click", { method: a.getAttribute("data-track") });
    if (a.getAttribute("data-track") === "whatsapp") trackLeadConversion();
  });

  // 4. Hero trace: tabs plus one hop-by-hop reveal.
  var trace = document.querySelector(".trace");
  if (trace) {
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var tabs = Array.prototype.slice.call(trace.querySelectorAll('[role="tab"]'));
    var panels = Array.prototype.slice.call(trace.querySelectorAll('[role="tabpanel"]'));

    var play = function () {
      if (reduce) return;
      trace.classList.remove("is-playing");
      void trace.offsetWidth; // restart the animation
      trace.classList.add("is-playing");
    };

    var select = function (tab, focus) {
      tabs.forEach(function (t, i) {
        var on = t === tab;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        panels[i].hidden = !on;
      });
      if (focus) tab.focus();
      play();
    };

    tabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () { select(tab, false); });
      tab.addEventListener("keydown", function (e) {
        var next = null;
        if (e.key === "ArrowRight") next = tabs[(i + 1) % tabs.length];
        if (e.key === "ArrowLeft") next = tabs[(i - 1 + tabs.length) % tabs.length];
        if (e.key === "Home") next = tabs[0];
        if (e.key === "End") next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); select(next, true); }
      });
    });

    play();
  }

  // 5. Contact form.
  var form = document.getElementById("contact-form");
  if (form) {
    var status = document.getElementById("form-status");
    var service = form.querySelector('[name="service"]');
    var wanted = new URLSearchParams(window.location.search).get("service");
    if (service && wanted) {
      Array.prototype.forEach.call(service.options, function (o) {
        if (o.value === wanted) service.value = wanted;
      });
    }

    var say = function (text, state) {
      status.textContent = text;
      status.setAttribute("data-state", state);
    };

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (form.querySelector('[name="_gotcha"]').value) return; // spam trap

      var data = new FormData(form);
      var notConnected = form.action.indexOf("YOUR_FORM_ID") !== -1;

      if (notConnected) {
        // Fallback until a form service is connected: open the visitor's email app.
        var body = "Name: " + data.get("name") + "\nCompany: " + (data.get("company") || "") +
          "\nInterested in: " + data.get("service") + "\n\n" + data.get("message");
        window.location.href = "mailto:hello@example.com?subject=" +
          encodeURIComponent("Enquiry from the website") + "&body=" + encodeURIComponent(body);
        say("Your email app should open with the message ready to send.", "ok");
        return;
      }

      say("Sending...", "ok");
      fetch(form.action, { method: "POST", body: data, headers: { Accept: "application/json" } })
        .then(function (res) {
          if (!res.ok) throw new Error("bad status");
          form.reset();
          say("Message sent. Expect a reply within two working days.", "ok");
          trackLeadConversion();
        })
        .catch(function () {
          say("The message did not send. Email hello@example.com or use WhatsApp instead.", "error");
        });
    });
  }
})();
