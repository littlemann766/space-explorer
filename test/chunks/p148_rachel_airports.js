/* RachelAirportsFlightPack v1.0.0 — Worldwide 3D Airports + Flight Plan & Flight Autopilot
 * Pure JS, zero-dependency, 60 fps IIFE for Space Explorer (zero runtime network fetches).
 * Exposes window.RachelAirportsFlightPack and globalThis.RachelAirportsFlightPack.
 * Built by build_pack.mjs — do not edit directly; edit src/*.js instead.
 */
(function (root) {
  'use strict';

/* ============================================================================
 * src/airports_db.js — Worldwide Real Airports Database & Great-Circle Search
 * Part of RachelAirportsFlightPack v1.0.0 (zero runtime network fetches)
 * ============================================================================ */

var VERSION = '1.0.0';
var DEG_TO_RAD = Math.PI / 180;
var RAD_TO_DEG = 180 / Math.PI;
var EARTH_RADIUS_KM = 6371.0088;
var EARTH_RADIUS_M = 6371008.8;
var KM_TO_NM = 0.539956803;
var KM_TO_MI = 0.621371192;
var FT_TO_M = 0.3048;
var M_TO_FT = 3.280839895;

function _normDeg(d) {
  var r = d % 360;
  return r < 0 ? r + 360 : r;
}

function _mkRwy(id, headingTrueDeg, lengthM, widthM, ils) {
  var h = _normDeg(headingTrueDeg);
  return {
    id: id,
    headingTrueDeg: Math.round(h * 10) / 10,
    recipHeadingTrueDeg: Math.round(_normDeg(h + 180) * 10) / 10,
    lengthM: lengthM,
    widthM: widthM,
    ils: ils !== false
  };
}

function _mkAp(icao, iata, name, city, country, region, lat, lon, elevFt, surface, runways, towerHeightM, terminalScale) {
  return {
    icao: icao,
    iata: iata,
    name: name,
    city: city,
    country: country,
    region: region,
    lat: lat,
    lon: lon,
    elevFt: elevFt,
    elevM: Math.round(elevFt * FT_TO_M * 10) / 10,
    surface: surface,
    runways: runways,
    towerHeightM: towerHeightM,
    terminalScale: terminalScale
  };
}

/* 80 real major airports worldwide — accurate real-world coordinates, elevations, and true runway headings */
var AIRPORTS = [
  /* ---- OHIO / LOCAL (7) ---- */
  _mkAp('KDAY', 'DAY', 'James M. Cox Dayton International Airport', 'Dayton', 'United States', 'North America',
    39.9024, -84.2194, 1009, 'asphalt',
    [_mkRwy('06L/24R', 55, 3322, 46, true), _mkRwy('18/36', 175, 2591, 46, true)], 44, 'medium'),
  _mkAp('KFFO', 'FFO', 'Wright-Patterson Air Force Base', 'Dayton', 'United States', 'North America',
    39.8261, -84.0483, 823, 'concrete',
    [_mkRwy('05L/23R', 46, 3841, 91, true), _mkRwy('05R/23L', 46, 2134, 46, true)], 42, 'military'),
  _mkAp('KMGY', 'MGY', 'Dayton-Wright Brothers Airport', 'Dayton', 'United States', 'North America',
    39.5890, -84.2249, 957, 'asphalt',
    [_mkRwy('02/20', 17, 1524, 30, true)], 22, 'small'),
  _mkAp('KCVG', 'CVG', 'Cincinnati/Northern Kentucky International Airport', 'Cincinnati', 'United States', 'North America',
    39.0488, -84.6678, 896, 'concrete',
    [_mkRwy('18C/36C', 176, 3353, 46, true), _mkRwy('09/27', 86, 3658, 46, true)], 68, 'hub'),
  _mkAp('KCMH', 'CMH', 'John Glenn Columbus International Airport', 'Columbus', 'United States', 'North America',
    39.9980, -82.8919, 815, 'asphalt',
    [_mkRwy('10R/28L', 96, 3082, 46, true), _mkRwy('10L/28R', 96, 2438, 46, true)], 54, 'medium'),
  _mkAp('KCLE', 'CLE', 'Cleveland Hopkins International Airport', 'Cleveland', 'United States', 'North America',
    41.4117, -81.8498, 791, 'concrete',
    [_mkRwy('06R/24L', 54, 3034, 46, true), _mkRwy('06L/24R', 54, 2743, 46, true)], 58, 'medium'),
  _mkAp('KCAK', 'CAK', 'Akron-Canton Regional Airport', 'Akron', 'United States', 'North America',
    40.9161, -81.4422, 1228, 'asphalt',
    [_mkRwy('01/19', 2, 2317, 46, true), _mkRwy('05/23', 44, 2500, 46, true)], 34, 'small'),

  /* ---- MAJOR US HUBS (28) ---- */
  _mkAp('KJFK', 'JFK', 'John F. Kennedy International Airport', 'New York', 'United States', 'North America',
    40.6413, -73.7781, 13, 'concrete',
    [_mkRwy('13R/31L', 121, 4423, 61, true), _mkRwy('04L/22R', 31, 3682, 61, true)], 98, 'hub'),
  _mkAp('KLGA', 'LGA', 'LaGuardia Airport', 'New York', 'United States', 'North America',
    40.7769, -73.8740, 21, 'asphalt',
    [_mkRwy('04/22', 31, 2134, 46, true), _mkRwy('13/31', 121, 2135, 46, true)], 71, 'hub'),
  _mkAp('KEWR', 'EWR', 'Newark Liberty International Airport', 'Newark', 'United States', 'North America',
    40.6895, -74.1745, 18, 'asphalt',
    [_mkRwy('04R/22L', 29, 3048, 46, true), _mkRwy('04L/22R', 29, 3353, 46, true)], 99, 'hub'),
  _mkAp('KLAX', 'LAX', 'Los Angeles International Airport', 'Los Angeles', 'United States', 'North America',
    33.9416, -118.4085, 128, 'concrete',
    [_mkRwy('07L/25R', 83, 3685, 46, true), _mkRwy('06R/24L', 83, 3135, 46, true)], 84, 'hub'),
  _mkAp('KSFO', 'SFO', 'San Francisco International Airport', 'San Francisco', 'United States', 'North America',
    37.6213, -122.3790, 13, 'asphalt',
    [_mkRwy('10L/28R', 118, 3618, 61, true), _mkRwy('01R/19L', 28, 2637, 61, true)], 67, 'hub'),
  _mkAp('KORD', 'ORD', 'Chicago O\'Hare International Airport', 'Chicago', 'United States', 'North America',
    41.9742, -87.9073, 680, 'concrete',
    [_mkRwy('10L/28R', 90, 3962, 46, true), _mkRwy('09R/27L', 90, 3432, 46, true)], 82, 'hub'),
  _mkAp('KATL', 'ATL', 'Hartsfield-Jackson Atlanta International Airport', 'Atlanta', 'United States', 'North America',
    33.6407, -84.4277, 1026, 'concrete',
    [_mkRwy('08R/26L', 90, 3048, 46, true), _mkRwy('09L/27R', 90, 3776, 46, true)], 121, 'hub'),
  _mkAp('KDFW', 'DFW', 'Dallas/Fort Worth International Airport', 'Dallas', 'United States', 'North America',
    32.8998, -97.0403, 607, 'concrete',
    [_mkRwy('18R/36L', 180, 4085, 61, true), _mkRwy('17C/35C', 180, 4085, 46, true)], 92, 'hub'),
  _mkAp('KMIA', 'MIA', 'Miami International Airport', 'Miami', 'United States', 'North America',
    25.7959, -80.2870, 9, 'asphalt',
    [_mkRwy('09/27', 87, 3962, 46, true), _mkRwy('08R/26L', 87, 3202, 61, true)], 102, 'hub'),
  _mkAp('KSEA', 'SEA', 'Seattle-Tacoma International Airport', 'Seattle', 'United States', 'North America',
    47.4502, -122.3088, 433, 'concrete',
    [_mkRwy('16L/34R', 180, 3627, 46, true), _mkRwy('16C/34C', 180, 2873, 46, true)], 82, 'hub'),
  _mkAp('KDEN', 'DEN', 'Denver International Airport', 'Denver', 'United States', 'North America',
    39.8561, -104.6737, 5434, 'concrete',
    [_mkRwy('16R/34L', 171, 4877, 61, true), _mkRwy('08/26', 81, 3658, 46, true)], 100, 'hub'),
  _mkAp('KLAS', 'LAS', 'Harry Reid International Airport', 'Las Vegas', 'United States', 'North America',
    36.0840, -115.1537, 2181, 'concrete',
    [_mkRwy('08L/26R', 92, 4424, 46, true), _mkRwy('01R/19L', 19, 2978, 46, true)], 107, 'hub'),
  _mkAp('KBOS', 'BOS', 'Boston Logan International Airport', 'Boston', 'United States', 'North America',
    42.3656, -71.0096, 20, 'asphalt',
    [_mkRwy('04R/22L', 21, 3050, 46, true), _mkRwy('15R/33L', 136, 3073, 46, true)], 87, 'hub'),
  _mkAp('KIAD', 'IAD', 'Washington Dulles International Airport', 'Washington', 'United States', 'North America',
    38.9531, -77.4565, 313, 'concrete',
    [_mkRwy('01C/19C', 1, 3505, 46, true), _mkRwy('12/30', 110, 3200, 46, true)], 99, 'hub'),
  _mkAp('KDCA', 'DCA', 'Ronald Reagan Washington National Airport', 'Washington', 'United States', 'North America',
    38.8512, -77.0402, 15, 'asphalt',
    [_mkRwy('01/19', 1, 2185, 46, true), _mkRwy('15/33', 142, 1586, 46, false)], 58, 'medium'),
  _mkAp('PHNL', 'HNL', 'Daniel K. Inouye International Airport', 'Honolulu', 'United States', 'Oceania',
    21.3187, -157.9225, 13, 'asphalt',
    [_mkRwy('08L/26R', 89, 3749, 46, true), _mkRwy('08R/26L', 89, 3658, 61, true)], 76, 'hub'),
  _mkAp('PANC', 'ANC', 'Ted Stevens Anchorage International Airport', 'Anchorage', 'United States', 'North America',
    61.1743, -149.9982, 152, 'asphalt',
    [_mkRwy('07R/25L', 89, 3780, 61, true), _mkRwy('15/33', 166, 3322, 46, true)], 58, 'hub'),
  _mkAp('KPHX', 'PHX', 'Phoenix Sky Harbor International Airport', 'Phoenix', 'United States', 'North America',
    33.4342, -112.0116, 1135, 'concrete',
    [_mkRwy('08/26', 89, 3502, 46, true), _mkRwy('07L/25R', 89, 3139, 46, true)], 99, 'hub'),
  _mkAp('KIAH', 'IAH', 'George Bush Intercontinental Airport', 'Houston', 'United States', 'North America',
    29.9902, -95.3368, 97, 'concrete',
    [_mkRwy('09/27', 90, 3048, 46, true), _mkRwy('15L/33R', 152, 3658, 46, true)], 79, 'hub'),
  _mkAp('KMSP', 'MSP', 'Minneapolis-Saint Paul International Airport', 'Minneapolis', 'United States', 'North America',
    44.8848, -93.2223, 841, 'concrete',
    [_mkRwy('12R/30L', 120, 3048, 61, true), _mkRwy('04/22', 41, 3355, 46, true)], 73, 'hub'),
  _mkAp('KDTW', 'DTW', 'Detroit Metropolitan Wayne County Airport', 'Detroit', 'United States', 'North America',
    42.2124, -83.3534, 645, 'concrete',
    [_mkRwy('04R/22L', 29, 3659, 61, true), _mkRwy('03L/21R', 29, 2591, 46, true)], 78, 'hub'),
  _mkAp('KMCO', 'MCO', 'Orlando International Airport', 'Orlando', 'United States', 'North America',
    28.4312, -81.3081, 96, 'concrete',
    [_mkRwy('18R/36L', 180, 3659, 61, true), _mkRwy('17L/35R', 180, 2743, 46, true)], 105, 'hub'),
  _mkAp('KCLT', 'CLT', 'Charlotte Douglas International Airport', 'Charlotte', 'United States', 'North America',
    35.2140, -80.9431, 748, 'concrete',
    [_mkRwy('18C/36C', 176, 3048, 46, true), _mkRwy('18R/36L', 176, 2743, 46, true)], 113, 'hub'),
  _mkAp('KBNA', 'BNA', 'Nashville International Airport', 'Nashville', 'United States', 'North America',
    36.1245, -86.6782, 599, 'concrete',
    [_mkRwy('02L/20R', 18, 2438, 46, true), _mkRwy('13/31', 129, 3362, 46, true)], 65, 'medium'),
  _mkAp('KAUS', 'AUS', 'Austin-Bergstrom International Airport', 'Austin', 'United States', 'North America',
    30.1975, -97.6664, 542, 'concrete',
    [_mkRwy('18R/36L', 178, 3734, 46, true), _mkRwy('18L/36R', 178, 2743, 46, true)], 69, 'medium'),
  _mkAp('KSAN', 'SAN', 'San Diego International Airport', 'San Diego', 'United States', 'North America',
    32.7336, -117.1897, 17, 'concrete',
    [_mkRwy('09/27', 105, 2865, 61, true)], 52, 'medium'),
  _mkAp('KSLC', 'SLC', 'Salt Lake City International Airport', 'Salt Lake City', 'United States', 'North America',
    40.7884, -111.9778, 4227, 'concrete',
    [_mkRwy('16R/34L', 176, 3658, 46, true), _mkRwy('16L/34R', 176, 3658, 46, true)], 100, 'hub'),
  _mkAp('KIND', 'IND', 'Indianapolis International Airport', 'Indianapolis', 'United States', 'North America',
    39.7173, -86.2944, 797, 'concrete',
    [_mkRwy('05L/23R', 47, 3414, 46, true), _mkRwy('05R/23L', 47, 3048, 46, true)], 90, 'medium'),

  /* ---- CANADA, MEXICO & LATIN AMERICA (9) ---- */
  _mkAp('CYYZ', 'YYZ', 'Toronto Pearson International Airport', 'Toronto', 'Canada', 'North America',
    43.6777, -79.6248, 569, 'asphalt',
    [_mkRwy('05/23', 47, 3389, 61, true), _mkRwy('06L/24R', 47, 2956, 61, true)], 68, 'hub'),
  _mkAp('CYVR', 'YVR', 'Vancouver International Airport', 'Vancouver', 'Canada', 'North America',
    49.1967, -123.1815, 14, 'asphalt',
    [_mkRwy('08R/26L', 99, 3505, 61, true), _mkRwy('08L/26R', 99, 3029, 61, true)], 62, 'hub'),
  _mkAp('CYUL', 'YUL', 'Montreal-Trudeau International Airport', 'Montreal', 'Canada', 'North America',
    45.4706, -73.7408, 118, 'asphalt',
    [_mkRwy('06L/24R', 44, 3353, 61, true), _mkRwy('06R/24L', 44, 2926, 61, true)], 58, 'hub'),
  _mkAp('MMMX', 'MEX', 'Mexico City International Airport', 'Mexico City', 'Mexico', 'North America',
    19.4363, -99.0721, 7316, 'asphalt',
    [_mkRwy('05R/23L', 58, 3985, 45, true), _mkRwy('05L/23R', 58, 3963, 45, true)], 65, 'hub'),
  _mkAp('SBGR', 'GRU', 'Sao Paulo/Guarulhos International Airport', 'Sao Paulo', 'Brazil', 'South America',
    -23.4356, -46.4731, 2461, 'asphalt',
    [_mkRwy('10L/28R', 74, 3700, 45, true), _mkRwy('10R/28L', 74, 3000, 45, true)], 64, 'hub'),
  _mkAp('SBGL', 'GIG', 'Rio de Janeiro/Galeao International Airport', 'Rio de Janeiro', 'Brazil', 'South America',
    -22.8099, -43.2506, 28, 'concrete',
    [_mkRwy('10/28', 75, 4000, 45, true), _mkRwy('15/33', 124, 3180, 47, true)], 58, 'hub'),
  _mkAp('SAEZ', 'EZE', 'Ministro Pistarini International Airport', 'Buenos Aires', 'Argentina', 'South America',
    -34.8222, -58.5358, 67, 'asphalt',
    [_mkRwy('11/29', 105, 3300, 60, true), _mkRwy('17/35', 165, 3105, 45, true)], 62, 'hub'),
  _mkAp('SKBO', 'BOG', 'El Dorado International Airport', 'Bogota', 'Colombia', 'South America',
    4.7016, -74.1469, 8361, 'asphalt',
    [_mkRwy('14L/32R', 129, 3800, 45, true), _mkRwy('14R/32L', 129, 3800, 45, true)], 84, 'hub'),
  _mkAp('SCEL', 'SCL', 'Arturo Merino Benitez International Airport', 'Santiago', 'Chile', 'South America',
    -33.3930, -70.7858, 1555, 'asphalt',
    [_mkRwy('17L/35R', 178, 3748, 45, true), _mkRwy('17R/35L', 178, 3800, 45, true)], 60, 'hub'),

  /* ---- EUROPE (15) ---- */
  _mkAp('EGLL', 'LHR', 'London Heathrow Airport', 'London', 'United Kingdom', 'Europe',
    51.4700, -0.4543, 83, 'asphalt',
    [_mkRwy('09L/27R', 89, 3902, 50, true), _mkRwy('09R/27L', 89, 3660, 50, true)], 87, 'hub'),
  _mkAp('EGKK', 'LGW', 'London Gatwick Airport', 'London', 'United Kingdom', 'Europe',
    51.1537, -0.1821, 202, 'asphalt',
    [_mkRwy('08R/26L', 78, 3316, 45, true)], 58, 'hub'),
  _mkAp('LFPG', 'CDG', 'Paris Charles de Gaulle Airport', 'Paris', 'France', 'Europe',
    49.0097, 2.5479, 392, 'asphalt',
    [_mkRwy('08L/26R', 85, 4215, 45, true), _mkRwy('09R/27L', 85, 4200, 45, true)], 86, 'hub'),
  _mkAp('EDDF', 'FRA', 'Frankfurt Airport', 'Frankfurt', 'Germany', 'Europe',
    50.0379, 8.5622, 364, 'asphalt',
    [_mkRwy('07C/25C', 70, 4000, 60, true), _mkRwy('07R/25L', 70, 4000, 45, true)], 70, 'hub'),
  _mkAp('EHAM', 'AMS', 'Amsterdam Airport Schiphol', 'Amsterdam', 'Netherlands', 'Europe',
    52.3105, 4.7683, -11, 'asphalt',
    [_mkRwy('18R/36L', 183, 3800, 60, true), _mkRwy('09/27', 87, 3453, 45, true)], 101, 'hub'),
  _mkAp('LEMD', 'MAD', 'Adolfo Suarez Madrid-Barajas Airport', 'Madrid', 'Spain', 'Europe',
    40.4983, -3.5676, 2001, 'asphalt',
    [_mkRwy('18R/36L', 181, 4179, 60, true), _mkRwy('14R/32L', 142, 4100, 60, true)], 71, 'hub'),
  _mkAp('LIRF', 'FCO', 'Leonardo da Vinci Rome Fiumicino Airport', 'Rome', 'Italy', 'Europe',
    41.8003, 12.2389, 15, 'asphalt',
    [_mkRwy('16R/34L', 162, 3900, 60, true), _mkRwy('07/25', 69, 3309, 60, true)], 65, 'hub'),
  _mkAp('LSZH', 'ZRH', 'Zurich Airport', 'Zurich', 'Switzerland', 'Europe',
    47.4582, 8.5555, 1416, 'concrete',
    [_mkRwy('16/34', 155, 3700, 60, true), _mkRwy('14/32', 136, 3300, 60, true)], 52, 'hub'),
  _mkAp('LOWW', 'VIE', 'Vienna International Airport', 'Vienna', 'Austria', 'Europe',
    48.1103, 16.5697, 600, 'asphalt',
    [_mkRwy('11/29', 114, 3500, 45, true), _mkRwy('16/34', 163, 3600, 45, true)], 109, 'hub'),
  _mkAp('ESSA', 'ARN', 'Stockholm Arlanda Airport', 'Stockholm', 'Sweden', 'Europe',
    59.6519, 17.9186, 137, 'asphalt',
    [_mkRwy('01L/19R', 8, 3301, 45, true), _mkRwy('08/26', 77, 2500, 45, true)], 83, 'hub'),
  _mkAp('LTFM', 'IST', 'Istanbul Airport', 'Istanbul', 'Turkey', 'Europe',
    41.2753, 28.7519, 325, 'asphalt',
    [_mkRwy('17L/35R', 178, 4100, 60, true), _mkRwy('16R/34L', 178, 3750, 45, true)], 90, 'hub'),
  _mkAp('BIKF', 'KEF', 'Keflavik International Airport', 'Reykjavik', 'Iceland', 'Europe',
    63.9850, -22.6056, 171, 'asphalt',
    [_mkRwy('01/19', 1, 3054, 60, true), _mkRwy('10/28', 91, 3065, 60, true)], 44, 'medium'),
  _mkAp('LPPT', 'LIS', 'Humberto Delgado Lisbon Airport', 'Lisbon', 'Portugal', 'Europe',
    38.7742, -9.1342, 374, 'asphalt',
    [_mkRwy('02/20', 22, 3705, 45, true)], 56, 'hub'),
  _mkAp('EIDW', 'DUB', 'Dublin Airport', 'Dublin', 'Ireland', 'Europe',
    53.4213, -6.2701, 242, 'concrete',
    [_mkRwy('10R/28L', 96, 2637, 45, true), _mkRwy('10L/28R', 96, 3110, 45, true)], 87, 'hub'),
  _mkAp('EDDM', 'MUC', 'Munich Airport', 'Munich', 'Germany', 'Europe',
    48.3538, 11.7861, 1487, 'concrete',
    [_mkRwy('08L/26R', 81, 4000, 60, true), _mkRwy('08R/26L', 81, 4000, 60, true)], 78, 'hub'),

  /* ---- MIDDLE EAST & AFRICA (8) ---- */
  _mkAp('OMDB', 'DXB', 'Dubai International Airport', 'Dubai', 'United Arab Emirates', 'Middle East',
    25.2532, 55.3657, 62, 'asphalt',
    [_mkRwy('12L/30R', 121, 4000, 60, true), _mkRwy('12R/30L', 121, 4447, 60, true)], 87, 'hub'),
  _mkAp('OTHH', 'DOH', 'Hamad International Airport', 'Doha', 'Qatar', 'Middle East',
    25.2731, 51.6081, 13, 'asphalt',
    [_mkRwy('16L/34R', 157, 4850, 60, true), _mkRwy('16R/34L', 157, 4250, 60, true)], 85, 'hub'),
  _mkAp('OEJN', 'JED', 'King Abdulaziz International Airport', 'Jeddah', 'Saudi Arabia', 'Middle East',
    21.6796, 39.1565, 48, 'asphalt',
    [_mkRwy('16L/34R', 162, 4000, 60, true), _mkRwy('16C/34C', 162, 3800, 60, true)], 136, 'hub'),
  _mkAp('FAOR', 'JNB', 'O.R. Tambo International Airport', 'Johannesburg', 'South Africa', 'Africa',
    -26.1367, 28.2411, 5558, 'asphalt',
    [_mkRwy('03L/21R', 15, 4418, 60, true), _mkRwy('03R/21L', 15, 3400, 60, true)], 65, 'hub'),
  _mkAp('HECA', 'CAI', 'Cairo International Airport', 'Cairo', 'Egypt', 'Africa',
    30.1219, 31.4056, 382, 'asphalt',
    [_mkRwy('05L/23R', 50, 3301, 60, true), _mkRwy('05C/23C', 50, 4000, 60, true)], 110, 'hub'),
  _mkAp('GMMN', 'CMN', 'Mohammed V International Airport', 'Casablanca', 'Morocco', 'Africa',
    33.3675, -7.5899, 656, 'asphalt',
    [_mkRwy('17R/35L', 168, 3720, 45, true), _mkRwy('17L/35R', 168, 3720, 45, true)], 58, 'hub'),
  _mkAp('HKJK', 'NBO', 'Jomo Kenyatta International Airport', 'Nairobi', 'Kenya', 'Africa',
    -1.3192, 36.9278, 5330, 'asphalt',
    [_mkRwy('06/24', 58, 4117, 45, true)], 52, 'hub'),
  _mkAp('FACT', 'CPT', 'Cape Town International Airport', 'Cape Town', 'South Africa', 'Africa',
    -33.9715, 18.6021, 151, 'asphalt',
    [_mkRwy('01/19', 166, 3201, 61, true), _mkRwy('16/34', 135, 1701, 46, false)], 55, 'medium'),

  /* ---- ASIA-PACIFIC & OCEANIA (13) ---- */
  _mkAp('RJTT', 'HND', 'Tokyo Haneda Airport', 'Tokyo', 'Japan', 'Asia',
    35.5494, 139.7798, 21, 'asphalt',
    [_mkRwy('16R/34L', 157, 3000, 60, true), _mkRwy('16L/34R', 157, 3360, 60, true)], 116, 'hub'),
  _mkAp('RJAA', 'NRT', 'Narita International Airport', 'Tokyo', 'Japan', 'Asia',
    35.7720, 140.3929, 141, 'asphalt',
    [_mkRwy('16R/34L', 155, 4000, 60, true), _mkRwy('16L/34R', 155, 2500, 60, true)], 87, 'hub'),
  _mkAp('RKSI', 'ICN', 'Incheon International Airport', 'Seoul', 'South Korea', 'Asia',
    37.4602, 126.4407, 23, 'asphalt',
    [_mkRwy('15R/33L', 145, 3750, 60, true), _mkRwy('16L/34R', 145, 4000, 60, true)], 100, 'hub'),
  _mkAp('VHHH', 'HKG', 'Hong Kong International Airport', 'Hong Kong', 'China', 'Asia',
    22.3080, 113.9185, 28, 'asphalt',
    [_mkRwy('07R/25L', 73, 3800, 60, true), _mkRwy('07C/25C', 73, 3800, 60, true)], 90, 'hub'),
  _mkAp('WSSS', 'SIN', 'Singapore Changi Airport', 'Singapore', 'Singapore', 'Asia',
    1.3644, 103.9915, 22, 'asphalt',
    [_mkRwy('02L/20R', 23, 4000, 60, true), _mkRwy('02C/20C', 23, 4000, 60, true)], 81, 'hub'),
  _mkAp('ZBAA', 'PEK', 'Beijing Capital International Airport', 'Beijing', 'China', 'Asia',
    40.0799, 116.6031, 116, 'asphalt',
    [_mkRwy('18R/36L', 179, 3200, 50, true), _mkRwy('18L/36R', 179, 3800, 60, true)], 98, 'hub'),
  _mkAp('ZSPD', 'PVG', 'Shanghai Pudong International Airport', 'Shanghai', 'China', 'Asia',
    31.1443, 121.8083, 13, 'concrete',
    [_mkRwy('17R/35L', 164, 4000, 60, true), _mkRwy('16R/34L', 164, 3800, 60, true)], 88, 'hub'),
  _mkAp('VIDP', 'DEL', 'Indira Gandhi International Airport', 'Delhi', 'India', 'Asia',
    28.5562, 77.1000, 777, 'asphalt',
    [_mkRwy('11R/29L', 112, 4430, 60, true), _mkRwy('10/28', 102, 3810, 46, true)], 102, 'hub'),
  _mkAp('VTBS', 'BKK', 'Suvarnabhumi Airport', 'Bangkok', 'Thailand', 'Asia',
    13.6900, 100.7501, 5, 'asphalt',
    [_mkRwy('01R/19L', 14, 4000, 60, true), _mkRwy('01L/19R', 14, 3700, 60, true)], 132, 'hub'),
  _mkAp('WMKK', 'KUL', 'Kuala Lumpur International Airport', 'Kuala Lumpur', 'Malaysia', 'Asia',
    2.7456, 101.7099, 69, 'asphalt',
    [_mkRwy('14R/32L', 146, 4000, 60, true), _mkRwy('14L/32R', 146, 4019, 60, true)], 134, 'hub'),
  _mkAp('YSSY', 'SYD', 'Sydney Kingsford Smith Airport', 'Sydney', 'Australia', 'Oceania',
    -33.9399, 151.1753, 21, 'asphalt',
    [_mkRwy('16R/34L', 167, 3962, 45, true), _mkRwy('07/25', 74, 2530, 45, true)], 58, 'hub'),
  _mkAp('YMML', 'MEL', 'Melbourne Airport', 'Melbourne', 'Australia', 'Oceania',
    -37.6690, 144.8410, 434, 'asphalt',
    [_mkRwy('16/34', 173, 3657, 60, true), _mkRwy('09/27', 93, 2286, 45, true)], 65, 'hub'),
  _mkAp('NZAA', 'AKL', 'Auckland Airport', 'Auckland', 'New Zealand', 'Oceania',
    -37.0082, 174.7850, 23, 'concrete',
    [_mkRwy('05R/23L', 70, 3635, 45, true)], 45, 'hub')
];

/* Fast lookup maps by uppercase ICAO and IATA */
var _AIRPORT_BY_CODE = Object.create(null);
for (var _i = 0; _i < AIRPORTS.length; _i++) {
  var _ap = AIRPORTS[_i];
  _AIRPORT_BY_CODE[_ap.icao] = _ap;
  if (_ap.iata) _AIRPORT_BY_CODE[_ap.iata] = _ap;
}

/**
 * Compute great-circle distance (km, nm, mi) and initial true bearing (deg 0..360)
 * between two WGS-84 coordinates using Haversine + spherical forward azimuth.
 */
function computeGreatCircle(lat1, lon1, lat2, lon2) {
  var phi1 = lat1 * DEG_TO_RAD;
  var phi2 = lat2 * DEG_TO_RAD;
  var dPhi = (lat2 - lat1) * DEG_TO_RAD;
  var dLam = (lon2 - lon1) * DEG_TO_RAD;

  var sinHalfPhi = Math.sin(dPhi * 0.5);
  var sinHalfLam = Math.sin(dLam * 0.5);
  var a = sinHalfPhi * sinHalfPhi + Math.cos(phi1) * Math.cos(phi2) * sinHalfLam * sinHalfLam;
  if (a > 1) a = 1;
  if (a < 0) a = 0;
  var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  var distKm = EARTH_RADIUS_KM * c;

  var y = Math.sin(dLam) * Math.cos(phi2);
  var x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLam);
  var bearingDeg = _normDeg(Math.atan2(y, x) * RAD_TO_DEG);

  return {
    distKm: distKm,
    distNm: distKm * KM_TO_NM,
    distMi: distKm * KM_TO_MI,
    distM: distKm * 1000,
    bearingDeg: bearingDeg
  };
}

/**
 * Spherical destination point given start lat/lon, true bearing (deg), and distance (meters).
 */
function destinationPoint(lat, lon, bearingDeg, distM) {
  var angDist = distM / EARTH_RADIUS_M;
  var brng = bearingDeg * DEG_TO_RAD;
  var phi1 = lat * DEG_TO_RAD;
  var lam1 = lon * DEG_TO_RAD;

  var sinPhi1 = Math.sin(phi1);
  var cosPhi1 = Math.cos(phi1);
  var sinAd = Math.sin(angDist);
  var cosAd = Math.cos(angDist);

  var sinPhi2 = sinPhi1 * cosAd + cosPhi1 * sinAd * Math.cos(brng);
  if (sinPhi2 > 1) sinPhi2 = 1;
  if (sinPhi2 < -1) sinPhi2 = -1;
  var phi2 = Math.asin(sinPhi2);
  var lam2 = lam1 + Math.atan2(Math.sin(brng) * sinAd * cosPhi1, cosAd - sinPhi1 * sinPhi2);

  var outLon = ((lam2 * RAD_TO_DEG + 540) % 360) - 180;
  return { lat: phi2 * RAD_TO_DEG, lon: outLon };
}

/**
 * Lookup airport by ICAO (e.g. 'KDAY') or IATA (e.g. 'DAY') code, case-insensitive.
 */
function getAirport(code) {
  if (!code) return null;
  if (typeof code === 'object' && code.icao) return _AIRPORT_BY_CODE[String(code.icao).toUpperCase()] || code;
  var k = String(code).trim().toUpperCase();
  return _AIRPORT_BY_CODE[k] || null;
}

/**
 * Return nearest airports to (lat, lon) sorted by Haversine great-circle distance.
 */
function findNearestAirports(lat, lon, limit) {
  var lim = (typeof limit === 'number' && limit > 0) ? Math.floor(limit) : 5;
  var out = new Array(AIRPORTS.length);
  for (var i = 0; i < AIRPORTS.length; i++) {
    var ap = AIRPORTS[i];
    var gc = computeGreatCircle(lat, lon, ap.lat, ap.lon);
    out[i] = {
      airport: ap,
      distKm: Math.round(gc.distKm * 100) / 100,
      distNm: Math.round(gc.distNm * 100) / 100,
      distMi: Math.round(gc.distMi * 100) / 100,
      bearingDeg: Math.round(gc.bearingDeg * 10) / 10
    };
  }
  out.sort(function (a, b) { return a.distKm - b.distKm; });
  return out.slice(0, lim);
}

/**
 * Case-insensitive fast search across ICAO, IATA, name, city, and country.
 * Exact ICAO/IATA matches are ranked first.
 */
function searchAirports(query, limit) {
  var lim = (typeof limit === 'number' && limit > 0) ? Math.floor(limit) : 10;
  if (query == null || String(query).trim() === '') {
    return AIRPORTS.slice(0, lim);
  }
  var q = String(query).trim().toLowerCase();
  var qUp = q.toUpperCase();
  var scored = [];

  for (var i = 0; i < AIRPORTS.length; i++) {
    var ap = AIRPORTS[i];
    var score = 0;
    if (ap.icao === qUp || ap.iata === qUp) {
      score = 1000;
    } else if (ap.icao.indexOf(qUp) === 0 || (ap.iata && ap.iata.indexOf(qUp) === 0)) {
      score = 700;
    } else if (ap.city.toLowerCase() === q) {
      score = 600;
    } else if (ap.city.toLowerCase().indexOf(q) === 0) {
      score = 450;
    } else if (ap.name.toLowerCase().indexOf(q) !== -1) {
      score = 300;
    } else if (ap.city.toLowerCase().indexOf(q) !== -1) {
      score = 250;
    } else if (ap.country.toLowerCase().indexOf(q) !== -1) {
      score = 150;
    } else if (ap.region.toLowerCase().indexOf(q) !== -1) {
      score = 80;
    }
    if (score > 0) {
      scored.push({ ap: ap, score: score });
    }
  }

  scored.sort(function (a, b) {
    if (b.score !== a.score) return b.score - a.score;
    return a.ap.icao < b.ap.icao ? -1 : (a.ap.icao > b.ap.icao ? 1 : 0);
  });

  var res = [];
  for (var j = 0; j < scored.length && j < lim; j++) res.push(scored[j].ap);
  return res;
}

function getAirportsByRegion(region) {
  if (!region) return AIRPORTS.slice();
  var r = String(region).trim().toLowerCase();
  return AIRPORTS.filter(function (ap) { return ap.region.toLowerCase() === r; });
}

/* ============================================================================
 * src/airport_3d.js — Procedural Three.js r160 PBR 3D Airport & Runway Builder
 * Part of RachelAirportsFlightPack v1.0.0 (+Y up, meters, WeakMap-cached)
 * ============================================================================ */

var _AIRPORT_CACHE = new WeakMap();

function _getThreeCache(THREE) {
  var c = _AIRPORT_CACHE.get(THREE);
  if (c) return c;
  c = {
    textures: Object.create(null),
    materials: Object.create(null),
    geometries: Object.create(null)
  };
  _AIRPORT_CACHE.set(THREE, c);
  return c;
}

function _makeCanvas(w, h) {
  if (typeof document !== 'undefined' && document && typeof document.createElement === 'function') {
    var cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    return cv;
  }
  return null;
}

function _parseRunwayEnds(rwyId) {
  var parts = String(rwyId || '09/27').split('/');
  var a = (parts[0] || '09').trim().toUpperCase();
  var b = (parts[1] || '27').trim().toUpperCase();
  return [a, b];
}

function _createRunwayTexture(THREE, cache, surface, rwyId) {
  var key = 'rwy_' + surface + '_' + rwyId;
  if (cache.textures[key]) return cache.textures[key];

  var cv = _makeCanvas(512, 2048);
  if (!cv) return null;
  var ctx = cv.getContext('2d');
  if (!ctx) return null;

  var W = cv.width;
  var H = cv.height;
  var isConcrete = surface === 'concrete';

  /* Base pavement */
  ctx.fillStyle = isConcrete ? '#7a7e82' : '#2f3237';
  ctx.fillRect(0, 0, W, H);

  /* Deterministic grain & aggregate noise */
  var seed = 1337;
  function rnd() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }
  for (var i = 0; i < 4200; i++) {
    var gx = rnd() * W;
    var gy = rnd() * H;
    var gw = 1 + rnd() * 3;
    var gh = 1 + rnd() * 6;
    var v = isConcrete ? (108 + Math.floor(rnd() * 34)) : (36 + Math.floor(rnd() * 28));
    ctx.fillStyle = 'rgba(' + v + ',' + v + ',' + (v + 2) + ',0.35)';
    ctx.fillRect(gx, gy, gw, gh);
  }

  /* Concrete slab seams or asphalt longitudinal paving bands */
  if (isConcrete) {
    ctx.strokeStyle = 'rgba(42,45,48,0.32)';
    ctx.lineWidth = 2;
    for (var sy = 0; sy < H; sy += 64) {
      ctx.beginPath(); ctx.moveTo(0, sy); ctx.lineTo(W, sy); ctx.stroke();
    }
    for (var sx = 64; sx < W; sx += 64) {
      ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, H); ctx.stroke();
    }
  } else {
    for (var b = 0; b < 6; b++) {
      ctx.fillStyle = (b % 2 === 0) ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.04)';
      ctx.fillRect((W / 6) * b, 0, W / 6, H);
    }
  }

  /* Rubber tire skid marks in both touchdown zones */
  function drawSkids(yCenter) {
    var grad = ctx.createRadialGradient(W * 0.5, yCenter, 12, W * 0.5, yCenter, 175);
    grad.addColorStop(0, 'rgba(12,13,15,0.62)');
    grad.addColorStop(0.55, 'rgba(15,16,18,0.32)');
    grad.addColorStop(1, 'rgba(15,16,18,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(W * 0.22, yCenter - 190, W * 0.56, 380);
    for (var k = 0; k < 28; k++) {
      var lx = W * 0.34 + rnd() * (W * 0.32);
      var ly = yCenter - 140 + rnd() * 280;
      ctx.fillStyle = 'rgba(10,10,12,' + (0.2 + rnd() * 0.32).toFixed(2) + ')';
      ctx.fillRect(lx, ly, 2 + rnd() * 3, 28 + rnd() * 65);
    }
  }
  drawSkids(H * 0.19);
  drawSkids(H * 0.81);

  /* Crisp FAA/ICAO white pavement markings */
  ctx.fillStyle = '#edf1f5';

  /* Continuous white side edge stripes */
  ctx.fillRect(22, 16, 12, H - 32);
  ctx.fillRect(W - 34, 16, 12, H - 32);

  /* Piano-key threshold bars (both ends) */
  function drawThreshold(yStart) {
    var bars = 8;
    var barW = 18;
    var barH = 92;
    var totalSpan = W - 96;
    var gap = (totalSpan - bars * barW) / (bars - 1);
    for (var bi = 0; bi < bars; bi++) {
      if (bi === 3 || bi === 4) {
        /* Slight center gap */
      }
      var bx = 48 + bi * (barW + gap);
      ctx.fillRect(bx, yStart, barW, barH);
    }
  }
  drawThreshold(26);
  drawThreshold(H - 26 - 92);

  /* Runway designator numbers on both ends */
  var ends = _parseRunwayEnds(rwyId);
  ctx.font = 'bold 74px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  /* Bottom end (+Z in plane UV) = Approach end for primary heading (ends[0]) */
  ctx.save();
  ctx.translate(W * 0.5, H - 185);
  ctx.fillText(ends[0], 0, 0);
  ctx.restore();

  /* Top end (-Z in plane UV) = Reciprocal end (ends[1]), rotated 180 deg */
  ctx.save();
  ctx.translate(W * 0.5, 185);
  ctx.rotate(Math.PI);
  ctx.fillText(ends[1], 0, 0);
  ctx.restore();

  /* Aiming point blocks (broad white rectangles) + Touchdown zone bars */
  function drawAimAndTDZ(dir) {
    var aimY = dir > 0 ? (H - 340) : 340;
    ctx.fillRect(W * 0.20, aimY - 46, 38, 92);
    ctx.fillRect(W * 0.80 - 38, aimY - 46, 38, 92);

    var offsets = [255, 445, 535];
    for (var oi = 0; oi < offsets.length; oi++) {
      var ty = dir > 0 ? (H - offsets[oi]) : offsets[oi];
      var count = oi === 0 ? 3 : (oi === 1 ? 2 : 1);
      for (var c = 0; c < count; c++) {
        ctx.fillRect(W * 0.23 + c * 18, ty - 22, 10, 44);
        ctx.fillRect(W * 0.77 - 10 - c * 18, ty - 22, 10, 44);
      }
    }
  }
  drawAimAndTDZ(1);
  drawAimAndTDZ(-1);

  /* Dashed centerline */
  for (var cy = 265; cy < H - 265; cy += 88) {
    ctx.fillRect(W * 0.5 - 6, cy, 12, 46);
  }

  var tex = new THREE.CanvasTexture(cv);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  cache.textures[key] = tex;
  return tex;
}

function _createTaxiwayTexture(THREE, cache) {
  if (cache.textures.taxiway) return cache.textures.taxiway;
  var cv = _makeCanvas(256, 512);
  if (!cv) return null;
  var ctx = cv.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#383c42';
  ctx.fillRect(0, 0, 256, 512);
  ctx.fillStyle = '#f2c12e';
  ctx.fillRect(124, 0, 8, 512);
  ctx.fillStyle = 'rgba(242,193,46,0.45)';
  ctx.fillRect(14, 0, 4, 512);
  ctx.fillRect(238, 0, 4, 512);

  var tex = new THREE.CanvasTexture(cv);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 12);
  tex.needsUpdate = true;
  cache.textures.taxiway = tex;
  return tex;
}

function _createTerminalGlassTexture(THREE, cache) {
  if (cache.textures.termGlass) return cache.textures.termGlass;
  var cv = _makeCanvas(512, 256);
  if (!cv) return null;
  var ctx = cv.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#24303e';
  ctx.fillRect(0, 0, 512, 256);
  var cols = 16;
  var rows = 4;
  var cw = 512 / cols;
  var rh = 256 / rows;
  for (var r = 0; r < rows; r++) {
    for (var c = 0; c < cols; c++) {
      var lit = ((r * 7 + c * 13) % 5) !== 0;
      ctx.fillStyle = lit ? '#e9d8a6' : '#3a506b';
      ctx.fillRect(c * cw + 3, r * rh + 6, cw - 6, rh - 12);
    }
  }
  var tex = new THREE.CanvasTexture(cv);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  cache.textures.termGlass = tex;
  return tex;
}

function _getSharedGeometry(THREE, cache, key, factory) {
  if (!cache.geometries[key]) cache.geometries[key] = factory();
  return cache.geometries[key];
}

function _getSharedMaterial(THREE, cache, key, factory) {
  if (!cache.materials[key]) cache.materials[key] = factory();
  return cache.materials[key];
}

function _safeElev(getElevAt, x, z, fallback) {
  if (typeof getElevAt === 'function') {
    try {
      var y = getElevAt(x, z);
      if (typeof y === 'number' && isFinite(y)) return y;
    } catch (e) {}
  }
  return fallback;
}

/**
 * Build a complete procedural 3D airport & runway complex grounded cleanly on terrain.
 *
 * @param {object} THREE - Three.js r160 namespace
 * @param {object|string} airportOrCode - Airport object from AIRPORTS or ICAO/IATA string
 * @param {function} latLonToXZ - (lat, lon) => { x, z }
 * @param {function} getElevAt - (x, z) => elevationY (meters)
 * @param {object} [opts] - { clearanceM, isNight, nightFactor, includeSecondaryRunway, useAirportElevFallback }
 * @returns {THREE.Group}
 */
function buildAirport3D(THREE, airportOrCode, latLonToXZ, getElevAt, opts) {
  if (!THREE) throw new Error('buildAirport3D requires THREE');
  var airport = (typeof airportOrCode === 'string') ? getAirport(airportOrCode) : airportOrCode;
  if (!airport || !airport.runways || airport.runways.length === 0) {
    throw new Error('buildAirport3D: invalid airport');
  }
  opts = opts || {};
  var cache = _getThreeCache(THREE);
  var primary = airport.runways[0];

  var centerXZ = (typeof latLonToXZ === 'function')
    ? latLonToXZ(airport.lat, airport.lon)
    : { x: 0, z: 0 };
  var cx = (centerXZ && isFinite(centerXZ.x)) ? centerXZ.x : 0;
  var cz = (centerXZ && isFinite(centerXZ.z)) ? centerXZ.z : 0;

  var hdgRad = primary.headingTrueDeg * DEG_TO_RAD;
  var dirX = Math.sin(hdgRad);
  var dirZ = -Math.cos(hdgRad);
  var rightX = Math.cos(hdgRad);
  var rightZ = Math.sin(hdgRad);

  var halfLen = primary.lengthM * 0.5;
  var rwyW = primary.widthM;
  var fallbackElev = opts.useAirportElevFallback ? (airport.elevM || 0) : 0;

  /* Sample terrain elevation at runway center, both ends, and terminal side */
  var eCenter = _safeElev(getElevAt, cx, cz, fallbackElev);
  var eEndA = _safeElev(getElevAt, cx - dirX * halfLen, cz - dirZ * halfLen, eCenter);
  var eEndB = _safeElev(getElevAt, cx + dirX * halfLen, cz + dirZ * halfLen, eCenter);
  var eTerm = _safeElev(getElevAt, cx + rightX * (rwyW * 2.5 + 140), cz + rightZ * (rwyW * 2.5 + 140), eCenter);

  var maxTerrainY = Math.max(eCenter, eEndA, eEndB, eTerm);
  var minTerrainY = Math.min(eCenter, eEndA, eEndB, eTerm);
  var clearanceM = Math.max(0.18, (typeof opts.clearanceM === 'number' && isFinite(opts.clearanceM)) ? opts.clearanceM : 0.28);
  var padY = maxTerrainY + clearanceM;
  var skirtHeight = Math.max(0.18, padY - minTerrainY);

  /* Root group placed at airport center, rotated so local -Z aligns with primary runway true heading */
  var root = new THREE.Group();
  root.name = 'Airport3D_' + airport.icao;
  root.position.set(cx, 0, cz);
  root.rotation.y = -hdgRad;

  /* Shared unit geometries */
  var unitBox = _getSharedGeometry(THREE, cache, 'unitBox', function () { return new THREE.BoxGeometry(1, 1, 1); });
  var unitCyl = _getSharedGeometry(THREE, cache, 'unitCyl', function () { return new THREE.CylinderGeometry(0.5, 0.5, 1, 12); });
  var unitCone = _getSharedGeometry(THREE, cache, 'unitCone', function () { return new THREE.ConeGeometry(0.5, 1, 12); });
  var unitSphere = _getSharedGeometry(THREE, cache, 'unitSphere', function () { return new THREE.SphereGeometry(0.5, 10, 8); });
  var unitPlane = _getSharedGeometry(THREE, cache, 'unitPlane', function () {
    var g = new THREE.PlaneGeometry(1, 1);
    g.rotateX(-Math.PI / 2);
    return g;
  });

  /* Shared PBR materials */
  var apronMat = _getSharedMaterial(THREE, cache, 'apronMat', function () {
    return new THREE.MeshStandardMaterial({
      color: 0x52575e,
      roughness: 0.9,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    });
  });

  var skirtMat = _getSharedMaterial(THREE, cache, 'skirtMat', function () {
    return new THREE.MeshStandardMaterial({
      color: 0x4b5c43,
      roughness: 0.95,
      metalness: 0.0
    });
  });

  var concreteMat = _getSharedMaterial(THREE, cache, 'concreteMat', function () {
    return new THREE.MeshStandardMaterial({
      color: 0xc5c9ce,
      roughness: 0.78,
      metalness: 0.08
    });
  });

  var steelMat = _getSharedMaterial(THREE, cache, 'steelMat', function () {
    return new THREE.MeshStandardMaterial({
      color: 0x7b8794,
      roughness: 0.45,
      metalness: 0.55
    });
  });

  var darkRoofMat = _getSharedMaterial(THREE, cache, 'darkRoofMat', function () {
    return new THREE.MeshStandardMaterial({
      color: 0x3b424c,
      roughness: 0.7,
      metalness: 0.25
    });
  });

  var cabGlassMat = _getSharedMaterial(THREE, cache, 'cabGlassMat', function () {
    return new THREE.MeshStandardMaterial({
      color: 0x1a384c,
      emissive: 0x265c78,
      emissiveIntensity: 0.35,
      roughness: 0.15,
      metalness: 0.7
    });
  });

  /* Per-airport animated light materials (so night scaling doesn't mutate unrelated scenes) */
  var nightFactor = (typeof opts.nightFactor === 'number')
    ? Math.max(0, Math.min(1, opts.nightFactor))
    : (opts.isNight ? 1.0 : 0.25);

  function mkLightMat(hexColor) {
    return new THREE.MeshBasicMaterial({
      color: hexColor,
      transparent: true,
      opacity: 0.65 + 0.35 * nightFactor
    });
  }

  var greenLightMat = mkLightMat(0x22ff66);
  var redLightMat = mkLightMat(0xff2a2a);
  var whiteLightMat = mkLightMat(0xfff6dc);
  var blueLightMat = mkLightMat(0x2b8cff);
  var beaconWhiteMat = mkLightMat(0xffffff);
  var beaconGreenMat = mkLightMat(0x25ff70);
  var strobeRedMat = mkLightMat(0xff1e1e);

  var termGlassTex = _createTerminalGlassTexture(THREE, cache);
  var termFacadeMat = new THREE.MeshStandardMaterial({
    color: termGlassTex ? 0xffffff : 0x5c7a99,
    map: termGlassTex || null,
    emissive: 0xffd27d,
    emissiveMap: termGlassTex || null,
    emissiveIntensity: 0.15 + 0.85 * nightFactor,
    roughness: 0.3,
    metalness: 0.35
  });

  /* 1. Grounded Raised Embankment Skirt (from minTerrainY up to padY - 0.02) */
  var padWidth = rwyW + 280;
  var padLength = primary.lengthM + 160;
  var skirtMesh = new THREE.Mesh(unitBox, skirtMat);
  skirtMesh.name = 'AirportEmbankmentPad';
  skirtMesh.scale.set(padWidth, skirtHeight, padLength);
  skirtMesh.position.set(105, minTerrainY + skirtHeight * 0.5, 0);
  skirtMesh.receiveShadow = true;
  root.add(skirtMesh);

  /* 2. Primary PBR Runway Surface (at padY + 0.04m for crisp zero-z-fighting clearance) */
  var rwySurfaceY = padY + 0.04;
  var rwyTex = _createRunwayTexture(THREE, cache, airport.surface, primary.id);
  var rwyMat = new THREE.MeshStandardMaterial({
    color: rwyTex ? 0xffffff : (airport.surface === 'concrete' ? 0x82868a : 0x33373d),
    map: rwyTex || null,
    roughness: airport.surface === 'concrete' ? 0.82 : 0.88,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2
  });

  var rwyMesh = new THREE.Mesh(unitPlane, rwyMat);
  rwyMesh.name = 'PrimaryRunway_' + primary.id;
  rwyMesh.scale.set(rwyW, 1, primary.lengthM);
  rwyMesh.position.set(0, rwySurfaceY, 0);
  rwyMesh.receiveShadow = true;
  root.add(rwyMesh);

  /* Optional secondary runway (parallel or crosswind, offset cleanly to avoid z-fighting) */
  if (opts.includeSecondaryRunway !== false && airport.runways.length > 1) {
    var sec = airport.runways[1];
    var secTex = _createRunwayTexture(THREE, cache, airport.surface, sec.id);
    var secMat = new THREE.MeshStandardMaterial({
      color: secTex ? 0xffffff : 0x383c42,
      map: secTex || null,
      roughness: 0.86,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3
    });
    var secMesh = new THREE.Mesh(unitPlane, secMat);
    secMesh.name = 'SecondaryRunway_' + sec.id;
    secMesh.scale.set(sec.widthM, 1, sec.lengthM);
    var relAng = (sec.headingTrueDeg - primary.headingTrueDeg) * DEG_TO_RAD;
    var isParallel = Math.abs(Math.sin(relAng)) < 0.22;
    if (isParallel) {
      secMesh.position.set(-(rwyW + 170), rwySurfaceY + 0.01, 0);
    } else {
      secMesh.position.set(-140, rwySurfaceY + 0.02, -primary.lengthM * 0.12);
      secMesh.rotation.y = -relAng;
    }
    secMesh.receiveShadow = true;
    root.add(secMesh);
  }

  /* 3. Parallel Taxiway, Angled Connectors & Terminal Apron */
  var taxiOffsetX = rwyW * 0.5 + 88;
  var taxiW = 24;
  var taxiLen = primary.lengthM * 0.94;
  var taxiTex = _createTaxiwayTexture(THREE, cache);
  var taxiMat = new THREE.MeshStandardMaterial({
    color: taxiTex ? 0xffffff : 0x3c4047,
    map: taxiTex || null,
    roughness: 0.88,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });

  var taxiMesh = new THREE.Mesh(unitPlane, taxiMat);
  taxiMesh.name = 'ParallelTaxiway';
  taxiMesh.scale.set(taxiW, 1, taxiLen);
  taxiMesh.position.set(taxiOffsetX, padY + 0.02, 0);
  taxiMesh.receiveShadow = true;
  root.add(taxiMesh);

  /* 4 Connector taxiways joining runway to parallel taxiway */
  var connFracs = [-0.45, -0.15, 0.15, 0.45];
  var connSpan = taxiOffsetX - rwyW * 0.5;
  for (var ci = 0; ci < connFracs.length; ci++) {
    var conn = new THREE.Mesh(unitPlane, apronMat);
    conn.scale.set(connSpan + 8, 1, 22);
    conn.position.set(rwyW * 0.5 + connSpan * 0.5, padY + 0.015, connFracs[ci] * primary.lengthM);
    root.add(conn);
  }

  /* Terminal Apron Ramp */
  var scaleCfg = {
    small:    { termW: 70,  termD: 26, termH: 10, gates: 2, hangars: 2 },
    medium:   { termW: 150, termD: 40, termH: 15, gates: 5, hangars: 3 },
    hub:      { termW: 280, termD: 56, termH: 20, gates: 9, hangars: 4 },
    military: { termW: 120, termD: 36, termH: 14, gates: 0, hangars: 5 }
  }[airport.terminalScale] || { termW: 140, termD: 38, termH: 15, gates: 4, hangars: 3 };

  var apronCenterX = taxiOffsetX + 75;
  var apronMesh = new THREE.Mesh(unitPlane, apronMat);
  apronMesh.name = 'TerminalApron';
  apronMesh.scale.set(130, 1, Math.max(240, scaleCfg.termW + 120));
  apronMesh.position.set(apronCenterX, padY + 0.01, 0);
  root.add(apronMesh);

  /* 4. Night-Visible Runway, Threshold, PAPI & Blue Taxiway Edge Lights (InstancedMesh) */
  var _dummy = new THREE.Object3D();

  function addLightInstances(name, positions, mat, scaleXYZ) {
    if (!positions.length) return null;
    var im = new THREE.InstancedMesh(unitSphere, mat, positions.length);
    im.name = name;
    for (var idx = 0; idx < positions.length; idx++) {
      var p = positions[idx];
      _dummy.position.set(p[0], p[1], p[2]);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(scaleXYZ[0], scaleXYZ[1], scaleXYZ[2]);
      _dummy.updateMatrix();
      im.setMatrixAt(idx, _dummy.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
    root.add(im);
    return im;
  }

  var lightY = rwySurfaceY + 0.55;
  var edgeSpacing = 60;
  var edgeCount = Math.max(8, Math.floor(primary.lengthM / edgeSpacing));
  var whiteEdgePos = [];
  for (var ei = 0; ei <= edgeCount; ei++) {
    var ez = -halfLen + (ei / edgeCount) * primary.lengthM;
    whiteEdgePos.push([-(rwyW * 0.5 + 2.2), lightY, ez]);
    whiteEdgePos.push([ (rwyW * 0.5 + 2.2), lightY, ez]);
  }
  addLightInstances('RunwayEdgeLights', whiteEdgePos, whiteLightMat, [1.5, 1.5, 1.5]);

  /* Green threshold lights (+Z approach end) & Red runway-end lights (-Z departure end) */
  var greenThrPos = [];
  var redEndPos = [];
  var thrCount = 10;
  for (var ti = 0; ti < thrCount; ti++) {
    var tx = -rwyW * 0.48 + (ti / (thrCount - 1)) * (rwyW * 0.96);
    greenThrPos.push([tx, lightY, halfLen + 1.5]);
    redEndPos.push([tx, lightY, -halfLen - 1.5]);
  }
  addLightInstances('ThresholdGreenLights', greenThrPos, greenLightMat, [1.8, 1.8, 1.8]);
  addLightInstances('RunwayEndRedLights', redEndPos, redLightMat, [1.8, 1.8, 1.8]);

  /* PAPI 4-light visual glideslope bar (left of approach touchdown zone: 2 white, 2 red) */
  var papiZ = halfLen - Math.min(320, primary.lengthM * 0.12);
  var papiXBase = -(rwyW * 0.5 + 14);
  addLightInstances('PAPI_White', [
    [papiXBase,      lightY + 0.3, papiZ],
    [papiXBase - 6,  lightY + 0.3, papiZ]
  ], whiteLightMat, [2.2, 1.6, 2.2]);
  addLightInstances('PAPI_Red', [
    [papiXBase - 12, lightY + 0.3, papiZ],
    [papiXBase - 18, lightY + 0.3, papiZ]
  ], redLightMat, [2.2, 1.6, 2.2]);

  /* Blue taxiway edge lights along parallel taxiway */
  var blueTaxiPos = [];
  var taxiLightCount = Math.max(8, Math.floor(taxiLen / 75));
  for (var bi = 0; bi <= taxiLightCount; bi++) {
    var bz = -taxiLen * 0.5 + (bi / taxiLightCount) * taxiLen;
    blueTaxiPos.push([taxiOffsetX - taxiW * 0.5 - 1.5, lightY - 0.1, bz]);
    blueTaxiPos.push([taxiOffsetX + taxiW * 0.5 + 1.5, lightY - 0.1, bz]);
  }
  addLightInstances('TaxiwayBlueLights', blueTaxiPos, blueLightMat, [1.3, 1.3, 1.3]);

  /* 5. ATC Control Tower + Rotating Beacon + Red Obstruction Strobe */
  var towerH = Math.max(20, airport.towerHeightM || 45);
  var towerX = apronCenterX + 52;
  var towerZ = -(scaleCfg.termW * 0.5 + 48);

  var towerGrp = new THREE.Group();
  towerGrp.name = 'ATC_ControlTower';
  towerGrp.position.set(towerX, padY, towerZ);

  var plinth = new THREE.Mesh(unitBox, concreteMat);
  plinth.scale.set(16, 6, 16);
  plinth.position.y = 3;
  towerGrp.add(plinth);

  var shaftH = towerH - 13;
  var shaft = new THREE.Mesh(unitCyl, concreteMat);
  shaft.scale.set(7.5, shaftH, 7.5);
  shaft.position.y = 6 + shaftH * 0.5;
  towerGrp.add(shaft);

  var cabBase = new THREE.Mesh(unitCyl, concreteMat);
  cabBase.scale.set(13, 2.4, 13);
  cabBase.position.y = 6 + shaftH + 1.2;
  towerGrp.add(cabBase);

  var cabGlass = new THREE.Mesh(unitCyl, cabGlassMat);
  cabGlass.scale.set(14.5, 4.6, 14.5);
  cabGlass.position.y = 6 + shaftH + 4.5;
  towerGrp.add(cabGlass);

  var cabRoof = new THREE.Mesh(unitCone, darkRoofMat);
  cabRoof.scale.set(15.5, 2.4, 15.5);
  cabRoof.position.y = 6 + shaftH + 8.0;
  towerGrp.add(cabRoof);

  /* Roof radar dome */
  var radome = new THREE.Mesh(unitSphere, concreteMat);
  radome.scale.set(3.2, 3.2, 3.2);
  radome.position.set(3.6, 6 + shaftH + 9.2, 0);
  towerGrp.add(radome);

  /* Rotating Airport Beacon Head */
  var beaconMast = new THREE.Mesh(unitCyl, steelMat);
  beaconMast.scale.set(0.55, 5.0, 0.55);
  beaconMast.position.set(0, 6 + shaftH + 10.8, 0);
  towerGrp.add(beaconMast);

  var beaconHead = new THREE.Group();
  beaconHead.name = 'RotatingAirportBeacon';
  beaconHead.position.set(0, 6 + shaftH + 13.6, 0);

  var bHousing = new THREE.Mesh(unitBox, darkRoofMat);
  bHousing.scale.set(1.6, 1.4, 2.8);
  beaconHead.add(bHousing);

  var lensWhite = new THREE.Mesh(unitSphere, beaconWhiteMat);
  lensWhite.scale.set(1.3, 1.3, 1.3);
  lensWhite.position.set(0, 0, 1.5);
  beaconHead.add(lensWhite);

  var lensGreen = new THREE.Mesh(unitSphere, beaconGreenMat);
  lensGreen.scale.set(1.3, 1.3, 1.3);
  lensGreen.position.set(0, 0, -1.5);
  beaconHead.add(lensGreen);

  if (airport.terminalScale === 'military') {
    var lensWhiteSplit = new THREE.Mesh(unitSphere, beaconWhiteMat);
    lensWhiteSplit.scale.set(1.0, 1.0, 1.0);
    lensWhiteSplit.position.set(0.85, 0, 1.35);
    beaconHead.add(lensWhiteSplit);
  }
  towerGrp.add(beaconHead);

  /* Red obstruction strobe atop antenna */
  var strobeMesh = new THREE.Mesh(unitSphere, strobeRedMat);
  strobeMesh.name = 'ObstructionStrobe';
  strobeMesh.scale.set(1.2, 1.2, 1.2);
  strobeMesh.position.set(-3.2, 6 + shaftH + 13.2, 0);
  towerGrp.add(strobeMesh);

  root.add(towerGrp);

  /* 6. Concourse Terminal Building + Jetbridges */
  var termX = apronCenterX + 48;
  var termBody = new THREE.Mesh(unitBox, termFacadeMat);
  termBody.name = 'TerminalConcourse';
  termBody.scale.set(scaleCfg.termD, scaleCfg.termH, scaleCfg.termW);
  termBody.position.set(termX, padY + scaleCfg.termH * 0.5, 0);
  root.add(termBody);

  var termRoof = new THREE.Mesh(unitBox, darkRoofMat);
  termRoof.scale.set(scaleCfg.termD + 4, 1.8, scaleCfg.termW + 4);
  termRoof.position.set(termX, padY + scaleCfg.termH + 0.9, 0);
  root.add(termRoof);

  for (var gi = 0; gi < scaleCfg.gates; gi++) {
    var gz = -scaleCfg.termW * 0.42 + (scaleCfg.gates > 1 ? (gi / (scaleCfg.gates - 1)) * (scaleCfg.termW * 0.84) : 0);
    var jb = new THREE.Mesh(unitBox, steelMat);
    jb.scale.set(22, 3.6, 3.8);
    jb.position.set(termX - scaleCfg.termD * 0.5 - 11, padY + 5.2, gz);
    root.add(jb);
  }

  /* 7. Steel Maintenance Hangars */
  var hangarStartZ = scaleCfg.termW * 0.5 + 54;
  for (var hi = 0; hi < scaleCfg.hangars; hi++) {
    var hz = hangarStartZ + hi * 58;
    var hBody = new THREE.Mesh(unitBox, steelMat);
    hBody.name = 'Hangar_' + (hi + 1);
    hBody.scale.set(42, 13, 44);
    hBody.position.set(apronCenterX + 46, padY + 6.5, hz);
    root.add(hBody);

    var hRoof = new THREE.Mesh(unitCyl, darkRoofMat);
    hRoof.scale.set(42, 44, 10);
    hRoof.rotation.x = Math.PI * 0.5;
    hRoof.position.set(apronCenterX + 46, padY + 13, hz);
    root.add(hRoof);
  }

  /* Animation rig & metadata for 60 fps updates and QA verification */
  root.userData.airportMeta = {
    icao: airport.icao,
    iata: airport.iata,
    name: airport.name,
    padY: padY,
    runwaySurfaceY: rwySurfaceY,
    maxTerrainY: maxTerrainY,
    minTerrainY: minTerrainY,
    clearanceM: clearanceM,
    runwayId: primary.id,
    runwayHeadingDeg: primary.headingTrueDeg,
    runwayLengthM: primary.lengthM,
    runwayWidthM: primary.widthM
  };

  root.userData.airportAnimRig = {
    beaconHead: beaconHead,
    strobeMesh: strobeMesh,
    strobeRedMat: strobeRedMat,
    termFacadeMat: termFacadeMat,
    lightMats: [greenLightMat, redLightMat, whiteLightMat, blueLightMat, beaconWhiteMat, beaconGreenMat],
    disposableMaterials: [rwyMat, taxiMat, termFacadeMat, greenLightMat, redLightMat, whiteLightMat, blueLightMat, beaconWhiteMat, beaconGreenMat, strobeRedMat]
  };

  return root;
}

/**
 * Animate airport rotating beacon, red obstruction strobe, and night lighting intensity.
 * Zero allocations per frame.
 */
function animateAirport3D(group, timeSec, opts) {
  if (!group || !group.userData || !group.userData.airportAnimRig) return;
  var rig = group.userData.airportAnimRig;
  var t = (typeof timeSec === 'number' && isFinite(timeSec)) ? timeSec : 0;
  opts = opts || {};

  /* 12 RPM FAA/ICAO airport beacon rotation */
  if (rig.beaconHead) {
    rig.beaconHead.rotation.y = (t * 0.4 * Math.PI) % (Math.PI * 2);
  }

  /* Night factor scaling */
  var nf = (typeof opts.nightFactor === 'number' && isFinite(opts.nightFactor))
    ? Math.max(0, Math.min(1, opts.nightFactor))
    : (typeof opts.isNight === 'boolean' ? (opts.isNight ? 1.0 : 0.25) : null);

  if (nf !== null) {
    var op = 0.55 + 0.45 * nf;
    for (var i = 0; i < rig.lightMats.length; i++) {
      rig.lightMats[i].opacity = op;
    }
    if (rig.termFacadeMat) {
      rig.termFacadeMat.emissiveIntensity = 0.12 + 0.9 * nf;
    }
  }

  /* Red obstruction strobe flash (~40 flashes/min) */
  if (rig.strobeRedMat) {
    var cycle = (t * 0.67) % 1.0;
    var flashOn = cycle < 0.18;
    rig.strobeRedMat.opacity = flashOn ? 1.0 : 0.18;
    if (rig.strobeMesh) {
      var s = flashOn ? 1.65 : 0.95;
      rig.strobeMesh.scale.set(s, s, s);
    }
  }
}

/**
 * Dispose per-instance materials created for an airport group (preserves shared WeakMap cache).
 */
function disposeAirport3D(group) {
  if (!group || !group.userData || !group.userData.airportAnimRig) return;
  var mats = group.userData.airportAnimRig.disposableMaterials || [];
  for (var i = 0; i < mats.length; i++) {
    try { if (mats[i] && typeof mats[i].dispose === 'function') mats[i].dispose(); } catch (e) {}
  }
}

/* ============================================================================
 * src/flight_autopilot.js — Flight Plan & Full Auto-Land Flight Autopilot
 * Part of RachelAirportsFlightPack v1.0.0
 * ============================================================================ */

var NM_TO_M = 1852;
var M_TO_NM = 1 / 1852;
var KT_TO_MPS = 0.514444444;
var MPS_TO_KT = 1 / 0.514444444;
var FPM_TO_MPS = 0.00508;
var MPS_TO_FPM = 1 / 0.00508;
var MANUAL_OVERRIDE_DEADZONE = 0.08;

function _clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

function _wrapAngleDeg(deg) {
  var d = ((deg + 180) % 360 + 360) % 360 - 180;
  return d;
}

function _formatEta(sec) {
  if (!isFinite(sec) || sec < 0) return '00:00';
  var s = Math.round(sec);
  var h = Math.floor(s / 3600);
  var m = Math.floor((s % 3600) / 60);
  var r = s % 60;
  var mm = (m < 10 ? '0' : '') + m;
  var rr = (r < 10 ? '0' : '') + r;
  return h > 0 ? (h + ':' + mm + ':' + rr) : (mm + ':' + rr);
}

function _toRunwayLocal(lat, lon, thrLat, thrLon, rwyHdgDeg) {
  var dNorth = (lat - thrLat) * 111320;
  var dEast = (lon - thrLon) * 111320 * Math.cos(thrLat * DEG_TO_RAD);
  var h = rwyHdgDeg * DEG_TO_RAD;
  var fx = Math.sin(h);
  var fy = Math.cos(h);
  var rx = Math.cos(h);
  var ry = -Math.sin(h);
  return {
    alongM: dEast * fx + dNorth * fy,
    crossM: dEast * rx + dNorth * ry
  };
}

/**
 * Create a complete great-circle & ILS approach flight plan from (fromLat, fromLon) to toAirport.
 *
 * @param {number} fromLat
 * @param {number} fromLon
 * @param {object|string} toAirport - Airport object or ICAO/IATA code
 * @param {object} [opts] - { fromAirport, cruiseAltFt, cruiseSpeedKt, runwayIndex, forcePrimaryEnd, fafDistNm }
 */
function createFlightPlan(fromLat, fromLon, toAirport, opts) {
  opts = opts || {};
  var dest = (typeof toAirport === 'string') ? getAirport(toAirport) : toAirport;
  if (!dest || !dest.runways || !dest.runways.length) {
    throw new Error('createFlightPlan: invalid destination airport');
  }
  var rwyIdx = (typeof opts.runwayIndex === 'number' && dest.runways[opts.runwayIndex]) ? opts.runwayIndex : 0;
  var rwy = dest.runways[rwyIdx];

  var gc = computeGreatCircle(fromLat, fromLon, dest.lat, dest.lon);

  /* Choose runway landing direction best aligned with incoming course unless forced */
  var hdgA = rwy.headingTrueDeg;
  var hdgB = rwy.recipHeadingTrueDeg;
  var diffA = Math.abs(_wrapAngleDeg(hdgA - gc.bearingDeg));
  var diffB = Math.abs(_wrapAngleDeg(hdgB - gc.bearingDeg));
  var useRecip = !opts.forcePrimaryEnd && (diffB < diffA);
  var landingHdgDeg = useRecip ? hdgB : hdgA;
  var approachFromDeg = _normDeg(landingHdgDeg + 180);

  var ends = String(rwy.id || '09/27').split('/');
  var landingRunwayEnd = useRecip ? (ends[1] || ends[0]) : ends[0];

  /* Threshold sits half-runway-length before airport center along approachFromDeg */
  var halfLen = rwy.lengthM * 0.5;
  var thr = destinationPoint(dest.lat, dest.lon, approachFromDeg, halfLen);
  var aimDistFromThrM = Math.min(300, rwy.lengthM * 0.15);
  var touchdown = destinationPoint(thr.lat, thr.lon, landingHdgDeg, aimDistFromThrM);

  var fafDistNm = (typeof opts.fafDistNm === 'number' && opts.fafDistNm > 3) ? opts.fafDistNm : 8.0;
  var iafDistNm = fafDistNm + 5.0;
  var faf = destinationPoint(thr.lat, thr.lon, approachFromDeg, fafDistNm * NM_TO_M);
  var iaf = destinationPoint(thr.lat, thr.lon, approachFromDeg, iafDistNm * NM_TO_M);

  /* Auto-scale cruise altitude & speed for short regional hops vs cross-country flights */
  var autoCruiseAltFt;
  var autoCruiseSpeedKt;
  if (gc.distNm < 30) {
    autoCruiseAltFt = Math.max(dest.elevFt + 3500, 4500);
    autoCruiseSpeedKt = 210;
  } else if (gc.distNm < 90) {
    autoCruiseAltFt = Math.max(dest.elevFt + 7500, 9500);
    autoCruiseSpeedKt = 260;
  } else if (gc.distNm < 220) {
    autoCruiseAltFt = 18000;
    autoCruiseSpeedKt = 340;
  } else if (gc.distNm < 400) {
    autoCruiseAltFt = 28000;
    autoCruiseSpeedKt = 410;
  } else {
    autoCruiseAltFt = 35000;
    autoCruiseSpeedKt = 450;
  }

  var cruiseAltFt = (typeof opts.cruiseAltFt === 'number' && isFinite(opts.cruiseAltFt)) ? opts.cruiseAltFt : autoCruiseAltFt;
  var cruiseSpeedKt = (typeof opts.cruiseSpeedKt === 'number' && isFinite(opts.cruiseSpeedKt)) ? opts.cruiseSpeedKt : autoCruiseSpeedKt;

  var fafAltFt = dest.elevFt + Math.round(fafDistNm * NM_TO_M * Math.tan(3 * DEG_TO_RAD) * M_TO_FT);
  /* 3-degree rule: ~3.15 nm per 1,000 ft of altitude loss + 4 nm deceleration buffer */
  var altLossFt = Math.max(0, cruiseAltFt - fafAltFt);
  var todDistNm = Math.max(fafDistNm + 3, fafDistNm + (altLossFt / 1000) * 3.15 + 3.5);
  /* Ensure TOD doesn't exceed 65% of total route distance on short hops */
  if (todDistNm > gc.distNm * 0.65 && gc.distNm > 18) {
    todDistNm = Math.max(fafDistNm + 2, gc.distNm * 0.65);
  }

  var avgSpeedKt = Math.max(150, cruiseSpeedKt * 0.84);
  var etaSec = (gc.distNm / avgSpeedKt) * 3600;

  return {
    fromLat: fromLat,
    fromLon: fromLon,
    fromAirport: opts.fromAirport || null,
    toAirport: dest,
    runway: rwy,
    landingRunwayEnd: landingRunwayEnd,
    landingHeadingDeg: landingHdgDeg,
    approachFromDeg: approachFromDeg,
    distKm: Math.round(gc.distKm * 100) / 100,
    distNm: Math.round(gc.distNm * 100) / 100,
    distMi: Math.round(gc.distMi * 100) / 100,
    bearingDeg: Math.round(gc.bearingDeg * 10) / 10,
    cruiseAltFt: Math.round(cruiseAltFt),
    cruiseSpeedKt: Math.round(cruiseSpeedKt),
    approachSpeedKt: 135,
    rotateSpeedKt: 125,
    fafDistNm: fafDistNm,
    iafDistNm: iafDistNm,
    fafAltFt: fafAltFt,
    todDistNm: Math.round(todDistNm * 10) / 10,
    thresholdLat: thr.lat,
    thresholdLon: thr.lon,
    touchdownLat: touchdown.lat,
    touchdownLon: touchdown.lon,
    aimDistFromThrM: aimDistFromThrM,
    fafLat: faf.lat,
    fafLon: faf.lon,
    iafLat: iaf.lat,
    iafLon: iaf.lon,
    etaSec: Math.round(etaSec),
    etaFormatted: _formatEta(etaSec)
  };
}

/**
 * Helper to create a clean initial autopilot state for a flight plan.
 */
function createInitialFlightState(plan, opts) {
  opts = opts || {};
  var startElevFt = (opts.fromAirport && isFinite(opts.fromAirport.elevFt))
    ? opts.fromAirport.elevFt
    : (typeof opts.startElevFt === 'number' ? opts.startElevFt : 900);
  var startHdg = (typeof opts.headingDeg === 'number')
    ? opts.headingDeg
    : ((opts.fromAirport && opts.fromAirport.runways && opts.fromAirport.runways[0])
      ? opts.fromAirport.runways[0].headingTrueDeg
      : plan.bearingDeg);

  return {
    plan: plan,
    phase: opts.phase || 'TAKEOFF',
    apEngaged: opts.apEngaged !== false,
    autoLand: opts.autoLand !== false,
    disengageReason: null,
    lat: plan.fromLat,
    lon: plan.fromLon,
    altFt: startElevFt,
    groundElevFt: startElevFt,
    headingDeg: startHdg,
    pitchDeg: 0,
    rollDeg: 0,
    speedKt: typeof opts.speedKt === 'number' ? opts.speedKt : 0,
    verticalSpeedFpm: 0,
    manualInput: null,
    decisionHeightAlerted: false,
    touchdownMetrics: null,
    elapsedSec: 0
  };
}

function _hasManualOverride(manual) {
  if (!manual || typeof manual !== 'object') return false;
  var dz = MANUAL_OVERRIDE_DEADZONE;
  if (typeof manual.pitch === 'number' && Math.abs(manual.pitch) > dz) return true;
  if (typeof manual.roll === 'number' && Math.abs(manual.roll) > dz) return true;
  if (typeof manual.yaw === 'number' && Math.abs(manual.yaw) > dz) return true;
  if (typeof manual.throttleOverride === 'number' && Math.abs(manual.throttleOverride) > dz) return true;
  if (manual.throttleOverride === true) return true;
  return false;
}

/**
 * Advance Flight Autopilot by dt seconds.
 * Pure, deterministic, zero-NaN. Yields immediately on any manual pilot input.
 *
 * @param {object} state - Flight state object (must include .plan, .lat, .lon, .altFt, .headingDeg, .speedKt)
 * @param {number} dt - Time step in seconds (clamped safely to 0.001..2.0)
 * @param {object} [opts] - { manualInput, integrateKinematics, groundElevFt }
 */
function stepFlightAutopilot(state, dt, opts) {
  if (!state || !state.plan) {
    throw new Error('stepFlightAutopilot: state with valid .plan is required');
  }
  opts = opts || {};
  var stepDt = (typeof dt === 'number' && isFinite(dt) && dt > 0) ? _clamp(dt, 0.001, 2.0) : 0.05;
  var plan = state.plan;
  var dest = plan.toAirport;
  var rwyElevFt = dest.elevFt;

  /* Live geometry to destination threshold */
  var gcThr = computeGreatCircle(state.lat, state.lon, plan.thresholdLat, plan.thresholdLon);
  var rwyLocal = _toRunwayLocal(state.lat, state.lon, plan.thresholdLat, plan.thresholdLon, plan.landingHeadingDeg);
  var distRemainingNm = gcThr.distNm;
  var distRemainingMi = gcThr.distMi;
  var curSpeedKt = isFinite(state.speedKt) ? Math.max(0, state.speedKt) : 0;
  var etaSpeedKt = Math.max(115, curSpeedKt);
  var etaSec = (distRemainingNm / etaSpeedKt) * 3600;
  var etaFormatted = _formatEta(etaSec);

  /* Ground elevation & AGL */
  var refGroundFt = (typeof opts.groundElevFt === 'number' && isFinite(opts.groundElevFt))
    ? opts.groundElevFt
    : (distRemainingNm < 12 ? rwyElevFt : (isFinite(state.groundElevFt) ? state.groundElevFt : rwyElevFt));
  var aglFt = Math.max(0, state.altFt - refGroundFt);

  /* Glideslope & Localizer errors */
  var distToAimM = Math.max(0, plan.aimDistFromThrM - rwyLocal.alongM);
  var glideslopeTargetFt = rwyElevFt + distToAimM * Math.tan(3 * DEG_TO_RAD) * M_TO_FT;
  var glideslopeErrFt = state.altFt - glideslopeTargetFt;
  var localizerErrM = rwyLocal.crossM;

  /* 1. IMMEDIATE MANUAL OVERRIDE YIELD CHECK */
  var manual = opts.manualInput || state.manualInput;
  if (_hasManualOverride(manual)) {
    state.apEngaged = false;
    state.disengageReason = 'pilot_override';
    return {
      phase: state.phase,
      apEngaged: false,
      disengageReason: 'pilot_override',
      pitchCmd: 0,
      rollCmd: 0,
      yawCmd: 0,
      throttleCmd: 0,
      targetAltFt: state.altFt,
      targetSpeedKt: curSpeedKt,
      targetHeadingDeg: state.headingDeg,
      distRemainingNm: Math.round(distRemainingNm * 100) / 100,
      distRemainingMi: Math.round(distRemainingMi * 100) / 100,
      etaSec: Math.round(etaSec),
      etaFormatted: etaFormatted,
      localizerErrM: Math.round(localizerErrM * 100) / 100,
      glideslopeErrFt: Math.round(glideslopeErrFt * 10) / 10,
      aglFt: Math.round(aglFt * 10) / 10,
      verticalSpeedFpm: Math.round(state.verticalSpeedFpm || 0),
      statusText: 'AP OFF — MANUAL CONTROL'
    };
  }

  /* If autopilot is already disengaged, return passive telemetry */
  if (state.apEngaged === false) {
    return {
      phase: state.phase,
      apEngaged: false,
      disengageReason: state.disengageReason || 'disengaged',
      pitchCmd: 0,
      rollCmd: 0,
      yawCmd: 0,
      throttleCmd: 0,
      targetAltFt: state.altFt,
      targetSpeedKt: curSpeedKt,
      targetHeadingDeg: state.headingDeg,
      distRemainingNm: Math.round(distRemainingNm * 100) / 100,
      distRemainingMi: Math.round(distRemainingMi * 100) / 100,
      etaSec: Math.round(etaSec),
      etaFormatted: etaFormatted,
      localizerErrM: Math.round(localizerErrM * 100) / 100,
      glideslopeErrFt: Math.round(glideslopeErrFt * 10) / 10,
      aglFt: Math.round(aglFt * 10) / 10,
      verticalSpeedFpm: Math.round(state.verticalSpeedFpm || 0),
      statusText: 'AP OFF — MANUAL CONTROL'
    };
  }

  /* 2. PHASE TRANSITIONS & GUIDANCE TARGETS */
  var phase = state.phase || 'TAKEOFF';
  var targetHeadingDeg = state.headingDeg;
  var targetAltFt = plan.cruiseAltFt;
  var targetSpeedKt = plan.cruiseSpeedKt;
  var targetPitchDeg = 0;
  var targetVsFpm = 0;
  var throttleCmd = 0.7;
  var maxBankDeg = 25;
  var statusText = 'AP ENGAGED';

  if (phase === 'TAKEOFF') {
    targetHeadingDeg = state.headingDeg;
    targetSpeedKt = plan.rotateSpeedKt + 45;
    targetAltFt = refGroundFt + 1500;
    throttleCmd = 1.0;
    maxBankDeg = 0;
    if (curSpeedKt < plan.rotateSpeedKt) {
      targetPitchDeg = 0;
      targetVsFpm = 0;
      statusText = 'AP TAKEOFF — ACCELERATING TO VR (' + plan.rotateSpeedKt + ' KT)';
    } else {
      targetPitchDeg = 11;
      targetVsFpm = 1800;
      statusText = 'AP TAKEOFF — ROTATE & POSITIVE CLIMB';
    }
    if (aglFt >= 400) {
      phase = 'CLIMB';
    }
  } else if (phase === 'CLIMB') {
    var gcIafClimb = computeGreatCircle(state.lat, state.lon, plan.iafLat, plan.iafLon);
    targetHeadingDeg = gcIafClimb.bearingDeg;
    targetAltFt = plan.cruiseAltFt;
    targetSpeedKt = Math.min(plan.cruiseSpeedKt, 260);
    targetPitchDeg = 7.5;
    targetVsFpm = _clamp((plan.cruiseAltFt - state.altFt) * 1.2, 500, 2200);
    throttleCmd = 0.92;
    statusText = 'AP CLIMB TO ' + plan.cruiseAltFt + ' FT → ' + dest.icao;

    if (distRemainingNm <= plan.todDistNm) {
      phase = 'DESCENT';
    } else if (state.altFt >= plan.cruiseAltFt - 250) {
      phase = 'CRUISE';
    }
  } else if (phase === 'CRUISE') {
    var gcIafCruise = computeGreatCircle(state.lat, state.lon, plan.iafLat, plan.iafLon);
    targetHeadingDeg = gcIafCruise.bearingDeg;
    targetAltFt = plan.cruiseAltFt;
    targetSpeedKt = plan.cruiseSpeedKt;
    var altErrCruise = plan.cruiseAltFt - state.altFt;
    targetVsFpm = _clamp(altErrCruise * 1.5, -800, 800);
    targetPitchDeg = _clamp(targetVsFpm / 400, -3, 3);
    throttleCmd = _clamp(0.68 + (targetSpeedKt - curSpeedKt) * 0.01, 0.25, 0.95);
    statusText = 'AP CRUISE ' + plan.cruiseAltFt + ' FT → ' + dest.icao + ' (' + Math.round(distRemainingNm) + ' NM)';

    if (distRemainingNm <= plan.todDistNm) {
      phase = 'DESCENT';
    }
  } else if (phase === 'DESCENT') {
    /* Steer toward IAF first, then FAF once close to extended centerline */
    var gcIaf = computeGreatCircle(state.lat, state.lon, plan.iafLat, plan.iafLon);
    var gcFaf = computeGreatCircle(state.lat, state.lon, plan.fafLat, plan.fafLon);
    var useFaf = (gcIaf.distNm < 3.5) || (distRemainingNm < plan.iafDistNm + 1.0);
    targetHeadingDeg = useFaf ? gcFaf.bearingDeg : gcIaf.bearingDeg;

    /* 3-degree descent profile down to FAF altitude */
    var profileAlt = rwyElevFt + distRemainingNm * 318;
    targetAltFt = Math.max(plan.fafAltFt, Math.min(plan.cruiseAltFt, profileAlt));
    targetSpeedKt = distRemainingNm < 16 ? 180 : Math.min(plan.cruiseSpeedKt, 250);
    targetVsFpm = _clamp((targetAltFt - state.altFt) * 1.6, -1800, 300);
    targetPitchDeg = _clamp(targetVsFpm / 380, -5, 3);
    throttleCmd = _clamp(0.35 + (targetSpeedKt - curSpeedKt) * 0.01, 0.12, 0.8);
    statusText = 'AP DESCENT (TOD) → ' + dest.icao + ' RWY ' + plan.landingRunwayEnd;

    if (distRemainingNm <= plan.fafDistNm + 1.2 && rwyLocal.alongM < -500) {
      phase = 'APPROACH';
    }
  } else if (phase === 'APPROACH') {
    /* ILS Localizer centerline capture + 3-degree Glideslope tracking */
    var interceptDeg = _clamp(-localizerErrM * 0.09, -30, 30);
    targetHeadingDeg = _normDeg(plan.landingHeadingDeg + interceptDeg);
    targetAltFt = Math.max(rwyElevFt, glideslopeTargetFt);
    targetSpeedKt = distRemainingNm < 3.0 ? plan.approachSpeedKt : 155;

    /* Compute required vertical speed to stay locked on 3-deg glideslope */
    var gsMps = Math.max(curSpeedKt, 110) * KT_TO_MPS;
    var nominalSinkFpm = -(gsMps * Math.tan(3 * DEG_TO_RAD)) * MPS_TO_FPM;
    var gsCorrectionFpm = _clamp(-glideslopeErrFt * 2.8, -600, 600);
    targetVsFpm = _clamp(nominalSinkFpm + gsCorrectionFpm, -1200, 200);
    targetPitchDeg = _clamp(-2.5 + (targetVsFpm - nominalSinkFpm) * 0.008, -6, 5);
    throttleCmd = _clamp(0.36 + (targetSpeedKt - curSpeedKt) * 0.015, 0.10, 0.78);
    maxBankDeg = 20;

    var rwyAglFt = Math.max(0, state.altFt - rwyElevFt);
    if (state.autoLand === false && rwyAglFt <= 200) {
      state.decisionHeightAlerted = true;
      statusText = 'MANUAL LANDING — TAKE OVER (200 FT DH)';
    } else {
      statusText = 'AP ILS APPROACH RWY ' + plan.landingRunwayEnd + ' (' + Math.round(rwyAglFt) + ' FT AGL)';
    }

    if (rwyAglFt <= 55 && rwyLocal.alongM >= -300) {
      if (state.autoLand !== false) {
        phase = 'FLARE';
      }
    }
  } else if (phase === 'FLARE') {
    var interceptFlare = _clamp(-localizerErrM * 0.12, -12, 12);
    targetHeadingDeg = _normDeg(plan.landingHeadingDeg + interceptFlare);
    targetAltFt = rwyElevFt;
    targetSpeedKt = Math.max(110, plan.approachSpeedKt - 18);
    var rwyAglFlare = Math.max(0, state.altFt - rwyElevFt);
    /* Smoothly arrest sink rate to ~130 fpm at touchdown */
    targetVsFpm = -_clamp(145 + rwyAglFlare * 3.5, 145, 310);
    targetPitchDeg = 4.8;
    throttleCmd = 0.05;
    maxBankDeg = 6;
    statusText = 'AP AUTO-LAND FLARE (' + Math.round(rwyAglFlare) + ' FT AGL)';

    if (rwyAglFlare <= 1.5) {
      var sinkFpm = Math.abs(state.verticalSpeedFpm || targetVsFpm);
      state.touchdownMetrics = {
        alongM: Math.round(rwyLocal.alongM * 100) / 100,
        crossTrackErrM: Math.round(Math.abs(localizerErrM) * 100) / 100,
        sinkRateFpm: Math.round(sinkFpm * 10) / 10,
        speedKt: Math.round(curSpeedKt * 10) / 10,
        runwayLengthM: plan.runway.lengthM,
        runwayWidthM: plan.runway.widthM,
        onRunway: (rwyLocal.alongM >= -30 && rwyLocal.alongM <= plan.runway.lengthM && Math.abs(localizerErrM) <= plan.runway.widthM * 0.5)
      };
      state.altFt = rwyElevFt;
      state.verticalSpeedFpm = 0;
      phase = 'ROLLOUT';
    }
  } else if (phase === 'ROLLOUT') {
    var steerRollout = _clamp(-localizerErrM * 0.15, -8, 8);
    targetHeadingDeg = _normDeg(plan.landingHeadingDeg + steerRollout);
    targetAltFt = rwyElevFt;
    targetSpeedKt = 0;
    targetVsFpm = 0;
    targetPitchDeg = 0;
    throttleCmd = 0;
    maxBankDeg = 0;
    statusText = 'AP ROLLOUT — SPOILERS & AUTOBRAKES (' + Math.round(curSpeedKt) + ' KT)';

    if (curSpeedKt <= 5) {
      state.speedKt = 0;
      phase = 'LANDED';
    }
  } else if (phase === 'LANDED') {
    targetHeadingDeg = plan.landingHeadingDeg;
    targetAltFt = rwyElevFt;
    targetSpeedKt = 0;
    targetVsFpm = 0;
    targetPitchDeg = 0;
    throttleCmd = 0;
    maxBankDeg = 0;
    statusText = 'LANDED AT ' + dest.icao + ' RWY ' + plan.landingRunwayEnd;
  }

  state.phase = phase;

  /* 3. NORMALIZED CONTROL COMMANDS (-1..+1) */
  var hdgErrDeg = _wrapAngleDeg(targetHeadingDeg - state.headingDeg);
  var desiredRollDeg = maxBankDeg > 0 ? _clamp(hdgErrDeg * 1.1, -maxBankDeg, maxBankDeg) : 0;
  var rollCmd = _clamp((desiredRollDeg - (state.rollDeg || 0)) / 25, -1, 1);
  var pitchCmd = _clamp((targetPitchDeg - (state.pitchDeg || 0)) / 15, -1, 1);
  var yawCmd = (phase === 'TAKEOFF' || phase === 'ROLLOUT') ? _clamp(hdgErrDeg / 15, -1, 1) : 0;

  /* 4. OPTIONAL KINEMATIC INTEGRATION (used by QA simulation and Space Explorer flight loop) */
  if (opts.integrateKinematics) {
    /* Speed dynamics */
    var accelKtPerSec;
    if (phase === 'TAKEOFF') accelKtPerSec = 14.0;
    else if (phase === 'ROLLOUT') accelKtPerSec = -9.5;
    else if (phase === 'FLARE') accelKtPerSec = -1.2;
    else if (phase === 'LANDED') accelKtPerSec = 0;
    else accelKtPerSec = _clamp((targetSpeedKt - curSpeedKt) * 0.18, -6.0, 8.0);

    var nextSpeedKt = Math.max(0, curSpeedKt + accelKtPerSec * stepDt);
    if (phase === 'LANDED') nextSpeedKt = 0;
    state.speedKt = nextSpeedKt;

    /* Attitude & Heading dynamics */
    state.rollDeg = (state.rollDeg || 0) + (desiredRollDeg - (state.rollDeg || 0)) * Math.min(1, stepDt * 3.0);
    state.pitchDeg = (state.pitchDeg || 0) + (targetPitchDeg - (state.pitchDeg || 0)) * Math.min(1, stepDt * 3.0);

    var turnRateDegPerSec;
    if (phase === 'TAKEOFF' || phase === 'ROLLOUT') {
      turnRateDegPerSec = _clamp(hdgErrDeg * 1.5, -10, 10);
    } else if (phase === 'LANDED') {
      turnRateDegPerSec = 0;
    } else {
      /* Standard coordinated turn rate proportional to bank angle (max ~3 deg/s at 25 deg bank) */
      turnRateDegPerSec = _clamp(hdgErrDeg * 0.65, -3.5, 3.5);
    }
    state.headingDeg = _normDeg(state.headingDeg + turnRateDegPerSec * stepDt);

    /* Vertical dynamics */
    if (phase === 'ROLLOUT' || phase === 'LANDED') {
      state.verticalSpeedFpm = 0;
      state.altFt = rwyElevFt;
    } else if (phase === 'TAKEOFF' && curSpeedKt < plan.rotateSpeedKt) {
      state.verticalSpeedFpm = 0;
    } else {
      var prevVs = state.verticalSpeedFpm || 0;
      var nextVs = prevVs + (targetVsFpm - prevVs) * Math.min(1, stepDt * 2.5);
      state.verticalSpeedFpm = nextVs;
      state.altFt = Math.max(rwyElevFt, state.altFt + (nextVs / 60) * stepDt);
    }

    /* Horizontal great-circle advance */
    var distStepM = nextSpeedKt * KT_TO_MPS * stepDt;
    if (distStepM > 0) {
      var moved = destinationPoint(state.lat, state.lon, state.headingDeg, distStepM);
      state.lat = moved.lat;
      state.lon = moved.lon;
    }
    state.elapsedSec = (state.elapsedSec || 0) + stepDt;
  }

  return {
    phase: phase,
    apEngaged: true,
    disengageReason: null,
    pitchCmd: Math.round(pitchCmd * 1000) / 1000,
    rollCmd: Math.round(rollCmd * 1000) / 1000,
    yawCmd: Math.round(yawCmd * 1000) / 1000,
    throttleCmd: Math.round(throttleCmd * 1000) / 1000,
    targetAltFt: Math.round(targetAltFt),
    targetSpeedKt: Math.round(targetSpeedKt),
    targetHeadingDeg: Math.round(targetHeadingDeg * 10) / 10,
    distRemainingNm: Math.round(distRemainingNm * 100) / 100,
    distRemainingMi: Math.round(distRemainingMi * 100) / 100,
    etaSec: Math.round(etaSec),
    etaFormatted: etaFormatted,
    localizerErrM: Math.round(localizerErrM * 100) / 100,
    glideslopeErrFt: Math.round(glideslopeErrFt * 10) / 10,
    aglFt: Math.round(aglFt * 10) / 10,
    verticalSpeedFpm: Math.round(state.verticalSpeedFpm || targetVsFpm),
    statusText: statusText
  };
}

  var RachelAirportsFlightPack = {
    VERSION: VERSION,

    /* 1. Worldwide Airports Database & Search */
    AIRPORTS: AIRPORTS,
    getAirport: getAirport,
    findNearestAirports: findNearestAirports,
    searchAirports: searchAirports,
    getAirportsByRegion: getAirportsByRegion,
    computeGreatCircle: computeGreatCircle,
    destinationPoint: destinationPoint,

    /* 2. 3D Procedural Airport & Runway Builder */
    buildAirport3D: buildAirport3D,
    animateAirport3D: animateAirport3D,
    disposeAirport3D: disposeAirport3D,

    /* 3. Flight Plan & Full Auto-Land Flight Autopilot */
    createFlightPlan: createFlightPlan,
    createInitialFlightState: createInitialFlightState,
    stepFlightAutopilot: stepFlightAutopilot
  };

  if (typeof window !== 'undefined') window.RachelAirportsFlightPack = RachelAirportsFlightPack;
  if (typeof globalThis !== 'undefined') globalThis.RachelAirportsFlightPack = RachelAirportsFlightPack;
  if (root && typeof root === 'object') root.RachelAirportsFlightPack = RachelAirportsFlightPack;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
