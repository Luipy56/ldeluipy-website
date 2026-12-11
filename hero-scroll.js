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
    var main = document.querySelector("main") || document.body;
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
          var floatPhoto = floatEl.querySelector(".scroll-mark-float__photo");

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

          // Wrapper stays put (corner). Spin only the inner photo on its own axis.
          gsap.set(floatEl, {
            left: "auto",
            right: desk ? "4vw" : "3vw",
            top: "auto",
            bottom: desk ? "26vh" : "20vh",
            x: 0,
            y: 0,
            rotation: 0,
            scale: 0.72,
            autoAlpha: 0,
            force3D: true,
            transformOrigin: "50% 50%",
          });
          if (floatPhoto) {
            gsap.set(floatPhoto, {
              rotation: -12,
              transformOrigin: "50% 50%",
              force3D: true,
            });
          }

          // --- 1) Hero exit (unchanged intent) ---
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

          // --- 2) Stationary float: fade + on-axis rotation only (no V path) ---
          var journey = gsap.timeline({
            defaults: { ease: "none", force3D: true, overwrite: "auto" },
            scrollTrigger: {
              trigger: main,
              start: function () {
                return root.offsetHeight * 0.72;
              },
              end: "bottom bottom-=8%",
              scrub: scrub,
              invalidateOnRefresh: true,
            },
          });

          journey.to(
            floatEl,
            {
              autoAlpha: 0.95,
              scale: 1,
              duration: 0.14,
            },
            0
          );

          // Own-axis lean while fully visible
          if (floatPhoto) {
            journey.to(
              floatPhoto,
              {
                rotation: desk ? 18 : 12,
                duration: 0.72,
              },
              0.1
            );
          }

          // Soft exit — fade only, stay in place (no horizontal sweep)
          journey.to(
            floatEl,
            {
              autoAlpha: 0,
              scale: 0.78,
              duration: 0.18,
            },
            0.82
          );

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
