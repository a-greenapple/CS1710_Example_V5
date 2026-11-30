/*
 * Landmark "barometer" helper used by every view.
 * A landmark is three layers: a coloured block masked to the building's silhouette (the fill),
 * which rises from the bottom to the share, and the team's ink drawing on top.
 */
function makeLandmark(parent, country, alt = "") {
    const L = LANDMARKS[country];
    const box = parent.append("div").attr("class", "lm").style("aspect-ratio", `${L.w} / ${L.h}`);
    const fill = box.append("div").attr("class", "lm-fill")
        .style("-webkit-mask-image", `url("${L.mask}")`)
        .style("mask-image", `url("${L.mask}")`);
    fill.append("i");
    box.append("img").attr("class", "lm-lines").attr("src", L.lines).attr("alt", alt);
    return box;
}

// value = 0..100; mode = "young" (orange), "old" or "econ" (blue)
function setLandmarkFill(box, value, mode = "young") {
    box.select(".lm-fill").classed("is-old", mode === "old").classed("is-econ", mode === "econ");
    box.select(".lm-fill i").style("height", Math.max(0, Math.min(100, value)) + "%");
}
