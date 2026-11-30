/*
 * Numbers for the example, copied from the team's cleaned tables (weighted, "don't know" dropped):
 *   data/country_summary.csv   youth_wants_leave (ages 18-29) and econ_good, Waves VII and VIII
 *   data/emigration_by_age.csv wants_leave for ages 50+, Wave VIII
 * Q104: "Have you ever thought about emigrating?"  econ = rate the economy "very good" or "good".
 */
const COUNTRIES = [
    // west → east, the order used on the chooser strip
    {country: "Mauritania", people: "Mauritanians", y8: 27.4, o8: 12.5, e8: 37.2, y7: 21.7, e7: 33.3, n8: 422, lon: -10.9, lat: 20.3},
    {country: "Morocco",    people: "Moroccans",    y8: 55.6, o8: 11.3, e8: 33.1, y7: 47.5, e7: 34.1, n8: 877, lon: -6.5,  lat: 31.8},
    {country: "Tunisia",    people: "Tunisians",    y8: 70.9, o8: 20.7, e8: 10.9, y7: 65.4, e7: 13.8, n8: 482, lon: 9.4,   lat: 34.1},
    {country: "Lebanon",    people: "Lebanese",     y8: 58.2, o8: 22.9, e8: 1.3,  y7: 59.9, e7: 0.5,  n8: 595, lon: 35.9,  lat: 33.9},
    {country: "Palestine",  people: "Palestinians", y8: 34.7, o8: 11.8, e8: 19.8, y7: 38.7, e7: 30.1, n8: 404, lon: 35.2,  lat: 31.9},
    {country: "Jordan",     people: "Jordanians",   y8: 54.3, o8: 23.7, e8: 21.9, y7: 63.4, e7: 14.6, n8: 582, lon: 36.4,  lat: 31.0},
    {country: "Iraq",       people: "Iraqis",       y8: 30.8, o8: 16.9, e8: 41.7, y7: 38.8, e7: 25.6, n8: 1152, lon: 43.7, lat: 33.0},
    {country: "Kuwait",     people: "Kuwaitis",     y8: 26.6, o8: 4.0,  e8: 65.4, y7: 22.9, e7: 73.2, n8: 322, lon: 47.6,  lat: 29.3}
];

// The three things the map and the skyline can show
const MEASURES = {
    young: {key: "y8", label: "Ages 18–29", long: "aged 18–\u206029 who have thought about emigrating", color: "young"},
    old:   {key: "o8", label: "Ages 50+",   long: "aged 50 and over who have thought about emigrating", color: "old"},
    econ:  {key: "e8", label: "Economy good", long: "who rate the economy as good", color: "econ"}
};
