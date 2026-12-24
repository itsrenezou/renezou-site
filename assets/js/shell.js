// ---------------------------------------------------------------
// Renders the persistent sidebar (identity, nav, meta, newsletter,
// command palette trigger) on every page, wires the command palette,
// and the live local-time widget.
// ---------------------------------------------------------------
(function () {
  const CFG = window.SITE_CONFIG;
  // Vercel serves clean URLs (/stack) while local dev serves /stack.html, so
  // compare page names without the extension.
  const pageName = (p) => (p.split("/").pop() || "index").replace(/\.html$/, "");
  let page = pageName(location.pathname);
  if (page === "writing") page = "index"; // /writing serves a copy of index.html

  const NAV = [
    { href: "index.html", label: "Writing", sub: "6", subId: "nav-essay-count" },
    { href: "stack.html", label: "Building", sub: "how I build" },
    { href: "investing.html", label: "Investing", sub: "views" },
  ];

  function navHtml() {
    return NAV.map((item) => {
      const active = page === pageName(item.href) ? " active" : "";
      return `<a class="nav-link${active}" href="${item.href}">${item.label}${
        item.sub ? `<span class="sub"${item.subId ? ` id="${item.subId}"` : ""}>${item.sub}</span>` : ""
      }</a>`;
    }).join("");
  }

  // Small inline arrow icon used for outbound social/contact links.
  const arrowIcon = `<svg viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M3 9L9 3M9 3H4M9 3V8" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  // beehiiv embed: the loader script below mounts the actual subscribe
  // widget into #beehiiv-form-mount once it loads. It's appended as a real
  // <script> element (not via innerHTML, which never executes scripts) in
  // the block right after sidebarHtml is mounted, further down this file.
  const beehiivFormMount = `<div id="beehiiv-form-mount"></div>`;

  const sidebarHtml = `
    <div class="identity-block">
      <img class="portrait" src="assets/img/portrait.jpg" alt="Portrait of Rene Zou" />
      <div class="identity-col">
        <div class="identity-name">${CFG.name}</div>
        <div class="identity-lines">
          <div><span class="label">Founder</span><a class="underline-link" href="work.html">Eklipse</a> · systems for founders</div>
          <div><span class="label">Category</span>strategic infrastructure</div>
          <div><span class="label">Investor</span>deep tech</div>
        </div>
        <div class="bio-buttons">
          <a class="bio-button" href="work.html#bio">Bio</a>
          <a class="bio-button" href="https://renezou.substack.com/" target="_blank" rel="noopener">Newsletter</a>
        </div>
      </div>
    </div>

    <div class="bio-wrap">
      <p class="bio">I write about people who <strong>build</strong> things, and where ideas concentrate. With <strong>Eklipse</strong>, I build on that thesis directly with strategic infrastructure that turns founders' vision into strategy, and strategy into execution through fast-growing movements. Alongside that, I track industrial tech, health tech and biotech, turning a love of <strong>deep tech</strong> into an investing lens of my own. If you can't tell, I also love <strong>cities</strong>.</p>
    </div>

    <nav class="primary-nav">${navHtml()}</nav>

    <div class="meta-block">
      <div class="building-badge"><span class="pulse"></span> Currently building <a class="underline-link" href="${CFG.eklipseUrl}" target="_blank" rel="noopener">EKLIPSE ↗</a></div>
      <div class="meta-row"><span class="k">local</span><span class="v" id="local-clock">—</span></div>
      <div class="meta-row"><span class="k">based</span><span class="v">${CFG.basedCity}</span></div>
      <div class="meta-row"><span class="k">orbit</span><span class="v">${CFG.orbit}</span></div>
      <div class="meta-row"><span class="k">grown</span><span class="v">${CFG.grown}</span></div>
    </div>

    <div class="social-row">
      <a href="${CFG.eklipseUrl}" target="_blank" rel="noopener"><span>Eklipse</span>${arrowIcon}</a>
      <a href="${CFG.xUrl}" target="_blank" rel="noopener"><span>X</span>${arrowIcon}</a>
      <a href="${CFG.instagramUrl}" target="_blank" rel="noopener"><span>Instagram</span>${arrowIcon}</a>
      <a href="${CFG.linkedinUrl}" target="_blank" rel="noopener"><span>LinkedIn</span>${arrowIcon}</a>
      <a href="mailto:${CFG.email}"><span>Email</span>${arrowIcon}</a>
    </div>

    <div class="newsletter">
      <div class="nl-title">IN TRANSIT</div>
      <div class="nl-blurb">The ideas that move with ambitious people, capital, and technology — sent only when it's worth tracking.</div>
      ${beehiivFormMount}
      <div class="nl-thesis">Things move, but where they concentrate matters.</div>
    </div>

    <button class="cmdk-trigger" id="cmdk-open" type="button">
      <span>Jump to anything</span>
      <kbd>⌘K</kbd>
    </button>
  `;

  const mount = document.getElementById("sidebar-mount");
  if (mount) mount.innerHTML = sidebarHtml;

  // Mount the beehiiv subscribe form for real. innerHTML never executes
  // <script> tags, so the loader is appended here as an actual script
  // element instead of being baked into the sidebarHtml template above.
  const beehiivMount = document.getElementById("beehiiv-form-mount");
  if (beehiivMount) {
    const beehiivScript = document.createElement("script");
    beehiivScript.async = true;
    beehiivScript.src = "https://subscribe-forms.beehiiv.com/v3/loader.js";
    beehiivScript.setAttribute("data-beehiiv-form", "1161d933-2b20-4b40-b406-ce3e7911f095");
    beehiivMount.appendChild(beehiivScript);
  }

  // Bio hover glow — tracks the cursor across the ENTIRE page (not just
  // while it's directly over the sidebar), and projects that position onto
  // the bio paragraph's own coordinate space via --mx/--my. The CSS radial
  // gradient's falloff does the rest: the glow brightens as the cursor
  // approaches the bio from anywhere on the page and fades as it moves away,
  // instead of snapping on/off at the sidebar's edge.
  // The page-wide spotlight layer. It sits behind all content (see
  // .cursor-spotlight in style.css) and is driven by the same mousemove
  // listener as the bio glow below.
  const spotlight = document.createElement("div");
  spotlight.className = "cursor-spotlight";
  document.body.appendChild(spotlight);

  const bioWrap = document.querySelector(".bio-wrap");

  // One listener drives both effects, and the actual style writes are
  // deferred to the next animation frame so fast cursor movement can't queue
  // up more layout work than the browser can paint.
  let pending = null;
  let frame = 0;
  document.addEventListener("mousemove", (e) => {
    pending = { x: e.clientX, y: e.clientY };
    if (frame) return; // a frame is already queued; it will read the latest position
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!pending) return;
      const { x, y } = pending;

      // Ambient spotlight: viewport coordinates, so it tracks everywhere.
      document.documentElement.style.setProperty("--sx", `${x}px`);
      document.documentElement.style.setProperty("--sy", `${y}px`);
      if (!document.body.classList.contains("spotlight-active")) {
        document.body.classList.add("spotlight-active");
      }

      // Bio glow: the same position projected into the bio's own coordinate
      // space, so its tighter, brighter circle still lands correctly.
      if (bioWrap) {
        const rect = bioWrap.getBoundingClientRect();
        bioWrap.style.setProperty("--mx", `${x - rect.left}px`);
        bioWrap.style.setProperty("--my", `${y - rect.top}px`);
      }
    });
  });

  // Fade the spotlight out when the cursor leaves the window entirely.
  document.addEventListener("mouseleave", () => {
    document.body.classList.remove("spotlight-active");
  });
  document.addEventListener("mouseenter", () => {
    document.body.classList.add("spotlight-active");
  });

  // live clock
  function tick() {
    const el = document.getElementById("local-clock");
    if (!el) return;
    try {
      const fmt = new Intl.DateTimeFormat("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: CFG.basedTimezone,
      });
      el.textContent = fmt.format(new Date());
    } catch (e) {
      el.textContent = new Date().toLocaleTimeString();
    }
  }
  tick();
  setInterval(tick, 30000);

  // ---- command palette (styled shortcut + nav jump, not full search) ----
  const DESTINATIONS = [
    { label: "Writing", sub: "what I think", href: "index.html" },
    { label: "Work & Track Record", sub: "who I am", href: "work.html" },
    { label: "Building", sub: "what I build", href: "stack.html" },
    { label: "Investing", sub: "what I back", href: "investing.html" },
  ];

  const overlay = document.createElement("div");
  overlay.className = "cmdk-overlay";
  overlay.id = "cmdk-overlay";
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="cmdk-panel" role="dialog" aria-label="Jump to anything">
      <div class="cmdk-input-row">
        <span>Jump to anything</span>
      </div>
      <div class="cmdk-list">
        ${DESTINATIONS.map(
          (d) => `<a href="${d.href}"><span>${d.label}</span><span class="sub">${d.sub}</span></a>`
        ).join("")}
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  function openCmdk() {
    overlay.hidden = false;
  }
  function closeCmdk() {
    overlay.hidden = true;
  }

  document.addEventListener("click", (e) => {
    if (e.target.id === "cmdk-open" || e.target.closest("#cmdk-open") || e.target.closest(".search-trigger")) {
      openCmdk();
    }
    if (e.target === overlay) closeCmdk();
  });

  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      overlay.hidden ? openCmdk() : closeCmdk();
    }
    if (e.key === "Escape") closeCmdk();
  });

  // Google Analytics (loads only if a measurement ID is configured)
  if (CFG.gaMeasurementId) {
    const s1 = document.createElement("script");
    s1.async = true;
    s1.src = `https://www.googletagmanager.com/gtag/js?id=${CFG.gaMeasurementId}`;
    document.head.appendChild(s1);
    window.dataLayer = window.dataLayer || [];
    function gtag() {
      window.dataLayer.push(arguments);
    }
    gtag("js", new Date());
    gtag("config", CFG.gaMeasurementId);
  }

  // Keep the Writing nav count in step with content/essays.json (the same
  // list the Writing page renders), so it never needs editing by hand.
  // The number in NAV above is only a fallback if the fetch fails.
  fetch("content/essays.json")
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((data) => {
      const essays = Array.isArray(data) ? data : data.essays || [];
      const el = document.getElementById("nav-essay-count");
      if (el && essays.length) el.textContent = String(essays.length);
    })
    .catch(() => {});
})();
