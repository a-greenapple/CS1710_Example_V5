/*
 * main.js - shared state, the tooltip, and the wiring between the four pages.
 * Picking a country on page 1 also pins it on the map; the measure buttons on the map and the
 * skyline stay in sync.
 */
const state = {country: "Tunisia", age: "young", measure: "young", pinned: "Tunisia"};

// One tooltip for the whole page. Text comes from our own data file, never from user input.
const tooltipEl = document.getElementById("tooltip");
function showTip(event, html) {
    tooltipEl.innerHTML = html;
    tooltipEl.style.opacity = 1;
    const w = tooltipEl.offsetWidth, h = tooltipEl.offsetHeight;
    let x = event.clientX + 14, y = event.clientY - h - 12;
    if (x + w > window.innerWidth - 8) x = event.clientX - w - 14;
    if (y < 56) y = event.clientY + 18;
    tooltipEl.style.left = x + "px";
    tooltipEl.style.top = y + "px";
}
function hideTip() { tooltipEl.style.opacity = 0; }

{
    const crowd = new CrowdVis(state, COUNTRIES, country => {
        state.country = country;
        crowd.update();
        map.pin(country);                      // the map's side card follows the chosen country
    });
    const map = new LandmarkMapVis(state, COUNTRIES);
    const sky = new SkylineVis(state, COUNTRIES);
    new SideNav("sn-list", "sn-prev", "sn-next");

    // age toggle on the opening page
    d3.selectAll("[data-age]").on("click", function () {
        state.age = this.dataset.age;
        d3.selectAll("[data-age]").classed("on", function () { return this.dataset.age === state.age; })
            .attr("aria-pressed", function () { return this.dataset.age === state.age; });
        crowd.update();
    });

    // measure buttons, one set on the map page and one on the skyline page, kept in sync
    const segs = d3.selectAll(".measure-seg").selectAll("button").data(Object.entries(MEASURES)).join("button")
        .attr("type", "button").text(([, m]) => m.label)
        .on("click", (event, [key]) => { state.measure = key; render(); });
    function render() {
        segs.classed("on", ([key]) => key === state.measure).attr("aria-pressed", ([key]) => key === state.measure);
        map.update();
        sky.update();
    }

    crowd.update(true);
    map.pin(state.pinned);
    render();
}
