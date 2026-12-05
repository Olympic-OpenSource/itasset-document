/* Copyright 2026 Olympic-OpenSource */
/* SPDX-License-Identifier: Apache-2.0 */

(function () {
    let revealObserver = null;
    let scrollHandler = null;

    function initDxosLanding() {
        if (revealObserver) {
            revealObserver.disconnect();
            revealObserver = null;
        }
        if (scrollHandler) {
            window.removeEventListener("scroll", scrollHandler);
            scrollHandler = null;
        }

        const hero = document.querySelector(".dxos-hero");
        if (!hero) {
            document.body.classList.remove("dxos-scrolled");
            return;
        }

        document.documentElement.classList.add("dxos-js-ready");

        // 1. Chuyển nền Header mượt + hiệu ứng parallax nhẹ khi cuộn khỏi Hero
        let ticking = false;
        const updateOnScroll = () => {
            const y = window.scrollY || 0;
            document.body.classList.toggle("dxos-scrolled", y > 40);

            const vh = window.innerHeight || 800;
            if (y <= vh * 1.2) {
                const shift = Math.min(y * 0.18, 120);
                hero.style.setProperty("--dxos-parallax", `${shift}px`);
            }
            ticking = false;
        };

        scrollHandler = () => {
            if (!ticking) {
                window.requestAnimationFrame(updateOnScroll);
                ticking = true;
            }
        };

        window.addEventListener("scroll", scrollHandler, { passive: true });
        updateOnScroll();

        // 2. Hiệu ứng trượt hiện dần (staggered fade-up) khi kéo tới từng khối
        const targets = document.querySelectorAll(
            ".dxos-section-title, .dxos-section-sub, .dxos-card, .dxos-repo-card, .dxos-step-card, .dxos-member, .md-typeset .mermaid"
        );

        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduceMotion || !("IntersectionObserver" in window)) {
            targets.forEach((el) => el.classList.add("is-visible"));
            return;
        }

        // Gán độ trễ nối tiếp cho các thẻ cùng hàng
        document
            .querySelectorAll(".dxos-bento__row--top, .dxos-bento__row--bottom, .dxos-repos, .dxos-steps, .dxos-team")
            .forEach((group) => {
                Array.from(group.children).forEach((child, idx) => {
                    child.style.transitionDelay = `${idx * 80}ms`;
                });
            });

        revealObserver = new IntersectionObserver(
            (entries, observer) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("is-visible");
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.12, rootMargin: "0px 0px -48px 0px" }
        );

        targets.forEach((el) => {
            el.classList.add("dxos-reveal");
            revealObserver.observe(el);
        });
    }

    if (typeof document$ !== "undefined") {
        document$.subscribe(initDxosLanding);
    } else {
        document.addEventListener("DOMContentLoaded", initDxosLanding);
    }
})();   