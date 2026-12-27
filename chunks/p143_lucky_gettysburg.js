/* LuckyGettysburgAreaPack v1.0.0 — Realistic 3D Neighborhood Pack
 * Hero: 1629 N Gettysburg Ave, Dayton, OH 45417 (39.7693599, -84.2545051)
 * Self-contained standalone IIFE exposing window.LuckyGettysburgAreaPack
 * Three.js r160 PBR | 100% procedural CanvasTextures | Zero runtime network fetches
 */
(function(global){
"use strict";

// --- src/data.js ---
/* LuckyGettysburgAreaPack v1.0.0 — Verified Coordinates & Building Catalog
   Hero: 1629 N Gettysburg Ave, Dayton, OH 45417 (39.7693599, -84.2545051)
   Sources: OSM Building Footprints, Esri PointAddress Geocoder, Esri World Imagery z=18 */

const PACK_VERSION = "1.0.2";

const AREA_CENTER = Object.freeze({
  lat: 39.7693599,
  lon: -84.2545051
});

const BUILDINGS = [
  {
    "id": "hero_1629_gettysburg",
    "address": "1629 N Gettysburg Ave, Dayton, OH 45417",
    "name": "1629 N Gettysburg Ave (Hero Multi-Unit Brick Apartments)",
    "kind": "hero1629",
    "lat": 39.7693539,
    "lon": -84.2544906,
    "w": 30,
    "d": 16.2,
    "h": 6.4,
    "rotDeg": -1.2,
    "radiusM": 17.5,
    "polygon": [
      [
        39.7694237,
        -84.254668
      ],
      [
        39.7692784,
        -84.254664
      ],
      [
        39.7692842,
        -84.2543131
      ],
      [
        39.7694295,
        -84.2543172
      ]
    ],
    "wallMat": "brickRed",
    "roofMat": "shingleCharcoal",
    "verified": "Esri PointAddress + OSM way 186662479 + Esri aerial z=18"
  },
  {
    "id": "bldg_1627_hl_market",
    "address": "1627 N Gettysburg Ave, Dayton, OH 45417",
    "name": "1627 N Gettysburg Ave (H&L Market)",
    "kind": "commercialMarket",
    "lat": 39.7693955,
    "lon": -84.2539465,
    "w": 37.8,
    "d": 18.4,
    "h": 4.8,
    "rotDeg": -1.8,
    "radiusM": 21.5,
    "polygon": [
      [
        39.76941,
        -84.2542102
      ],
      [
        39.7692894,
        -84.2542047
      ],
      [
        39.7693015,
        -84.2537583
      ],
      [
        39.7694779,
        -84.2537664
      ],
      [
        39.769475,
        -84.253871
      ],
      [
        39.7694193,
        -84.2538684
      ]
    ],
    "wallMat": "cmuCream",
    "roofMat": "tpoWhite",
    "verified": "Esri PointAddress + OSM way 186662467 + Esri aerial z=18"
  },
  {
    "id": "bldg_1601_laundromat",
    "address": "1601 N Gettysburg Ave, Dayton, OH 45417",
    "name": "1601 N Gettysburg Ave (Just For You Laundromat)",
    "kind": "commercialHip",
    "lat": 39.7687371,
    "lon": -84.2539732,
    "w": 15.2,
    "d": 29.5,
    "h": 4.4,
    "rotDeg": -1,
    "radiusM": 17,
    "polygon": [
      [
        39.7688684,
        -84.254065
      ],
      [
        39.7688708,
        -84.2538874
      ],
      [
        39.7686058,
        -84.2538814
      ],
      [
        39.7686034,
        -84.254059
      ]
    ],
    "wallMat": "stuccoTan",
    "roofMat": "shingleBrown",
    "verified": "Esri PointAddress + Esri aerial z=18 + 2001 retail record"
  },
  {
    "id": "bldg_1637_house",
    "address": "1637 N Gettysburg Ave, Dayton, OH 45417",
    "name": "1637 N Gettysburg Ave (2-Story Residence)",
    "kind": "house",
    "style": "craftsman2story",
    "lat": 39.7696045,
    "lon": -84.2538916,
    "w": 11.4,
    "d": 12.6,
    "h": 6.2,
    "rotDeg": -1.2,
    "faceDir": "east",
    "radiusM": 9,
    "polygon": [
      [
        39.76966,
        -84.2539597
      ],
      [
        39.7696622,
        -84.2538265
      ],
      [
        39.769549,
        -84.2538235
      ],
      [
        39.7695468,
        -84.2539567
      ]
    ],
    "wallMat": "sidingBeige",
    "roofMat": "shingleBrown",
    "shutterColor": 3877924,
    "hasGarage": false,
    "drivewayDir": "east",
    "drivewayLen": 16,
    "verified": "Esri PointAddress + Esri aerial z=18"
  },
  {
    "id": "bldg_1641_auto_shop",
    "address": "1641 N Gettysburg Ave, Dayton, OH 45417",
    "name": "1641 N Gettysburg Ave (Auto / Body Shop)",
    "kind": "commercialAutoShop",
    "lat": 39.7697562,
    "lon": -84.2544589,
    "w": 68.5,
    "d": 14.8,
    "h": 5,
    "rotDeg": -1,
    "radiusM": 35.5,
    "polygon": [
      [
        39.7698297,
        -84.2548535
      ],
      [
        39.7696919,
        -84.2548502
      ],
      [
        39.769697,
        -84.2544867
      ],
      [
        39.7697357,
        -84.2544876
      ],
      [
        39.769742,
        -84.2540364
      ],
      [
        39.7698411,
        -84.2540388
      ]
    ],
    "wallMat": "cmuGray",
    "roofMat": "metalSilver",
    "verified": "Esri PointAddress + OSM way 186662481 + Esri aerial z=18"
  },
  {
    "id": "bldg_1649_brick_comm",
    "address": "1649 N Gettysburg Ave, Dayton, OH 45417",
    "name": "1649 N Gettysburg Ave (Brick Commercial)",
    "kind": "commercialBrick2Story",
    "lat": 39.769985,
    "lon": -84.253845,
    "w": 17.5,
    "d": 10.6,
    "h": 6.4,
    "rotDeg": -1,
    "radiusM": 10.8,
    "polygon": [
      [
        39.7700312,
        -84.2539483
      ],
      [
        39.770034,
        -84.2537438
      ],
      [
        39.7699388,
        -84.2537417
      ],
      [
        39.769936,
        -84.2539462
      ]
    ],
    "wallMat": "brickTan",
    "roofMat": "shingleCharcoal",
    "verified": "Esri aerial z=18"
  },
  {
    "id": "bldg_1649_rear_garage",
    "address": "1649 N Gettysburg Ave (Rear), Dayton, OH 45417",
    "name": "1649 Rear Detached Garage",
    "kind": "detachedGarage",
    "lat": 39.769995,
    "lon": -84.254195,
    "w": 11,
    "d": 8.2,
    "h": 3.4,
    "rotDeg": -1,
    "radiusM": 7.2,
    "polygon": [
      [
        39.770031,
        -84.2542601
      ],
      [
        39.7700327,
        -84.2541316
      ],
      [
        39.769959,
        -84.2541299
      ],
      [
        39.7699573,
        -84.2542584
      ]
    ],
    "wallMat": "cmuGray",
    "roofMat": "shingleCharcoal",
    "verified": "Esri aerial z=18"
  },
  {
    "id": "bldg_1655_clark_gas",
    "address": "1655 N Gettysburg Ave, Dayton, OH 45417",
    "name": "1655 N Gettysburg Ave (Clark Gas Station)",
    "kind": "gasStation",
    "lat": 39.7702415,
    "lon": -84.2537463,
    "w": 16,
    "d": 14,
    "h": 4.5,
    "rotDeg": -1,
    "radiusM": 14,
    "polygon": [
      [
        39.7703119,
        -84.2538531
      ],
      [
        39.7703148,
        -84.2536428
      ],
      [
        39.7701711,
        -84.2536395
      ],
      [
        39.7701682,
        -84.2538498
      ]
    ],
    "wallMat": "brickTan",
    "roofMat": "metalBrown",
    "verified": "Esri PointAddress + Esri aerial z=18 + 1970 service station record"
  },
  {
    "id": "bldg_1555_corner_kiosk",
    "address": "1555 N Gettysburg Ave, Dayton, OH 45417",
    "name": "SW Corner Brick Commercial Kiosk",
    "kind": "commercialKiosk",
    "lat": 39.768298,
    "lon": -84.2537015,
    "w": 8.1,
    "d": 8,
    "h": 3.8,
    "rotDeg": -1.6,
    "radiusM": 6.2,
    "polygon": [
      [
        39.768333,
        -84.25375
      ],
      [
        39.768261,
        -84.253747
      ],
      [
        39.768263,
        -84.253653
      ],
      [
        39.768335,
        -84.253656
      ]
    ],
    "wallMat": "brickRed",
    "roofMat": "shingleBrown",
    "verified": "OSM way 1097422796 + Esri aerial z=18"
  },
  {
    "id": "bldg_1545_gettysburg_house",
    "address": "1545 N Gettysburg Ave, Dayton, OH 45417",
    "name": "1545 N Gettysburg Ave Residence/Office",
    "kind": "house",
    "style": "ranch",
    "lat": 39.767985,
    "lon": -84.253765,
    "w": 11.5,
    "d": 8.8,
    "h": 3.5,
    "rotDeg": -1.2,
    "faceDir": "east",
    "radiusM": 7.8,
    "polygon": [
      [
        39.7680234,
        -84.2538333
      ],
      [
        39.7680256,
        -84.2536989
      ],
      [
        39.7679466,
        -84.2536967
      ],
      [
        39.7679444,
        -84.2538311
      ]
    ],
    "wallMat": "sidingWhite",
    "roofMat": "shingleCharcoal",
    "shutterColor": 2503230,
    "hasGarage": false,
    "drivewayDir": "east",
    "drivewayLen": 14,
    "verified": "Esri aerial z=18"
  },
  {
    "id": "house_woodside_n1",
    "address": "Woodside Ave (North #1), Dayton, OH 45417",
    "name": "Woodside Ave Cape Cod House",
    "kind": "house",
    "style": "capecod",
    "lat": 39.768615,
    "lon": -84.254285,
    "w": 9.8,
    "d": 8.6,
    "h": 4.8,
    "rotDeg": 0,
    "faceDir": "south",
    "radiusM": 7.2,
    "polygon": [
      [
        39.7686536,
        -84.2543423
      ],
      [
        39.7686536,
        -84.2542277
      ],
      [
        39.7685764,
        -84.2542277
      ],
      [
        39.7685764,
        -84.2543423
      ]
    ],
    "wallMat": "sidingSage",
    "roofMat": "shingleCharcoal",
    "shutterColor": 2306090,
    "hasGarage": true,
    "drivewayDir": "south",
    "drivewayLen": 11,
    "verified": "Esri aerial z=18"
  },
  {
    "id": "house_woodside_n2",
    "address": "Woodside Ave (North #2), Dayton, OH 45417",
    "name": "Woodside Ave Brick Ranch House",
    "kind": "house",
    "style": "ranch",
    "lat": 39.768635,
    "lon": -84.254575,
    "w": 11.2,
    "d": 8.4,
    "h": 3.4,
    "rotDeg": 0,
    "faceDir": "south",
    "radiusM": 7.5,
    "polygon": [
      [
        39.7686727,
        -84.2546404
      ],
      [
        39.7686727,
        -84.2545096
      ],
      [
        39.7685973,
        -84.2545096
      ],
      [
        39.7685973,
        -84.2546404
      ]
    ],
    "wallMat": "brickRed",
    "roofMat": "shingleBrown",
    "shutterColor": 2826782,
    "hasGarage": false,
    "drivewayDir": "south",
    "drivewayLen": 11,
    "verified": "Esri aerial z=18"
  },
  {
    "id": "house_woodside_n3",
    "address": "Woodside Ave (North #3), Dayton, OH 45417",
    "name": "Woodside Ave 2-Story House",
    "kind": "house",
    "style": "craftsman2story",
    "lat": 39.768655,
    "lon": -84.254965,
    "w": 10.6,
    "d": 10.2,
    "h": 6,
    "rotDeg": 0,
    "faceDir": "south",
    "radiusM": 8,
    "polygon": [
      [
        39.7687008,
        -84.2550269
      ],
      [
        39.7687008,
        -84.2549031
      ],
      [
        39.7686092,
        -84.2549031
      ],
      [
        39.7686092,
        -84.2550269
      ]
    ],
    "wallMat": "sidingBlueGray",
    "roofMat": "shingleCharcoal",
    "shutterColor": 1976371,
    "hasGarage": true,
    "drivewayDir": "south",
    "drivewayLen": 12,
    "verified": "Esri aerial z=18"
  },
  {
    "id": "house_woodside_n4",
    "address": "Woodside Ave (North #4), Dayton, OH 45417",
    "name": "Woodside Ave White Cape Cod",
    "kind": "house",
    "style": "capecod",
    "lat": 39.768645,
    "lon": -84.255255,
    "w": 9.6,
    "d": 8.4,
    "h": 4.8,
    "rotDeg": 0,
    "faceDir": "south",
    "radiusM": 7,
    "polygon": [
      [
        39.7686827,
        -84.2553111
      ],
      [
        39.7686827,
        -84.2551989
      ],
      [
        39.7686073,
        -84.2551989
      ],
      [
        39.7686073,
        -84.2553111
      ]
    ],
    "wallMat": "sidingWhite",
    "roofMat": "shingleCharcoal",
    "shutterColor": 2765629,
    "hasGarage": false,
    "drivewayDir": "south",
    "drivewayLen": 11,
    "verified": "Esri aerial z=18"
  },
  {
    "id": "house_woodside_s1",
    "address": "Woodside Ave (South #1), Dayton, OH 45417",
    "name": "Woodside Ave South Craftsman",
    "kind": "house",
    "style": "craftsman2story",
    "lat": 39.768225,
    "lon": -84.254965,
    "w": 10.4,
    "d": 10,
    "h": 5.9,
    "rotDeg": 0,
    "faceDir": "north",
    "radiusM": 7.8,
    "polygon": [
      [
        39.7682699,
        -84.2550258
      ],
      [
        39.7682699,
        -84.2549042
      ],
      [
        39.7681801,
        -84.2549042
      ],
      [
        39.7681801,
        -84.2550258
      ]
    ],
    "wallMat": "sidingTan",
    "roofMat": "shingleBrown",
    "shutterColor": 3878178,
    "hasGarage": true,
    "drivewayDir": "north",
    "drivewayLen": 11,
    "verified": "Esri aerial z=18"
  },
  {
    "id": "house_woodside_s2",
    "address": "Woodside Ave (South #2), Dayton, OH 45417",
    "name": "Woodside Ave South Ranch",
    "kind": "house",
    "style": "ranch",
    "lat": 39.768235,
    "lon": -84.255255,
    "w": 10.8,
    "d": 8.2,
    "h": 3.4,
    "rotDeg": 0,
    "faceDir": "north",
    "radiusM": 7.2,
    "polygon": [
      [
        39.7682718,
        -84.2553181
      ],
      [
        39.7682718,
        -84.2551919
      ],
      [
        39.7681982,
        -84.2551919
      ],
      [
        39.7681982,
        -84.2553181
      ]
    ],
    "wallMat": "sidingBeige",
    "roofMat": "shingleCharcoal",
    "shutterColor": 2896955,
    "hasGarage": false,
    "drivewayDir": "north",
    "drivewayLen": 11,
    "verified": "Esri aerial z=18"
  },
  {
    "id": "house_roseland_n1",
    "address": "Roseland Ave (North #1), Dayton, OH 45417",
    "name": "Roseland Ave Brick Cape Cod",
    "kind": "house",
    "style": "capecod",
    "lat": 39.767735,
    "lon": -84.254645,
    "w": 10.2,
    "d": 8.8,
    "h": 4.9,
    "rotDeg": 0,
    "faceDir": "south",
    "radiusM": 7.3,
    "polygon": [
      [
        39.7677745,
        -84.2547046
      ],
      [
        39.7677745,
        -84.2545854
      ],
      [
        39.7676955,
        -84.2545854
      ],
      [
        39.7676955,
        -84.2547046
      ]
    ],
    "wallMat": "brickTan",
    "roofMat": "shingleCharcoal",
    "shutterColor": 2958366,
    "hasGarage": true,
    "drivewayDir": "south",
    "drivewayLen": 10,
    "verified": "Esri aerial z=18"
  },
  {
    "id": "house_roseland_n2",
    "address": "Roseland Ave (North #2), Dayton, OH 45417",
    "name": "Roseland Ave Sage Ranch",
    "kind": "house",
    "style": "ranch",
    "lat": 39.767735,
    "lon": -84.254965,
    "w": 11.4,
    "d": 8.6,
    "h": 3.4,
    "rotDeg": 0,
    "faceDir": "south",
    "radiusM": 7.6,
    "polygon": [
      [
        39.7677736,
        -84.2550316
      ],
      [
        39.7677736,
        -84.2548984
      ],
      [
        39.7676964,
        -84.2548984
      ],
      [
        39.7676964,
        -84.2550316
      ]
    ],
    "wallMat": "sidingSage",
    "roofMat": "shingleBrown",
    "shutterColor": 2568747,
    "hasGarage": false,
    "drivewayDir": "south",
    "drivewayLen": 10,
    "verified": "Esri aerial z=18"
  },
  {
    "id": "house_midblock_w1",
    "address": "4500 Block Woodside (Mid), Dayton, OH 45417",
    "name": "Woodside/Roseland Mid-Block Shop/House",
    "kind": "house",
    "style": "ranch",
    "lat": 39.768025,
    "lon": -84.254315,
    "w": 12.6,
    "d": 9.2,
    "h": 3.6,
    "rotDeg": 0,
    "faceDir": "east",
    "radiusM": 8.4,
    "polygon": [
      [
        39.7680663,
        -84.2543886
      ],
      [
        39.7680663,
        -84.2542414
      ],
      [
        39.7679837,
        -84.2542414
      ],
      [
        39.7679837,
        -84.2543886
      ]
    ],
    "wallMat": "sidingBlueGray",
    "roofMat": "metalSilver",
    "shutterColor": 2305336,
    "hasGarage": false,
    "drivewayDir": "east",
    "drivewayLen": 12,
    "verified": "Esri aerial z=18"
  },
  {
    "id": "bldg_east_metal_shed",
    "address": "1600 N Gettysburg Ave (East), Dayton, OH 45417",
    "name": "East-Side Long Metal Commercial Shed",
    "kind": "commercialMetalShed",
    "lat": 39.76862,
    "lon": -84.253255,
    "w": 8.4,
    "d": 36,
    "h": 4.5,
    "rotDeg": -1.4,
    "radiusM": 18.8,
    "polygon": [
      [
        39.7687807,
        -84.2533092
      ],
      [
        39.7687826,
        -84.2532111
      ],
      [
        39.7684593,
        -84.2532008
      ],
      [
        39.7684574,
        -84.2532989
      ]
    ],
    "wallMat": "cmuGray",
    "roofMat": "metalSilver",
    "verified": "Esri aerial z=18"
  },
  {
    "id": "bldg_east_office_2718",
    "address": "1550 N Gettysburg Ave, Dayton, OH 45417",
    "name": "East-Side Commercial Office",
    "kind": "commercialKiosk",
    "lat": 39.768257,
    "lon": -84.2531135,
    "w": 7.5,
    "d": 7.3,
    "h": 3.6,
    "rotDeg": -1.7,
    "radiusM": 5.8,
    "polygon": [
      [
        39.768225,
        -84.253069
      ],
      [
        39.768291,
        -84.253071
      ],
      [
        39.768289,
        -84.253158
      ],
      [
        39.768223,
        -84.253156
      ]
    ],
    "wallMat": "cmuCream",
    "roofMat": "metalSilver",
    "verified": "OSM way 1097422718 + Esri aerial z=18"
  },
  {
    "id": "bldg_east_yard_2610",
    "address": "1606 N Gettysburg Ave (Rear), Dayton, OH 45417",
    "name": "East-Side Yard Workshop",
    "kind": "commercialWarehouse",
    "lat": 39.7686163,
    "lon": -84.2528205,
    "w": 21.4,
    "d": 21.8,
    "h": 5.6,
    "rotDeg": -0.6,
    "radiusM": 15.8,
    "polygon": [
      [
        39.768572,
        -84.252684
      ],
      [
        39.768731,
        -84.252682
      ],
      [
        39.768733,
        -84.252931
      ],
      [
        39.768624,
        -84.252933
      ],
      [
        39.768624,
        -84.252901
      ],
      [
        39.768537,
        -84.252902
      ],
      [
        39.768536,
        -84.252766
      ],
      [
        39.768573,
        -84.252765
      ]
    ],
    "wallMat": "cmuGray",
    "roofMat": "metalSilver",
    "verified": "OSM way 1097422610 + Esri aerial z=18"
  },
  {
    "id": "bldg_east_shop_2483",
    "address": "1520 N Gettysburg Ave, Dayton, OH 45417",
    "name": "East-Side Industrial Shop",
    "kind": "commercialAutoShop",
    "lat": 39.767784,
    "lon": -84.252803,
    "w": 58.2,
    "d": 18.2,
    "h": 5.4,
    "rotDeg": -1,
    "radiusM": 31,
    "polygon": [
      [
        39.7678684,
        -84.2531649
      ],
      [
        39.7677646,
        -84.2531627
      ],
      [
        39.7677697,
        -84.252763
      ],
      [
        39.7677102,
        -84.2527617
      ],
      [
        39.7677139,
        -84.252481
      ],
      [
        39.7678772,
        -84.2524845
      ]
    ],
    "wallMat": "cmuGray",
    "roofMat": "shingleCharcoal",
    "verified": "OSM way 186662483 + Esri aerial z=18"
  },
  {
    "id": "bldg_east_warehouse_2466",
    "address": "1500 N Gettysburg Ave, Dayton, OH 45417",
    "name": "East-Side Large Industrial Warehouse",
    "kind": "commercialWarehouse",
    "lat": 39.7674641,
    "lon": -84.2528646,
    "w": 78,
    "d": 27.4,
    "h": 7.8,
    "rotDeg": -1.5,
    "radiusM": 42,
    "polygon": [
      [
        39.7675789,
        -84.2532495
      ],
      [
        39.7674578,
        -84.2532453
      ],
      [
        39.7674625,
        -84.2530145
      ],
      [
        39.7673371,
        -84.2530102
      ],
      [
        39.7673509,
        -84.2523298
      ],
      [
        39.7675973,
        -84.2523383
      ]
    ],
    "wallMat": "cmuCream",
    "roofMat": "metalCream",
    "verified": "OSM way 186662466 + Esri aerial z=18"
  }
];

/* Paved parking lots & shared driveway aprons (grounded to terrain +0.05m with curbs) */
function localPavedPad(id,x,z,w,d) {
  return {id,lat:AREA_CENTER.lat-z/111132,lon:AREA_CENTER.lon+x/(111320*Math.cos(AREA_CENTER.lat*Math.PI/180)),w,d,rotDeg:0,mat:"asphalt",curbs:false};
}
const PAVED_PADS = [
  // Shared asphalt parking lot south of 1627 H&L Market + access drive back to 1629 Hero
  Object.assign(localPavedPad("pad_1627_1629_lot",50.2,22.8,36.4,30),{mat:"asphaltStriped",rotDeg:-1.2}),
  // Corrected real-look layout: drive behind the brick house, with a spur north of the blue building.
  localPavedPad("pad_1637_rear_drive",33.6,-25.5,26.4,24),
  localPavedPad("pad_1637_drive_to_ave",60.7,-35.2,27.8,4.6),
  localPavedPad("pad_1629_north_spur",11.5,-21.4,18,32),
  // 1601 Just For You Laundromat east parking lot
  { id: "pad_1601_lot", lat: 39.768735, lon: -84.253745, w: 21.0, d: 33.0, rotDeg: -1.2, mat: "asphaltStriped" },
  // 1655 Clark Gas concrete forecourt
  { id: "pad_1655_forecourt", lat: 39.770235, lon: -84.253755, w: 24.0, d: 28.0, rotDeg: -1.2, mat: "concrete" },
  // 1641 Auto Shop north access drive
  { id: "pad_1641_drive", lat: 39.769865, lon: -84.254205, w: 62.0, d: 10.5, rotDeg: -1.0, mat: "asphalt" },
  // 1555 SW Corner asphalt lot
  { id: "pad_1555_lot", lat: 39.768185, lon: -84.253885, w: 32.0, d: 38.0, rotDeg: -1.2, mat: "asphalt" },
  // East-side commercial gravel/asphalt yard
  { id: "pad_east_yard", lat: 39.768125, lon: -84.253135, w: 26.0, d: 44.0, rotDeg: -1.2, mat: "asphalt" }
];

/* Mature yard & street-buffer deciduous trees (verified from Esri aerial z=18) */
const TREES = [
  // Around 1629 N Gettysburg Ave hero lawn
  { lat: 39.769505, lon: -84.254685, s: 1.15, v: 0 },
  { lat: 39.769515, lon: -84.254325, s: 0.95, v: 1 },
  { lat: 39.769225, lon: -84.254745, s: 1.25, v: 2 },
  { lat: 39.769395, lon: -84.254795, s: 1.05, v: 0 },
  // Near 1637 & 1601
  { lat: 39.769515, lon: -84.253725, s: 0.90, v: 1 },
  { lat: 39.768955, lon: -84.254285, s: 1.10, v: 2 },
  { lat: 39.768525, lon: -84.253755, s: 0.85, v: 0 },
  // Residential Woodside / Roseland shade trees
  { lat: 39.768785, lon: -84.254445, s: 1.15, v: 1 },
  { lat: 39.768795, lon: -84.254825, s: 1.20, v: 2 },
  { lat: 39.768385, lon: -84.254785, s: 1.05, v: 0 },
  { lat: 39.768125, lon: -84.254685, s: 1.15, v: 1 },
  { lat: 39.767885, lon: -84.254825, s: 1.20, v: 2 },
  { lat: 39.768085, lon: -84.253965, s: 1.00, v: 0 },
  // East side N Gettysburg Ave green tree buffer (screening industrial yard, matching aerial photo)
  { lat: 39.76902, lon: -84.25326, s: 1.25, v: 0 },
  { lat: 39.76918, lon: -84.25325, s: 1.35, v: 1 },
  { lat: 39.76935, lon: -84.25326, s: 1.20, v: 2 },
  { lat: 39.76952, lon: -84.25326, s: 1.30, v: 0 },
  { lat: 39.76970, lon: -84.25327, s: 1.25, v: 1 },
  { lat: 39.76988, lon: -84.25328, s: 1.35, v: 2 },
  { lat: 39.77006, lon: -84.25328, s: 1.20, v: 0 },
  { lat: 39.77024, lon: -84.25329, s: 1.30, v: 1 },
  { lat: 39.76895, lon: -84.25306, s: 1.15, v: 2 },
  { lat: 39.76926, lon: -84.25305, s: 1.25, v: 0 },
  { lat: 39.76960, lon: -84.25306, s: 1.20, v: 1 }
];

function getFootprints() {
  return BUILDINGS.map(function(b) {
    return {
      id: b.id,
      address: b.address,
      name: b.name,
      lat: b.lat,
      lon: b.lon,
      radiusM: b.radiusM,
      polygon: b.polygon.map(function(pt) { return [pt[0], pt[1]]; })
    };
  });
}

// --- src/materials.js ---
/* LuckyGettysburgAreaPack v1.0.0 — Shared Procedural PBR Materials & CanvasTextures
   100% procedural, zero network fetches, graceful DOM-less Node fallback. */

function mulberry32(seed) {
  var a = seed >>> 0;
  return function() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  if (typeof document !== "undefined" && document.createElement) {
    var c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }
  return null;
}

function toTexture(THREE, canvas, repX, repY, isColor) {
  if (!canvas) return null;
  var tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX || 1, repY || 1);
  if (isColor && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function buildBrickTextures(THREE, basePalette, mortarColor, seed) {
  var W = 512, H = 512;
  var cCol = makeCanvas(W, H);
  var cBmp = makeCanvas(W, H);
  if (!cCol || !cBmp) return { map: null, bumpMap: null };
  var ctx = cCol.getContext("2d");
  var btx = cBmp.getContext("2d");
  var rng = mulberry32(seed);

  ctx.fillStyle = mortarColor;
  ctx.fillRect(0, 0, W, H);
  btx.fillStyle = "#3a3a3a";
  btx.fillRect(0, 0, W, H);

  var rows = 16, cols = 8;
  var rowH = H / rows, colW = W / cols;
  var mortar = 3;

  for (var r = 0; r < rows; r++) {
    var off = (r % 2) * (colW * 0.5);
    for (var c = -1; c <= cols; c++) {
      var x = c * colW + off + mortar * 0.5;
      var y = r * rowH + mortar * 0.5;
      var bw = colW - mortar;
      var bh = rowH - mortar;
      var tone = basePalette[Math.floor(rng() * basePalette.length)];
      ctx.fillStyle = tone;
      ctx.fillRect(x, y, bw, bh);

      // Subtle brick surface mottling
      var grad = ctx.createLinearGradient(x, y, x, y + bh);
      grad.addColorStop(0, "rgba(255,255,255,0.06)");
      grad.addColorStop(0.5, "rgba(0,0,0,0.0)");
      grad.addColorStop(1, "rgba(0,0,0,0.14)");
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, bw, bh);

      for (var s = 0; s < 5; s++) {
        ctx.fillStyle = rng() > 0.5 ? "rgba(0,0,0,0.08)" : "rgba(255,245,230,0.05)";
        ctx.fillRect(x + rng() * bw * 0.85, y + rng() * bh * 0.75, 4 + rng() * 10, 2 + rng() * 5);
      }

      var bVal = Math.floor(185 + rng() * 55);
      btx.fillStyle = "rgb(" + bVal + "," + bVal + "," + bVal + ")";
      btx.fillRect(x, y, bw, bh);
    }
  }
  return {
    map: toTexture(THREE, cCol, 3, 2, true),
    bumpMap: toTexture(THREE, cBmp, 3, 2, false)
  };
}

function buildSidingTextures(THREE, baseHex, shadowHex, highlightHex, seed) {
  var W = 512, H = 512;
  var cCol = makeCanvas(W, H);
  var cBmp = makeCanvas(W, H);
  if (!cCol || !cBmp) return { map: null, bumpMap: null };
  var ctx = cCol.getContext("2d");
  var btx = cBmp.getContext("2d");
  var rng = mulberry32(seed);

  var planks = 16;
  var ph = H / planks;
  for (var i = 0; i < planks; i++) {
    var y = i * ph;
    var g = ctx.createLinearGradient(0, y, 0, y + ph);
    g.addColorStop(0.0, highlightHex);
    g.addColorStop(0.12, baseHex);
    g.addColorStop(0.84, baseHex);
    g.addColorStop(0.92, shadowHex);
    g.addColorStop(1.0, "#1c1c1c");
    ctx.fillStyle = g;
    ctx.fillRect(0, y, W, ph);

    // Subtle wood/vinyl horizontal grain
    for (var j = 0; j < 14; j++) {
      ctx.fillStyle = rng() > 0.5 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.03)";
      ctx.fillRect(0, y + rng() * (ph - 3), W, 1 + rng() * 1.5);
    }

    var bg = btx.createLinearGradient(0, y, 0, y + ph);
    bg.addColorStop(0.0, "#ffffff");
    bg.addColorStop(0.85, "#c0c0c0");
    bg.addColorStop(0.93, "#404040");
    bg.addColorStop(1.0, "#202020");
    btx.fillStyle = bg;
    btx.fillRect(0, y, W, ph);
  }
  return {
    map: toTexture(THREE, cCol, 2, 2, true),
    bumpMap: toTexture(THREE, cBmp, 2, 2, false)
  };
}

function buildShingleTextures(THREE, palette, seed) {
  var W = 512, H = 512;
  var cCol = makeCanvas(W, H);
  var cBmp = makeCanvas(W, H);
  if (!cCol || !cBmp) return { map: null, bumpMap: null };
  var ctx = cCol.getContext("2d");
  var btx = cBmp.getContext("2d");
  var rng = mulberry32(seed);

  ctx.fillStyle = palette[0];
  ctx.fillRect(0, 0, W, H);
  btx.fillStyle = "#555555";
  btx.fillRect(0, 0, W, H);

  var rows = 14, cols = 8;
  var rh = H / rows, cw = W / cols;
  for (var r = 0; r < rows; r++) {
    var off = (r % 2) * (cw * 0.5);
    for (var c = -1; c <= cols; c++) {
      var x = c * cw + off;
      var y = r * rh;
      ctx.fillStyle = palette[Math.floor(rng() * palette.length)];
      ctx.fillRect(x + 1, y + 1, cw - 2, rh - 2);

      // Architectural shingle shadow band along bottom edge
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.fillRect(x, y + rh - 5, cw, 5);
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.fillRect(x, y, 2, rh);

      // Granule speckle
      for (var k = 0; k < 12; k++) {
        ctx.fillStyle = rng() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.1)";
        ctx.fillRect(x + rng() * cw, y + rng() * (rh - 4), 2, 2);
      }

      var bv = Math.floor(150 + rng() * 80);
      btx.fillStyle = "rgb(" + bv + "," + bv + "," + bv + ")";
      btx.fillRect(x + 2, y + 2, cw - 3, rh - 6);
    }
  }
  return {
    map: toTexture(THREE, cCol, 4, 3, true),
    bumpMap: toTexture(THREE, cBmp, 4, 3, false)
  };
}

function buildMetalRoofTextures(THREE, baseColor, ribShadow, ribLight) {
  var W = 512, H = 512;
  var cCol = makeCanvas(W, H);
  var cBmp = makeCanvas(W, H);
  if (!cCol || !cBmp) return { map: null, bumpMap: null };
  var ctx = cCol.getContext("2d");
  var btx = cBmp.getContext("2d");

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, W, H);
  btx.fillStyle = "#888888";
  btx.fillRect(0, 0, W, H);

  var ribs = 16;
  var rw = W / ribs;
  for (var i = 0; i < ribs; i++) {
    var x = i * rw;
    ctx.fillStyle = ribLight;
    ctx.fillRect(x, 0, 3, H);
    ctx.fillStyle = ribShadow;
    ctx.fillRect(x + 3, 0, 3, H);

    btx.fillStyle = "#ffffff";
    btx.fillRect(x, 0, 4, H);
    btx.fillStyle = "#444444";
    btx.fillRect(x + 4, 0, 3, H);
  }
  return {
    map: toTexture(THREE, cCol, 4, 3, true),
    bumpMap: toTexture(THREE, cBmp, 4, 3, false)
  };
}

function buildCmuTextures(THREE, baseHex, mortarHex, seed) {
  var W = 512, H = 512;
  var cCol = makeCanvas(W, H);
  var cBmp = makeCanvas(W, H);
  if (!cCol || !cBmp) return { map: null, bumpMap: null };
  var ctx = cCol.getContext("2d");
  var btx = cBmp.getContext("2d");
  var rng = mulberry32(seed);

  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, W, H);
  btx.fillStyle = "#4a4a4a";
  btx.fillRect(0, 0, W, H);

  var rows = 10, cols = 5;
  var rh = H / rows, cw = W / cols;
  for (var r = 0; r < rows; r++) {
    var off = (r % 2) * (cw * 0.5);
    for (var c = -1; c <= cols; c++) {
      var x = c * cw + off + 2;
      var y = r * rh + 2;
      ctx.fillStyle = baseHex;
      ctx.fillRect(x, y, cw - 4, rh - 4);
      ctx.fillStyle = rng() > 0.5 ? "rgba(0,0,0,0.04)" : "rgba(255,255,255,0.04)";
      ctx.fillRect(x, y, cw - 4, rh - 4);
      btx.fillStyle = "#cccccc";
      btx.fillRect(x, y, cw - 4, rh - 4);
    }
  }
  return {
    map: toTexture(THREE, cCol, 3, 2, true),
    bumpMap: toTexture(THREE, cBmp, 3, 2, false)
  };
}

function buildAsphaltTextures(THREE, striped, seed) {
  var W = 512, H = 512;
  var cCol = makeCanvas(W, H);
  var cBmp = makeCanvas(W, H);
  if (!cCol || !cBmp) return { map: null, bumpMap: null };
  var ctx = cCol.getContext("2d");
  var btx = cBmp.getContext("2d");
  var rng = mulberry32(seed);

  ctx.fillStyle = "#36383c";
  ctx.fillRect(0, 0, W, H);
  btx.fillStyle = "#808080";
  btx.fillRect(0, 0, W, H);

  for (var i = 0; i < 6000; i++) {
    var x = rng() * W, y = rng() * H;
    var v = Math.floor(42 + rng() * 34);
    ctx.fillStyle = "rgb(" + v + "," + v + "," + (v + 3) + ")";
    ctx.fillRect(x, y, 2, 2);
    var bv = Math.floor(95 + rng() * 65);
    btx.fillStyle = "rgb(" + bv + "," + bv + "," + bv + ")";
    btx.fillRect(x, y, 2, 2);
  }
  // Subtle tire wear streaks
  ctx.fillStyle = "rgba(20,22,25,0.16)";
  ctx.fillRect(0, H * 0.42, W, H * 0.16);

  if (striped) {
    ctx.fillStyle = "rgba(232,226,200,0.82)";
    for (var s = 0; s < 6; s++) {
      var sx = 42 + s * 84;
      ctx.fillRect(sx, 28, 7, 130);
      ctx.fillRect(sx, H - 158, 7, 130);
    }
    ctx.fillRect(20, 26, W - 40, 6);
    ctx.fillRect(20, H - 32, W - 40, 6);
  }
  return {
    map: toTexture(THREE, cCol, striped ? 1 : 3, striped ? 1 : 3, true),
    bumpMap: toTexture(THREE, cBmp, striped ? 1 : 3, striped ? 1 : 3, false)
  };
}

function buildConcreteTextures(THREE, seed) {
  var W = 512, H = 512;
  var cCol = makeCanvas(W, H);
  if (!cCol) return { map: null };
  var ctx = cCol.getContext("2d");
  var rng = mulberry32(seed);

  ctx.fillStyle = "#b9b6ae";
  ctx.fillRect(0, 0, W, H);
  for (var i = 0; i < 3500; i++) {
    var v = Math.floor(165 + rng() * 35);
    ctx.fillStyle = "rgb(" + v + "," + (v - 2) + "," + (v - 6) + ")";
    ctx.fillRect(rng() * W, rng() * H, 2, 2);
  }
  // Expansion joints
  ctx.strokeStyle = "rgba(80,78,74,0.38)";
  ctx.lineWidth = 2;
  for (var g = 128; g < W; g += 128) {
    ctx.beginPath(); ctx.moveTo(g, 0); ctx.lineTo(g, H); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(W, g); ctx.stroke();
  }
  return { map: toTexture(THREE, cCol, 2, 2, true) };
}

function buildWindowTexture(THREE, warmGlow) {
  var W = 256, H = 384;
  var c = makeCanvas(W, H);
  if (!c) return null;
  var ctx = c.getContext("2d");

  // Outer trim
  ctx.fillStyle = "#ecebe6";
  ctx.fillRect(0, 0, W, H);

  // Dark glass interior gradient
  var gx = 16, gy = 16, gw = W - 32, gh = H - 32;
  var grad = ctx.createLinearGradient(gx, gy, gx, gy + gh);
  if (warmGlow) {
    grad.addColorStop(0.0, "#3b4858");
    grad.addColorStop(0.38, "#6f5d44");
    grad.addColorStop(0.75, "#9c7e4e");
    grad.addColorStop(1.0, "#4e3e29");
  } else {
    grad.addColorStop(0.0, "#1c2836");
    grad.addColorStop(0.45, "#2b3d52");
    grad.addColorStop(1.0, "#16202b");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(gx, gy, gw, gh);

  // Subtle horizontal mini-blinds in upper third
  ctx.fillStyle = warmGlow ? "rgba(235,222,195,0.32)" : "rgba(195,208,220,0.18)";
  for (var by = gy + 6; by < gy + gh * 0.34; by += 8) {
    ctx.fillRect(gx + 4, by, gw - 8, 3);
  }

  // Diagonal sky reflection sheen
  ctx.fillStyle = "rgba(180,215,245,0.12)";
  ctx.beginPath();
  ctx.moveTo(gx, gy + gh * 0.6);
  ctx.lineTo(gx + gw * 0.75, gy);
  ctx.lineTo(gx + gw, gy);
  ctx.lineTo(gx + gw * 0.25, gy + gh);
  ctx.lineTo(gx, gy + gh);
  ctx.closePath();
  ctx.fill();

  // Double-hung sash bar & mullions
  ctx.fillStyle = "#e8e6e0";
  ctx.fillRect(gx, gy + gh * 0.49, gw, 10); // meeting rail
  ctx.fillRect(gx + gw * 0.49, gy, 5, gh);  // center vertical mullion
  ctx.fillRect(gx, gy + gh * 0.24, gw, 4);
  ctx.fillRect(gx, gy + gh * 0.74, gw, 4);

  return toTexture(THREE, c, 1, 1, true);
}

function buildGarageDoorTexture(THREE) {
  var W = 512, H = 256;
  var c = makeCanvas(W, H);
  if (!c) return null;
  var ctx = c.getContext("2d");
  ctx.fillStyle = "#e2e0da";
  ctx.fillRect(0, 0, W, H);
  var rows = 4, cols = 4;
  var rh = H / rows, cw = W / cols;
  for (var r = 0; r < rows; r++) {
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(0, r * rh, W, 3);
    for (var col = 0; col < cols; col++) {
      var x = col * cw + 12, y = r * rh + 10, pw = cw - 24, ph = rh - 20;
      ctx.strokeStyle = "rgba(90,90,90,0.35)";
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, pw, ph);
      if (r === 0) {
        // Top row glass windows
        ctx.fillStyle = "#243242";
        ctx.fillRect(x + 6, y + 6, pw - 12, ph - 12);
      }
    }
  }
  return toTexture(THREE, c, 1, 1, true);
}

function createMaterials(THREE) {
  var brickRed = buildBrickTextures(THREE, ["#8c4132", "#7c372a", "#994c3a", "#6e3126", "#a25542", "#743b2e"], "#b7afa2", 1629);
  var brickTan = buildBrickTextures(THREE, ["#a88766", "#9a7a5c", "#b59675", "#8e7054", "#bca080"], "#c8c0b4", 1649);
  var cmuCream = buildCmuTextures(THREE, "#dfd6c3", "#b8afa0", 1627);
  var cmuGray = buildCmuTextures(THREE, "#9a9ea3", "#74787d", 1641);

  var sidBeige = buildSidingTextures(THREE, "#d6cbb8", "#b3a792", "#e8dfd0", 101);
  var sidSage = buildSidingTextures(THREE, "#98a697", "#778576", "#b2bfb0", 102);
  var sidBlue = buildSidingTextures(THREE, "#8799aa", "#687a8c", "#a3b4c4", 103);
  var sidWhite = buildSidingTextures(THREE, "#e4e3de", "#c2c1bc", "#f4f3ef", 104);
  var sidTan = buildSidingTextures(THREE, "#c8b396", "#a38f73", "#dcc9ae", 105);

  var shCharcoal = buildShingleTextures(THREE, ["#33363b", "#2a2d31", "#3d4147", "#2e3136", "#454950"], 201);
  var shBrown = buildShingleTextures(THREE, ["#6e5846", "#5f4b3b", "#7c6551", "#574435", "#846d58"], 202);

  var metSilver = buildMetalRoofTextures(THREE, "#a8aeb5", "#767d85", "#cfd5dc");
  var metCream = buildMetalRoofTextures(THREE, "#d8d1bf", "#b2aa98", "#ece7d9");
  var metBrown = buildMetalRoofTextures(THREE, "#5d4335", "#3f2c22", "#755746");

  var asph = buildAsphaltTextures(THREE, false, 301);
  var asphStr = buildAsphaltTextures(THREE, true, 302);
  var conc = buildConcreteTextures(THREE, 401);

  var winDarkTex = buildWindowTexture(THREE, false);
  var winWarmTex = buildWindowTexture(THREE, true);
  var garageTex = buildGarageDoorTexture(THREE);

  function std(opts) { return new THREE.MeshStandardMaterial(opts); }
  function phys(opts) { return new THREE.MeshPhysicalMaterial(opts); }

  return {
    brickRed: std({ color: 0xffffff, map: brickRed.map, bumpMap: brickRed.bumpMap, bumpScale: 0.04, roughness: 0.86, metalness: 0.04 }),
    brickTan: std({ color: 0xffffff, map: brickTan.map, bumpMap: brickTan.bumpMap, bumpScale: 0.035, roughness: 0.84, metalness: 0.04 }),
    cmuCream: std({ color: 0xffffff, map: cmuCream.map, bumpMap: cmuCream.bumpMap, bumpScale: 0.025, roughness: 0.88, metalness: 0.02 }),
    cmuGray: std({ color: 0xffffff, map: cmuGray.map, bumpMap: cmuGray.bumpMap, bumpScale: 0.028, roughness: 0.88, metalness: 0.05 }),
    stuccoTan: std({ color: 0xd9cbb5, map: conc.map, roughness: 0.90, metalness: 0.02 }),

    sidingBeige: std({ color: 0xffffff, map: sidBeige.map, bumpMap: sidBeige.bumpMap, bumpScale: 0.03, roughness: 0.78, metalness: 0.04 }),
    sidingSage: std({ color: 0xffffff, map: sidSage.map, bumpMap: sidSage.bumpMap, bumpScale: 0.03, roughness: 0.78, metalness: 0.04 }),
    sidingBlueGray: std({ color: 0xffffff, map: sidBlue.map, bumpMap: sidBlue.bumpMap, bumpScale: 0.03, roughness: 0.76, metalness: 0.05 }),
    sidingWhite: std({ color: 0xffffff, map: sidWhite.map, bumpMap: sidWhite.bumpMap, bumpScale: 0.03, roughness: 0.74, metalness: 0.04 }),
    sidingTan: std({ color: 0xffffff, map: sidTan.map, bumpMap: sidTan.bumpMap, bumpScale: 0.03, roughness: 0.80, metalness: 0.03 }),

    shingleCharcoal: std({ color: 0xffffff, map: shCharcoal.map, bumpMap: shCharcoal.bumpMap, bumpScale: 0.045, roughness: 0.92, metalness: 0.04 }),
    shingleBrown: std({ color: 0xffffff, map: shBrown.map, bumpMap: shBrown.bumpMap, bumpScale: 0.045, roughness: 0.90, metalness: 0.04 }),
    tpoWhite: std({ color: 0xe6e8ea, map: conc.map, roughness: 0.72, metalness: 0.05 }),
    metalSilver: std({ color: 0xffffff, map: metSilver.map, bumpMap: metSilver.bumpMap, bumpScale: 0.03, roughness: 0.48, metalness: 0.55 }),
    metalCream: std({ color: 0xffffff, map: metCream.map, bumpMap: metCream.bumpMap, bumpScale: 0.03, roughness: 0.54, metalness: 0.38 }),
    metalBrown: std({ color: 0xffffff, map: metBrown.map, bumpMap: metBrown.bumpMap, bumpScale: 0.03, roughness: 0.55, metalness: 0.35 }),

    foundation: std({ color: 0x8e8d88, map: conc.map, roughness: 0.94, metalness: 0.02 }),
    concrete: std({ color: 0xc9c6be, map: conc.map, roughness: 0.88, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }),
    asphalt: std({ color: 0xffffff, map: asph.map, bumpMap: asph.bumpMap, bumpScale: 0.025, roughness: 0.94, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }),
    asphaltStriped: std({ color: 0xffffff, map: asphStr.map, bumpMap: asphStr.bumpMap, bumpScale: 0.025, roughness: 0.92, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }),

    trimWhite: std({ color: 0xefeee9, roughness: 0.62, metalness: 0.06 }),
    trimBronze: std({ color: 0x453a32, roughness: 0.55, metalness: 0.32 }),
    limestone: std({ color: 0xd4cdc0, roughness: 0.85, metalness: 0.02 }),
    woodDeck: std({ color: 0x8d7258, roughness: 0.86, metalness: 0.02 }),
    doorDark: std({ color: 0x3b2a22, roughness: 0.58, metalness: 0.08 }),
    doorRed: std({ color: 0x6f2622, roughness: 0.52, metalness: 0.08 }),
    ironDark: std({ color: 0x26292d, roughness: 0.45, metalness: 0.72 }),
    hvacMetal: std({ color: 0xb6bcc2, roughness: 0.48, metalness: 0.48 }),
    awningBurgundy: std({ color: 0x7b2824, roughness: 0.78, metalness: 0.04 }),
    awningTeal: std({ color: 0x2a5b63, roughness: 0.78, metalness: 0.04 }),
    gasRed: std({ color: 0xb82924, roughness: 0.42, metalness: 0.22 }),

    windowDark: phys({ color: 0xffffff, map: winDarkTex, roughness: 0.14, metalness: 0.18, reflectivity: 0.85 }),
    windowWarm: phys({ color: 0xffffff, map: winWarmTex, emissive: 0x553b18, emissiveIntensity: 0.38, roughness: 0.18, metalness: 0.14 }),
    storefrontGlass: phys({ color: 0x223446, roughness: 0.10, metalness: 0.25, reflectivity: 0.9 }),
    porchGlow: std({ color: 0xfff0c8, emissive: 0xffc864, emissiveIntensity: 1.4, roughness: 0.25 }),
    garageDoor: std({ color: 0xffffff, map: garageTex, roughness: 0.65, metalness: 0.15 }),

    bark: std({ color: 0x4f3f32, roughness: 0.95, metalness: 0.0 }),
    foliage0: std({ color: 0x3b6333, roughness: 0.88, metalness: 0.02 }),
    foliage1: std({ color: 0x4b743c, roughness: 0.86, metalness: 0.02 }),
    foliage2: std({ color: 0x2f532a, roughness: 0.90, metalness: 0.02 }),
    shrub: std({ color: 0x355c2e, roughness: 0.90, metalness: 0.02 })
  };
}

// --- src/builders.js ---
/* LuckyGettysburgAreaPack v1.0.0 — High-Realism 3D Architectural Builders
   All geometry grounded at local y = 0 (grade) with a 1.8m concrete foundation skirt below grade. */

var FOUND_DEPTH = 1.8;

function addBox(THREE, parent, w, h, d, x, y, z, mat, cast, recv) {
  var mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast !== false;
  mesh.receiveShadow = recv !== false;
  parent.add(mesh);
  return mesh;
}

/* True 4-slope Hip Roof BufferGeometry with outward normals and clean shingle UVs */
function createHipRoofGeometry(THREE, width, depth, ridgeH) {
  var hw = width * 0.5, hd = depth * 0.5;
  var rx, rz;
  if (width >= depth) {
    rx = Math.max(0.2, hw - hd * 0.82);
    rz = 0;
  } else {
    rx = 0;
    rz = Math.max(0.2, hd - hw * 0.82);
  }
  // Corners at y=0: FL(-hw,+hd), FR(+hw,+hd), BR(+hw,-hd), BL(-hw,-hd)
  // Ridge endpoints at y=ridgeH: R1(-rx,-rz), R2(+rx,+rz)
  var p = [
    [-hw, 0,  hd], // 0 FL
    [ hw, 0,  hd], // 1 FR
    [ hw, 0, -hd], // 2 BR
    [-hw, 0, -hd], // 3 BL
    [-rx, ridgeH, -rz], // 4 R1
    [ rx, ridgeH,  rz]  // 5 R2
  ];
  var tris = [];
  var uvs = [];
  function pushTri(a, b, c) {
    tris.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    uvs.push(a[0] * 0.25, a[2] * 0.25, b[0] * 0.25, b[2] * 0.25, c[0] * 0.25, c[2] * 0.25);
  }
  if (width >= depth) {
    // Ridge along X: R1=(-rx, h, 0), R2=(+rx, h, 0)
    // South slope (+Z): 0, 1, 5 and 0, 5, 4
    pushTri(p[0], p[1], p[5]); pushTri(p[0], p[5], p[4]);
    // North slope (-Z): 2, 3, 4 and 2, 4, 5
    pushTri(p[2], p[3], p[4]); pushTri(p[2], p[4], p[5]);
    // East hip (+X): 1, 2, 5
    pushTri(p[1], p[2], p[5]);
    // West hip (-X): 3, 0, 4
    pushTri(p[3], p[0], p[4]);
  } else {
    // Ridge along Z: R1=(0, h, -rz), R2=(0, h, +rz)
    // East slope (+X): 1, 2, 4 and 1, 4, 5
    pushTri(p[1], p[2], p[4]); pushTri(p[1], p[4], p[5]);
    // West slope (-X): 3, 0, 5 and 3, 5, 4
    pushTri(p[3], p[0], p[5]); pushTri(p[3], p[5], p[4]);
    // South hip (+Z): 0, 1, 5
    pushTri(p[0], p[1], p[5]);
    // North hip (-Z): 2, 3, 4
    pushTri(p[2], p[3], p[4]);
  }
  var geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(tris, 3));
  geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geom.computeVertexNormals();
  return geom;
}

/* Complete Gable Roof with solid gable-end triangular walls, overhanging sloped panels, fascia, soffit, and ridge cap */
function addGableRoof(THREE, parent, w, d, wallTopY, ridgeH, overhang, roofMat, trimMat, wallMat, ridgeAlongX) {
  var g = new THREE.Group();
  g.position.y = wallTopY;
  if (!ridgeAlongX) {
    g.rotation.y = Math.PI * 0.5;
    var tmp = w; w = d; d = tmp;
  }
  // Now ridge runs along local X (length = w), slopes run along +/- Z (span = d)
  var span = d * 0.5 + overhang;
  var slopeLen = Math.hypot(span, ridgeH);
  var slopeAng = Math.atan2(ridgeH, span);
  var roofLen = w + overhang * 2;

  // Two sloped roof decks
  var panelGeom = new THREE.BoxGeometry(roofLen, 0.16, slopeLen);
  var pSouth = new THREE.Mesh(panelGeom, roofMat);
  pSouth.position.set(0, ridgeH * 0.5 + 0.04, span * 0.5);
  pSouth.rotation.x = slopeAng;
  pSouth.castShadow = true; pSouth.receiveShadow = true;
  g.add(pSouth);

  var pNorth = new THREE.Mesh(panelGeom, roofMat);
  pNorth.position.set(0, ridgeH * 0.5 + 0.04, -span * 0.5);
  pNorth.rotation.x = -slopeAng;
  pNorth.castShadow = true; pNorth.receiveShadow = true;
  g.add(pNorth);

  // Ridge cap
  addBox(THREE, g, roofLen + 0.04, 0.14, 0.28, 0, ridgeH + 0.09, 0, roofMat);

  // White fascia & gutter boards along both eaves
  addBox(THREE, g, roofLen + 0.02, 0.20, 0.08, 0, -0.02, span, trimMat);
  addBox(THREE, g, roofLen + 0.02, 0.20, 0.08, 0, -0.02, -span, trimMat);

  // Solid triangular gable-end infill walls (no hollow gaps!)
  var triShape = new THREE.Shape();
  triShape.moveTo(-d * 0.5, 0);
  triShape.lineTo(d * 0.5, 0);
  triShape.lineTo(0, ridgeH);
  triShape.closePath();
  var triGeom = new THREE.ExtrudeGeometry(triShape, { depth: w, bevelEnabled: false });
  triGeom.translate(0, 0, -w * 0.5);
  triGeom.rotateY(Math.PI * 0.5);
  var uvAttr = triGeom.attributes.uv;
  if (uvAttr) {
    for (var ui = 0; ui < uvAttr.count; ui++) {
      uvAttr.setXY(ui, uvAttr.getX(ui) * 0.11, uvAttr.getY(ui) * 0.14);
    }
    uvAttr.needsUpdate = true;
  }
  var gableMesh = new THREE.Mesh(triGeom, wallMat);
  gableMesh.castShadow = true; gableMesh.receiveShadow = true;
  g.add(gableMesh);

  // Gable attic louver vents at both ends
  var ventMat = trimMat;
  addBox(THREE, g, 0.10, 0.72, 0.95,  w * 0.5 + 0.03, ridgeH * 0.52, 0, ventMat, false, false);
  addBox(THREE, g, 0.10, 0.72, 0.95, -w * 0.5 - 0.03, ridgeH * 0.52, 0, ventMat, false, false);

  parent.add(g);
  return g;
}

function addHipRoof(THREE, parent, w, d, wallTopY, ridgeH, overhang, roofMat, trimMat) {
  var ow = w + overhang * 2, od = d + overhang * 2;
  // Soffit & fascia box
  addBox(THREE, parent, ow, 0.22, od, 0, wallTopY - 0.04, 0, trimMat);
  var roof = new THREE.Mesh(createHipRoofGeometry(THREE, ow + 0.08, od + 0.08, ridgeH), roofMat);
  roof.position.y = wallTopY + 0.06;
  roof.castShadow = true; roof.receiveShadow = true;
  parent.add(roof);
  return roof;
}

/* Framed double-hung window with limestone/white sill, lintel, and optional shutters */
function addWindow(THREE, parent, x, y, z, rotY, winW, winH, mats, opts) {
  var o = opts || {};
  var g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  var winMat = o.warm ? mats.windowWarm : mats.windowDark;
  addBox(THREE, g, winW, winH, 0.08, 0, 0, 0.02, winMat, false, false);
  // Sill
  addBox(THREE, g, winW + 0.22, 0.10, 0.18, 0, -winH * 0.5 - 0.04, 0.06, o.sillMat || mats.limestone, false, true);
  // Header lintel
  addBox(THREE, g, winW + 0.18, 0.12, 0.12, 0, winH * 0.5 + 0.05, 0.04, o.sillMat || mats.trimWhite, false, false);

  if (o.shutterMat) {
    var sw = winW * 0.34;
    addBox(THREE, g, sw, winH + 0.02, 0.05, -winW * 0.5 - sw * 0.5 - 0.04, 0, 0.03, o.shutterMat, false, false);
    addBox(THREE, g, sw, winH + 0.02, 0.05,  winW * 0.5 + sw * 0.5 + 0.04, 0, 0.03, o.shutterMat, false, false);
  }
  parent.add(g);
}

/* Concrete foundation skirt extending 1.8m below grade (y = 0) up to floorY */
function addFoundation(THREE, parent, w, d, floorY, mats) {
  var h = FOUND_DEPTH + floorY;
  addBox(THREE, parent, w + 0.16, h, d + 0.16, 0, floorY - h * 0.5, 0, mats.foundation, true, true);
}

/* Layered multi-canopy deciduous tree (never a single sphere!) */
function buildTree(THREE, mats, scale, variant) {
  var g = new THREE.Group();
  var s = scale || 1.0;
  var folMat = variant === 1 ? mats.foliage1 : (variant === 2 ? mats.foliage2 : mats.foliage0);

  // Trunk (sunk 0.4m below grade so never floats on slopes)
  var trunkH = 3.4 * s;
  var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.28 * s, trunkH + 0.4, 7), mats.bark);
  trunk.position.y = trunkH * 0.5 - 0.2;
  trunk.castShadow = true; trunk.receiveShadow = true;
  g.add(trunk);

  // 6 layered irregular organic foliage clusters (natural deciduous crown)
  var blobs = [
    [0, 4.3 * s, 0, 2.15 * s, 1.55 * s, 2.05 * s],
    [-1.35 * s, 3.6 * s, 0.85 * s, 1.55 * s, 1.18 * s, 1.45 * s],
    [1.28 * s, 3.75 * s, -0.75 * s, 1.62 * s, 1.25 * s, 1.50 * s],
    [0.85 * s, 3.95 * s, 1.10 * s, 1.35 * s, 1.05 * s, 1.30 * s],
    [-0.95 * s, 4.15 * s, -1.05 * s, 1.40 * s, 1.12 * s, 1.35 * s],
    [0.15 * s, 5.30 * s, 0.15 * s, 1.38 * s, 1.15 * s, 1.32 * s]
  ];
  var ico = new THREE.DodecahedronGeometry(1, 1);
  for (var i = 0; i < blobs.length; i++) {
    var b = blobs[i];
    var m = new THREE.Mesh(ico, folMat);
    m.position.set(b[0], b[1], b[2]);
    m.scale.set(b[3], b[4], b[5]);
    m.rotation.set(i * 0.6, i * 1.1, i * 0.4);
    m.castShadow = true; m.receiveShadow = true;
    g.add(m);
  }
  return g;
}

function addShrubRow(THREE, parent, x1, z1, x2, z2, count, mats) {
  var ico = new THREE.IcosahedronGeometry(0.55, 1);
  for (var i = 0; i < count; i++) {
    var t = count > 1 ? i / (count - 1) : 0.5;
    var m = new THREE.Mesh(ico, mats.shrub);
    m.position.set(x1 + (x2 - x1) * t, 0.42, z1 + (z2 - z1) * t);
    m.scale.set(1.15, 0.78, 1.05);
    m.rotation.y = i * 1.3;
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m);
  }
}

/* ============================================================================
 * 1. HERO MODEL: 1629 N Gettysburg Ave, Dayton, OH 45417
 *    30.0m x 16.2m 2-Story Multi-Unit Red-Brown Brick Apartment Building
 *    Dark charcoal gabled shingle roof (E-W ridge), limestone trim, dual covered
 *    entries, 2-story mullioned windows with warm glow, gutters/downspouts, AC units
 * ============================================================================ */
function buildHero1629(THREE, spec, mats) {
  var g = new THREE.Group();
  g.name = spec.id;
  var w = spec.w, d = spec.d, h = spec.h;
  var floorY = 0.45;
  var wallTopY = floorY + h;

  // Deep concrete foundation skirt + limestone water-table band
  addFoundation(THREE, g, w, d, floorY, mats);
  addBox(THREE, g, w + 0.24, 0.16, d + 0.24, 0, floorY + 0.04, 0, mats.limestone);

  // Main 2-story brick mass
  addBox(THREE, g, w, h, d, 0, floorY + h * 0.5, 0, mats.brickRed);

  // Limestone belt course between 1st and 2nd stories + cornice frieze
  addBox(THREE, g, w + 0.18, 0.16, d + 0.18, 0, floorY + h * 0.5, 0, mats.limestone);
  addBox(THREE, g, w + 0.22, 0.22, d + 0.22, 0, wallTopY - 0.10, 0, mats.trimWhite);

  // Corner brick pilasters for architectural relief
  var px = w * 0.5 - 0.25, pz = d * 0.5 - 0.25;
  var corners = [[-px, -pz], [px, -pz], [px, pz], [-px, pz]];
  for (var ci = 0; ci < corners.length; ci++) {
    addBox(THREE, g, 0.62, h, 0.62, corners[ci][0], floorY + h * 0.5, corners[ci][1], mats.brickRed);
  }

  // Authentic dark charcoal gabled roof (ridge runs East-West, verified from Esri aerial z=18!)
  addGableRoof(THREE, g, w, d, wallTopY, 3.1, 0.55, mats.shingleCharcoal, mats.trimWhite, mats.brickRed, true);

  // 4 corner vertical aluminum downspouts
  for (var di = 0; di < corners.length; di++) {
    var cx = corners[di][0] + (corners[di][0] > 0 ? 0.34 : -0.34);
    var cz = corners[di][1] + (corners[di][1] > 0 ? 0.34 : -0.34);
    addBox(THREE, g, 0.10, h + 0.3, 0.10, cx, floorY + h * 0.5, cz, mats.trimWhite, false, false);
  }

  // Brick chimney & rooftop plumbing vent stacks
  addBox(THREE, g, 1.15, 2.4, 1.05, -6.5, wallTopY + 2.3, -2.2, mats.brickRed);
  addBox(THREE, g, 1.30, 0.14, 1.20, -6.5, wallTopY + 3.55, -2.2, mats.limestone);
  var ventCyl = new THREE.CylinderGeometry(0.10, 0.10, 0.9, 8);
  var vx = [-10, -2, 6, 11];
  for (var vi = 0; vi < vx.length; vi++) {
    var v = new THREE.Mesh(ventCyl, mats.ironDark);
    v.position.set(vx[vi], wallTopY + 2.3, 1.8);
    g.add(v);
  }

  // Windows: South (+Z) and North (-Z) facades — 2 floors x 8 bays (skipping center entry on ground South)
  var shutterMat = new THREE.MeshStandardMaterial({ color: 0x262b30, roughness: 0.72 });
  var bayXs = [-12.2, -8.8, -5.4, -2.2, 2.2, 5.4, 8.8, 12.2];
  var floorYs = [floorY + 1.65, floorY + 4.75];
  for (var fi = 0; fi < 2; fi++) {
    for (var bi = 0; bi < bayXs.length; bi++) {
      var warmS = ((fi * 7 + bi * 3) % 5) < 2;
      var warmN = ((fi * 5 + bi * 2) % 5) < 2;
      // South facade (+Z)
      if (!(fi === 0 && (bi === 3 || bi === 4))) {
        addWindow(THREE, g, bayXs[bi], floorYs[fi], d * 0.5, 0, 1.25, 1.65, mats, { warm: warmS, shutterMat: shutterMat, sillMat: mats.limestone });
      }
      // North facade (-Z)
      addWindow(THREE, g, bayXs[bi], floorYs[fi], -d * 0.5, Math.PI, 1.25, 1.65, mats, { warm: warmN, shutterMat: shutterMat, sillMat: mats.limestone });
    }
  }
  // East (+X, facing N Gettysburg Ave) & West (-X) gable-end windows — 2 floors x 4 bays
  var endZs = [-5.4, -2.0, 2.0, 5.4];
  for (var fi2 = 0; fi2 < 2; fi2++) {
    for (var ei = 0; ei < endZs.length; ei++) {
      // Skip ground center on East for east entry vestibule
      if (!(fi2 === 0 && (ei === 1 || ei === 2))) {
        addWindow(THREE, g, w * 0.5, floorYs[fi2], endZs[ei], Math.PI * 0.5, 1.2, 1.6, mats, { warm: (fi2 + ei) % 2 === 0, shutterMat: shutterMat, sillMat: mats.limestone });
      }
      addWindow(THREE, g, -w * 0.5, floorYs[fi2], endZs[ei], -Math.PI * 0.5, 1.2, 1.6, mats, { warm: (fi2 + ei) % 3 === 0, shutterMat: shutterMat, sillMat: mats.limestone });
    }
  }

  // Main South Covered Entry Portico (facing parking lot)
  var sPorchZ = d * 0.5 + 1.45;
  addBox(THREE, g, 5.4, floorY + 0.4, 2.9, 0, (floorY - 0.4) * 0.5, sPorchZ, mats.concrete);
  // Concrete steps down to grade
  addBox(THREE, g, 3.2, 0.24, 0.42, 0, 0.24, d * 0.5 + 3.10, mats.concrete);
  addBox(THREE, g, 3.2, 0.14, 0.42, 0, 0.07, d * 0.5 + 3.52, mats.concrete);
  // Brick/white entry columns + roof canopy
  addBox(THREE, g, 0.36, 3.1, 0.36, -2.35, floorY + 1.55, d * 0.5 + 2.65, mats.brickRed);
  addBox(THREE, g, 0.36, 3.1, 0.36,  2.35, floorY + 1.55, d * 0.5 + 2.65, mats.brickRed);
  var sPorticoRoof = addGableRoof(THREE, g, 5.6, 3.0, floorY + 3.1, 1.15, 0.28, mats.shingleCharcoal, mats.trimWhite, mats.trimWhite, false);
  sPorticoRoof.position.z = sPorchZ;
  // Double glass/wood apartment entry door + transom + warm porch lights
  addBox(THREE, g, 2.1, 2.35, 0.14, 0, floorY + 1.2, d * 0.5 + 0.04, mats.doorDark);
  addBox(THREE, g, 0.72, 1.1, 0.18, -0.52, floorY + 1.45, d * 0.5 + 0.06, mats.windowWarm, false, false);
  addBox(THREE, g, 0.72, 1.1, 0.18,  0.52, floorY + 1.45, d * 0.5 + 0.06, mats.windowWarm, false, false);
  addBox(THREE, g, 0.22, 0.32, 0.18, -1.45, floorY + 2.05, d * 0.5 + 0.10, mats.porchGlow, false, false);
  addBox(THREE, g, 0.22, 0.32, 0.18,  1.45, floorY + 2.05, d * 0.5 + 0.10, mats.porchGlow, false, false);
  // Black iron handrails
  addBox(THREE, g, 0.06, 0.85, 0.06, -1.55, 0.65, d * 0.5 + 3.55, mats.ironDark);
  addBox(THREE, g, 0.06, 0.85, 0.06,  1.55, 0.65, d * 0.5 + 3.55, mats.ironDark);
  addBox(THREE, g, 0.06, 0.06, 1.15, -1.55, 1.05, d * 0.5 + 3.12, mats.ironDark);
  addBox(THREE, g, 0.06, 0.06, 1.15,  1.55, 1.05, d * 0.5 + 3.12, mats.ironDark);

  // Secondary East Covered Entry (facing N Gettysburg Ave driveway)
  var ePorchX = w * 0.5 + 1.15;
  addBox(THREE, g, 2.3, floorY + 0.4, 4.4, ePorchX, (floorY - 0.4) * 0.5, 0, mats.concrete);
  addBox(THREE, g, 0.32, 3.0, 0.32, w * 0.5 + 2.05, floorY + 1.5, -1.9, mats.brickRed);
  addBox(THREE, g, 0.32, 3.0, 0.32, w * 0.5 + 2.05, floorY + 1.5,  1.9, mats.brickRed);
  addBox(THREE, g, 2.7, 0.24, 4.8, ePorchX + 0.08, floorY + 3.05, 0, mats.trimWhite);
  addBox(THREE, g, 0.14, 2.3, 1.85, w * 0.5 + 0.04, floorY + 1.15, 0, mats.doorDark);
  addBox(THREE, g, 0.18, 0.30, 0.22, w * 0.5 + 0.10, floorY + 2.0, -1.25, mats.porchGlow, false, false);
  addBox(THREE, g, 0.18, 0.30, 0.22, w * 0.5 + 0.10, floorY + 2.0,  1.25, mats.porchGlow, false, false);

  // Concrete walkways, multi-unit mailbox bank, AC condensers, & foundation shrubs
  addBox(THREE, g, 2.4, 0.10, 5.5, 0, 0.05, d * 0.5 + 6.0, mats.concrete, false, true);
  addBox(THREE, g, 5.0, 0.10, 2.0, w * 0.5 + 4.5, 0.05, 0, mats.concrete, false, true);
  // Brick/metal multi-unit mailbox stand near east drive
  addBox(THREE, g, 0.9, 1.35, 1.4, w * 0.5 + 3.8, 0.68, 2.8, mats.brickRed);
  addBox(THREE, g, 0.55, 0.72, 1.15, w * 0.5 + 4.05, 1.05, 2.8, mats.hvacMetal);
  // 4 ground-level AC condenser units along North side
  for (var ai = 0; ai < 4; ai++) {
    addBox(THREE, g, 0.85, 0.85, 0.85, -9.0 + ai * 6.0, 0.48, -d * 0.5 - 0.7, mats.hvacMetal);
  }
  // Foundation shrubbery
  addShrubRow(THREE, g, -13.5, d * 0.5 + 0.85, -4.0, d * 0.5 + 0.85, 6, mats);
  addShrubRow(THREE, g, 4.0, d * 0.5 + 0.85, 13.5, d * 0.5 + 0.85, 6, mats);
  addShrubRow(THREE, g, w * 0.5 + 0.85, -6.5, w * 0.5 + 0.85, -2.8, 3, mats);
  addShrubRow(THREE, g, w * 0.5 + 0.85, 2.8, w * 0.5 + 0.85, 6.5, 3, mats);

  return g;
}

/* ============================================================================
 * 2. 1627 N Gettysburg Ave — H&L Market (Stepped L-Shape White-Roof Grocery)
 * ============================================================================ */
function buildCommercialMarket(THREE, spec, mats) {
  var g = new THREE.Group();
  g.name = spec.id;
  var w = spec.w, d = spec.d, h = spec.h;
  var floorY = 0.16;

  addFoundation(THREE, g, w, d, floorY, mats);
  // Main cream CMU commercial body
  addBox(THREE, g, w, h, d, 0, floorY + h * 0.5, 0, mats.cmuCream);
  // Red-brick lower wainscot around perimeter
  addBox(THREE, g, w + 0.10, 1.25, d + 0.10, 0, floorY + 0.62, 0, mats.brickRed);
  // Stepped NE corner wing matching OSM 186662467
  addBox(THREE, g, 9.5, h + 0.35, 5.2, w * 0.5 - 4.75, floorY + (h + 0.35) * 0.5, -d * 0.5 - 2.4, mats.cmuCream);

  // Bright white TPO flat roof + raised perimeter parapet wall with bronze coping
  addBox(THREE, g, w - 0.5, 0.14, d - 0.5, 0, floorY + h + 0.04, 0, mats.tpoWhite);
  var parH = 0.65;
  addBox(THREE, g, w + 0.14, parH, 0.32, 0, floorY + h + parH * 0.5,  d * 0.5 - 0.1, mats.cmuCream);
  addBox(THREE, g, w + 0.14, parH, 0.32, 0, floorY + h + parH * 0.5, -d * 0.5 + 0.1, mats.cmuCream);
  addBox(THREE, g, 0.32, parH, d + 0.14,  w * 0.5 - 0.1, floorY + h + parH * 0.5, 0, mats.cmuCream);
  addBox(THREE, g, 0.32, parH, d + 0.14, -w * 0.5 + 0.1, floorY + h + parH * 0.5, 0, mats.cmuCream);
  // Metal coping cap
  addBox(THREE, g, w + 0.24, 0.08, 0.42, 0, floorY + h + parH + 0.04,  d * 0.5 - 0.1, mats.trimBronze);
  addBox(THREE, g, w + 0.24, 0.08, 0.42, 0, floorY + h + parH + 0.04, -d * 0.5 + 0.1, mats.trimBronze);

  // 4 rooftop HVAC packaged units
  var hx = [-11, -3, 5, 12];
  for (var i = 0; i < hx.length; i++) {
    addBox(THREE, g, 2.4, 1.15, 1.9, hx[i], floorY + h + 0.62, (i % 2 === 0 ? -2.5 : 2.0), mats.hvacMetal);
  }

  // South storefront facade (facing parking lot): glass bays + burgundy awning + double glass doors
  var aw = new THREE.Mesh(new THREE.BoxGeometry(w - 3.0, 0.16, 1.65), mats.awningBurgundy);
  aw.position.set(0, floorY + 3.25, d * 0.5 + 0.72);
  aw.rotation.x = 0.26;
  aw.castShadow = true;
  g.add(aw);
  // Storefront glass bays
  for (var sx = -13; sx <= 13; sx += 4.3) {
    addBox(THREE, g, 3.6, 2.2, 0.12, sx, floorY + 1.95, d * 0.5 + 0.04, mats.storefrontGlass, false, false);
    addBox(THREE, g, 3.72, 0.10, 0.16, sx, floorY + 3.05, d * 0.5 + 0.05, mats.trimBronze, false, false);
  }
  // Concrete front sidewalk + safety bollards
  addBox(THREE, g, w + 1.2, 0.16, 2.4, 0, 0.08, d * 0.5 + 1.2, mats.concrete, false, true);
  var bolG = new THREE.CylinderGeometry(0.08, 0.08, 0.95, 8);
  var bolMat = new THREE.MeshStandardMaterial({ color: 0xd9a826, roughness: 0.45, metalness: 0.25 });
  for (var bx = -12; bx <= 12; bx += 6) {
    var bol = new THREE.Mesh(bolG, bolMat);
    bol.position.set(bx, 0.55, d * 0.5 + 2.15);
    g.add(bol);
  }
  return g;
}

/* ============================================================================
 * 3. 1601 N Gettysburg Ave — Just For You Laundromat (Tan/Brown Hipped Roof)
 * ============================================================================ */
function buildCommercialHip(THREE, spec, mats) {
  var g = new THREE.Group();
  g.name = spec.id;
  var w = spec.w, d = spec.d, h = spec.h;
  var floorY = 0.18;

  addFoundation(THREE, g, w, d, floorY, mats);
  addBox(THREE, g, w, h, d, 0, floorY + h * 0.5, 0, mats[spec.wallMat] || mats.stuccoTan);
  // Warm brick lower wainscot
  addBox(THREE, g, w + 0.12, 1.3, d + 0.12, 0, floorY + 0.65, 0, mats.brickRed);
  // Authentic weathered-brown hipped roof (matching Esri aerial z=18!)
  addHipRoof(THREE, g, w, d, floorY + h, 3.2, 0.85, mats[spec.roofMat] || mats.shingleBrown, mats.trimWhite);

  // East-facing covered walkway colonnade (facing N Gettysburg Ave parking lot)
  addBox(THREE, g, 2.2, 0.18, d, w * 0.5 + 1.1, 0.09, 0, mats.concrete, false, true);
  for (var cz = -d * 0.44; cz <= d * 0.44 + 0.1; cz += d * 0.22) {
    addBox(THREE, g, 0.34, h - 0.15, 0.34, w * 0.5 + 1.65, floorY + (h - 0.15) * 0.5, cz, mats.brickRed);
  }
  // Storefront glass bays along East facade
  for (var wz = -10.5; wz <= 10.5; wz += 4.2) {
    addBox(THREE, g, 0.12, 2.35, 3.4, w * 0.5 + 0.04, floorY + 1.95, wz, mats.storefrontGlass, false, false);
  }
  // Teal commercial accent band
  addBox(THREE, g, 0.14, 0.42, d - 1.2, w * 0.5 + 0.06, floorY + 3.55, 0, mats.awningTeal);
  return g;
}

/* ============================================================================
 * 4. 1655 N Gettysburg Ave — Clark Gas Station (Fueling Canopy + Kiosk)
 * ============================================================================ */
function buildGasStation(THREE, spec, mats) {
  var g = new THREE.Group();
  g.name = spec.id;

  // Brick/block convenience station kiosk (west side of forecourt)
  var kw = 7.4, kd = 9.2, kh = 3.8;
  var kx = -5.2;
  addBox(THREE, g, kw + 0.16, FOUND_DEPTH + 0.16, kd + 0.16, kx, 0.16 - (FOUND_DEPTH + 0.16) * 0.5, 0, mats.foundation);
  addBox(THREE, g, kw, kh, kd, kx, 0.16 + kh * 0.5, 0, mats.brickTan);
  addBox(THREE, g, kw + 0.24, 0.45, kd + 0.24, kx, 0.16 + kh + 0.20, 0, mats.metalBrown);
  addBox(THREE, g, 0.12, 2.2, 5.8, kx + kw * 0.5 + 0.04, 1.5, 0, mats.storefrontGlass, false, false);

  // Iconic dark-brown fueling canopy (east side, verified on Esri aerial z=18!)
  var cx = 3.2, cw = 8.8, cd = 13.4, ch = 4.6;
  addBox(THREE, g, cw, 0.78, cd, cx, ch + 0.39, 0, mats.metalBrown);
  addBox(THREE, g, cw + 0.08, 0.18, cd + 0.08, cx, ch + 0.12, 0, mats.gasRed);
  // 4 steel support columns
  var colPos = [[cx - 2.2, -4.0], [cx - 2.2, 4.0], [cx + 2.2, -4.0], [cx + 2.2, 4.0]];
  for (var i = 0; i < colPos.length; i++) {
    addBox(THREE, g, 0.38, ch, 0.38, colPos[i][0], ch * 0.5, colPos[i][1], mats.trimWhite);
  }
  // 2 concrete pump islands + 4 fuel dispensers + under-canopy recessed lights
  var islX = [cx - 2.2, cx + 2.2];
  for (var j = 0; j < islX.length; j++) {
    addBox(THREE, g, 1.2, 0.18, 9.6, islX[j], 0.09, 0, mats.concrete);
    addBox(THREE, g, 0.75, 1.75, 0.55, islX[j], 1.05, -2.1, mats.gasRed);
    addBox(THREE, g, 0.75, 1.75, 0.55, islX[j], 1.05,  2.1, mats.gasRed);
    addBox(THREE, g, 0.60, 0.06, 0.60, islX[j], ch - 0.02, -2.1, mats.porchGlow, false, false);
    addBox(THREE, g, 0.60, 0.06, 0.60, islX[j], ch - 0.02,  2.1, mats.porchGlow, false, false);
  }
  return g;
}

/* ============================================================================
 * 5. Commercial Auto Shop / Metal Shed / Warehouse / 2-Story Brick / Kiosk
 * ============================================================================ */
function buildCommercialAutoShop(THREE, spec, mats) {
  var g = new THREE.Group();
  g.name = spec.id;
  var w = spec.w, d = spec.d, h = spec.h;
  var floorY = 0.16;

  addFoundation(THREE, g, w, d, floorY, mats);
  addBox(THREE, g, w, h, d, 0, floorY + h * 0.5, 0, mats[spec.wallMat] || mats.cmuGray);
  addGableRoof(THREE, g, w, d, floorY + h, 1.85, 0.38, mats[spec.roofMat] || mats.metalSilver, mats.trimBronze, mats[spec.wallMat] || mats.cmuGray, true);

  // Roll-up garage bay doors along North/South service facade
  var bays = Math.max(3, Math.min(7, Math.floor(w / 9.5)));
  var step = (w - 6.0) / bays;
  for (var i = 0; i < bays; i++) {
    var bx = -w * 0.5 + 3.0 + (i + 0.5) * step;
    addBox(THREE, g, 4.2, 3.5, 0.12, bx, floorY + 1.75, -d * 0.5 - 0.04, mats.garageDoor, false, false);
    addBox(THREE, g, 4.2, 3.5, 0.12, bx, floorY + 1.75,  d * 0.5 + 0.04, mats.garageDoor, false, false);
  }
  // Office storefront window on East end facing N Gettysburg Ave
  addBox(THREE, g, 0.12, 2.0, 4.5, w * 0.5 + 0.04, floorY + 1.8, 0, mats.storefrontGlass, false, false);
  return g;
}

function buildCommercialBrick2Story(THREE, spec, mats) {
  var g = new THREE.Group();
  g.name = spec.id;
  var w = spec.w, d = spec.d, h = spec.h;
  var floorY = 0.25;
  addFoundation(THREE, g, w, d, floorY, mats);
  addBox(THREE, g, w, h, d, 0, floorY + h * 0.5, 0, mats[spec.wallMat] || mats.brickTan);
  addBox(THREE, g, w + 0.22, 0.24, d + 0.22, 0, floorY + h + 0.10, 0, mats.limestone);
  addBox(THREE, g, w - 0.4, 0.14, d - 0.4, 0, floorY + h + 0.24, 0, mats.shingleCharcoal);
  // East storefront + 2nd floor residential windows
  addBox(THREE, g, 0.12, 2.3, 6.2, w * 0.5 + 0.04, floorY + 1.5, 0, mats.storefrontGlass, false, false);
  var wzs = [-3.4, -1.1, 1.1, 3.4];
  for (var i = 0; i < wzs.length; i++) {
    addWindow(THREE, g, w * 0.5, floorY + 4.7, wzs[i], Math.PI * 0.5, 1.15, 1.55, mats, { warm: i % 2 === 0 });
  }
  for (var wx = -6.0; wx <= 6.0; wx += 4.0) {
    addWindow(THREE, g, wx, floorY + 4.7, d * 0.5, 0, 1.15, 1.55, mats, { warm: false });
    addWindow(THREE, g, wx, floorY + 4.7, -d * 0.5, Math.PI, 1.15, 1.55, mats, { warm: true });
  }
  return g;
}

function buildCommercialKiosk(THREE, spec, mats) {
  var g = new THREE.Group();
  g.name = spec.id;
  var w = spec.w, d = spec.d, h = spec.h;
  var floorY = 0.18;
  addFoundation(THREE, g, w, d, floorY, mats);
  addBox(THREE, g, w, h, d, 0, floorY + h * 0.5, 0, mats[spec.wallMat] || mats.brickRed);
  addHipRoof(THREE, g, w, d, floorY + h, 1.9, 0.45, mats[spec.roofMat] || mats.shingleBrown, mats.trimWhite);
  addBox(THREE, g, 0.12, 2.0, 3.4, w * 0.5 + 0.04, floorY + 1.6, 0, mats.storefrontGlass, false, false);
  addWindow(THREE, g, 0, floorY + 1.7, d * 0.5, 0, 1.6, 1.4, mats, { warm: true });
  return g;
}

function buildCommercialMetalShed(THREE, spec, mats) {
  var g = new THREE.Group();
  g.name = spec.id;
  var w = spec.w, d = spec.d, h = spec.h;
  var floorY = 0.14;
  addFoundation(THREE, g, w, d, floorY, mats);
  addBox(THREE, g, w, h, d, 0, floorY + h * 0.5, 0, mats.cmuGray);
  addGableRoof(THREE, g, w, d, floorY + h, 1.35, 0.30, mats.metalSilver, mats.trimBronze, mats.cmuGray, false);
  for (var z = -12; z <= 12; z += 6) {
    addBox(THREE, g, 0.12, 3.1, 3.6, -w * 0.5 - 0.04, floorY + 1.55, z, mats.garageDoor, false, false);
  }
  return g;
}

function buildCommercialWarehouse(THREE, spec, mats) {
  var g = new THREE.Group();
  g.name = spec.id;
  var w = spec.w, d = spec.d, h = spec.h;
  var floorY = 0.20;
  addFoundation(THREE, g, w, d, floorY, mats);
  addBox(THREE, g, w, h, d, 0, floorY + h * 0.5, 0, mats[spec.wallMat] || mats.cmuCream);
  addGableRoof(THREE, g, w, d, floorY + h, 2.6, 0.45, mats[spec.roofMat] || mats.metalCream, mats.trimBronze, mats[spec.wallMat] || mats.cmuCream, w >= d);
  // Loading dock bays
  var bays = Math.max(2, Math.min(6, Math.floor(w / 12)));
  for (var i = 0; i < bays; i++) {
    var bx = -w * 0.36 + (bays > 1 ? i * (w * 0.72 / (bays - 1)) : 0);
    addBox(THREE, g, 3.8, 3.8, 0.14, bx, floorY + 1.9, -d * 0.5 - 0.05, mats.garageDoor, false, false);
  }
  return g;
}

function buildDetachedGarage(THREE, spec, mats) {
  var g = new THREE.Group();
  g.name = spec.id;
  var w = spec.w, d = spec.d, h = spec.h;
  addFoundation(THREE, g, w, d, 0.12, mats);
  addBox(THREE, g, w, h, d, 0, 0.12 + h * 0.5, 0, mats[spec.wallMat] || mats.cmuGray);
  addGableRoof(THREE, g, w, d, 0.12 + h, 1.5, 0.30, mats[spec.roofMat] || mats.shingleCharcoal, mats.trimWhite, mats[spec.wallMat] || mats.cmuGray, true);
  addBox(THREE, g, 0.12, 2.35, 5.0, w * 0.5 + 0.04, 1.3, 0, mats.garageDoor, false, false);
  return g;
}

/* ============================================================================
 * 6. Dayton Residential Houses (craftsman2story, capecod, ranch)
 *    Built with front facade facing local +Z, then rotated to match spec.faceDir!
 * ============================================================================ */
function buildResidentialHouse(THREE, spec, mats) {
  var root = new THREE.Group();
  root.name = spec.id;
  var g = new THREE.Group();

  // Map faceDir to local +Z orientation
  var faceRot = 0;
  var w = spec.w, d = spec.d;
  if (spec.faceDir === "east") { faceRot = Math.PI * 0.5; var t1 = w; w = d; d = t1; }
  else if (spec.faceDir === "west") { faceRot = -Math.PI * 0.5; var t2 = w; w = d; d = t2; }
  else if (spec.faceDir === "north") { faceRot = Math.PI; }
  g.rotation.y = faceRot;
  root.add(g);

  var h = spec.h;
  var style = spec.style || "ranch";
  var floorY = 0.48;
  var wallMat = mats[spec.wallMat] || mats.sidingBeige;
  var roofMat = mats[spec.roofMat] || mats.shingleCharcoal;
  var shutterMat = new THREE.MeshStandardMaterial({ color: spec.shutterColor || 0x2a3138, roughness: 0.72 });

  // 1.8m foundation skirt
  addFoundation(THREE, g, w, d, floorY, mats);

  // Main house body
  addBox(THREE, g, w, h, d, 0, floorY + h * 0.5, 0, wallMat);
  // White corner trim boards
  var cx = w * 0.5 - 0.06, cz = d * 0.5 - 0.06;
  addBox(THREE, g, 0.16, h, 0.16, -cx, floorY + h * 0.5, -cz, mats.trimWhite, false, false);
  addBox(THREE, g, 0.16, h, 0.16,  cx, floorY + h * 0.5, -cz, mats.trimWhite, false, false);
  addBox(THREE, g, 0.16, h, 0.16,  cx, floorY + h * 0.5,  cz, mats.trimWhite, false, false);
  addBox(THREE, g, 0.16, h, 0.16, -cx, floorY + h * 0.5,  cz, mats.trimWhite, false, false);

  // Roof by architectural archetype
  var wallTopY = floorY + h;
  if (style === "craftsman2story") {
    addHipRoof(THREE, g, w, d, wallTopY, 2.55, 0.55, roofMat, mats.trimWhite);
  } else if (style === "capecod") {
    addGableRoof(THREE, g, w, d, wallTopY, 2.95, 0.42, roofMat, mats.trimWhite, wallMat, true);
    // 2 classic front-facing Cape Cod roof dormers!
    var dxs = [-w * 0.24, w * 0.24];
    for (var di = 0; di < dxs.length; di++) {
      addBox(THREE, g, 1.85, 1.55, 1.9, dxs[di], wallTopY + 1.15, d * 0.24, wallMat);
      addGableRoof(THREE, g, 1.95, 2.05, wallTopY + 1.92, 0.65, 0.18, roofMat, mats.trimWhite, wallMat, false);
      addWindow(THREE, g, dxs[di], wallTopY + 1.15, d * 0.24 + 0.96, 0, 0.95, 1.1, mats, { warm: di === 0 });
    }
  } else {
    addGableRoof(THREE, g, w, d, wallTopY, 2.1, 0.48, roofMat, mats.trimWhite, wallMat, true);
  }

  // Brick chimney
  addBox(THREE, g, 0.85, 2.3, 0.85, w * 0.28, wallTopY + 1.6, -d * 0.18, mats.brickRed);
  addBox(THREE, g, 0.98, 0.12, 0.98, w * 0.28, wallTopY + 2.78, -d * 0.18, mats.limestone);

  // Covered Front Porch (+Z)
  var pw = style === "craftsman2story" ? w * 0.86 : Math.min(w * 0.68, 5.4);
  var pd = 2.25;
  var pz = d * 0.5 + pd * 0.5;
  addBox(THREE, g, pw, floorY + 0.35, pd, 0, (floorY - 0.35) * 0.5, pz, mats.foundation);
  addBox(THREE, g, pw + 0.08, 0.12, pd + 0.08, 0, floorY + 0.02, pz, mats.woodDeck);
  // Concrete steps down to grade
  addBox(THREE, g, 1.9, 0.26, 0.38, 0, 0.26, d * 0.5 + pd + 0.20, mats.concrete);
  addBox(THREE, g, 1.9, 0.14, 0.38, 0, 0.07, d * 0.5 + pd + 0.58, mats.concrete);
  // Porch roof & columns
  var pRoofY = floorY + 2.85;
  var pRoof = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.45, 0.16, pd + 0.45), roofMat);
  pRoof.position.set(0, pRoofY + 0.18, pz + 0.05);
  pRoof.rotation.x = 0.18;
  pRoof.castShadow = true;
  g.add(pRoof);
  addBox(THREE, g, pw + 0.40, 0.20, pd + 0.36, 0, pRoofY, pz + 0.04, mats.trimWhite);

  var colXs = [-pw * 0.45, -1.1, 1.1, pw * 0.45];
  for (var ci = 0; ci < colXs.length; ci++) {
    addBox(THREE, g, 0.20, 2.8, 0.20, colXs[ci], floorY + 1.42, d * 0.5 + pd - 0.16, mats.trimWhite);
  }
  // Porch railings (left & right of steps)
  var railW = pw * 0.45 - 1.1;
  if (railW > 0.3) {
    addBox(THREE, g, railW, 0.08, 0.08, -1.1 - railW * 0.5, floorY + 0.88, d * 0.5 + pd - 0.16, mats.trimWhite);
    addBox(THREE, g, railW, 0.08, 0.08,  1.1 + railW * 0.5, floorY + 0.88, d * 0.5 + pd - 0.16, mats.trimWhite);
  }

  // Front Door + warm porch light
  addBox(THREE, g, 1.05, 2.18, 0.12, 0, floorY + 1.1, d * 0.5 + 0.04, mats.doorRed);
  addBox(THREE, g, 0.18, 0.26, 0.16, 0.78, floorY + 1.85, d * 0.5 + 0.08, mats.porchGlow, false, false);

  // Front & side windows
  var winY1 = floorY + 1.6;
  addWindow(THREE, g, -w * 0.31, winY1, d * 0.5, 0, 1.2, 1.45, mats, { warm: true, shutterMat: shutterMat });
  addWindow(THREE, g,  w * 0.31, winY1, d * 0.5, 0, 1.2, 1.45, mats, { warm: false, shutterMat: shutterMat });
  if (style === "craftsman2story") {
    var winY2 = floorY + 4.45;
    addWindow(THREE, g, -w * 0.30, winY2, d * 0.5, 0, 1.15, 1.4, mats, { warm: false, shutterMat: shutterMat });
    addWindow(THREE, g,  0,        winY2, d * 0.5, 0, 1.15, 1.4, mats, { warm: true, shutterMat: shutterMat });
    addWindow(THREE, g,  w * 0.30, winY2, d * 0.5, 0, 1.15, 1.4, mats, { warm: false, shutterMat: shutterMat });
  }
  // Side windows
  addWindow(THREE, g,  w * 0.5, winY1, -d * 0.16, Math.PI * 0.5, 1.1, 1.35, mats, { warm: false });
  addWindow(THREE, g,  w * 0.5, winY1,  d * 0.18, Math.PI * 0.5, 1.1, 1.35, mats, { warm: true });
  addWindow(THREE, g, -w * 0.5, winY1, -d * 0.16, -Math.PI * 0.5, 1.1, 1.35, mats, { warm: true });
  addWindow(THREE, g, -w * 0.5, winY1,  d * 0.18, -Math.PI * 0.5, 1.1, 1.35, mats, { warm: false });

  // Driveway + front walkway + mailbox + shrubs
  var dLen = spec.drivewayLen || 11;
  addBox(THREE, g, 3.2, 0.08, dLen, w * 0.5 + 2.0, 0.04, d * 0.5 + dLen * 0.5 - 2.0, mats.concrete, false, true);
  addBox(THREE, g, 1.25, 0.08, 6.0, 0, 0.04, d * 0.5 + pd + 3.6, mats.concrete, false, true);
  // Mailbox at curb
  addBox(THREE, g, 0.10, 1.1, 0.10, w * 0.5 + 0.1, 0.55, d * 0.5 + dLen - 2.5, mats.woodDeck);
  addBox(THREE, g, 0.22, 0.24, 0.48, w * 0.5 + 0.1, 1.15, d * 0.5 + dLen - 2.5, mats.ironDark);

  // Optional rear detached 1.5-car garage
  if (spec.hasGarage) {
    var garG = new THREE.Group();
    garG.position.set(w * 0.5 + 2.0, 0, -d * 0.5 - 3.6);
    addFoundation(THREE, garG, 4.8, 6.2, 0.10, mats);
    addBox(THREE, garG, 4.8, 2.75, 6.2, 0, 0.10 + 1.375, 0, wallMat);
    addGableRoof(THREE, garG, 4.8, 6.2, 2.85, 1.25, 0.25, roofMat, mats.trimWhite, wallMat, false);
    addBox(THREE, garG, 3.4, 2.15, 0.10, 0, 1.18, 3.12, mats.garageDoor, false, false);
    g.add(garG);
  }

  addShrubRow(THREE, g, -w * 0.44, d * 0.5 + pd + 0.5, -1.8, d * 0.5 + pd + 0.5, 3, mats);
  addShrubRow(THREE, g, 1.8, d * 0.5 + pd + 0.5, w * 0.44, d * 0.5 + pd + 0.5, 3, mats);

  return root;
}

/* Grounded paved parking lot / driveway pad with concrete border curbs */
function buildPavedPad(THREE, pad, mats, toXZ, sampleElev) {
  var g = new THREE.Group();
  g.name = pad.id;
  var c = toXZ(pad.lat, pad.lon);
  var cy = sampleElev(c.x, c.z);
  g.position.set(c.x, cy + 0.05, c.z);
  g.rotation.y = -(pad.rotDeg || 0) * Math.PI / 180;

  var mat = mats[pad.mat] || mats.asphalt;
  if(/^pad_(1629_north|1637_|1627_1629)/.test(pad.id)){
    var nx=Math.max(1,Math.ceil(pad.w/1.5)),nz=Math.max(1,Math.ceil(pad.d/1.5)),pos=[],uv=[],idx=[],a=g.rotation.y,co=Math.cos(a),si=Math.sin(a);
    for(var j=0;j<=nz;j++)for(var i=0;i<=nx;i++){var x=(i/nx-.5)*pad.w,z=(j/nz-.5)*pad.d;
      var h=sampleElev(c.x+x*co+z*si,c.z-x*si+z*co)-cy;pos.push(x,h+.025,z);uv.push(i/nx,j/nz);}
    for(var j=0;j<nz;j++)for(var i=0;i<nx;i++){var v=j*(nx+1)+i;idx.push(v,v+nx+1,v+1,v+1,v+nx+1,v+nx+2);}
    var geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));geo.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();g.add(new THREE.Mesh(geo,mat));
  }else addBox(THREE, g, pad.w, 0.10, pad.d, 0, -0.02, 0, mat, false, true);
  // Subtle concrete edge curbs (skipped on connecting aprons for seamless asphalt merge)
  if (pad.curbs !== false) {
    addBox(THREE, g, pad.w + 0.3, 0.16, 0.24, 0, 0.03, -pad.d * 0.5, mats.concrete, false, true);
    addBox(THREE, g, pad.w + 0.3, 0.16, 0.24, 0, 0.03,  pad.d * 0.5, mats.concrete, false, true);
  }
  return g;
}

// --- src/core.js ---
/* LuckyGettysburgAreaPack v1.0.0 — Core Area Builder & Global Export */

function makeToXZ(latLonToXZ) {
  var mLat = 111320;
  var mLon = 111320 * Math.cos(AREA_CENTER.lat * Math.PI / 180);
  if (typeof latLonToXZ !== "function") {
    return function(lat, lon) {
      return {
        x: (lon - AREA_CENTER.lon) * mLon,
        z: -(lat - AREA_CENTER.lat) * mLat
      };
    };
  }
  return function(lat, lon) {
    var r = latLonToXZ(lat, lon);
    if (Array.isArray(r)) return { x: Number(r[0]) || 0, z: Number(r[1]) || 0 };
    if (r && typeof r === "object") return { x: Number(r.x) || 0, z: Number(r.z) || 0 };
    return { x: 0, z: 0 };
  };
}

function makeSampleElev(getElevAt) {
  if (typeof getElevAt !== "function") return function() { return 0; };
  return function(x, z) {
    var v = getElevAt(x, z);
    return (typeof v === "number" && isFinite(v)) ? v : 0;
  };
}

function buildByKind(THREE, spec, mats) {
  switch (spec.kind) {
    case "hero1629": return buildHero1629(THREE, spec, mats);
    case "commercialMarket": return buildCommercialMarket(THREE, spec, mats);
    case "commercialHip": return buildCommercialHip(THREE, spec, mats);
    case "gasStation": return buildGasStation(THREE, spec, mats);
    case "commercialAutoShop": return buildCommercialAutoShop(THREE, spec, mats);
    case "commercialBrick2Story": return buildCommercialBrick2Story(THREE, spec, mats);
    case "commercialKiosk": return buildCommercialKiosk(THREE, spec, mats);
    case "commercialMetalShed": return buildCommercialMetalShed(THREE, spec, mats);
    case "commercialWarehouse": return buildCommercialWarehouse(THREE, spec, mats);
    case "detachedGarage": return buildDetachedGarage(THREE, spec, mats);
    case "house": return buildResidentialHouse(THREE, spec, mats);
    default: return buildResidentialHouse(THREE, spec, mats);
  }
}

function buildArea(THREE, latLonToXZ, getElevAt, opts) {
  if (!THREE) throw new Error("LuckyGettysburgAreaPack.buildArea requires THREE");
  var o = opts || {};
  var toXZ = makeToXZ(latLonToXZ);
  var sampleElev = makeSampleElev(getElevAt);
  var mats = createMaterials(THREE);

  // Measure world XZ axis rotation from caller's latLonToXZ so orientation always matches!
  var p0 = toXZ(AREA_CENTER.lat, AREA_CENTER.lon);
  var pEast = toXZ(AREA_CENTER.lat, AREA_CENTER.lon + 0.0005);
  var worldEastAngle = Math.atan2(pEast.z - p0.z, pEast.x - p0.x);

  var group = new THREE.Group();
  group.name = "LuckyGettysburgAreaPack_v" + PACK_VERSION;
  group.userData = {
    version: PACK_VERSION,
    center: { lat: AREA_CENTER.lat, lon: AREA_CENTER.lon },
    buildingCount: BUILDINGS.length
  };

  // 1. Paved parking lots & shared driveways
  if (o.includePads !== false) {
    var padsGroup = new THREE.Group();
    padsGroup.name = "gettysburg_paved_pads";
    for (var pi = 0; pi < PAVED_PADS.length; pi++) {
      var padMesh = buildPavedPad(THREE, PAVED_PADS[pi], mats, toXZ, sampleElev);
      padMesh.rotation.y -= worldEastAngle;
      padsGroup.add(padMesh);
    }
    group.add(padsGroup);
  }

  // 2. All 24 realistic 3D buildings grounded with terrain sampling + 1.8m foundation skirts
  var bldgsGroup = new THREE.Group();
  bldgsGroup.name = "gettysburg_buildings";
  for (var bi = 0; bi < BUILDINGS.length; bi++) {
    var spec = BUILDINGS[bi];
    var mesh = buildByKind(THREE, spec, mats);
    var pos = toXZ(spec.lat, spec.lon);

    // Sample center + 4 corners to handle sloped terrain cleanly
    var hw = (spec.w || 10) * 0.45, hd = (spec.d || 10) * 0.45;
    var yC = sampleElev(pos.x, pos.z);
    var y1 = sampleElev(pos.x - hw, pos.z - hd);
    var y2 = sampleElev(pos.x + hw, pos.z - hd);
    var y3 = sampleElev(pos.x + hw, pos.z + hd);
    var y4 = sampleElev(pos.x - hw, pos.z + hd);
    var avgCorner = (y1 + y2 + y3 + y4) * 0.25;
    var baseY = Math.max(yC, avgCorner);

    mesh.position.set(pos.x, baseY, pos.z);
    mesh.rotation.y = -((spec.rotDeg || 0) * Math.PI / 180) - worldEastAngle;
    mesh.userData = {
      id: spec.id,
      address: spec.address,
      name: spec.name,
      lat: spec.lat,
      lon: spec.lon,
      radiusM: spec.radiusM
    };
    bldgsGroup.add(mesh);
  }
  group.add(bldgsGroup);

  // 3. Mature yard & east-side buffer trees
  if (o.includeTrees !== false) {
    var treesGroup = new THREE.Group();
    treesGroup.name = "gettysburg_trees";
    for (var ti = 0; ti < TREES.length; ti++) {
      var tr = TREES[ti];
      var tp = toXZ(tr.lat, tr.lon);
      var ty = sampleElev(tp.x, tp.z);
      var tMesh = buildTree(THREE, mats, tr.s, tr.v);
      tMesh.position.set(tp.x, ty, tp.z);
      tMesh.rotation.y = (ti * 1.618) % (Math.PI * 2);
      treesGroup.add(tMesh);
    }
    group.add(treesGroup);
  }

  return group;
}

var LuckyGettysburgAreaPack = {
  version: PACK_VERSION,
  center: AREA_CENTER,
  buildArea: buildArea,
  getFootprints: getFootprints,
  getPavedPads: function(){return PAVED_PADS.map(function(p){return Object.assign({},p);});},
  // Clear only the unwanted apron south of the blue building. The corrected
  // north-side driveway is separate, and the main avenue is well to the east.
  getApronClearZone:function(){return [[-1,4.8],[31.5,4.8],[31.5,18.3],[-1,18.3]].map(function(p){return [AREA_CENTER.lat-p[1]/111132,AREA_CENTER.lon+p[0]/(111320*Math.cos(AREA_CENTER.lat*Math.PI/180))];});}
};

  if (typeof global !== "undefined") {
    global.LuckyGettysburgAreaPack = LuckyGettysburgAreaPack;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = LuckyGettysburgAreaPack;
  }
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
