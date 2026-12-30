/* ============================================================
   AI Framework — Billing UI (Phase 5, Step B)
   Pricing buttons are direct Stripe payment links.
   No sign-in gate, no fake checkout, ever.
   ============================================================ */
(function () {
  "use strict";

  var PLAN_PRICES = { pro: "29", business: "99", agency: "299" };
  var PLAN_LINKS = { pro: "https://buy.stripe.com/14A9ATeajaYdbSY1BH0Jq0i", business: "https://buy.stripe.com/3cI14naY71nD8GMgwB0Jq0h", agency: "https://buy.stripe.com/aFa6oH5DN8Q53msgwB0Jq0g" };

  function addManageButton(auth) {
    if (!auth.user || !auth.plan || auth.plan === "free") return;
    var note = document.querySelector(".pricing-note");
    if (!note || document.querySelector("[data-manage-billing]")) return;
    var b = document.createElement("button");
    b.setAttribute("data-manage-billing", "1");
    b.className = "btn btn-secondary btn-sm";
    b.textContent = "Manage subscription";
    b.style.marginBottom = "12px";
    b.addEventListener("click", function () {
      b.disabled = true;
      b.textContent = "Opening…";
      fetch("/api/v1/billing/portal", { method: "POST", credentials: "same-origin" })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (j.url) location.href = j.url;
          else { b.disabled = false; b.textContent = "Manage subscription"; }
        })
        .catch(function () { b.disabled = false; b.textContent = "Manage subscription"; });
    });
    note.parentNode.insertBefore(b, note);
  }

  function init() {
    document.querySelectorAll("[data-plan-checkout]").forEach(function (btn) {
      var plan = btn.getAttribute("data-plan-checkout");
      if (PLAN_LINKS[plan]) btn.setAttribute("href", PLAN_LINKS[plan]);
    });
    if (!window.AFAuth) return;
    window.AFAuth.me().then(function (auth) {
      if (auth) addManageButton(auth);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
