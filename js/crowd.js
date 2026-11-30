/*
 * CrowdVis - the opening page (replaces the 100 dots).
 * 100 line-drawn people stand in front of the chosen country's landmark. The share who have thought
 * about emigrating turn orange (blue for ages 50+) and walk out of the frame, leaving a dashed outline
 * where they stood. Switching country or age makes only the difference move: extra people walk out,
 * or walk back in from the right and take their place again.
 */
class CrowdVis {

    constructor(state, data, onChoose) {
        this.state = state;              // shared {country, age}
        this.data = data;                // COUNTRIES
        this.onChoose = onChoose;        // called when the reader picks a country
        this.W = 760; this.H = 360;
        this.reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        this.initVis();
    }

    initVis() {
        let vis = this;
        vis.svg = d3.select("#crowd");

        // 5 rows x 20 people; back rows smaller and higher, so the crowd has depth
        const order = d3.shuffle(d3.range(100));
        vis.people = [];
        for (let r = 0; r < 5; r++) {
            for (let c = 0; c < 20; c++) {
                const i = r * 20 + c;
                vis.people.push({
                    i, rank: order.indexOf(i), away: false,
                    s: 0.64 + r * 0.09,
                    x: 24 + c * 36.5 + (r % 2) * 17 + (Math.random() - 0.5) * 8,
                    y: 170 + r * 45 + (Math.random() - 0.5) * 6
                });
            }
        }

        // dashed outlines that show where someone used to stand
        vis.ghosts = vis.svg.append("g").selectAll("g").data(vis.people).join("g")
            .attr("transform", d => `translate(${d.x},${d.y}) scale(${d.s})`)
            .call(g => {
                g.append("circle").attr("class", "ghost").attr("cy", -50).attr("r", 6.5);
                g.append("path").attr("class", "ghost").attr("d", "M-7,-41 Q0,-45 7,-41 L8,-21 Q0,-18 -8,-21 Z M-3,-21 L-4,0 M3,-21 L4,0");
            });

        // the people themselves (drawn back row first)
        vis.nodes = vis.svg.append("g").selectAll("g.person").data(vis.people).join("g")
            .attr("class", "person")
            .attr("transform", d => vis.homeT(d))
            .style("opacity", 0)
            .on("mousemove", (event, d) => vis.tip(event, d))
            .on("mouseleave", hideTip);
        const flip = vis.nodes.append("g").attr("class", "flip");
        flip.append("path").attr("class", "limb leg leg-a").attr("d", "M-3,-22 L-4,0");
        flip.append("path").attr("class", "limb leg leg-b").attr("d", "M3,-22 L4,0");
        const torso = flip.append("g").attr("class", "torso");
        torso.append("path").attr("class", "limb arm arm-a").attr("d", "M-6,-40 L-10,-25");
        torso.append("path").attr("class", "limb arm arm-b").attr("d", "M6,-40 L10,-25");
        torso.append("path").attr("class", "skin").attr("d", "M-7,-41 Q0,-45 7,-41 L8,-21 Q0,-18 -8,-21 Z");
        torso.append("circle").attr("class", "skin").attr("cy", -50).attr("r", 6.5);
        // every walker swings at its own rhythm
        vis.nodes.selectAll(".leg, .arm, .torso").style("animation-delay", () => `${-Math.random()}s`);

        vis.buildChooser();
        d3.select("#replay").on("click", () => vis.replay());
    }

    homeT(d, dir = 1) { return `translate(${d.x},${d.y}) scale(${d.s * dir},${d.s})`; }
    awayT(d, dir = 1) { return `translate(${this.W + 30 + Math.random() * 40},${d.y}) scale(${d.s * dir},${d.s})`; }

    // Country strip: a card per country with a small landmark filled to its share
    buildChooser() {
        let vis = this;
        vis.cards = d3.select("#chooser").selectAll("button").data(vis.data).join("button")
            .attr("type", "button").attr("class", "chip-c").attr("role", "radio")
            .on("click", (event, d) => vis.onChoose(d.country))
            .each(function (d) {
                const card = d3.select(this);
                makeLandmark(card, d.country).classed("chip-lm", true);
                card.append("b").text(d.country);
                card.append("span").attr("class", "chip-val");
            });
    }

    update(first = false) {
        let vis = this;
        const s = vis.state;
        const row = vis.data.find(d => d.country === s.country);
        const value = s.age === "old" ? row.o8 : row.y8;
        const N = Math.round(value);
        vis.N = N; vis.row = row;

        // words
        const who = s.age === "old" ? `${row.people} aged 50 and over` : `young ${row.people}`;
        d3.select("#people-title").text(`${N} of 100 ${who} have thought about leaving.`);
        d3.select("#people-sub").text(`Each figure is one person aged ${s.age === "old" ? "50 or over" : "18–29"}. ` +
            `The ${s.age === "old" ? "blue" : "orange"} ones have thought about emigrating, and they walk out of the picture. ` +
            `Pick a country, switch the age group, or hover anyone in the crowd.`);
        d3.select("#crowd-caption").text(LANDMARKS[s.country].name);
        vis.swapLandmark(LANDMARKS[s.country].lines);

        // chooser cards
        vis.cards.attr("aria-checked", d => d.country === s.country)
            .attr("aria-label", d => `${d.country}: ${Math.round(s.age === "old" ? d.o8 : d.y8)} in 100`);
        vis.cards.select(".chip-val").text(d => `${Math.round(s.age === "old" ? d.o8 : d.y8)}%`);
        vis.cards.each(function (d) { setLandmarkFill(d3.select(this).select(".lm"), s.age === "old" ? d.o8 : d.y8, s.age); });

        vis.nodes.classed("is-old", s.age === "old");
        if (first) {
            // fade the crowd in, then let the leavers go
            vis.nodes.transition().duration(vis.reduceMotion ? 0 : 900).delay(d => vis.reduceMotion ? 0 : d.i * 6)
                .ease(d3.easeCubicOut).style("opacity", 1);
            setTimeout(() => vis.move(), vis.reduceMotion ? 0 : 1300);
        } else {
            vis.move();
        }
    }

    // Move only the people whose status changed
    move() {
        let vis = this;
        const leaving = vis.people.filter(d => d.rank < vis.N && !d.away).sort((a, b) => a.rank - b.rank);
        const returning = vis.people.filter(d => d.rank >= vis.N && d.away).sort((a, b) => a.rank - b.rank);
        vis.nodes.classed("leaves", d => d.rank < vis.N);
        leaving.forEach((d, k) => vis.leave(d, k));
        returning.forEach((d, k) => vis.comeBack(d, k));
    }

    leave(d, k) {
        let vis = this;
        d.away = true;
        const node = vis.nodes.filter(p => p === d);
        const ghost = vis.ghosts.filter(p => p === d).selectAll(".ghost");
        if (vis.reduceMotion) { node.attr("transform", vis.awayT(d)); ghost.classed("on", true); return; }
        const walk = 2600 + (vis.W - d.x) * 6;                         // further to go, longer walk
        node.interrupt("move").transition("move")
            .delay(250 + k * 55).duration(walk).ease(d3.easeSinIn)
            .on("start", function () { d3.select(this).classed("walking", true); ghost.classed("on", true); })
            .attr("transform", vis.awayT(d))
            .on("end", function () { d3.select(this).classed("walking", false); });
    }

    comeBack(d, k) {
        let vis = this;
        d.away = false;
        const node = vis.nodes.filter(p => p === d);
        const ghost = vis.ghosts.filter(p => p === d).selectAll(".ghost");
        if (vis.reduceMotion) { node.attr("transform", vis.homeT(d)); ghost.classed("on", false); return; }
        node.interrupt("move")
            .attr("transform", vis.awayT(d, -1)).classed("walking", true)     // enter from the right, facing left
            .transition("move").delay(150 + k * 70).duration(2400 + (vis.W - d.x) * 5).ease(d3.easeSinOut)
            .attr("transform", vis.homeT(d, -1))
            .on("end", function () {
                d3.select(this).classed("walking", false).attr("transform", vis.homeT(d));
                ghost.classed("on", false);
            });
    }

    // Everyone back home at once, then the same people leave again
    replay() {
        let vis = this;
        vis.nodes.interrupt("move").classed("walking", false).attr("transform", d => vis.homeT(d)).style("opacity", 0)
            .transition().duration(vis.reduceMotion ? 0 : 500).style("opacity", 1);
        vis.ghosts.selectAll(".ghost").classed("on", false);
        vis.people.forEach(d => { d.away = false; });
        setTimeout(() => vis.move(), vis.reduceMotion ? 0 : 700);
    }

    // Crossfade the landmark behind the crowd
    swapLandmark(src) {
        const a = d3.select("#crowd-lm-a"), b = d3.select("#crowd-lm-b");
        const on = a.classed("is-on") ? a : b, off = on === a ? b : a;
        if (on.attr("src") === src) return;
        if (!on.attr("src")) { on.attr("src", src); return; }
        off.attr("src", src);
        on.classed("is-on", false);
        off.classed("is-on", true);
    }

    tip(event, d) {
        const s = this.state, row = this.row, leaves = d.rank < this.N;
        const ages = s.age === "old" ? "aged 50+" : "aged 18–29";
        showTip(event, leaves
            ? `<b>Has thought about emigrating</b>One of ${this.N} in 100 ${row.people} ${ages}`
            : `<b>Has not thought about it</b>One of ${100 - this.N} in 100 ${row.people} ${ages}`);
    }
}
