/**
 * Luipy hero scroll probe — GSAP + ScrollTrigger
 * 1) Hero sinks into the background before it leaves the viewport (no pin).
 * 2) A small floating mark appears/disappears on later sections while scrolling.
 * API: window.LuipyHeroScroll.init / destroy
 */
(function (global) {
  "use strict";

  var ctx = null;
  var active = false;
  var floatEl = null;

  function ready(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn, { once: true });
    } else {
      fn();
    }
  }

  function canRun() {
    return !!(global.gsap && global.ScrollTrigger);
  }

  function prefersReducedMotion() {
    return global.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function ensureFloatMark(photoImg) {
    var existing = document.getElementById("scroll-mark-float");
    if (existing) return existing;

    var wrap = document.createElement("div");
    wrap.id = "scroll-mark-float";
    wrap.className = "scroll-mark-float";
    wrap.setAttribute("aria-hidden", "true");

    var fig = document.createElement("div");
    fig.className = "scroll-mark-float__photo";

    var img = document.createElement("img");
    img.src = (photoImg && photoImg.getAttribute("src")) || "/luipy-mark.png";
    img.alt = "";
    img.width = 160;
    img.height = 160;
    img.decoding = "async";

    fig.appendChild(img);
    wrap.appendChild(fig);
    document.body.appendChild(wrap);
    return wrap;
  }

  function sectionSelectors() {
    // ES + EN ids
    return [
      { sel: "#mapa, #map", spot: "right" },
      { sel: "#trabajo, #work", spot: "left" },
      { sel: "#contacto, #contact", spot: "right-low" },
    ];
  }

  function spotProps(spot, desk) {
    if (spot === "left") {
      return {
        left: desk ? "4vw" : "3vw",
        right: "auto",
        bottom: desk ? "22vh" : "16vh",
        x: desk ? -24 : -12,
      };
    }
    if (spot === "right-low") {
      return {
        left: "auto",
        right: desk ? "4vw" : "3vw",
        bottom: desk ? "12vh" : "10vh",
        x: desk ? 24 : 12,
      };
    }
    // right default
    return {
      left: "auto",
      right: desk ? "4vw" : "3vw",
      bottom: desk ? "24vh" : "18vh",
      x: desk ? 24 : 12,
    };
  }

  /**
   * @param {object} [opts]
   * @param {string|Element} [opts.root=.cover]
   * @param {number|boolean} [opts.scrub=true] hard scrub = readable on fast scroll
   */
  function init(opts) {
    opts = opts || {};
    destroy();

    if (!canRun() || prefersReducedMotion()) return false;

    var root =
      typeof opts.root === "string"
        ? document.querySelector(opts.root)
        : opts.root || document.querySelector(".cover");
    if (!root) return false;

    var copy = root.querySelector(".c");
    var visual = root.querySelector(".hero-visual");
    var photo = root.querySelector(".hero-photo");
    var art = root.querySelector(".art");
    var photoImg = root.querySelector(".hero-photo img");
    if (!copy || !visual) return false;

    var gsap = global.gsap;
    var ScrollTrigger = global.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);
    gsap.config({ force3D: true, nullTargetWarn: false });

    root.classList.add("is-scroll-driven");
    if (photo) photo.style.animation = "none";

    floatEl = ensureFloatMark(photoImg);
    var scrub = opts.scrub == null ? true : opts.scrub;

    ctx = gsap.context(function () {
      var mm = gsap.matchMedia();

      mm.add(
        {
          isDesktop: "(min-width: 960px)",
          isMobile: "(max-width: 959px)",
        },
        function (mctx) {
          var desk = !!mctx.conditions.isDesktop;

          gsap.set([copy, visual, art].filter(Boolean), {
            transformOrigin: "50% 50%",
            force3D: true,
          });
          if (photo) {
            gsap.set(photo, {
              transformPerspective: 1200,
              transformOrigin: "50% 50%",
              force3D: true,
            });
          }

          gsap.set(floatEl, {
            autoAlpha: 0,
            scale: 0.55,
            force3D: true,
            transformOrigin: "50% 50%",
          });

          // --- 1) Hero sinks into the background BEFORE leaving camera ---
          // end while cover is still partly visible (bottom hits ~35% viewport)
          var exit = gsap.timeline({
            defaults: { ease: "none", force3D: true },
            scrollTrigger: {
              trigger: root,
              start: "top top",
              end: "bottom 35%",
              scrub: scrub,
              invalidateOnRefresh: true,
            },
          });

          exit.to(
            copy,
            {
              y: desk ? -120 : -64,
              scale: 0.88,
              opacity: 0,
              rotation: desk ? -2 : -1,
            },
            0
          );

          // Mark collapses into the page depth / background
          exit.to(
            visual,
            {
              y: desk ? 140 : 90,
              x: desk ? -40 : -16,
              scale: desk ? 0.22 : 0.28,
              opacity: 0,
              rotation: desk ? 12 : 8,
            },
            0
          );

          if (photo) {
            exit.to(
              photo,
              {
                rotationY: desk ? -36 : -18,
                rotationX: desk ? 18 : 10,
                scale: 0.85,
              },
              0
            );
          }

          if (art) {
            exit.to(
              art,
              {
                scale: 1.18,
                opacity: 0.2,
              },
              0
            );
          }

          // --- 2) Small mark pulses through later sections ---
          var sections = sectionSelectors();
          for (var i = 0; i < sections.length; i++) {
            (function (entry) {
              var trigger = document.querySelector(entry.sel);
              if (!trigger) return;

              var spot = spotProps(entry.spot, desk);
              var pulse = gsap.timeline({
                defaults: { ease: "none", force3D: true },
                scrollTrigger: {
                  trigger: trigger,
                  start: "top 70%",
                  end: "bottom 25%",
                  scrub: scrub,
                  invalidateOnRefresh: true,
                },
              });

              pulse.set(floatEl, {
                left: spot.left,
                right: spot.right,
                bottom: spot.bottom,
              });

              pulse.fromTo(
                floatEl,
                {
                  autoAlpha: 0,
                  scale: 0.45,
                  y: 36,
                  x: spot.x,
                  rotation: -8,
                },
                {
                  autoAlpha: 0.92,
                  scale: 1,
                  y: 0,
                  x: 0,
                  rotation: 4,
                  duration: 0.4,
                },
                0
              );

              pulse.to(
                floatEl,
                {
                  autoAlpha: 0,
                  scale: 0.55,
                  y: -28,
                  x: spot.x * -0.4,
                  rotation: 10,
                  duration: 0.4,
                },
                0.6
              );
            })(sections[i]);
          }

          return function () {};
        }
      );
    }, root);

    active = true;
    ScrollTrigger.refresh();
    return true;
  }

  function destroy() {
    if (ctx) {
      ctx.revert();
      ctx = null;
    }
    var rooted = document.querySelectorAll(".cover.is-scroll-driven");
    for (var i = 0; i < rooted.length; i++) {
      rooted[i].classList.remove("is-scroll-driven");
      var ph = rooted[i].querySelector(".hero-photo");
      if (ph) ph.style.animation = "";
    }
    if (floatEl && floatEl.parentNode) {
      floatEl.parentNode.removeChild(floatEl);
      floatEl = null;
    }
    var orphan = document.getElementById("scroll-mark-float");
    if (orphan && orphan.parentNode) orphan.parentNode.removeChild(orphan);
    active = false;
  }

  global.LuipyHeroScroll = {
    init: init,
    destroy: destroy,
    get active() {
      return active;
    },
  };

  ready(function () {
    requestAnimationFrame(function () {
      init();
    });
  });
})(typeof window !== "undefined" ? window : this);
