# Star parameter catalog (assets-beth/stars/catalog/)

Real per-star inputs for `assets-beth/stars/stars.js` (buildStar / buildWhiteDwarf / buildNeutronStar). Built Dec 13, 2026 by Beth. Build scripts: `/workspace/beth-asset-tools/starcat/` (step1_gamelist.py, gaia_q.py, wiki_fetch.py, wiki_parse.py, build.py, write_out.py).

## Files
- stars_params.json: 731538 bytes (gzip -9: 142725)
- stars_params.min.json: 498748 bytes (gzip -9: 125489)
- stars_params_hyg.json: 2149838 bytes (gzip -9: 610013)
- famous_stars.json: 220518 bytes (gzip -9: 36689)

- **stars_params.json**: every star the game *names*: all exoplanet hosts (`CAT6.hosts`), the named stars (`CAT4.named`), and the hand-made stars in data.js, data2.js and app.js. Count by set: host: 4868, named: 460, hand: 29. Format: `{fields, src_order, src_codes, rows:[[...]]}` (array of arrays, header in `fields`).
- **stars_params.min.json**: the same rows without src/est/hip/set, for shipping.
- **stars_params_hyg.json**: optional second tier, covering the 30,000 HYG background stars in `P23_HYG`, keyed by their array index. It's 2.1 MB raw (about 0.6 MB gzipped), which is over the 1.5 MB target. Lazy-load it, or ship only the rows you need. `estMask` bits: teff 1, radius 2, mass 4, lum 8, rot 16, act 32, lumClass 64, flare 128.
- **famous_stars.json**: 152 best-studied stars, with every infobox component (1 = primary, 2/3 = companions), the citation Wikipedia gives for each field, the Wikipedia revision id, HIP/HD numbers, and the matching game ids.
- **credits_catalog.json**: catalogues, credit lines and licences.

## Fields (stars_params.json)
| field | meaning |
|---|---|
| id | game key (see Joining) |
| name, spt | name; spectral type as catalogued (blank if none) |
| teff_K, radius_Rsun, mass_Msun, lum_Lsun | effective temperature; radius, mass and bolometric luminosity in solar units (mass may be null for giants) |
| lumClass | V, IV, III, II, I (all supergiant classes 0/Ia/Iab/Ib), D (white dwarf), L/T/Y (brown dwarf), NS (neutron star) |
| kind | star, wd, bd, ns |
| rot_days | rotation period in days |
| activity / activityCat | 0 to 1, and quiet (<0.2), moderate (<0.5), active (<0.8), or flare-star |
| flare_per_day | only for flare stars (see the flare notes) |
| src | 6 letters, one per field in the order teff, radius, mass, lum, rot, act. The codes are listed in `src_codes`. |
| est | comma list of the fields that are **estimated**, not measured. The game should tag these "est." |
| hip, set | Hipparcos number; source set (host, named or hand) |

Source letters: W = Wikipedia infobox (cited paper in famous_stars.json), X = NASA Exoplanet Archive, G = Gaia DR3 GSP-Phot, F = Gaia DR3 FLAME, K = Kepler rotation (McQuillan 2014 / Santos 2021), N = MEarth rotation (Newton 2016), R = log R'HK activity, L = flare literature. These letters are **estimates**: J = JSDC photometric diameter, H = V mag + bolometric correction, S = spectral type → Mamajek table, C = B-V colour → Teff, M = mass → Teff (Mamajek), B = Stefan–Boltzmann, Y = typical value by type, Z = placeholder.

## Joining with the game
- Exoplanet hosts: `id = p4id('host_' + CAT6.hosts[i][0])`, which is exactly the id `p6sys()` creates (app.js line ~1493).
- Named stars: `id = p4id('star_' + CAT4.named[i][0])`, the id built at app.js line ~674.
- Hand stars: the literal ids `sun`, `sun_far`, `sirius`, `alphacen`, `proxima`, `barnard`, `trappist1`, `p21_k16`, `p21_k452`, the size-compare ids `star_<x>` from the app.js ST list (star_sun, star_sirius, star_siriusb, star_proxima, star_r136a1, star_polaris, star_arcturus, star_rigel, star_betelgeuse, star_uy, star_vycma, star_stephenson, star_neutron), and the data.js SIZE_OBJECTS ids arcturus, rigel, betelgeuse and uy.
- **Companions of multiple systems** use `<id>#B`: `sirius#B` (Sirius B, white dwarf), `alphacen#B` and `p21_k16#B`. Proxima already has its own id. For other multiples, famous_stars.json lists every infobox component, and `multi` on host rows (from sy_snum in the Exoplanet Archive) tells you how many stars the system has. The Archive gives parameters only for the planet host.
- Background HYG stars: `stars_params_hyg.json` row `p23` = index i in `P23_HYG` (the 8-byte records decoded in p23build). The index was matched back to HYG v3 `id` (column `hyg`), and all 30,000 matched. Gaia P55 points (155,704) are **not** covered per star. For those, use the colour → Teff note below.

```js
const cat = await (await fetch('assets-beth/stars/catalog/stars_params.json')).json();
const F = Object.fromEntries(cat.fields.map((f, i) => [f, i]));
const byId = new Map(cat.rows.map(r => [r[F.id], r]));
function starFor(body, seed) {            // body.id is the game id
  const r = byId.get(body.id); if (!r) return null;
  const P = { teff: r[F.teff_K], radius: r[F.radius_Rsun], seed,
              rotationDays: r[F.rot_days], activity: r[F.activity], flareRate: r[F.flare_per_day] || 0 };
  if (r[F.kind] === 'wd') return buildWhiteDwarf({ teff: P.teff, radius: P.radius });
  if (r[F.kind] === 'ns') return buildNeutronStar({});
  return buildStar({ ...P, lumClass: r[F.lumClass] });   // lumClass 'L','T','Y' = brown dwarf
}
const isEst = (r, field) => r[F.est].split(',').includes(field);   // show "est." when true
```
(The parameter names for rotation, activity and flares should match whatever stars.js uses. The record supplies the values.)

## Coverage (measured = from a catalogue or literature, not estimated)
| field | named+hosts+hand (stars_params) | HYG 30k (stars_params_hyg) |
|---|---|---|
| teff | 4812 / 5357 (90%) | 14242 / 30000 (47%) |
| radius | 4813 / 5357 (90%) | 14325 / 30000 (48%) |
| mass | 5103 / 5357 (95%) | 13544 / 30000 (45%) |
| lum | 4818 / 5357 (90%) | 14054 / 30000 (47%) |
| rot | 1202 / 5357 (22%) | 71 / 30000 (0%) |
| act | 455 / 5357 (8%) | 9 / 30000 (0%) |

## Estimation methods (always flagged in `est`)
- **Teff**:
  - Spectral type → Mamajek "Modern mean dwarf colour/Teff sequence" (v2022.04.16). Used for O/B/L/T/Y types and for dwarfs and subgiants.
  - Otherwise B-V colour → Ballesteros (2012) formula, used for giants.
  - White dwarfs use Teff ≈ 50,400 / (DA number).
  - Microlensing hosts that have only a mass use the Mamajek mass → Teff relation.
- **Luminosity**: HYG V absolute magnitude plus the Mamajek BCv at that Teff, or else Stefan–Boltzmann from R and T.
- **Radius**:
  - JSDC v2 photometric angular diameter × distance (R = 0.1075 · θ[mas] · d[pc]).
  - Otherwise Stefan–Boltzmann R = √L · (5772/T)².
  - Otherwise the Mamajek dwarf radius, or a typical radius (giant 12, bright giant 40, supergiant 150 R☉, white dwarf 0.012).
- **lumClass**: when the type has no class, it comes from the absolute-magnitude excess over the main sequence at that Teff.
- **Rotation**:
  - FGK dwarfs (3500–6200 K): Barnes (2007) gyrochronology, using the archive age if listed, else 4 Gyr.
  - Mid/late M dwarfs: 70 d, typical of slow field rotators (Newton 2016).
  - Hot stars: P = 50.6 · R / v_eq with typical v_eq of O 130, B 150, A 120 and F 40 km/s.
  - Giants and cool supergiants: v = 5 km/s. Hot supergiants: 50 km/s.
  - White dwarfs: 1 d. Brown dwarfs: 0.2 d.
- **Activity**:
  - Measured log R'HK maps linearly from −5.1 (0.1) to −4.4 (≈0.9).
  - Otherwise the Rossby number Ro = P/τ, with τ from Wright et al. (2011), scaled so that Ro 0.1 → 0.9 and the Sun → 0.33.
  - Hot stars (>7500 K) and white dwarfs: 0.05. Giants: 0.15. Supergiants: 0.2.
- **Flares**:
  - Literature rates for Proxima Cen (63/day above ~10^28.5 erg, Davenport+2016 MOST) and TRAPPIST-1 (0.53/day, Vida+2017 K2).
  - Other known flare stars (AD Leo, EV Lac, YZ CMi, UV/BL Ceti, Wolf 359, EZ Aqr, Ross 154, DO Cep) have **estimated** rates of 1–3 per day.
  - Any other star that the Rossby estimate puts at "flare-star" level gets 2/day (est).
  - Rates depend strongly on the energy threshold. Treat them as relative visual rates.

## Gaia background points (P55_GAIA)
These carry BP-RP and absolute G. If you need a Teff, interpolate Mamajek's Bp-Rp → Teff column (in stars_params' sources). It's a dwarf scale, so label it est.

## Spot check: pipeline value (with the Wikipedia overrides switched OFF) vs literature (the Wikipedia-cited value)
| star | id | pipeline Teff (src) | literature Teff | pipeline R (src) | lit. R | pipeline L | lit. L |
|---|---|---|---|---|---|---|---|
| Sirius | p4_star_sirius | 9700 K (S) | 9845.0 K | 1.77 (B) | 1.7144 | 25 | 24.74 |
| Vega | p4_star_vega | 9700 K (S) | 10070.0 K | 2.62 (B) | 2.726 | 54.8 | 47.2 |
| Arcturus | p4_star_arcturus | 4234 K (C) | 4286.0 K | 27.6 (B) | 25.4 | 220 | 170.0 |
| Aldebaran | p4_star_aldebaran | 3737 K (C) | 3900.0 K | 53.4 (B) | 45.1 | 502 | 439.0 |
| Betelgeuse | p4_star_betelgeuse | 3794 K (C) | 3779.0 K | 453 (B) | 640.0 | 3.83e+04 | 65000.0 |
| Rigel | p4_star_rigel | 12300 K (S) | 12100.0 K | 66.6 (B) | 74.1 | 9.15e+04 | 120000.0 |
| Procyon | p4_star_procyon | 6550 K (S) | 6582.0 K | 2.03 (B) | 2.043 | 6.85 | 7.049 |
| Altair | p4_star_altair | 7760 K (S) | 6780.0 K | 1.77 (B) | 2.008 | 10.2 | 10.6 |
| Capella | p4_star_capella | 3660 K (S) | 4970.0 K | 53.7 (B) | 11.98 | 466 | 78.7 |
| Spica | p4_star_spica | 26000 K (S) | 25300.0 K | 6.99 (B) | 7.47 | 2.01e+04 | 20500.0 |
| Regulus | p4_star_regulus | 14000 K (S) | 11010.0 K | 3.18 (B) | 4.21 | 350 | 341.0 |
| Antares | p4_star_antares | 3316 K (C) | 3660.0 K | 764 (B) | 680.0 | 6.36e+04 | 75900.0 |
| Proxima Centauri | p4_star_proxima_centauri | 2829 K (G) | 2833.0 K | 0.162 (F) | 0.162 | 0.00152 | 0.001567 |
| Epsilon Eridani | p4_host_eps_eri | 5020 K (X) | 5085.0 K | 0.759 (X) | 0.742 | 0.381 | 0.326 |
| Tau Ceti | p4_host_tau_cet | 5310 K (X) | 5382.0 K | 0.83 (X) | 0.801 | 0.495 | 0.48 |
| Fomalhaut | p4_star_fomalhaut | 8600 K (S) | 8590.0 K | 1.83 (B) | 1.842 | 16.5 | 16.63 |
| Polaris | p4_star_polaris | 5830 K (C) | 6015.0 K | 48.2 (B) | 46.27 | 2.42e+03 | 1260.0 |
| Deneb | p4_star_deneb | 9106 K (C) | 8900.0 K | 91.4 (B) | 1.0 | 5.18e+04 | 117500.0 |

Most stars agree to within about 5% in Teff and about 15% in R and L. The known misses, all of which the shipped catalogue fixes with the Wikipedia values:
- **Capella**: a composite giant binary whose catalogued type maps badly.
- **Regulus**: a fast rotator.
- **Altair**: its spectral-type scale runs hot.
- **Polaris and Betelgeuse**: their luminosity depends on distance.
- **Deneb**: the infobox radius is a computed template, so R comes from Stefan–Boltzmann (≈144 R☉; published radii for Deneb are larger, roughly 200 R☉, so treat it as est.).

The Sun is 5772 K and 1 R☉ (IAU 2015 B3). The file has no NaN or Infinity values. Teff runs from 250 K (a Y dwarf) to 57,000 K. The one null Teff is the generic neutron star, which by design has no temperature.

## Caveats
- The CDS Strasbourg servers (VizieR main, SIMBAD and cdsarc) returned an "unavailable" page during the build. All VizieR tables came from the CfA mirror (vizier.cfa.harvard.edu), and SIMBAD wasn't used.
- RECONS/CNS5 weren't used. Nearby-star coverage comes from HYG (Gliese), Gaia DR3 and Wikipedia.
- Gaia GSP-Phot is dropped for stars brighter than G = 4 (saturation) and when the white-dwarf probability is above 0.5.
- Exoplanet Archive values are the single solution the archive picked for each star.
- The Wikipedia values are parsed automatically from the infobox. famous_stars.json lists the cited paper for each field so it can be audited. One unit was fixed by hand: Betelgeuse's rotation is 36 yr (Kervella+2018).
- The flare-rate references for Davenport 2016 and Vida 2017 are given as best recalled and should be checked before they appear in on-screen text.
