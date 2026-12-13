/* Route, buildings, and shelf goods for Cursed Delivery Nightshift. */
window.CDNS = window.CDNS || {};

CDNS.palette = [
  0xc4a574, 0x8d9a78, 0xb7b1a4, 0x6e7c8a, 0xd2c4a2, 0x8a5a42, 0x4e6a58,
  0xa33b3b, 0x2d4a6a, 0xd8d2c6, 0x6a5344, 0x3e4a3a, 0xc2b49a, 0x7a8490
];

CDNS.goods = [
  ["Northcell", "AA Batteries 4-Pack"],
  ["Northcell", "AAA Batteries 8-Pack"],
  ["Harborfold", "Bath Towel Set"],
  ["Harborfold", "Hand Towels"],
  ["Lumen & Co", "Desk Lamp"],
  ["Kiln Street", "Stoneware Mug"],
  ["Kiln Street", "Dinner Plate"],
  ["Paper Lantern", "Paperback Novel"],
  ["Paper Lantern", "Notebook 3-Pack"],
  ["Silt Pantry", "Oat Cereal"],
  ["Silt Pantry", "Black Tea"],
  ["Silt Pantry", "Rice 2kg"],
  ["Marrow Home", "Wool Blanket"],
  ["Marrow Home", "Pillow"],
  ["Keene Electric", "Kettle"],
  ["Keene Electric", "Extension Cord"],
  ["Night Soap", "Bar Soap 6-Pack"],
  ["Night Soap", "Dish Soap"],
  ["Holt Hardware", "Picture Hanging Kit"],
  ["Holt Hardware", "LED Bulb 4-Pack"],
  ["Calder Guest", "Flower Wrap"],
  ["Calder Guest", "Welcome Card"],
  ["Redline", "Motor Oil"],
  ["Redline", "Washer Fluid"],
  ["Dock Street", "Work Gloves"],
  ["Dock Street", "Knit Cap"],
  ["Blue Fold", "Bed Sheets"],
  ["Blue Fold", "Curtain Pair"],
  ["Glassbird", "Picture Frame"],
  ["Glassbird", "Wall Mirror"],
  ["Little Stove", "Pasta"],
  ["Little Stove", "Tomato Tins"],
  ["Little Stove", "Olive Oil"],
  ["Field Note", "Stamps"],
  ["Field Note", "Envelopes"],
  ["Quiet Pet", "Cat Food"],
  ["Quiet Pet", "Dog Biscuits"],
  ["Ash & Pine", "Candle"],
  ["Ash & Pine", "Incense"],
  ["Ash & Pine", "Matches"],
  ["North Wind", "Rain Jacket"],
  ["North Wind", "Umbrella"],
  ["Copper Bit", "Phone Charger"],
  ["Copper Bit", "Headphones"],
  ["Yard Line", "Plant Pot"],
  ["Yard Line", "Seed Packets"],
  ["Cold Shelf", "Frozen Peas"],
  ["Cold Shelf", "Ice Pack"],
  ["First Drawer", "Pain Reliever"],
  ["First Drawer", "Bandages"],
  ["First Drawer", "Thermometer"],
  ["Bright Mouth", "Toothpaste"],
  ["Bright Mouth", "Toothbrush 2-Pack"],
  ["Bright Mouth", "Mouthwash"],
  ["Soft Step", "Socks 5-Pack"],
  ["Soft Step", "Slippers"],
  ["Lock & Key", "Padlock"],
  ["Lock & Key", "Doorstop"],
  ["Paper Cut", "Printer Paper"],
  ["Paper Cut", "Tape"],
  ["Paper Cut", "Scissors"],
  ["Night Owl", "Alarm Clock"],
  ["Night Owl", "Sleep Mask"],
  ["Tin Roof", "Coffee"],
  ["Tin Roof", "Filters"],
  ["Tin Roof", "Sugar"],
  ["River Salt", "Bath Salts"],
  ["River Salt", "Lotion"],
  ["Hinge", "Screwdriver Set"],
  ["Hinge", "Flashlight Cells"],
  ["Low Lamp", "String Lights"],
  ["Low Lamp", "Night Light"],
  ["Parcel Post", "Mailer Boxes"],
  ["Parcel Post", "Bubble Wrap"],
  ["Grey Apron", "Dish Towels"],
  ["Grey Apron", "Oven Mitt"],
  ["Window Well", "Glass Cleaner"],
  ["Window Well", "Sponges"],
  ["Child's Shelf", "Coloring Book"],
  ["Child's Shelf", "Crayons"],
  ["Late Radio", "Portable Radio"],
  ["Late Radio", "Batteries D"],
  ["Moss Bowl", "Plant Food"],
  ["Moss Bowl", "Watering Can"],
  ["Second Chair", "Throw Pillow"],
  ["Second Chair", "Coasters"],
  ["Iron Skillet", "Pan"],
  ["Iron Skillet", "Spatula"],
  ["White Cup", "Coffee Mugs 4"],
  ["White Cup", "Travel Mug"],
  ["Long Hall", "Runner Rug"],
  ["Long Hall", "Doormat"],
  ["Quiet Hour", "Journal"],
  ["Quiet Hour", "Pen Set"]
];

CDNS.orders = [
  { id: "LP-1042", item: "AA Batteries 4-Pack", brand: "Northcell", qty: 4, who: "Mira Chen", addr: "14 Holt Street", building: "The Holt Walk-Up", floor: 3, unit: "3B", notes: "Buzzer sticks. Press it twice.", dest: "holt_3b", handoff: "signature", buzzer: true, look: { skin: 0xc4a07c, shirt: 0x6a3a48, pants: 0x2a2428, hair: 0x140e0c } },
  { id: "LP-1043", item: "Bath Towel Set", brand: "Harborfold", qty: 3, who: "N. Okonkwo", addr: "220 Mercer Avenue", building: "The Calder", floor: 1, unit: "Front Desk", notes: "Leave it with the desk if the guest is upstairs. Room 305 is also on the sheet.", dest: "calder_desk", handoff: "reception", look: { skin: 0xa87858, shirt: 0x243028, pants: 0x1a1816, hair: 0x2a2118 } },
  { id: "LP-1044", item: "Desk Lamp", brand: "Lumen & Co", qty: 1, who: "Edith Voss", addr: "41 Keene Court", building: "Keene Court", floor: 2, unit: "2A", notes: "She will meet you in the hall. Do not knock on 2B.", dest: "keene_2a", handoff: "signature", look: { skin: 0xe0c2a4, shirt: 0x3a3a48, pants: 0x2a2a30, hair: 0xc8c8cc } },
  { id: "LP-1045", item: "Oat Cereal", brand: "Silt Pantry", qty: 2, who: "Samir Dalal", addr: "9 Silt House", building: "Silt House", floor: 1, unit: "1B", notes: "Ground floor, past the mailboxes. He works nights too.", dest: "silt_1b", handoff: "signature", look: { skin: 0x8a5a3c, shirt: 0x1e3348, pants: 0x222018, hair: 0x1a120c } },
  { id: "LP-1046", item: "Paperback Novel", brand: "Paper Lantern", qty: 2, who: "June Pell", addr: "700 Marrow Arms", building: "Marrow Arms", floor: 6, unit: "6A", notes: "Top floor. The hall light flickers. She signs small.", dest: "marrow_6a", handoff: "signature", look: { skin: 0xd2b090, shirt: 0x4a3040, pants: 0x241c20, hair: 0x3a2418 } },
  { id: "LP-1047", item: "Bar Soap 6-Pack", brand: "Night Soap", qty: 6, who: "Luis Ortega", addr: "14 Holt Street", building: "The Holt Walk-Up", floor: 1, unit: "1C", notes: "Opposite the stairs. If he is not in, the neighbor will not take it.", dest: "holt_1c", handoff: "signature", look: { skin: 0xc48a62, shirt: 0x2a3a2a, pants: 0x1a1c18, hair: 0x16120e } },
  { id: "LP-1048", item: "Kettle", brand: "Keene Electric", qty: 1, who: "Hana Ito", addr: "41 Keene Court", building: "Keene Court", floor: 5, unit: "5C", notes: "Fifth floor, last door before the stair. Leave the box upright.", dest: "keene_5c", handoff: "signature", look: { skin: 0xe8c8a8, shirt: 0x243044, pants: 0x2c241c, hair: 0x1c140e } },
  { id: "LP-1049", item: "Wool Blanket", brand: "Marrow Home", qty: 1, who: "Ruth Adeyemi", addr: "9 Silt House", building: "Silt House", floor: 4, unit: "4D", notes: "She asked for the stairs if the lift smells wrong. Either is fine.", dest: "silt_4d", handoff: "signature", look: { skin: 0x6e442e, shirt: 0x3a2a22, pants: 0x1c1814, hair: 0x120e0c } },
  { id: "LP-1050", item: "Portable Radio", brand: "Late Radio", qty: 1, who: "Owen Briggs", addr: "700 Marrow Arms", building: "Marrow Arms", floor: 2, unit: "2B", notes: "He listens with the door barely open. Say the order number.", dest: "marrow_2b", handoff: "signature", look: { skin: 0xb99070, shirt: 0x1a2430, pants: 0x202226, hair: 0x2a241c } },
  { id: "LP-1051", item: "Flower Wrap", brand: "Calder Guest", qty: 1, who: "Room 305", addr: "220 Mercer Avenue", building: "The Calder", floor: 3, unit: "305", notes: "Guest drop. If 305 does not answer, the desk already has 1043.", dest: "calder_305", handoff: "signature", look: { skin: 0xd8b898, shirt: 0x2c2c34, pants: 0x1a1a1e, hair: 0x3a3028 } }
];

CDNS.orders.forEach(function (o) {
  o.state = "shelf";
  o.progress = "shelf";
  o.color = 0x8a5a42;
});

CDNS.buildings = [
  {
    id: "holt", name: "The Holt Walk-Up", addr: "14 Holt Street", street: "Holt", side: 1, style: "brick",
    x: 108, w: 18, d: 14, floors: 4, rise: 3.15, wall: 0x7a4232, trim: 0xb8ab94, door: 0x2a3a2c,
    units: [
      { dest: "holt_3b", floor: 3, unit: "3B", who: "Chen", slot: 1 },
      { dest: "holt_1c", floor: 1, unit: "1C", who: "Ortega", slot: 2 }
    ]
  },
  {
    id: "calder", name: "The Calder", addr: "220 Mercer Avenue", street: "Mercer", side: -1, style: "stone",
    x: 178, w: 22, d: 16, floors: 5, rise: 3.2, wall: 0xc2b49a, trim: 0x2a2620, door: 0x1c1a18, hotel: true,
    desk: true,
    units: [
      { dest: "calder_desk", floor: 1, unit: "Desk", who: "Desk", slot: -1 },
      { dest: "calder_305", floor: 3, unit: "305", who: "Guest", slot: 2 }
    ]
  },
  {
    id: "keene", name: "Keene Court", addr: "41 Keene Court", street: "Keene", side: 1, style: "concrete",
    x: 252, w: 20, d: 14, floors: 6, rise: 3.1, wall: 0x7c8186, trim: 0x2a3036, door: 0x3a4a5a,
    units: [
      { dest: "keene_2a", floor: 2, unit: "2A", who: "Voss", slot: 0 },
      { dest: "keene_5c", floor: 5, unit: "5C", who: "Ito", slot: 2 }
    ]
  },
  {
    id: "silt", name: "Silt House", addr: "9 Silt House", street: "Silt", side: -1, style: "brick",
    x: 328, w: 18, d: 14, floors: 5, rise: 3.15, wall: 0x5a3e30, trim: 0xd0c4aa, door: 0x4a2a20,
    units: [
      { dest: "silt_1b", floor: 1, unit: "1B", who: "Dalal", slot: 1 },
      { dest: "silt_4d", floor: 4, unit: "4D", who: "Adeyemi", slot: 3 }
    ]
  },
  {
    id: "marrow", name: "Marrow Arms", addr: "700 Marrow Arms", street: "Marrow", side: 1, style: "tile",
    x: 404, w: 22, d: 15, floors: 7, rise: 3.05, wall: 0x2e343c, trim: 0x8a8070, door: 0x20262c,
    units: [
      { dest: "marrow_6a", floor: 6, unit: "6A", who: "Pell", slot: 0 },
      { dest: "marrow_2b", floor: 2, unit: "2B", who: "Briggs", slot: 1 }
    ]
  }
];

CDNS.buildings.forEach(function (b) {
  b.z = b.side > 0 ? -20.2 - b.d / 2 : 1.4 + b.d / 2;
  b.front = b.side > 0 ? -20.2 : 1.4;
});

CDNS.surnames = ["Hale", "Moreau", "Kowalski", "Brandt", "Achebe", "Lindqvist", "Farrow", "Reyes", "Novak", "Ashby",
  "Whitlock", "Duarte", "Pryce", "Sato", "Gallo", "Quinn", "Marsh", "Ibarra", "Kessler", "Varga", "Doyle", "Okafor",
  "Tran", "Rook", "Halloran", "Vance", "Petrov", "Lowe", "Castell", "Yusuf", "Abbott", "Crane", "Delacroix", "Mbeki"];
