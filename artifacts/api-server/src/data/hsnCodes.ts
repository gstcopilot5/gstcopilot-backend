export interface HSNEntry {
  code: string;
  description: string;
  igst: number;
  cgst: number;
  sgst: number;
  cess?: number;
  unit?: string;
}

const HSN_DATA: HSNEntry[] = [
  // Chapter 01 — Live animals
  { code: "0101", description: "Live horses, asses, mules and hinnies", igst: 0, cgst: 0, sgst: 0 },
  { code: "0102", description: "Live bovine animals (cows, bulls)", igst: 0, cgst: 0, sgst: 0 },
  { code: "0103", description: "Live swine", igst: 0, cgst: 0, sgst: 0 },
  { code: "0104", description: "Live sheep and goats", igst: 0, cgst: 0, sgst: 0 },
  { code: "0105", description: "Live poultry (fowls, ducks, geese, turkeys)", igst: 0, cgst: 0, sgst: 0 },
  // Chapter 02 — Meat and edible meat offal
  { code: "0201", description: "Meat of bovine animals, fresh or chilled", igst: 0, cgst: 0, sgst: 0 },
  { code: "0202", description: "Meat of bovine animals, frozen", igst: 0, cgst: 0, sgst: 0 },
  { code: "0207", description: "Meat of poultry", igst: 5, cgst: 2.5, sgst: 2.5 },
  // Chapter 03 — Fish and crustaceans
  { code: "0301", description: "Live fish", igst: 0, cgst: 0, sgst: 0 },
  { code: "0302", description: "Fish, fresh or chilled", igst: 0, cgst: 0, sgst: 0 },
  { code: "0303", description: "Fish, frozen", igst: 5, cgst: 2.5, sgst: 2.5 },
  { code: "0306", description: "Crustaceans (shrimps, prawns, lobsters)", igst: 5, cgst: 2.5, sgst: 2.5 },
  // Chapter 04 — Dairy, eggs, honey
  { code: "0401", description: "Milk and cream, not concentrated or sweetened", igst: 0, cgst: 0, sgst: 0 },
  { code: "0402", description: "Milk and cream, concentrated or sweetened", igst: 5, cgst: 2.5, sgst: 2.5 },
  { code: "0406", description: "Cheese and curd", igst: 12, cgst: 6, sgst: 6 },
  { code: "0407", description: "Birds' eggs, in shell", igst: 0, cgst: 0, sgst: 0 },
  { code: "0409", description: "Natural honey", igst: 0, cgst: 0, sgst: 0 },
  // Chapter 07 — Vegetables
  { code: "0701", description: "Potatoes, fresh or chilled", igst: 0, cgst: 0, sgst: 0 },
  { code: "0702", description: "Tomatoes, fresh or chilled", igst: 0, cgst: 0, sgst: 0 },
  { code: "0703", description: "Onions, shallots, garlic", igst: 0, cgst: 0, sgst: 0 },
  { code: "0710", description: "Vegetables, frozen", igst: 5, cgst: 2.5, sgst: 2.5 },
  // Chapter 08 — Fruits and nuts
  { code: "0801", description: "Coconuts, Brazil nuts, cashew nuts", igst: 5, cgst: 2.5, sgst: 2.5 },
  { code: "0802", description: "Other nuts (almonds, walnuts, pistachios)", igst: 5, cgst: 2.5, sgst: 2.5 },
  { code: "0804", description: "Dates, figs, pineapples, avocados, mangoes", igst: 0, cgst: 0, sgst: 0 },
  { code: "0805", description: "Citrus fruit (oranges, lemons, limes)", igst: 0, cgst: 0, sgst: 0 },
  { code: "0806", description: "Grapes, fresh or dried", igst: 0, cgst: 0, sgst: 0 },
  { code: "0808", description: "Apples, pears and quinces", igst: 0, cgst: 0, sgst: 0 },
  // Chapter 09 — Coffee, tea, spices
  { code: "0901", description: "Coffee, whether or not roasted or decaffeinated", igst: 5, cgst: 2.5, sgst: 2.5 },
  { code: "0902", description: "Tea, whether or not flavoured", igst: 5, cgst: 2.5, sgst: 2.5 },
  { code: "0904", description: "Pepper of the genus Piper; dried and crushed capsicum", igst: 5, cgst: 2.5, sgst: 2.5 },
  { code: "0906", description: "Cinnamon and cinnamon-tree flowers", igst: 5, cgst: 2.5, sgst: 2.5 },
  { code: "0910", description: "Ginger, saffron, turmeric, thyme, bay leaves, curry", igst: 5, cgst: 2.5, sgst: 2.5 },
  // Chapter 10 — Cereals
  { code: "1001", description: "Wheat and meslin", igst: 0, cgst: 0, sgst: 0 },
  { code: "1002", description: "Rye", igst: 0, cgst: 0, sgst: 0 },
  { code: "1005", description: "Maize (corn)", igst: 0, cgst: 0, sgst: 0 },
  { code: "1006", description: "Rice", igst: 0, cgst: 0, sgst: 0 },
  { code: "1007", description: "Grain sorghum", igst: 0, cgst: 0, sgst: 0 },
  // Chapter 11 — Milling industry products
  { code: "1101", description: "Wheat or meslin flour", igst: 0, cgst: 0, sgst: 0 },
  { code: "1102", description: "Cereal flours other than wheat or meslin", igst: 0, cgst: 0, sgst: 0 },
  { code: "1108", description: "Starches; inulin", igst: 18, cgst: 9, sgst: 9 },
  // Chapter 15 — Animal or vegetable fats
  { code: "1507", description: "Soya-bean oil and its fractions", igst: 5, cgst: 2.5, sgst: 2.5 },
  { code: "1511", description: "Palm oil and its fractions", igst: 5, cgst: 2.5, sgst: 2.5 },
  { code: "1514", description: "Rapeseed, colza or mustard oil", igst: 5, cgst: 2.5, sgst: 2.5 },
  { code: "1516", description: "Animal or vegetable fats, partly or wholly hydrogenated (vanaspati)", igst: 12, cgst: 6, sgst: 6 },
  // Chapter 17 — Sugars
  { code: "1701", description: "Cane or beet sugar and chemically pure sucrose", igst: 5, cgst: 2.5, sgst: 2.5 },
  { code: "1702", description: "Other sugars, including lactose, maltose, fructose", igst: 18, cgst: 9, sgst: 9 },
  { code: "1704", description: "Sugar confectionery (including white chocolate)", igst: 18, cgst: 9, sgst: 9 },
  // Chapter 18 — Cocoa and cocoa preparations
  { code: "1801", description: "Cocoa beans, whole or broken, raw or roasted", igst: 5, cgst: 2.5, sgst: 2.5 },
  { code: "1806", description: "Chocolate and other food preparations containing cocoa", igst: 18, cgst: 9, sgst: 9 },
  // Chapter 19 — Preparations of cereals
  { code: "1901", description: "Malt extract; food preparations of flour, starch or malt extract", igst: 18, cgst: 9, sgst: 9 },
  { code: "1902", description: "Pasta, whether or not cooked or stuffed (noodles, macaroni)", igst: 12, cgst: 6, sgst: 6 },
  { code: "1904", description: "Prepared foods obtained by swelling or roasting of cereals (cornflakes)", igst: 18, cgst: 9, sgst: 9 },
  { code: "1905", description: "Bread, pastry, cakes, biscuits and other bakers' wares", igst: 18, cgst: 9, sgst: 9 },
  // Chapter 21 — Miscellaneous edible preparations
  { code: "2101", description: "Extracts, essences and concentrates of coffee, tea or maté", igst: 18, cgst: 9, sgst: 9 },
  { code: "2103", description: "Sauces and preparations; mixed condiments; mustard flour", igst: 12, cgst: 6, sgst: 6 },
  { code: "2106", description: "Food preparations not elsewhere specified (protein concentrates, protein mixtures)", igst: 18, cgst: 9, sgst: 9 },
  // Chapter 22 — Beverages, spirits and vinegar
  { code: "2201", description: "Waters, including natural or artificial mineral waters, plain", igst: 0, cgst: 0, sgst: 0 },
  { code: "2202", description: "Waters, flavoured; other non-alcoholic beverages", igst: 18, cgst: 9, sgst: 9 },
  { code: "2203", description: "Beer made from malt", igst: 28, cgst: 14, sgst: 14, cess: 100 },
  { code: "2208", description: "Undenatured ethyl alcohol; spirits, liqueurs", igst: 28, cgst: 14, sgst: 14, cess: 150 },
  { code: "2209", description: "Vinegar and substitutes for vinegar obtained from acetic acid", igst: 5, cgst: 2.5, sgst: 2.5 },
  // Chapter 24 — Tobacco
  { code: "2401", description: "Unmanufactured tobacco; tobacco refuse", igst: 28, cgst: 14, sgst: 14, cess: 71 },
  { code: "2402", description: "Cigars, cheroots, cigarillos and cigarettes", igst: 28, cgst: 14, sgst: 14, cess: 290 },
  // Chapter 27 — Mineral fuels
  { code: "2701", description: "Coal; briquettes, ovoids and similar solid fuels manufactured from coal", igst: 5, cgst: 2.5, sgst: 2.5 },
  { code: "2709", description: "Petroleum oils and oils obtained from bituminous minerals, crude", igst: 0, cgst: 0, sgst: 0 },
  { code: "2710", description: "Petroleum oils (other than crude); preparations therefrom (petrol, diesel, aviation fuel)", igst: 0, cgst: 0, sgst: 0 },
  { code: "2711", description: "Petroleum gas and other gaseous hydrocarbons (LPG, CNG)", igst: 5, cgst: 2.5, sgst: 2.5 },
  // Chapter 28 — Inorganic chemicals
  { code: "2801", description: "Fluorine, chlorine, bromine and iodine", igst: 12, cgst: 6, sgst: 6 },
  { code: "2804", description: "Hydrogen, rare gases and other non-metals (nitrogen, oxygen)", igst: 12, cgst: 6, sgst: 6 },
  // Chapter 29 — Organic chemicals
  { code: "2901", description: "Acyclic hydrocarbons (ethylene, propylene, butylene)", igst: 18, cgst: 9, sgst: 9 },
  { code: "2936", description: "Vitamins and their derivatives", igst: 12, cgst: 6, sgst: 6 },
  // Chapter 30 — Pharmaceutical products
  { code: "3001", description: "Glands and other organs for organo-therapeutic uses", igst: 5, cgst: 2.5, sgst: 2.5 },
  { code: "3002", description: "Human blood; animal blood for therapeutic uses; vaccines, toxins", igst: 5, cgst: 2.5, sgst: 2.5 },
  { code: "3003", description: "Medicaments for therapeutic or prophylactic uses (not in dosage)", igst: 12, cgst: 6, sgst: 6 },
  { code: "3004", description: "Medicaments in dosage form (tablets, capsules, injections)", igst: 12, cgst: 6, sgst: 6 },
  { code: "3005", description: "Wadding, gauze, bandages, adhesive dressings for medical use", igst: 12, cgst: 6, sgst: 6 },
  { code: "3006", description: "Pharmaceutical goods (sterile surgical catgut, dental cements)", igst: 12, cgst: 6, sgst: 6 },
  // Chapter 33 — Essential oils, cosmetics
  { code: "3301", description: "Essential oils and resinoids; perfumery, cosmetic preparations", igst: 18, cgst: 9, sgst: 9 },
  { code: "3303", description: "Perfumes and toilet waters", igst: 28, cgst: 14, sgst: 14 },
  { code: "3304", description: "Beauty or make-up preparations; skin-care preparations (creams, sunscreens)", igst: 18, cgst: 9, sgst: 9 },
  { code: "3305", description: "Preparations for use on the hair (shampoos, hair conditioners)", igst: 28, cgst: 14, sgst: 14 },
  { code: "3306", description: "Preparations for oral or dental hygiene (toothpaste, mouthwash)", igst: 18, cgst: 9, sgst: 9 },
  { code: "3307", description: "Shaving preparations, personal deodorants, bath preparations", igst: 28, cgst: 14, sgst: 14 },
  // Chapter 34 — Soap
  { code: "3401", description: "Soap; organic surface-active products for use as soap", igst: 18, cgst: 9, sgst: 9 },
  { code: "3402", description: "Organic surface-active agents (detergents)", igst: 18, cgst: 9, sgst: 9 },
  // Chapter 38 — Miscellaneous chemical products
  { code: "3808", description: "Insecticides, rodenticides, fungicides, herbicides", igst: 18, cgst: 9, sgst: 9 },
  { code: "3822", description: "Diagnostic or laboratory reagents on a backing; certified reference materials", igst: 12, cgst: 6, sgst: 6 },
  // Chapter 39 — Plastics
  { code: "3901", description: "Polymers of ethylene, in primary forms", igst: 18, cgst: 9, sgst: 9 },
  { code: "3920", description: "Other plates, sheets, film, foil and strip, of plastics, non-cellular", igst: 18, cgst: 9, sgst: 9 },
  { code: "3923", description: "Articles for conveyance or packing of goods, of plastics (bags, boxes, crates)", igst: 18, cgst: 9, sgst: 9 },
  // Chapter 40 — Rubber
  { code: "4011", description: "New pneumatic tyres, of rubber", igst: 28, cgst: 14, sgst: 14 },
  { code: "4016", description: "Other articles of vulcanised rubber (erasers, rubber bands)", igst: 18, cgst: 9, sgst: 9 },
  // Chapter 44 — Wood and articles of wood
  { code: "4401", description: "Fuel wood, in logs, billets, twigs, faggots or similar forms", igst: 0, cgst: 0, sgst: 0 },
  { code: "4407", description: "Wood sawn or chipped lengthwise, sliced or peeled", igst: 12, cgst: 6, sgst: 6 },
  { code: "4418", description: "Builders' joinery and carpentry of wood (doors, windows, staircases)", igst: 12, cgst: 6, sgst: 6 },
  // Chapter 47-49 — Paper
  { code: "4801", description: "Newsprint, in rolls or sheets", igst: 5, cgst: 2.5, sgst: 2.5 },
  { code: "4802", description: "Uncoated paper and paperboard for writing, printing or other graphic purposes", igst: 12, cgst: 6, sgst: 6 },
  { code: "4820", description: "Registers, account books, notebooks, diaries, exercise books", igst: 12, cgst: 6, sgst: 6 },
  { code: "4901", description: "Printed books, brochures, leaflets and similar printed matter", igst: 0, cgst: 0, sgst: 0 },
  { code: "4902", description: "Newspapers, journals and periodicals, whether illustrated", igst: 0, cgst: 0, sgst: 0 },
  { code: "4911", description: "Other printed matter, including printed pictures and photographs", igst: 12, cgst: 6, sgst: 6 },
  // Chapter 50-63 — Textiles
  { code: "5101", description: "Wool, not carded or combed", igst: 5, cgst: 2.5, sgst: 2.5 },
  { code: "5201", description: "Cotton, not carded or combed", igst: 0, cgst: 0, sgst: 0 },
  { code: "5208", description: "Woven fabrics of cotton, >= 85% cotton, weighing <= 200 g/m2", igst: 5, cgst: 2.5, sgst: 2.5 },
  { code: "5407", description: "Woven fabrics of synthetic filament yarn", igst: 12, cgst: 6, sgst: 6 },
  { code: "6101", description: "Men's or boys' overcoats, car-coats, anoraks, of knitted fabric", igst: 12, cgst: 6, sgst: 6 },
  { code: "6104", description: "Women's suits, skirts, dresses, of knitted or crocheted fabric", igst: 12, cgst: 6, sgst: 6 },
  { code: "6109", description: "T-shirts, singlets and other vests of knitted or crocheted fabric", igst: 12, cgst: 6, sgst: 6 },
  { code: "6110", description: "Jerseys, pullovers, sweatshirts, waistcoats, similar articles, knitted", igst: 12, cgst: 6, sgst: 6 },
  { code: "6201", description: "Men's or boys' overcoats, raincoats, car-coats, anoraks (woven)", igst: 12, cgst: 6, sgst: 6 },
  { code: "6203", description: "Men's or boys' suits, jackets, trousers of woven fabric", igst: 12, cgst: 6, sgst: 6 },
  { code: "6204", description: "Women's suits, jackets, skirts, trousers of woven fabric", igst: 12, cgst: 6, sgst: 6 },
  { code: "6301", description: "Blankets and travelling rugs", igst: 12, cgst: 6, sgst: 6 },
  { code: "6302", description: "Bed linen, table linen, toilet linen and kitchen linen", igst: 12, cgst: 6, sgst: 6 },
  // Chapter 64 — Footwear
  { code: "6401", description: "Waterproof footwear with outer soles and uppers of rubber or plastics", igst: 18, cgst: 9, sgst: 9 },
  { code: "6402", description: "Other footwear with outer soles and uppers of rubber or plastics", igst: 18, cgst: 9, sgst: 9 },
  { code: "6403", description: "Footwear with outer soles of rubber, plastics and uppers of leather", igst: 18, cgst: 9, sgst: 9 },
  { code: "6404", description: "Footwear with outer soles of rubber or plastics and uppers of textile", igst: 18, cgst: 9, sgst: 9 },
  // Chapter 68-70 — Stone, ceramics, glass
  { code: "6802", description: "Worked monumental or building stone (granite, marble, slate)", igst: 18, cgst: 9, sgst: 9 },
  { code: "6810", description: "Articles of cement, concrete or artificial stone", igst: 18, cgst: 9, sgst: 9 },
  { code: "6901", description: "Bricks, blocks, tiles and other ceramic constructional goods", igst: 5, cgst: 2.5, sgst: 2.5 },
  { code: "6907", description: "Ceramic flags and paving, hearth or wall tiles", igst: 28, cgst: 14, sgst: 14 },
  { code: "7010", description: "Carboys, bottles, flasks, jars, pots, ampoules of glass", igst: 18, cgst: 9, sgst: 9 },
  { code: "7013", description: "Glassware of a kind used for table, kitchen, toilet or office purposes", igst: 18, cgst: 9, sgst: 9 },
  // Chapter 71 — Gems and jewellery
  { code: "7101", description: "Pearls, natural or cultured, whether or not worked or graded", igst: 3, cgst: 1.5, sgst: 1.5 },
  { code: "7102", description: "Diamonds, whether or not worked, not mounted or set", igst: 0.25, cgst: 0.125, sgst: 0.125 },
  { code: "7103", description: "Precious stones other than diamonds (rubies, sapphires, emeralds)", igst: 0.25, cgst: 0.125, sgst: 0.125 },
  { code: "7108", description: "Gold (including gold plated with platinum) unwrought", igst: 3, cgst: 1.5, sgst: 1.5 },
  { code: "7113", description: "Articles of jewellery and parts thereof, of precious metal", igst: 3, cgst: 1.5, sgst: 1.5 },
  // Chapter 72-83 — Metals
  { code: "7201", description: "Pig iron and spiegeleisen in pigs, blocks or other primary forms", igst: 18, cgst: 9, sgst: 9 },
  { code: "7207", description: "Semi-finished products of iron or non-alloy steel", igst: 18, cgst: 9, sgst: 9 },
  { code: "7208", description: "Flat-rolled products of iron or non-alloy steel, hot-rolled", igst: 18, cgst: 9, sgst: 9 },
  { code: "7210", description: "Flat-rolled products of iron or non-alloy steel, clad, plated or coated", igst: 18, cgst: 9, sgst: 9 },
  { code: "7214", description: "Bars and rods of iron or non-alloy steel, hot-forged or hot-rolled", igst: 18, cgst: 9, sgst: 9 },
  { code: "7217", description: "Wire of iron or non-alloy steel", igst: 18, cgst: 9, sgst: 9 },
  { code: "7302", description: "Railway or tramway track construction material of iron or steel (rails)", igst: 12, cgst: 6, sgst: 6 },
  { code: "7308", description: "Structures and parts of structures of iron or steel (bridges, doors, windows)", igst: 18, cgst: 9, sgst: 9 },
  { code: "7312", description: "Stranded wire, ropes, cables, plaited bands and slings of iron or steel", igst: 18, cgst: 9, sgst: 9 },
  { code: "7323", description: "Table, kitchen or other household articles of iron or steel", igst: 12, cgst: 6, sgst: 6 },
  { code: "7407", description: "Copper bars, rods and profiles", igst: 18, cgst: 9, sgst: 9 },
  { code: "7608", description: "Aluminium tubes and pipes", igst: 18, cgst: 9, sgst: 9 },
  // Chapter 84 — Machinery
  { code: "8408", description: "Compression-ignition internal combustion piston engines (diesel engines)", igst: 28, cgst: 14, sgst: 14 },
  { code: "8409", description: "Parts suitable for use solely or principally with engines of heading 8407 or 8408", igst: 28, cgst: 14, sgst: 14 },
  { code: "8414", description: "Air or vacuum pumps, air or other gas compressors and fans", igst: 18, cgst: 9, sgst: 9 },
  { code: "8415", description: "Air conditioning machines (window/split AC units)", igst: 28, cgst: 14, sgst: 14 },
  { code: "8418", description: "Refrigerators, freezers and other refrigerating or freezing equipment", igst: 18, cgst: 9, sgst: 9 },
  { code: "8422", description: "Dish washing machines; machinery for cleaning or drying bottles or containers", igst: 28, cgst: 14, sgst: 14 },
  { code: "8450", description: "Household or laundry-type washing machines", igst: 28, cgst: 14, sgst: 14 },
  { code: "8469", description: "Typewriters other than printers; word-processing machines", igst: 18, cgst: 9, sgst: 9 },
  { code: "8471", description: "Automatic data processing machines (computers, laptops, servers)", igst: 18, cgst: 9, sgst: 9 },
  { code: "8472", description: "Other office machines (photocopying, fax machines)", igst: 18, cgst: 9, sgst: 9 },
  { code: "8473", description: "Parts and accessories of computers and office machines", igst: 18, cgst: 9, sgst: 9 },
  { code: "8481", description: "Taps, cocks, valves and similar appliances for pipes or tanks", igst: 18, cgst: 9, sgst: 9 },
  { code: "8501", description: "Electric motors and generators (excluding generating sets)", igst: 18, cgst: 9, sgst: 9 },
  { code: "8502", description: "Electric generating sets and rotary converters", igst: 18, cgst: 9, sgst: 9 },
  { code: "8504", description: "Electrical transformers, static converters (UPS) and inductors", igst: 18, cgst: 9, sgst: 9 },
  { code: "8507", description: "Electric accumulators/batteries, including separators (Li-ion, lead-acid)", igst: 18, cgst: 9, sgst: 9 },
  { code: "8516", description: "Electric instantaneous or storage water heaters; hair dryers, flat irons", igst: 28, cgst: 14, sgst: 14 },
  // Chapter 85 — Electrical equipment
  { code: "8517", description: "Telephone sets; smartphones and mobile phones", igst: 18, cgst: 9, sgst: 9 },
  { code: "8518", description: "Microphones, loudspeakers, headphones, audio amplifiers", igst: 18, cgst: 9, sgst: 9 },
  { code: "8519", description: "Sound recording or reproducing apparatus (turntables, cassette players)", igst: 18, cgst: 9, sgst: 9 },
  { code: "8521", description: "Video recording or reproducing apparatus (set-top boxes, DVRs)", igst: 18, cgst: 9, sgst: 9 },
  { code: "8523", description: "Discs, tapes, solid-state non-volatile storage devices for recording (SSD, USB)", igst: 18, cgst: 9, sgst: 9 },
  { code: "8524", description: "Flat panel display modules", igst: 18, cgst: 9, sgst: 9 },
  { code: "8525", description: "Transmission apparatus for radio-broadcasting or TV; cameras", igst: 18, cgst: 9, sgst: 9 },
  { code: "8528", description: "Television sets, monitors and projectors", igst: 28, cgst: 14, sgst: 14 },
  { code: "8536", description: "Electrical apparatus for switching or protecting electrical circuits (switches, fuses)", igst: 18, cgst: 9, sgst: 9 },
  { code: "8537", description: "Boards, panels, consoles, desks for electrical control", igst: 18, cgst: 9, sgst: 9 },
  { code: "8544", description: "Insulated wire, cable and other insulated electric conductors", igst: 18, cgst: 9, sgst: 9 },
  // Chapter 87 — Vehicles
  { code: "8703", description: "Motor cars and other motor vehicles principally for transport of persons (cars, SUVs)", igst: 28, cgst: 14, sgst: 14, cess: 20 },
  { code: "8704", description: "Motor vehicles for the transport of goods (trucks)", igst: 28, cgst: 14, sgst: 14, cess: 3 },
  { code: "8706", description: "Chassis fitted with engines, for motor vehicles", igst: 28, cgst: 14, sgst: 14 },
  { code: "8711", description: "Motorcycles (including mopeds) and cycles fitted with auxiliary motor", igst: 28, cgst: 14, sgst: 14, cess: 3 },
  { code: "8714", description: "Parts and accessories for motorcycles (chapter 8711)", igst: 28, cgst: 14, sgst: 14 },
  { code: "8716", description: "Trailers and semi-trailers; other vehicles, not mechanically propelled", igst: 18, cgst: 9, sgst: 9 },
  // Chapter 90 — Optical instruments
  { code: "9006", description: "Photographic cameras; flash apparatus; flash bulbs", igst: 18, cgst: 9, sgst: 9 },
  { code: "9018", description: "Instruments and appliances for medical or surgical use (stethoscopes, syringes)", igst: 12, cgst: 6, sgst: 6 },
  { code: "9021", description: "Orthopaedic appliances; splints and other fracture appliances; hearing aids", igst: 12, cgst: 6, sgst: 6 },
  { code: "9025", description: "Hydrometers, thermometers, pyrometers, barometers", igst: 18, cgst: 9, sgst: 9 },
  // Chapter 94 — Furniture
  { code: "9401", description: "Seats (chairs, sofas, car seats) other than those of heading 9402", igst: 18, cgst: 9, sgst: 9 },
  { code: "9403", description: "Other furniture and parts thereof (beds, wardrobes, office furniture)", igst: 18, cgst: 9, sgst: 9 },
  { code: "9405", description: "Lamps and lighting fittings; illuminated signs; LED lamps", igst: 12, cgst: 6, sgst: 6 },
  { code: "9406", description: "Prefabricated buildings (modular kitchens, pre-fab homes)", igst: 18, cgst: 9, sgst: 9 },
  // Chapter 95 — Toys, games
  { code: "9503", description: "Tricycles, scooters, pedal cars; dolls, other toys; puzzles", igst: 12, cgst: 6, sgst: 6 },
  { code: "9504", description: "Video game consoles and machines; billiard tables; casino games", igst: 28, cgst: 14, sgst: 14 },
  // Chapter 96 — Miscellaneous
  { code: "9601", description: "Worked ivory, bone, tortoise-shell, horn, antlers, coral, mother-of-pearl and articles thereof", igst: 12, cgst: 6, sgst: 6 },
  { code: "9603", description: "Brooms, brushes, paint brushes, mops and feather dusters", igst: 12, cgst: 6, sgst: 6 },
  { code: "9608", description: "Ball point pens; felt tipped and other porous-tipped pens; ink cartridges", igst: 18, cgst: 9, sgst: 9 },
  { code: "9619", description: "Sanitary towels (pads) and tampons, napkins and napkin liners", igst: 0, cgst: 0, sgst: 0 },
  // Services HSN / SAC codes
  { code: "9954", description: "Construction services (residential, commercial, civil)", igst: 18, cgst: 9, sgst: 9 },
  { code: "9961", description: "Wholesale trade services", igst: 18, cgst: 9, sgst: 9 },
  { code: "9971", description: "Financial and related services", igst: 18, cgst: 9, sgst: 9 },
  { code: "9972", description: "Real estate services", igst: 18, cgst: 9, sgst: 9 },
  { code: "9982", description: "Legal and accounting services", igst: 18, cgst: 9, sgst: 9 },
  { code: "9983", description: "Other professional, technical and business services (IT, consulting)", igst: 18, cgst: 9, sgst: 9 },
  { code: "9984", description: "Telecommunications, broadcasting and information supply services", igst: 18, cgst: 9, sgst: 9 },
  { code: "9985", description: "Support services (cleaning, security, courier)", igst: 18, cgst: 9, sgst: 9 },
  { code: "9986", description: "Support services to agriculture, hunting, forestry", igst: 0, cgst: 0, sgst: 0 },
  { code: "9987", description: "Maintenance, repair and installation services", igst: 18, cgst: 9, sgst: 9 },
  { code: "9988", description: "Manufacturing services on physical inputs owned by others", igst: 18, cgst: 9, sgst: 9 },
  { code: "9992", description: "Education services", igst: 0, cgst: 0, sgst: 0 },
  { code: "9993", description: "Human health and social care services", igst: 0, cgst: 0, sgst: 0 },
  { code: "9994", description: "Sewage and waste collection, treatment and disposal services", igst: 0, cgst: 0, sgst: 0 },
  { code: "9995", description: "Services of membership organisations", igst: 18, cgst: 9, sgst: 9 },
  { code: "9996", description: "Recreational, cultural and sporting services", igst: 18, cgst: 9, sgst: 9 },
  { code: "9997", description: "Other services", igst: 18, cgst: 9, sgst: 9 },
  { code: "9998", description: "Domestic services", igst: 0, cgst: 0, sgst: 0 },
  { code: "9999", description: "Services provided by extraterritorial organisations and bodies", igst: 0, cgst: 0, sgst: 0 },
];

const HSN_MAP = new Map<string, HSNEntry>(HSN_DATA.map(e => [e.code, e]));

export function lookupHSN(code: string): HSNEntry | null {
  const trimmed = code.trim().replace(/^0+(?=\d{4,})/, "");
  if (HSN_MAP.has(trimmed)) return HSN_MAP.get(trimmed)!;
  if (trimmed.length > 4 && HSN_MAP.has(trimmed.slice(0, 4))) return HSN_MAP.get(trimmed.slice(0, 4))!;
  if (trimmed.length > 2 && HSN_MAP.has(trimmed.slice(0, 2))) return HSN_MAP.get(trimmed.slice(0, 2))!;
  return null;
}

export function searchHSN(query: string): HSNEntry[] {
  const q = query.toLowerCase();
  return HSN_DATA.filter(
    e => e.description.toLowerCase().includes(q) || e.code.startsWith(q)
  ).slice(0, 20);
}
