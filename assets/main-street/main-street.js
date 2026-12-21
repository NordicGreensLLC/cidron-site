/* ==========================================================================
   Cidron Designs — Main Street Window Walk (Self-Contained Drop-In Script)
   Calculates scroll progress relative to its own [data-msw-root] container,
   so it works identically on /main-street.html OR dropped into index.html.
   ========================================================================== */
(function () {
  "use strict";

  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function easeInOutCubic(t) {
    t = clamp(t, 0, 1);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function easeOutCubic(t) {
    t = clamp(t, 0, 1);
    return 1 - Math.pow(1 - t, 3);
  }

  function initWalk(root) {
    const track = root.querySelector(".msw-track");
    const stage = root.querySelector(".msw-stage");
    const hero = root.querySelector(".msw-hero");
    const heroBg = root.querySelector(".msw-hero-bg");
    const camera = root.querySelector(".msw-camera");
    const street = root.querySelector(".msw-street");
    const ribbonFill = root.querySelector(".msw-ribbon-fill");
    const captionBar = root.querySelector(".msw-caption-bar");
    const captionStep = root.querySelector(".msw-caption-step");
    const captionText = root.querySelector(".msw-caption-text");
    const liveBtn = root.querySelector("[data-msw-live]");
    const pills = Array.from(root.querySelectorAll("[data-msw-jump]"));
    const bays = Array.from(root.querySelectorAll(".msw-bay"));
    const signRows = Array.from(root.querySelectorAll(".msw-sign-row"));
    const kraftWrap = root.querySelector(".msw-kraft-wrap");
    const kraftLeft = root.querySelector(".msw-kraft-half--left");
    const kraftRight = root.querySelector(".msw-kraft-half--right");
    const startBtn = root.querySelector("[data-msw-start]");

    if (!track || !stage || !camera || !street || bays.length < 6) return;

    const STOPS = [
      {
        name: "Nordic Greens",
        step: "Stop 1 of 6",
        hook: "Fresh microgreens and weekly doorstep delivery around Quakertown, PA.",
        url: "https://nordicgreensllc.com/",
        ctaLabel: "Visit live site ↗",
        jumpP: 0.16
      },
      {
        name: "Valley Gap Services",
        step: "Stop 2 of 6",
        hook: "Waving grass & a cursor-driven mower that cuts stripes as you browse.",
        url: "https://valleygapservices.com",
        ctaLabel: "Visit live site ↗",
        jumpP: 0.312
      },
      {
        name: "The Makery",
        step: "Stop 3 of 6",
        hook: "Seven hand-styled capybaras, a rainbow ribbon, and a hide-and-seek reward.",
        url: "https://www.themakery.store",
        ctaLabel: "Visit live site ↗",
        jumpP: 0.462
      },
      {
        name: "Nordic OCD",
        step: "Stop 4 of 6",
        hook: "Scroll-powered wash bay that rinses a dirty car clean in real time.",
        url: "https://nordic-ocd.onrender.com",
        ctaLabel: "Visit live site ↗",
        jumpP: 0.612
      },
      {
        name: "Nordic Prints",
        step: "Stop 5 of 6",
        hook: "Sleek dark-navy workshop built to show off large-format prints.",
        url: "https://nordic-prints.onrender.com",
        ctaLabel: "Visit live site ↗",
        jumpP: 0.762
      },
      {
        name: "Your Business Here",
        step: "Stop 6 of 6",
        hook: "This storefront is open — let's put your business on Main Street.",
        url: "mailto:CidronDesigns@gmail.com?subject=Put%20my%20business%20on%20Main%20Street",
        ctaLabel: "Email Cidron →",
        jumpP: 0.985
      }
    ];

    const siteEntries = bays.slice(0, 5).map((bay) => {
      const win = bay.querySelector(".msw-window");
      const img = bay.querySelector(".msw-site-img");
      return { bay, win, img, maxScroll: 0 };
    });

    // Cached layout geometry so rAF never triggers forced reflows
    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let zoomScale = 1.28;
    let zoomOffsetY = 0;
    let headerH = 0;
    const embedded = root.classList.contains("msw-embedded");
    const siteHeader = embedded ? document.querySelector("header.top") : null;
    let hudOn = null;

    function measure() {
      headerH = siteHeader ? Math.round(siteHeader.getBoundingClientRect().height) : 0;
      if (embedded) root.style.setProperty("--msw-head", headerH + "px");
      vw = stage.clientWidth || window.innerWidth;
      vh = stage.clientHeight || window.innerHeight;
      const firstWin = siteEntries[0] && siteEntries[0].win;
      if (firstWin) {
        const winW = firstWin.offsetWidth || vw * 0.8;
        const winH = firstWin.offsetHeight || vh * 0.5;
        // Target filling ~88% width and ~74% height cleanly between top caption & bottom HUD
        const sx = (vw * 0.9) / winW;
        const sy = (vh * 0.72) / winH;
        zoomScale = clamp(Math.min(sx, sy), 1.08, 1.48);

        // Compute vertical center offset of the display window relative to stage center
        const bayRect = bays[0].getBoundingClientRect();
        const winRect = firstWin.getBoundingClientRect();
        // Temporarily unaffected because we measure relative to bay height
        const winCenterInBay = (winRect.top - bayRect.top) + winRect.height / 2;
        const stageCenter = vh / 2;
        // Keep zoomed window slightly above the bottom HUD
        const desiredCenter = vh * 0.48;
        zoomOffsetY = desiredCenter - winCenterInBay;
      }

      siteEntries.forEach((entry) => {
        if (!entry.win || !entry.img) return;
        const winH = entry.win.clientHeight || 400;
        const natW = entry.img.naturalWidth || 1280;
        const natH = entry.img.naturalHeight || 2600;
        const renderedH = (entry.win.clientWidth || 800) * (natH / natW);
        entry.maxScroll = Math.max(0, renderedH - winH);
      });
    }

    siteEntries.forEach((entry) => {
      if (entry.img && !entry.img.complete) {
        entry.img.addEventListener("load", measure, { once: true });
      }
    });

    function getTargetProgress() {
      const rect = track.getBoundingClientRect();
      const scrollable = track.offsetHeight - stage.offsetHeight;
      if (scrollable <= 0) return 0;
      return clamp(-rect.top / scrollable, 0, 1);
    }

    function scrollToProgress(p) {
      const trackTop = track.getBoundingClientRect().top + window.scrollY;
      const scrollable = track.offsetHeight - stage.offsetHeight;
      const y = trackTop + clamp(p, 0, 1) * Math.max(0, scrollable);
      window.scrollTo({ top: y, behavior: reducedMotion ? "auto" : "smooth" });
    }

    pills.forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-msw-jump"));
        if (STOPS[idx]) scrollToProgress(STOPS[idx].jumpP);
      });
    });

    // Embedded on the Cidron homepage: "Skip tour" / "See pricing" scroll to the
    // homepage pricing section instead of leaving the page.
    const pricingTarget = document.getElementById("pricing");
    if (root.classList.contains("msw-embedded") && pricingTarget) {
      const goPricing = (ev) => {
        ev.preventDefault();
        const top = pricingTarget.getBoundingClientRect().top + window.scrollY - headerH + 1;
        window.scrollTo({ top: Math.max(0, top), behavior: reducedMotion ? "auto" : "smooth" });
        if (!pricingTarget.hasAttribute("tabindex")) pricingTarget.setAttribute("tabindex", "-1");
        try { pricingTarget.focus({ preventScroll: true }); } catch (e) {}
      };
      root.querySelectorAll("[data-msw-skip], [data-msw-pricing]").forEach((a) => {
        a.setAttribute("href", "#pricing");
        a.removeAttribute("target");
        a.addEventListener("click", goPricing);
      });
    }

    if (startBtn) {
      startBtn.addEventListener("click", () => scrollToProgress(STOPS[0].jumpP));
    }

    if (reducedMotion) {
      measure();
      return;
    }

    let currentP = getTargetProgress();
    let targetP = currentP;
    let activeStopIdx = -1;
    let rafId = 0;

    function updateHudVisibility() {
      if (!embedded) return;
      const rect = track.getBoundingClientRect();
      const on = rect.top <= headerH + 2 && rect.bottom >= window.innerHeight - 2;
      if (on !== hudOn) {
        hudOn = on;
        root.classList.toggle("msw-hud-on", on);
      }
    }

    function render(p) {
      updateHudVisibility();
      // 1. Rainbow ribbon progress bar
      if (ribbonFill) {
        ribbonFill.style.transform = "scaleX(" + p.toFixed(4) + ")";
      }

      // 2. Opening Hero fade (single composited group, 0.02 -> 0.085)
      if (hero) {
        const heroFade = clamp((p - 0.02) / 0.065, 0, 1);
        const heroOpacity = 1 - easeOutCubic(heroFade);
        hero.style.opacity = heroOpacity.toFixed(4);
        hero.classList.toggle("is-gone", heroOpacity <= 0.01);
        if (heroBg) {
          const hs = 1.02 + heroFade * 0.1;
          heroBg.style.transform = "scale(" + hs.toFixed(4) + ")";
        }
      }

      // 3. Street horizontal camera position (bayIndex 0..5), zoom (0..1), scrub per stop, kraft peel
      // Timeline: hero 0-0.08, five client stops 0.08-0.83 (0.15 each), final CTA stop 0.83-1.00
      const N = 5; // client storefronts before the final "Your Business Here" stop
      const CLIENT_START = 0.08;
      const CLIENT_END = 0.83;
      const SPAN = (CLIENT_END - CLIENT_START) / N;
      let bayPos = 0;
      let zoomAmt = 0;
      let stopIdx = 0;
      let showCaption = false;
      let kraftPeel = 0;

      const scrubs = [0, 0, 0, 0, 0];

      if (p < CLIENT_START) {
        bayPos = 0;
        zoomAmt = 0;
        stopIdx = 0;
        showCaption = false;
      } else if (p < CLIENT_END) {
        const local = (p - CLIENT_START) / SPAN;
        const i = Math.min(N - 1, Math.floor(local));
        const t = local - i; // 0..1 within stop i
        stopIdx = i;

        if (i === 0) {
          // Stop 1 starts centered
          if (t < 0.12) {
            bayPos = 0;
            zoomAmt = 0;
          } else if (t < 0.28) {
            bayPos = 0;
            zoomAmt = easeInOutCubic((t - 0.12) / 0.16);
          } else if (t < 0.82) {
            bayPos = 0;
            zoomAmt = 1;
            scrubs[0] = (t - 0.28) / 0.54;
            showCaption = true;
          } else {
            bayPos = 0;
            zoomAmt = 1 - easeInOutCubic((t - 0.82) / 0.18);
            scrubs[0] = 1;
          }
        } else {
          // Stops 2..5: walk from bay i-1 to bay i, zoom in, scrub, zoom out
          if (t < 0.16) {
            bayPos = (i - 1) + easeInOutCubic(t / 0.16);
            zoomAmt = 0;
            scrubs[i - 1] = 1;
          } else if (t < 0.30) {
            bayPos = i;
            zoomAmt = easeInOutCubic((t - 0.16) / 0.14);
          } else if (t < 0.82) {
            bayPos = i;
            zoomAmt = 1;
            scrubs[i] = (t - 0.30) / 0.52;
            showCaption = true;
          } else {
            bayPos = i;
            zoomAmt = 1 - easeInOutCubic((t - 0.82) / 0.18);
            scrubs[i] = 1;
          }
        }
        for (let k = 0; k < i; k++) scrubs[k] = 1;
      } else {
        // Stop 6: Your Business Here (0.83 -> 1.00)
        stopIdx = N;
        for (let k = 0; k < N; k++) scrubs[k] = 1;
        const t = (p - CLIENT_END) / (1 - CLIENT_END);
        if (t < 0.24) {
          bayPos = (N - 1) + easeInOutCubic(t / 0.24);
          zoomAmt = 0;
          kraftPeel = 0;
        } else if (t < 0.50) {
          bayPos = N;
          zoomAmt = easeInOutCubic((t - 0.24) / 0.26);
          kraftPeel = 0;
        } else {
          bayPos = N;
          zoomAmt = 1;
          kraftPeel = easeInOutCubic((t - 0.50) / 0.42);
          showCaption = true;
        }
      }

      // Apply horizontal street glide
      const streetX = -bayPos * vw;
      street.style.transform = "translate3d(" + streetX.toFixed(2) + "px, 0, 0)";

      // Apply smooth window zoom on camera
      const s = 1 + (zoomScale - 1) * zoomAmt;
      const ty = zoomOffsetY * zoomAmt;
      camera.style.transform = "translate3d(0, " + ty.toFixed(2) + "px, 0) scale(" + s.toFixed(4) + ")";
      const signOp = (1 - clamp((zoomAmt - 0.15) / 0.55, 0, 1)).toFixed(3);
      for (let k = 0; k < signRows.length; k++) signRows[k].style.opacity = signOp;

      // Apply live website vertical scrub inside each storefront window
      for (let k = 0; k < siteEntries.length; k++) {
        const e = siteEntries[k];
        if (!e.img) continue;
        const y = -(scrubs[k] * e.maxScroll);
        e.img.style.transform = "translate3d(0, " + y.toFixed(2) + "px, 0)";
      }

      // Apply Stop 5 kraft paper peel
      if (kraftLeft && kraftRight && kraftWrap) {
        const slide = kraftPeel * 106;
        const rot = kraftPeel * 16;
        kraftLeft.style.transform = "translate3d(" + (-slide).toFixed(2) + "%, 0, 0) rotateY(" + rot.toFixed(2) + "deg)";
        kraftRight.style.transform = "translate3d(" + slide.toFixed(2) + "%, 0, 0) rotateY(" + (-rot).toFixed(2) + "deg)";
        kraftWrap.style.opacity = (1 - clamp((kraftPeel - 0.72) / 0.28, 0, 1)).toFixed(3);
      }

      // Update caption bar & active HUD pill only when state changes
      if (captionBar) {
        captionBar.classList.toggle("is-visible", showCaption);
      }

      if (stopIdx !== activeStopIdx) {
        activeStopIdx = stopIdx;
        const meta = STOPS[stopIdx];
        if (captionStep) captionStep.textContent = meta.step;
        if (captionText) captionText.textContent = meta.name + " · " + meta.hook;
        if (liveBtn) {
          liveBtn.href = meta.url;
          liveBtn.textContent = meta.ctaLabel;
          if (meta.url.startsWith("mailto:")) {
            liveBtn.removeAttribute("target");
            liveBtn.removeAttribute("rel");
          } else {
            liveBtn.setAttribute("target", "_blank");
            liveBtn.setAttribute("rel", "noopener noreferrer");
          }
        }
        pills.forEach((btn, idx) => {
          const isAct = idx === stopIdx;
          btn.classList.toggle("is-active", isAct);
          btn.setAttribute("aria-current", isAct ? "step" : "false");
        });
      }
    }

    function tick() {
      const diff = targetP - currentP;
      if (Math.abs(diff) > 0.00018) {
        currentP += diff * 0.16;
        render(currentP);
        rafId = requestAnimationFrame(tick);
      } else {
        currentP = targetP;
        render(currentP);
        rafId = 0;
      }
    }

    function onScroll() {
      targetP = getTargetProgress();
      if (!rafId) rafId = requestAnimationFrame(tick);
    }

    window.addEventListener("scroll", () => { onScroll(); updateHudVisibility(); }, { passive: true });
    window.addEventListener("resize", () => {
      measure();
      targetP = getTargetProgress();
      currentP = targetP;
      render(currentP);
    });

    measure();
    render(currentP);
    updateHudVisibility();
  }

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("[data-msw-root]").forEach(initWalk);
  });
})();
