/*
 * LandmarkMapVis - the big map. Each surveyed country gets a badge with the team's landmark drawing,
 * filled up to its share, linked to the country by a dotted leader line. Small walking figures
 * (1 figure = 2 in 100 people) leave each country and fade, instead of dots. Hover a badge or a
 * country to see all its numbers in the side card; click to pin it.
 * The figures walk in random directions on purpose: the data has no destination.
 */
const LM_IDS = {"788": "Tunisia", "504": "Morocco", "478": "Mauritania", "422": "Lebanon",
                "275": "Palestine", "400": "Jordan", "368": "Iraq", "414": "Kuwait"};

// Where each badge sits (lon, lat): off the coast or over neighbours, so the Levant doesn't pile up
const LM_BADGES = {
    Mauritania: [-19.8, 19.6], Morocco: [-13.2, 33.6], Tunisia: [9.8, 40.4], Lebanon: [30.4, 39.4],
    Palestine: [27.4, 30.4], Jordan: [37.6, 24.2], Iraq: [44.8, 38.8], Kuwait: [52.0, 25.0]
};

// On phones the map is tall and narrow: badges sit in a row above and a row below the countries
const LM_BADGES_PHONE = {
    Morocco: [-9, 43], Tunisia: [9, 44.5], Lebanon: [27, 43], Iraq: [46, 43],
    Mauritania: [-13, 10], Palestine: [22, 12], Jordan: [36, 11], Kuwait: [52, 12]
};

class LandmarkMapVis {

    constructor(state, data) {
        this.state = state;            // shared {measure, pinned}
        this.data = data;
        this.byCountry = new Map(data.map(d => [d.country, d]));
        this.reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        this.initVis();
    }

    initVis() {
        let vis = this;
        vis.fig = d3.select("#map-fig");
        vis.svg = vis.fig.append("svg").attr("role", "img").attr("aria-label", "Map of the eight surveyed countries with their landmarks");
        vis.landG = vis.svg.append("g");
        vis.leaderG = vis.svg.append("g");
        vis.canvas = vis.fig.append("canvas").attr("aria-hidden", true).node();
        vis.ctx = vis.canvas.getContext("2d");
        vis.badgeLayer = vis.fig.append("div").attr("class", "badges");

        const geo = EMBEDDED_GEO;
        vis.features = topojson.feature(geo, geo.objects.countries).features;
        vis.survey = vis.features.filter(f => LM_IDS[f.id]);
        vis.survey.forEach(f => { f.country = LM_IDS[f.id]; });
        vis.projection = d3.geoMercator();
        vis.path = d3.geoPath(vis.projection);

        vis.landG.selectAll("path.m-land").data(vis.features.filter(f => !LM_IDS[f.id])).join("path").attr("class", "m-land");
        vis.countryPaths = vis.landG.selectAll("path.m-country").data(vis.survey).join("path")
            .attr("class", "m-country")
            .on("mouseenter", (event, d) => vis.showDetail(d.country))
            .on("mouseleave", () => vis.showDetail(vis.state.pinned))
            .on("click", (event, d) => vis.pin(d.country));
        // Natural Earth's Morocco outline also covers Western Sahara, a disputed territory. Draw Western Sahara
        // on top in the neutral land colour with a dashed edge, so the survey colour stays on Morocco itself.
        vis.wsahara = vis.features.find(f => f.id === "732");
        vis.landG.append("path").datum(vis.wsahara).attr("class", "m-disputed");
        vis.leaders = vis.leaderG.selectAll("path").data(vis.data).join("path").attr("class", "m-leader");

        // badges: landmark drawing + name + value
        vis.badges = vis.badgeLayer.selectAll("button").data(vis.data).join("button")
            .attr("type", "button").attr("class", "badge")
            .on("mouseenter focus", (event, d) => vis.showDetail(d.country))
            .on("mouseleave blur", () => vis.showDetail(vis.state.pinned))
            .on("click", (event, d) => vis.pin(d.country))
            .each(function (d) {
                const b = d3.select(this);
                makeLandmark(b, d.country, LANDMARKS[d.country].name);
                b.append("b").text(d.country);
                b.append("span").attr("class", "val");
            });

        // walking figures: up to 50 per country (100% / 2), each with a home inside the country
        vis.pools = new Map(vis.survey.map(f => [f.country, LandmarkMapVis.inside(f, 50, vis.wsahara).map(([lon, lat]) => ({
            lon, lat, angle: Math.random() * Math.PI * 2, dist: 28 + Math.random() * 46,
            dur: 4200 + Math.random() * 3200, phase: Math.random(), step: Math.random() * 6, a: 0
        }))]));
        vis.cur = new Map(vis.data.map(d => [d.country, 0]));      // tweened walker count per country

        new ResizeObserver(() => vis.resize()).observe(vis.fig.node());
        vis.resize();
        vis.tick = vis.tick.bind(vis);
        requestAnimationFrame(vis.tick);
    }

    // Random points inside a country (never inside the excluded shape, e.g. Western Sahara for Morocco)
    static inside(feature, n, exclude) {
        const [[w, s], [e, nn]] = d3.geoBounds(feature);
        const pts = [];
        let guard = 0;
        while (pts.length < n && guard++ < n * 400) {
            const p = [w + Math.random() * (e - w), s + Math.random() * (nn - s)];
            if (d3.geoContains(feature, p) && !(exclude && d3.geoContains(exclude, p))) pts.push(p);
        }
        while (pts.length < n) pts.push(d3.geoCentroid(feature));
        return pts;
    }

    resize() {
        let vis = this;
        const W = vis.fig.node().clientWidth, H = vis.fig.node().clientHeight;
        if (!W || !H) return;
        vis.W = W; vis.H = H;
        vis.small = W < 600;
        vis.anchors = vis.small ? LM_BADGES_PHONE : LM_BADGES;
        vis.svg.attr("width", W).attr("height", H);
        vis.dpr = window.devicePixelRatio || 1;
        vis.canvas.width = Math.round(W * vis.dpr);
        vis.canvas.height = Math.round(H * vis.dpr);

        // fit the countries and the badge spots; leave room on the right for the detail card on wide screens
        const right = W > 900 ? 300 : 0;
        const pad = vis.small ? 36 : 64;
        const fitTo = {type: "FeatureCollection", features: [...vis.survey,
            ...Object.values(vis.anchors).map(c => ({type: "Feature", geometry: {type: "Point", coordinates: c}}))]};
        vis.projection.fitExtent([[pad, pad + 8], [W - pad - right, H - pad]], fitTo);

        vis.landG.selectAll("path").attr("d", vis.path);
        vis.leaders.attr("d", d => {
            const [bx, by] = vis.projection(vis.anchors[d.country]);
            const [cx, cy] = vis.path.centroid(vis.survey.find(f => f.country === d.country));
            return `M${bx},${by} L${cx},${cy}`;
        });
        vis.badges.style("left", d => vis.projection(vis.anchors[d.country])[0] + "px")
            .style("top", d => vis.projection(vis.anchors[d.country])[1] + "px");
        vis.pools.forEach(pool => pool.forEach(p => { [p.x, p.y] = vis.projection([p.lon, p.lat]); }));
    }

    // Change what the map shows: colours, badge fills and numbers, and how many figures walk
    update() {
        let vis = this;
        const m = MEASURES[vis.state.measure];
        const cs = getComputedStyle(document.documentElement);
        const land = vis.resolve(cs.getPropertyValue("--land").trim() || "#e4dccd");
        const tone = getComputedStyle(vis.fig.node()).getPropertyValue(m.color === "young" ? "--young" : "--old").trim();
        const colorOf = c => {
            const v = vis.byCountry.get(c)[m.key];
            const t = m.color === "young" || vis.state.measure === "old" ? Math.max(0, Math.min(1, (v - 5) / 70)) : Math.min(1, v / 70);
            return d3.interpolateRgb(land, vis.resolve(tone))(0.15 + 0.85 * t);
        };
        vis.countryPaths.transition().duration(vis.reduceMotion ? 0 : 900).ease(d3.easeCubicInOut)
            .attr("fill", d => colorOf(d.country));

        vis.badgeLayer.classed("is-old", vis.state.measure === "old").classed("is-econ", vis.state.measure === "econ");
        vis.badges.attr("aria-label", d => `${d.country}: ${d[m.key].toFixed(1)}% ${m.long}`);
        vis.badges.select(".val").text(d => Math.round(d[m.key]) + "%");
        vis.badges.each(function (d) { setLandmarkFill(d3.select(this).select(".lm"), d[m.key], vis.state.measure); });

        // walkers follow the 18-29 or 50+ share; on the economy view they keep showing ages 18-29
        vis.walkKey = vis.state.measure === "old" ? "o8" : "y8";
        vis.walkOld = vis.state.measure === "old";
        const start = new Map(vis.cur);
        d3.select(vis.canvas).interrupt().transition().duration(vis.reduceMotion ? 0 : 1100).ease(d3.easeCubicInOut)
            .tween("walkers", () => t => vis.data.forEach(d =>
                vis.cur.set(d.country, start.get(d.country) + (d[vis.walkKey] / 2 - start.get(d.country)) * t)));

        vis.legend(m);
        vis.showDetail(vis.state.pinned);
    }

    // CSS colours can be light-dark(); resolve them through an element so d3 can interpolate
    resolve(color) {
        if (!vis_probe) { vis_probe = document.createElement("span"); vis_probe.style.display = "none"; document.body.appendChild(vis_probe); }
        vis_probe.style.color = color;
        return getComputedStyle(vis_probe).color;
    }

    pin(country) {
        this.state.pinned = country;
        this.countryPaths.classed("is-pinned", d => d.country === country);
        this.badges.classed("is-pinned", d => d.country === country);
        this.showDetail(country);
    }

    // The side card: the landmark large, filled to the 18-29 share, plus every number we have
    showDetail(country) {
        let vis = this;
        const d = vis.byCountry.get(country);
        if (!d) return;
        const card = d3.select("#map-detail").html("");
        const box = makeLandmark(card.append("div").attr("class", "detail-lm-wrap"), country, LANDMARKS[country].name)
            .classed("detail-lm", true);
        setLandmarkFill(box, d.y8, "young");
        card.append("h3").text(country);
        card.append("p").attr("class", "sub").text(LANDMARKS[country].name);
        const ch = d.y8 - d.y7;
        const rows = [
            ["Ages 18–29, thought about emigrating", `${d.y8.toFixed(1)}%`],
            ["Ages 50+", `${d.o8.toFixed(1)}%`],
            ["Rate the economy as good", `${d.e8.toFixed(1)}%`],
            ["Ages 18–29 in 2021–22", `${d.y7.toFixed(1)}%`, `${ch > 0 ? "+" : "−"}${Math.abs(ch).toFixed(1)} pts`, ch > 0 ? "up" : "down"],
            ["People aged 18–29 asked", d.n8.toLocaleString("en-US")]
        ];
        rows.forEach(r => {
            const row = card.append("div").attr("class", "drow");
            row.append("span").text(r[0]);
            const v = row.append("b").text(r[1]);
            if (r[2]) v.append("span").attr("class", r[3]).text(" " + r[2]);
        });
    }

    legend(m) {
        const old = this.state.measure === "old";
        d3.select("#map-legend").html(`
            <span><svg viewBox="0 0 16 22" aria-hidden="true"><g fill="none" stroke="${old ? "var(--old)" : "var(--young)"}" stroke-width="1.8" stroke-linecap="round">
              <circle cx="8" cy="4" r="2.6" fill="${old ? "var(--old)" : "var(--young)"}"/><path d="M8 7v7M8 14l-3.5 6M8 14l3.5 6M8 9l-4 3M8 9l4 3"/></g></svg>
              1 walking figure = 2 in 100 people aged ${old ? "50+" : "18–29"} who have thought about emigrating</span>
            <span><i class="ramp" style="background:linear-gradient(90deg,var(--land),${m.color === "young" ? "var(--young)" : "var(--old)"})"></i>
              Country colour and landmark fill: share ${m.long}</span>`);
    }

    // One canvas frame: stick figures walk out from home and fade
    tick(now) {
        let vis = this;
        const ctx = vis.ctx, dpr = vis.dpr || 1;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, vis.canvas.width, vis.canvas.height);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (!vis.colorAt || now - vis.colorAt > 700) {
            const cs = getComputedStyle(vis.fig.node());
            vis.cWalk = { young: vis.resolve(cs.getPropertyValue("--young")), old: vis.resolve(cs.getPropertyValue("--old")),
                          halo: vis.resolve(cs.getPropertyValue("--surface")) };
            vis.colorAt = now;
        }
        const color = vis.walkOld ? vis.cWalk.old : vis.cWalk.young;
        const s = vis.small ? 0.85 : 1.1;
        ctx.lineCap = "round"; ctx.lineJoin = "round";
        vis.pools.forEach((pool, c) => {
            const n = vis.cur.get(c) || 0;
            pool.forEach((p, i) => {
                const target = i < Math.floor(n) ? 1 : (i < n ? n - Math.floor(n) : 0);
                p.a += (target - p.a) * 0.06;
                if (p.a < 0.02 || p.x == null) return;
                const t = vis.reduceMotion ? p.phase : (p.phase + now / p.dur) % 1;
                const life = t < 0.1 ? t / 0.1 : 1 - (t - 0.1) / 0.9;
                const go = d3.easeQuadOut(t) * p.dist;
                const x = p.x + Math.cos(p.angle) * go, y = p.y + Math.sin(p.angle) * go;
                const sw = vis.reduceMotion ? 2 : Math.sin(now / 120 + p.step) * 3.2;     // leg swing
                ctx.globalAlpha = p.a * life;
                for (const pass of [0, 1]) {                                            // halo first, then ink
                    ctx.strokeStyle = pass ? color : vis.cWalk.halo;
                    ctx.lineWidth = (pass ? 1.7 : 4.2) * s;
                    ctx.beginPath();
                    ctx.moveTo(x, y - 10 * s); ctx.lineTo(x, y - 4.5 * s);                     // body
                    ctx.moveTo(x, y - 4.5 * s); ctx.lineTo(x - sw * s, y);                      // legs
                    ctx.moveTo(x, y - 4.5 * s); ctx.lineTo(x + sw * s, y);
                    ctx.moveTo(x, y - 8.5 * s); ctx.lineTo(x + sw * 0.8 * s, y - 5.5 * s);      // arms
                    ctx.moveTo(x, y - 8.5 * s); ctx.lineTo(x - sw * 0.8 * s, y - 5.5 * s);
                    ctx.stroke();
                    ctx.beginPath(); ctx.arc(x, y - 12.6 * s, (pass ? 2.3 : 3.3) * s, 0, Math.PI * 2);
                    ctx.fillStyle = pass ? color : vis.cWalk.halo; ctx.fill();
                }
            });
        });
        ctx.globalAlpha = 1;
        requestAnimationFrame(vis.tick);
    }
}
let vis_probe = null;   // hidden element used by resolve()
