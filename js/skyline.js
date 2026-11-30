/*
 * SkylineVis - the landmark barometer. Every country is its landmark, filled from the bottom to the
 * share (a building filled to the top would be 100%). A dashed level line carries the number.
 * Switching the measure tweens the fills and re-sorts the skyline with a FLIP animation, so each
 * landmark glides to its new place instead of jumping.
 */
class SkylineVis {

    constructor(state, data) {
        this.state = state;
        this.data = data;
        this.reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        this.initVis();
    }

    initVis() {
        let vis = this;
        vis.items = d3.select("#sky").selectAll("figure").data(vis.data, d => d.country).join("figure")
            .attr("class", "sky-item")
            .each(function (d) {
                const fig = d3.select(this);
                const box = makeLandmark(fig, d.country, LANDMARKS[d.country].name);
                box.append("span").attr("class", "sky-level").append("b");
                const cap = fig.append("figcaption");
                cap.append("b").text(d.country);
                cap.append("span").text(LANDMARKS[d.country].name.replace(" (placeholder sketch)", " · placeholder"));
            })
            .on("mousemove", (event, d) => showTip(event,
                `<b>${d.country}</b>Ages 18–29: ${d.y8.toFixed(1)}%<br>Ages 50+: ${d.o8.toFixed(1)}%<br>` +
                `Economy good: ${d.e8.toFixed(1)}%<br>18–29 in 2021–22: ${d.y7.toFixed(1)}%`))
            .on("mouseleave", hideTip);
    }

    update() {
        let vis = this;
        const m = MEASURES[vis.state.measure];
        d3.select("#sky-title").text(vis.state.measure === "econ"
            ? "Each landmark fills up to the share who rate the economy as good"
            : `Each landmark fills up to the share ${m.long}`);

        // fills and level lines (CSS transitions do the easing)
        vis.items.each(function (d) {
            const item = d3.select(this), v = d[m.key];
            setLandmarkFill(item.select(".lm"), v, vis.state.measure);
            item.select(".sky-level").style("bottom", v + "%").select("b").text(`${Math.round(v)}%`);
        });

        // FLIP re-sort: First positions, re-order the DOM, Invert with a transform, then Play to zero
        const nodes = vis.items.nodes();
        const first = new Map(nodes.map(n => [n, n.getBoundingClientRect()]));
        vis.items.sort((a, b) => b[m.key] - a[m.key]);          // d3 re-orders the elements
        if (vis.reduceMotion) return;
        nodes.forEach(n => {
            const a = first.get(n), b = n.getBoundingClientRect();
            const dx = a.left - b.left, dy = a.top - b.top;
            if (!dx && !dy) return;
            n.style.transition = "none";
            n.style.transform = `translate(${dx}px, ${dy}px)`;
        });
        requestAnimationFrame(() => requestAnimationFrame(() => nodes.forEach(n => {
            n.style.transition = "transform .9s cubic-bezier(.65,0,.35,1)";
            n.style.transform = "";
        })));
    }
}
