/*
 * SideNav - the page navigator on the right. One small button per page; hovering shows the page's
 * name (with its Arabic word) and what it shows; clicking jumps there. The orange marker slides to
 * whichever page is on screen, so scrolling and clicking both keep it in step.
 */
class SideNav {

    constructor(listId, prevId, nextId) {
        this.pages = Array.from(document.querySelectorAll(".page"));
        this.list = d3.select("#" + listId);
        this.prev = d3.select("#" + prevId);
        this.next = d3.select("#" + nextId);
        this.active = -1;
        this.reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        this.initVis();
    }

    initVis() {
        let vis = this;
        vis.marker = vis.list.append("span").attr("class", "sn-marker").attr("aria-hidden", true);
        vis.buttons = vis.list.selectAll("li").data(vis.pages).join("li").append("button")
            .attr("type", "button").attr("class", "sn-btn")
            .attr("aria-label", (p, i) => `Page ${i + 1}: ${p.dataset.title}. ${p.dataset.desc}`)
            .on("click", (event, p) => vis.go(vis.pages.indexOf(p)))
            .each(function (p, i) {
                const b = d3.select(this);
                b.append("i");
                const tip = b.append("span").attr("class", "sn-tip");
                const t = tip.append("b").text(`${i + 1} · ${p.dataset.title}`);
                if (p.dataset.ar) t.append("span").attr("class", "ar").attr("lang", "ar").text(p.dataset.ar);
                tip.append("small").text(p.dataset.desc);
            });
        vis.prev.on("click", () => vis.go(vis.active - 1));
        vis.next.on("click", () => vis.go(vis.active + 1));

        // the page whose top has passed 40% of the screen height is the active one
        let ticking = false;
        const onScroll = () => {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(() => {
                ticking = false;
                const line = window.innerHeight * 0.4;
                let idx = 0;
                vis.pages.forEach((p, i) => { if (p.getBoundingClientRect().top <= line) idx = i; });
                vis.setActive(idx);
            });
        };
        window.addEventListener("scroll", onScroll, {passive: true});
        window.addEventListener("resize", onScroll);
        onScroll();
    }

    go(i) {
        if (i < 0 || i >= this.pages.length) return;
        this.pages[i].scrollIntoView({behavior: this.reduceMotion ? "auto" : "smooth", block: "start"});
    }

    setActive(i) {
        if (i === this.active) return;
        this.active = i;
        this.buttons.attr("aria-current", (p, j) => j === i ? "true" : null);
        const btn = this.buttons.nodes()[i];
        const li = btn.parentNode;
        this.marker.style("transform", `translateY(${li.offsetTop + (btn.offsetHeight - 22) / 2}px)`);
        this.prev.attr("disabled", i === 0 ? true : null);
        this.next.attr("disabled", i === this.pages.length - 1 ? true : null);
    }
}
