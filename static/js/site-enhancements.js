(function () {
  "use strict";

  var SITE = "https://ai-framework.io";
  var SAVED_KEY = "ai_fw_saved_tools";
  var SOCIAL_IMAGE = SITE + "/social-card.png";
  var PROMPT_LAB_URL = "/promptlab"; // the live route (no dash)

  function text(element) {
    return (element && element.textContent ? element.textContent : "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function slugToTitle(slug) {
    return (slug || "")
      .split("-")
      .filter(Boolean)
      .map(function (part) {
        return part.charAt(0).toUpperCase() + part.slice(1);
      })
      .join(" ");
  }

  function upsertMeta(selector, attributes) {
    var element = document.head.querySelector(selector);
    if (!element) {
      element = document.createElement("meta");
      document.head.appendChild(element);
    }
    Object.keys(attributes).forEach(function (key) {
      var value = String(attributes[key]);
      if (element.getAttribute(key) !== value) {
        element.setAttribute(key, value);
      }
    });
  }

  function upsertCanonical(url) {
    var canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    if (canonical.getAttribute("href") !== url) {
      canonical.setAttribute("href", url);
    }
  }

  function setMetadata(title, description, canonical, type) {
    if (!title || !description || !canonical) return;

    if (document.title !== title) {
      document.title = title;
    }
    upsertCanonical(canonical);
    upsertMeta('meta[name="description"]', {
      name: "description",
      content: description.slice(0, 165),
    });
    upsertMeta('meta[property="og:title"]', {
      property: "og:title",
      content: title,
    });
    upsertMeta('meta[property="og:description"]', {
      property: "og:description",
      content: description.slice(0, 200),
    });
    upsertMeta('meta[property="og:url"]', {
      property: "og:url",
      content: canonical,
    });
    upsertMeta('meta[property="og:type"]', {
      property: "og:type",
      content: type || "website",
    });
    upsertMeta('meta[property="og:image"]', {
      property: "og:image",
      content: SOCIAL_IMAGE,
    });
    upsertMeta('meta[name="twitter:title"]', {
      name: "twitter:title",
      content: title,
    });
    upsertMeta('meta[name="twitter:description"]', {
      name: "twitter:description",
      content: description.slice(0, 200),
    });
    upsertMeta('meta[name="twitter:image"]', {
      name: "twitter:image",
      content: SOCIAL_IMAGE,
    });
  }

  function improveRouteMetadata() {
    var path = window.location.pathname.replace(/\/+$/, "") || "/";
    var h1 = document.querySelector("main h1, .page-container h1, .clarity-hero h1");
    var heading = text(h1);
    var descriptionElement = document.querySelector(
      ".tool-page-desc, .hero-sub, .clarity-sub, .page-container > .muted",
    );
    var description = text(descriptionElement);

    if (path === "/") {
      setMetadata(
        "AI Framework — Find the Right AI Tools & Build a Working Stack",
        "Find the right AI tools, compare the tradeoffs, and build a practical AI stack for your exact goal. Explore 11,977 indexed tools and step-by-step frameworks.",
        SITE + "/",
        "website",
      );
      return;
    }

    if (path.indexOf("/tool/") === 0 && heading) {
      setMetadata(
        heading + ": Features, Pricing & Alternatives | AI Framework",
        description ||
          "See what " +
            heading +
            " does, who it is best for, how it is priced, and which AI tools are its closest alternatives.",
        SITE + path,
        "article",
      );
      return;
    }

    if (path.indexOf("/category/") === 0 && heading) {
      var count = text(document.querySelector(".result-count"));
      setMetadata(
        heading + " AI Tools — Compare the Best Options | AI Framework",
        "Compare " +
          (count ? count + " in " : "") +
          heading +
          ". Filter by price, features, verification status, and use case to find the right AI tool.",
        SITE + path,
        "website",
      );
      return;
    }

    if (path.indexOf("/alternatives/") === 0 && heading) {
      setMetadata(
        heading + " | AI Framework",
        description ||
          "Compare closely related AI tools, pricing models, and capabilities before choosing the right option.",
        SITE + path,
        "article",
      );
      return;
    }

    var routeMetadata = {
      "/browse": [
        "Browse 11,977 AI Tools by Category | AI Framework",
        "Browse the complete AI Framework directory by category, use case, price, verification status, and platform.",
      ],
      "/discover": [
        "Discover Useful, New & Under-the-Radar AI Tools | AI Framework",
        "Explore editor picks, hidden gems, beginner-friendly tools, operator stacks, and practical AI discoveries.",
      ],
      "/promptlab": [
        "Prompt Lab — Fix Your Prompt Free | AI Framework",
        "Type your rough idea and watch it become a real prompt. Free AI dictionary and word upgrades included.",
      ],
      "/submit": [
        "Submit an AI Tool for Editorial Review | AI Framework",
        "Submit an AI product, service, agent, or resource for consideration in the AI Framework directory.",
      ],
      "/contact": [
        "Contact AI Framework",
        "Contact AI Framework about corrections, partnerships, editorial questions, or custom AI framework services.",
      ],
      "/disclosure": [
        "Editorial & Affiliate Disclosure | AI Framework",
        "Learn how AI Framework reviews tools, labels sponsored placements, and uses affiliate links.",
      ],
      "/advanced": [
        "Advanced AI Tools — Legal and Responsible Use | AI Framework",
        "Browse advanced AI tools with fewer restrictions. Legal, ethical, and responsible use is required.",
      ],
    };

    if (routeMetadata[path]) {
      setMetadata(
        routeMetadata[path][0],
        routeMetadata[path][1],
        SITE + path,
        "website",
      );
    }
  }

  function addNavigationLinks() {
    var nav = document.querySelector('.nav-links');
    if (!nav) return;
    nav.id = 'framework-navigation';
    nav.setAttribute('aria-label', 'Main navigation');
    var items = [['/build-my-framework/', 'Build a framework'], ['/promptlab', 'Prompt Lab'], ['/tutorials/', 'Tutorials']];
    items.forEach(function (item) {
      if (!nav.querySelector('a[href="' + item[0] + '"]')) {
        var link = document.createElement('a');
        link.href = item[0]; link.textContent = item[1]; nav.appendChild(link);
      }
    });
    var home = nav.querySelector('a[href="/"]');
    if (home && home.textContent === 'Tree') home.textContent = 'Home';
    Array.prototype.forEach.call(nav.querySelectorAll('a[href]'), function (link) {
      var active = link.getAttribute('href').replace(/\/+$/, '') === window.location.pathname.replace(/\/+$/, '');
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    var parent = nav.parentElement;
    if (!parent.querySelector('.framework-menu-toggle')) {
      var toggle = document.createElement('button');
      toggle.type = 'button'; toggle.className = 'framework-menu-toggle';
      toggle.textContent = 'Menu'; toggle.setAttribute('aria-controls', nav.id);
      toggle.setAttribute('aria-expanded', 'false');
      function close() { toggle.setAttribute('aria-expanded', 'false'); nav.classList.remove('is-open'); }
      toggle.addEventListener('click', function () {
        var open = toggle.getAttribute('aria-expanded') !== 'true';
        toggle.setAttribute('aria-expanded', String(open)); nav.classList.toggle('is-open', open);
      });
      nav.addEventListener('click', function (event) { if (event.target.closest('a')) close(); });
      document.addEventListener('keydown', function (event) { if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { close(); toggle.focus(); } });
      parent.insertBefore(toggle, nav);
    }
  }

  function improveHomepage() {
    if (window.location.pathname !== "/" && window.location.pathname !== "/tree")
      return;

    var hero = document.querySelector(".clarity-hero");
    if (!hero || hero.getAttribute("data-framework-updated") === "true") return;

    var title = hero.querySelector(".clarity-title");
    var subtitle = hero.querySelector(".clarity-sub");
    var actions = hero.querySelector(".clarity-actions");
    if (!title || !subtitle || !actions) return;

    hero.setAttribute("data-framework-updated", "true");
    title.textContent = "Stop collecting AI tools. Build a working AI system.";
    subtitle.textContent =
      "Tell us the result you want. AI Framework helps you find the right tools, compare the tradeoffs, and turn them into a practical step-by-step stack.";

    if (!actions.querySelector('[href="/build-my-framework/"]')) {
      var builder = document.createElement("a");
      builder.href = "/build-my-framework/";
      builder.className = "clarity-link primary framework-hero-link";
      builder.textContent = "Build My Framework →";
      actions.insertBefore(builder, actions.firstChild);
    }

    // One primary CTA above the fold. The Prompt Lab hint already lives next
    // to the search bar (see addSearchHint), so the rest of the hero actions
    // (category anchor, playbooks link, map toggle) are hidden via CSS.
  }

  // Nav: Browse Tools, Build My Framework, Prompt Lab, Playbooks, and the
  // remaining links and fixes the "Directory" label text.
  function simplifyNav() {
    var browseLink = document.querySelector('.nav-links > a[href="/browse"]');
    if (!browseLink || browseLink.getAttribute("data-framework-relabeled") === "true")
      return;

    var relabeled = false;
    Array.prototype.forEach.call(browseLink.childNodes, function (node) {
      if (node.nodeType === 3 && node.textContent.trim() === "Directory") {
        node.textContent = " Browse Tools";
        relabeled = true;
      }
    });
    if (relabeled) browseLink.setAttribute("data-framework-relabeled", "true");
  }

  // Homepage: cap category tiles to 8 (CSS) and relabel the overflow link.
  function simplifyCategoryBrowse() {
    if (window.location.pathname !== "/" && window.location.pathname !== "/tree")
      return;

    var seeAll = document.querySelector(".cat-browse-all");
    if (seeAll && seeAll.getAttribute("data-framework-relabeled") !== "true") {
      seeAll.setAttribute("data-framework-relabeled", "true");
      seeAll.textContent = "Browse all categories →";
    }
  }

  function addSearchHint() {
    if (window.location.pathname !== "/" && window.location.pathname !== "/browse")
      return;

    // On the homepage the hero has its own prominent search box
    // (.clarity-search); that's the one "search bar" the task is about, not
    // the smaller persistent one in the site header.
    var input =
      document.querySelector('.clarity-search input[placeholder*="earch"]') ||
      document.querySelector('input[type="search"], input[placeholder*="earch"]');
    if (!input) return;

    var anchorPoint = input.closest("form") || input.parentElement;
    if (!anchorPoint || anchorPoint.getAttribute("data-promptlab-hint") === "true")
      return;
    if (document.querySelector(".promptlab-search-hint")) return;

    anchorPoint.setAttribute("data-promptlab-hint", "true");
    var hint = document.createElement("div");
    hint.className = "promptlab-search-hint";
    hint.style.cssText = "margin-top:8px;font-size:14px;opacity:.85";
    hint.innerHTML =
      'Not sure what to type? <a href="' +
      PROMPT_LAB_URL +
      '" style="text-decoration:underline;text-underline-offset:3px;color:inherit">Fix your prompt free \u2192</a>';
    anchorPoint.insertAdjacentElement("afterend", hint);
  }

  function removeEmptySocialProof() {
    Array.prototype.forEach.call(
      document.querySelectorAll(".supp-col"),
      function (column) {
        if (/No click data yet/i.test(text(column))) {
          column.style.display = "none";
          column.setAttribute("aria-hidden", "true");
        }
      },
    );

    Array.prototype.forEach.call(
      document.querySelectorAll(".side-block"),
      function (block) {
        var blockText = text(block);
        if (
          (/Total clicks/i.test(blockText) && /Total clicks\s*0$/i.test(blockText)) ||
          (/Rating/i.test(blockText) && /Not yet rated/i.test(blockText))
        ) {
          block.style.display = "none";
          block.setAttribute("aria-hidden", "true");
        }
      },
    );
  }

  function getSavedTools() {
    try {
      var saved = JSON.parse(localStorage.getItem(SAVED_KEY) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch (error) {
      return [];
    }
  }

  function setSavedTools(tools) {
    try { localStorage.setItem(SAVED_KEY, JSON.stringify(tools)); return true; }
    catch (error) { return false; }
  }

  function enhanceToolPage() {
    var match = window.location.pathname.match(/^\/tool\/([^/]+)/);
    if (!match) return;

    var slug = match[1];
    var heading = document.querySelector(".tool-page-title h1");
    var pageHead = document.querySelector(".tool-page-head");
    if (!heading || !pageHead) return;

    // "← All tools" — the way back (friend-test fix #3)
    if (!pageHead.querySelector(".framework-back-link")) {
      var back = document.createElement("a");
      back.href = "/";
      back.className = "framework-back-link";
      back.textContent = "\u2190 All tools";
      back.style.cssText =
        "display:inline-block;margin:0 0 10px;font-size:14px;opacity:.75;color:inherit;text-decoration:none";
      pageHead.insertBefore(back, pageHead.firstChild);
    }

    if (!pageHead.querySelector(".framework-tool-actions")) {
      var actions = document.createElement("div");
      actions.className = "framework-tool-actions";

      var saveButton = document.createElement("button");
      saveButton.type = "button";
      saveButton.className = "pill-btn lg framework-save-btn";

      function renderSaveState() {
        var isSaved = getSavedTools().some(function (tool) {
          return tool.slug === slug;
        });
        saveButton.textContent = isSaved ? "\u2713 Saved" : "\uFF0B Save tool";
        saveButton.classList.toggle("is-saved", isSaved);
        saveButton.setAttribute("aria-pressed", String(isSaved));
      }

      saveButton.addEventListener("click", function () {
        var saved = getSavedTools();
        var index = saved.findIndex(function (tool) {
          return tool.slug === slug;
        });
        if (index >= 0) {
          saved.splice(index, 1);
        } else {
          saved.push({ slug: slug, name: text(heading) || slugToTitle(slug) });
        }
        if (!setSavedTools(saved)) { saveButton.textContent = "Storage unavailable"; return; }
        renderSaveState();
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({
          event: index >= 0 ? "tool_unsaved" : "tool_saved",
          tool_slug: slug,
        });
      });

      var stackLink = document.createElement("a");
      stackLink.href = "/build-my-framework/?tool=" + encodeURIComponent(slug);
      stackLink.className = "pill-btn lg";
      stackLink.textContent = "Build a stack with this tool";

      actions.appendChild(saveButton);
      actions.appendChild(stackLink);
      pageHead.appendChild(actions);
      renderSaveState();
    }

    // Prominent "Visit [Tool] ↗" button (friend-test fix #2)
    var actionsEl = pageHead.querySelector(".framework-tool-actions");
    if (actionsEl && !actionsEl.querySelector(".framework-visit-btn")) {
      var visitTarget =
        document.querySelector(
          '.tool-page-main a[href^="/go/"], .tool-page-head a[href^="/go/"], .tool-page a[href^="/go/"]',
        ) ||
        Array.prototype.filter.call(
          document.querySelectorAll(
            ".tool-page-main a[href], .tool-page-head a[href], .tool-page a[href], main a[href]",
          ),
          function (a) {
            var href = a.getAttribute("href") || "";
            return (
              /visit/i.test(text(a)) ||
              (a.getAttribute("target") === "_blank" && /^https?:/i.test(href))
            );
          },
        )[0];

      if (visitTarget) {
        var visitHref = visitTarget.getAttribute("href");
        var visit = document.createElement("a");
        visit.href = visitHref;
        if (/^https?:/i.test(visitHref)) {
          visit.target = "_blank";
          visit.rel = "noopener";
        }
        visit.className = "pill-btn lg primary framework-visit-btn";
        visit.style.cssText = "font-weight:600";
        visit.textContent =
          "Visit " + (text(heading) || slugToTitle(slug)) + " \u2197";
        actionsEl.insertBefore(visit, actionsEl.firstChild);
      }
    }

    var main = document.querySelector(".tool-page-main");
    if (main && !main.querySelector(".framework-trust-note")) {
      var about = main.querySelector("p");
      if (about) {
        var note = document.createElement("div");
        note.className = "framework-trust-note";
        note.innerHTML =
          "<strong>Editorial note:</strong> Features and pricing can change. Confirm important details on the tool\u2019s official website before purchasing.";
        about.insertAdjacentElement("afterend", note);
      }
    }
  }

  // Fallback for the dead "Create a framework" CTA (friend-test fix #1):
  // if something that *says* it opens the framework builder is clicked but
  // isn't a real link, send the user there anyway.
  function fixDeadFrameworkCta() {
    if (
      document.documentElement.getAttribute("data-framework-cta-fix") === "true"
    )
      return;
    document.documentElement.setAttribute("data-framework-cta-fix", "true");

    document.addEventListener("click", function (event) {
      var target = event.target;
      if (!target || !target.closest) return;
      if (target.closest("a[href]")) return; // real links work fine

      var candidate = target.closest(
        "button, [role='button'], .clarity-link, .pill-btn, span, div",
      );
      if (!candidate) return;

      var label = text(candidate);
      if (!label || label.length > 40) return;
      if (/^(create|build)( a| my| your)? (ai )?framework/i.test(label)) {
        window.location.href = "/build-my-framework/";
      }
    });
  }

  function trackUsefulActions() {
    if (document.documentElement.getAttribute("data-framework-tracking") === "true")
      return;
    document.documentElement.setAttribute("data-framework-tracking", "true");

    document.addEventListener("click", function (event) {
      var link = event.target.closest && event.target.closest("a[href]");
      if (!link) return;

      var href = link.getAttribute("href") || "";
      if (href.indexOf("/go/") === 0) {
        var slug = href.split("/go/")[1].split("?")[0];
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({
          event: "outbound_tool_click",
          tool_slug: slug,
          source_path: window.location.pathname,
        });
      } else if (
        link.classList.contains("framework-visit-btn") &&
        /^https?:/i.test(href)
      ) {
        var toolMatch = window.location.pathname.match(/^\/tool\/([^/]+)/);
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({
          event: "outbound_tool_click",
          tool_slug: toolMatch ? toolMatch[1] : "unknown",
          source_path: window.location.pathname,
        });
      }

      if (href.indexOf("/build-my-framework") === 0) {
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({
          event: "framework_builder_opened",
          source_path: window.location.pathname,
        });
      }

      if (href === PROMPT_LAB_URL) {
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({
          event: "promptlab_opened",
          source_path: window.location.pathname,
        });
      }
    });

    document.addEventListener("submit", function (event) {
      var form = event.target;
      if (
        form &&
        (form.getAttribute("name") === "newsletter" ||
          form.classList.contains("nl-form"))
      ) {
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({
          event: "newsletter_signup",
          source_path: window.location.pathname,
        });
      }
    });
  }

  var approvedAffiliateLinks = {};
  // Affiliate config normalization: a plain URL string entry is an approved
  // affiliate link; an object entry counts only with approved:true
  // (approved:false never labels). Keep in sync with exporter/redirects.
  function isApprovedAffiliate(entry) {
    if (typeof entry === 'string') return entry.trim().length > 0;
    return !!(entry && typeof entry === 'object' && entry.approved === true);
  }
  function labelConfiguredAffiliateLinks() {
    Array.prototype.forEach.call(document.querySelectorAll('a[href^="/go/"]'), function (link) {
      var slug = (link.getAttribute('href').split('/go/')[1] || '').split(/[?#/]/)[0];
      if (!isApprovedAffiliate(approvedAffiliateLinks[slug]) || link.getAttribute('data-affiliate-labeled') === 'true') return;
      link.setAttribute('data-affiliate-labeled', 'true');
      link.setAttribute('rel', 'sponsored nofollow noopener');
      var note = document.createElement('span');
      note.className = 'framework-affiliate-note';
      note.textContent = 'Affiliate link · We may earn a commission if you buy through this link, at no extra cost to you.';
      link.insertAdjacentElement('afterend', note);
    });
  }
  fetch('/data/affiliate-links.json').then(function (response) {
    if (!response.ok) return null;
    return response.json();
  }).then(function (config) {
    if (!config || !config.links) return;
    approvedAffiliateLinks = config.links;
    labelConfiguredAffiliateLinks();
  }).catch(function () { /* The directory remains usable if the optional config is unavailable. */ });

  function applyEnhancements() {
    addNavigationLinks();
    labelConfiguredAffiliateLinks();
    simplifyNav();
    improveHomepage();
    simplifyCategoryBrowse();
    addSearchHint();
    removeEmptySocialProof();
    enhanceToolPage();
    improveRouteMetadata();
    fixDeadFrameworkCta();
    trackUsefulActions();
  }

  // Re-apply on client-side navigation — the site is a single-page app,
  // so route changes re-render the page without reloading this script.
  function hookSpaNavigation() {
    if (window.__fwNavHooked) return;
    window.__fwNavHooked = true;

    function onNavigate() {
      applyEnhancements();
      [150, 450, 1000, 2000].forEach(function (ms) {
        window.setTimeout(applyEnhancements, ms);
      });
    }

    ["pushState", "replaceState"].forEach(function (methodName) {
      var original = history[methodName];
      if (typeof original !== "function") return;
      history[methodName] = function () {
        var result = original.apply(this, arguments);
        onNavigate();
        return result;
      };
    });
    window.addEventListener("popstate", onNavigate);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", applyEnhancements);
  } else {
    applyEnhancements();
  }
  hookSpaNavigation();

  var attempts = 0;
  var timer = window.setInterval(function () {
    applyEnhancements();
    attempts += 1;
    if (attempts >= 30) window.clearInterval(timer);
  }, 300);

  var enhancementScheduled = false;
  var observer = new MutationObserver(function (records) {
    var bodyChanged = records.some(function (record) {
      return (
        document.body &&
        (record.target === document.body || document.body.contains(record.target))
      );
    });
    if (!bodyChanged || enhancementScheduled) return;

    enhancementScheduled = true;
    window.requestAnimationFrame(function () {
      enhancementScheduled = false;
      applyEnhancements();
    });
  });
  observer.observe(document.body || document.documentElement, {
    childList: true,
    subtree: true,
  });
  window.setTimeout(function () {
    observer.disconnect();
  }, 12000);
})();


/* Tool-page fallback (Dec 15-16, 2026): tools added after the SPA bundle
   snapshot render "Tool not found" while live data loads. Gate the SPA
   root behind a neutral loading state from script start, fetch the live
   directory immediately, and render featured listings authoritatively
   from /data/directory-index.json (the bundle snapshot has stale or
   missing copy for them, e.g. Orima/NotFair). Only reveal the SPA's own
   "Tool not found" after live data confirms the slug is absent. */
(function () {
  "use strict";
  try {
    var match = window.location.pathname.match(/^\/tool\/([^\/]+)\/?$/);
    if (!match) return;
    var slug = decodeURIComponent(match[1]).toLowerCase();
    var settled = false;
    var entry = null;
    var entryKnown = false;
    var visitUrl = "";

    function el(tag, cls, text) {
      var node = document.createElement(tag);
      if (cls) node.className = cls;
      if (text != null) node.textContent = text;
      return node;
    }

    /* --- Loading gate: hide SPA root before it can flash not-found --- */
    var gate = el("style");
    gate.id = "af-tool-gate";
    gate.textContent =
      "#root{visibility:hidden!important}" +
      "#af-tool-loading{max-width:760px;margin:0 auto;padding:72px 18px;color:#F4F1EA;" +
      "font-family:Inter,sans-serif;font-size:12px;font-weight:600;" +
      "letter-spacing:.28em;text-transform:uppercase;text-align:left}" +
      "body{background:#0A0A0A}";
    (document.head || document.documentElement).appendChild(gate);

    var loading = el("div", null, "Loading\u2026");
    loading.id = "af-tool-loading";
    loading.setAttribute("role", "status");
    function mountLoading() {
      if (!loading.parentNode && document.body) document.body.appendChild(loading);
    }
    if (document.body) mountLoading();
    else document.addEventListener("DOMContentLoaded", mountLoading);

    function clearGate() {
      if (gate.parentNode) gate.parentNode.removeChild(gate);
      if (loading.parentNode) loading.parentNode.removeChild(loading);
    }

    function pricingLabel(p) {
      var labels = {
        free: "Free",
        freemium: "Freemium \u2014 free to start",
        paid: "Paid",
        trial: "Free trial",
      };
      return labels[String(p || "").toLowerCase()] || "";
    }

    function isFeatured(e) {
      // Badge truth (Fix #2a): expiry required; missing expiry = no badge.
      if (!e || !e.featured || !e.featured_until) return false;
      var today = new Date().toISOString().slice(0, 10);
      return e.featured_until >= today && (!e.featured_from || e.featured_from <= today);
    }
    function isSponsored(e) {
      if (!e || !e.sponsored || !e.sponsored_until) return false;
      var today = new Date().toISOString().slice(0, 10);
      return e.sponsored_until >= today && (!e.sponsored_from || e.sponsored_from <= today);
    }

    function render(e) {
      if (settled) return;
      var root = document.getElementById("root");
      if (!root || document.getElementById("af-tool-fallback")) return;
      settled = true;
      clearInterval(timer);

      var style = el("style");
      style.textContent =
        "#af-tool-fallback{max-width:760px;margin:0 auto;padding:20px 18px 48px;color:#F4F1EA;font-family:Inter,sans-serif}" +
        "#af-tool-fallback .af-top{display:flex;gap:16px;flex-wrap:wrap;margin-bottom:28px}" +
        "#af-tool-fallback .af-top a{color:#C9A25E;text-decoration:none;font-size:15px}" +
        "#af-tool-fallback h1{font-size:34px;line-height:1.15;margin:0 0 10px}" +
        "#af-tool-fallback .af-meta{color:#C9A25E;font-size:15px;margin:0 0 16px}" +
        "#af-tool-fallback .af-featured{display:inline-block;background:#F4F1EA;color:#0A0A0A;font-weight:700;font-size:11px;letter-spacing:0.22em;text-transform:uppercase;padding:5px 9px;border-radius:0;margin:0 0 16px;box-shadow:none}" +
        "#af-tool-fallback .af-desc{font-size:17px;line-height:1.55;margin:0 0 22px}" +
        "#af-tool-fallback .af-visit{display:inline-block;background:#F4F1EA;color:#0A0A0A;font-weight:700;padding:14px 24px;border-radius:2px;text-decoration:none;font-size:16px;margin:0 0 26px}" +
        "#af-tool-fallback .af-tags{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 30px}" +
        "#af-tool-fallback .af-tag{border:1px solid rgba(244,241,234,.35);color:#F4F1EA;border-radius:2px;padding:5px 10px;font-size:12px;letter-spacing:.08em;text-transform:uppercase}" +
        "#af-tool-fallback .af-foot{border-top:1px solid #333;padding-top:18px;display:flex;gap:16px;flex-wrap:wrap}" +
        "#af-tool-fallback .af-foot a{color:#C9A25E;text-decoration:none;font-size:15px}";
      document.head.appendChild(style);

      var box = el("div");
      box.id = "af-tool-fallback";

      var top = el("div", "af-top");
      [["\u2190 AI Framework home", "/"], ["Directory", "/directory/"]].forEach(function (pair) {
        var a = el("a", null, pair[0]);
        a.href = pair[1];
        top.appendChild(a);
      });
      box.appendChild(top);
      box.appendChild(el("h1", null, e.name || slug));

      if (isSponsored(e)) {
        box.appendChild(el("span", "af-featured", "Sponsored"));
        box.appendChild(el("br"));
      }
      if (isFeatured(e)) {
        box.appendChild(el("span", "af-featured", "\u2605 Featured"));
        box.appendChild(el("br"));
      }

      var cats = e.categories && e.categories.length
        ? e.categories.join(" \u00b7 ")
        : e.category || "";
      var meta = [cats, pricingLabel(e.pricing)].filter(Boolean).join("  \u00b7  ");
      if (meta) box.appendChild(el("p", "af-meta", meta));
      if (e.description) box.appendChild(el("p", "af-desc", e.description));

      if (visitUrl) {
        var visit = el("a", "af-visit", "Visit " + (e.name || slug) + " \u2192");
        visit.href = visitUrl;
        visit.rel = "noopener";
        box.appendChild(visit);
      }

      if (e.tags && e.tags.length) {
        var tags = el("div", "af-tags");
        e.tags.forEach(function (t) {
          tags.appendChild(el("span", "af-tag", String(t)));
        });
        box.appendChild(tags);
      }

      var foot = el("div", "af-foot");
      [["\u2190 Back to directory", "/directory/"],
       ["Submit / Advertise", "/advertise/"]].forEach(function (pair) {
        var a = el("a", null, pair[0]);
        a.href = pair[1];
        foot.appendChild(a);
      });
      box.appendChild(foot);

      root.style.display = "none";
      root.parentNode.insertBefore(box, root.nextSibling);
      clearGate();
      document.title = (e.name || slug) + " \u2014 AI Framework directory";
    }

    function revealSpa() {
      if (settled) return;
      settled = true;
      clearInterval(timer);
      clearGate();
    }

    function rootState() {
      var root = document.getElementById("root");
      var text = root ? root.textContent || "" : "";
      if (/tool not found/i.test(text)) return "notfound";
      if (text.replace(/\s+/g, "").length > 40) return "rendered";
      return "empty";
    }

    function decide() {
      if (settled || !entryKnown) return;
      if (entry && isFeatured(entry)) { render(entry); return; }
      var state = rootState();
      if (state === "rendered") { revealSpa(); return; }
      if (state === "notfound") {
        if (entry) render(entry);
        else revealSpa(); /* slug truly absent: show SPA not-found */
      }
      /* empty: keep loading gate, timer keeps checking */
    }

    /* Fetch live data immediately, in parallel with SPA boot. */
    Promise.all([
      fetch("/data/directory-index.json").then(function (r) { return r.json(); }),
      fetch("/data/go-map.json").then(function (r) { return r.json(); }).catch(function () { return {}; }),
    ]).then(function (results) {
      var index = results[0] || {};
      var goMap = results[1] || {};
      var entries = index.entries || index.tools || [];
      for (var i = 0; i < entries.length; i++) {
        if (entries[i] && String(entries[i].slug).toLowerCase() === slug) {
          entry = entries[i];
          break;
        }
      }
      visitUrl = goMap[slug] || (entry && goMap[entry.slug]) || "";
      entryKnown = true;
      decide();
    }).catch(function () {
      /* Data unavailable: never trap the visitor behind the gate. */
      entryKnown = true;
      revealSpa();
    });

    var timer = window.setInterval(decide, 100);
    /* Hard cap: reveal whatever the SPA has after 4s. */
    window.setTimeout(function () {
      if (settled) return;
      if (entry && (isFeatured(entry) || rootState() === "notfound")) render(entry);
      else revealSpa();
    }, 4000);
  } catch (e) {
    /* Never break the page or leave the gate up on error. */
    try {
      var g = document.getElementById("af-tool-gate");
      if (g) g.parentNode.removeChild(g);
      var l = document.getElementById("af-tool-loading");
      if (l) l.parentNode.removeChild(l);
    } catch (ignore) {}
  }
})();

/* Claim / Verified (live Dec 22, 2026): honest claim section on tool
   pages. No page is Verified until a founder claims and we re-read
   their site — checks stay waiting until then. */
(function () {
  try {
    var m = window.location.pathname.match(/^\/tool\/([^\/]+)\/?$/);
    if (!m) return;
    var slug = decodeURIComponent(m[1]).toLowerCase();
    // Badge truth (Fix #2a): claim/Verified state comes from
    // /data/placements.json, never hardcoded. null = not loaded yet;
    // [] = loaded, no placements (or fetch failed -> neutral copy).
    var placements = null;
    var placementsFailed = false;
    fetch("/data/placements.json").then(function (r) { return r.json(); })
      .then(function (d) { placements = (d && d.placements) || []; })
      .catch(function () { placements = []; placementsFailed = true; });
    var CHECKS = [["owner_confirmed", "Owner confirmed"], ["price_current", "Price current"],
      ["link_works", "Link works"], ["description_accurate", "Description accurate"],
      ["support_contact", "Support contact real"]];
    function stateFor() {
      var today = new Date().toISOString().slice(0, 10);
      var mine = (placements || []).filter(function (x) { return x && x.slug === slug; });
      var verified = mine.filter(function (x) {
        return x.kind === "verified" && x.claimed === true && x.checks &&
          x.starts_at <= today && x.expires_at >= today &&
          CHECKS.every(function (c) { return /^\d{4}-\d{2}-\d{2}$/.test(x.checks[c[0]] || ""); });
      })[0] || null;
      var claimed = mine.some(function (x) { return x.claimed === true; });
      var checks = verified ? verified.checks :
        ((mine.filter(function (x) { return x.kind === "verified" && x.checks; })[0] || {}).checks || {});
      return { verified: verified, claimed: claimed, checks: checks };
    }
    function inject() {
      if (placements === null) return false; // wait for real state
      if (document.getElementById("af-verified")) return true;
      var h1 = document.querySelector("main h1, #af-tool-fallback h1, h1");
      if (!h1 || /tool not found/i.test(h1.textContent || "")) return false;
      var name = (h1.textContent || slug).trim();
      var mail = "/advertise/?type=claim&tool=" + encodeURIComponent(name) +
        "&page=" + encodeURIComponent("https://ai-framework.io/tool/" + slug + "/") +
        "&source=tool-page#claim";
      var s = document.createElement("section");
      s.id = "af-verified";
      s.setAttribute("aria-label", "Claim and Verified");
      s.style.cssText = "background:#0A0A0A;color:#F4F1EA;border:1px solid #C9A25E;" +
        "padding:20px;margin:28px auto;max-width:760px;font-family:inherit";
      var st = stateFor();
      var lastChecked = CHECKS.map(function (c) { return st.checks[c[0]] || ""; })
        .filter(Boolean).sort().pop() || "";
      var statusLine = placementsFailed
        ? '<p style="margin:0 0 14px">Claim free to fix your facts.</p>'
        : st.verified
          ? '<p style="margin:0 0 14px"><strong>Verified</strong> &middot; Claimed by owner &middot; Last checked: ' + lastChecked + '</p>'
          : st.claimed
            ? '<p style="margin:0 0 14px"><strong>Claimed by owner</strong> &middot; Verified checks not complete yet' + (lastChecked ? ' &middot; Last checked: ' + lastChecked : '') + '</p>'
            : '<p style="margin:0 0 14px"><strong>Not claimed yet</strong> &middot; Last checked: not yet</p>';
      var checkRows = CHECKS.map(function (c) {
        var d = st.checks[c[0]];
        var note = d ? 'checked ' + d : (st.claimed ? 'not checked yet' : (c[0] === 'owner_confirmed' ? 'waiting on claim' : 'checked when claimed'));
        return '<li style="display:flex;align-items:center;gap:10px"><span aria-hidden="true" style="display:inline-flex;width:20px;height:20px;flex:none"><svg viewBox="0 0 24 24" style="width:100%;height:100%;display:block"><circle cx="12" cy="12" r="10" fill="none" stroke="#F0CE7E" stroke-width="2.4"/><path d="M7.4 12.6 L10.8 15.8 L16.8 8.8" stroke="#F0CE7E" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span>' + c[1] + ' \u2014 <em>' + note + '</em></span></li>';
      }).join('');
      s.innerHTML =
        '<p style="color:#F0CE7E;letter-spacing:.14em;font-size:12px;font-weight:700;margin:0 0 8px"><span aria-hidden="true" style="display:inline-flex;width:20px;height:20px;flex:none;vertical-align:-4px;margin-right:7px"><svg viewBox="0 0 24 24" style="width:100%;height:100%;display:block"><circle cx="12" cy="12" r="11" fill="#F0CE7E"/><path d="M7 12.6 L10.6 16 L17.2 8.4" stroke="#0A0A0A" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></span>CLAIM / VERIFIED</p>' +
        '<h2 style="margin:0 0 6px;font-size:24px">Is this your tool?</h2>' +
        '<p style="margin:0 0 14px">Claim this page free. Fix your facts. ' +
        'Verified means we checked — not that you paid.</p>' +
        statusLine +
        '<ul style="margin:0 0 16px;padding:0;list-style:none;line-height:1.5;display:grid;gap:9px">' +
        checkRows + '</ul>' +
        '<a href="' + mail + '" style="display:inline-block;background:#F4F1EA;color:#0A0A0A;' +
        'padding:12px 18px;text-decoration:none;font-weight:700">Claim this page — free</a>' +
        '<p style="margin:12px 0 0;font-size:14px">Want the five checks done and dated? ' +
        '<span aria-hidden="true" style="display:inline-flex;width:20px;height:20px;flex:none;vertical-align:-4px;margin-right:7px"><svg viewBox="0 0 24 24" style="width:100%;height:100%;display:block"><circle cx="12" cy="12" r="11" fill="#F0CE7E"/><path d="M7 12.6 L10.6 16 L17.2 8.4" stroke="#0A0A0A" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></span><a href="/advertise/#af-verified-offer" style="color:#F0CE7E;font-weight:700">Verified checks — $99 / 90 days</a>. ' +
        'Claiming stays free.</p>' +
        '<p style="margin:12px 0 0;font-size:14px;opacity:.85">Email from your company domain. ' +
        'A person checks it. <a href="/advertise/" style="color:#C9A25E">How Verified works</a></p>' +
        '<p style="margin:14px 0 0;font-size:14px">' +
        '<button type="button" id="af-share-page" style="background:none;color:#F4F1EA;border:1px solid rgba(244,241,234,.4);' +
        'padding:10px 16px;font-weight:700;cursor:pointer;font-family:inherit">Share this page</button> ' +
        '<a href="/badges/?tool=' + encodeURIComponent(slug) + '" style="color:#C9A25E;font-weight:700;margin-left:10px">Get your Listed badge</a></p>';
      var anchor = document.querySelector("main") || h1.parentNode;
      anchor.appendChild(s);
      var shareBtn = document.getElementById("af-share-page");
      if (shareBtn) {
        shareBtn.addEventListener("click", function () {
          var url = "https://ai-framework.io/tool/" + slug;
          if (navigator.share) {
            navigator.share({ title: name + " | AI Framework", url: url }).catch(function () {});
          } else if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(url).then(function () {
              shareBtn.textContent = "Link copied";
              setTimeout(function () { shareBtn.textContent = "Share this page"; }, 1800);
            }, function () {});
          }
        });
      }
      return true;
    }
    var tries = 0;
    var t = window.setInterval(function () {
      tries++;
      if (inject() || tries > 60) window.clearInterval(t);
    }, 250);
  } catch (e) {}
})();
