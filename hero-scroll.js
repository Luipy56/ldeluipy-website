/**
 * Luipy hero scroll probe — GSAP + ScrollTrigger
 * Modular, reusable: window.LuipyHeroScroll.init / destroy
 * Native scroll only (no pin / no hijack). scrub + reversible.
 * Animates transform + opacity only. Honors prefers-reduced-motion.
 */
(function (global) {
  "use strict";

  var ctx = null;
  var active = false;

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

  /**
   * @param {object} [opts]
   * @param {string|Element} [opts.root=.cover] hero section
   * @param {number|boolean} [opts.scrub=0.55] scrub lag (true = hard link)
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
    if (!copy || !visual) return false;

    var gsap = global.gsap;
    var ScrollTrigger = global.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);
    gsap.config({ force3D: true, nullTargetWarn: false });

    root.classList.add("is-scroll-driven");
    if (photo) photo.style.animation = "none";

    var scrub = opts.scrub == null ? 0.55 : opts.scrub;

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

          var tl = gsap.timeline({
            defaults: { ease: "none", force3D: true },
            scrollTrigger: {
              trigger: root,
              start: "top top",
              end: "bottom top",
              scrub: scrub,
              invalidateOnRefresh: true,
              // no pin → preserve native scroll
            },
          });

          tl.to(
            copy,
            {
              y: desk ? -72 : -36,
              scale: desk ? 0.97 : 0.98,
              opacity: 0.12,
              rotation: desk ? -1.2 : -0.6,
            },
            0
          );

          tl.to(
            visual,
            {
              y: desk ? -110 : -48,
              x: desk ? 36 : 12,
              scale: desk ? 0.86 : 0.9,
              opacity: 0.18,
              rotation: desk ? 6 : 3,
            },
            0
          );

          if (photo) {
            tl.to(
              photo,
              {
                rotationY: desk ? -22 : -10,
                rotationX: desk ? 10 : 4,
                scale: 0.94,
              },
              0
            );
          }

          if (art) {
            tl.to(
              art,
              {
                scale: 1.08,
                opacity: 0.45,
              },
              0
            );
          }

          return function () {
            /* matchMedia cleanup handled by context */
          };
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
    // Defer one frame so enter-* CSS animations can settle positions
    requestAnimationFrame(function () {
      init();
    });
  });
})(typeof window !== "undefined" ? window : this);
