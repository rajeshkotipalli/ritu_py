/*
 * Catalogue. Names, prices, ingredients and brewing figures are sample
 * content. Replace them with your real product details before launch.
 *
 * scene: [image, x, y, size, rotation, layer, blur]
 *   x, y and size are measured in tin heights from the centre of the tin.
 *   layer: 0 sits behind the tin, 1 in front of it.
 */
RITU.blends = [
  {
    id: 'vasanta', name: 'Vasanta', hindi: 'वसन्त', season: 'Spring',
    from: [3, 15], months: 'Mid-March to mid-May',
    title: 'Rose and saffron', family: 'Black', flavour: 'floral', caffeine: 'Medium',
    leaf: 'Darjeeling first flush', icon: 'rose',
    line: 'The first flush, the first flowers.',
    summary: 'A light spring-picked Darjeeling with whole rose petals and a few threads of saffron. Bright in the cup, soft at the end.',
    tasting: ['Fresh rose', 'Honeyed saffron', 'Crisp young leaf'],
    pairs: 'Shrikhand, almond biscuits or a quiet morning.',
    ingredients: [
      ['black-leaf', 'Darjeeling leaf', 'The spring picking, light and brisk.'],
      ['petal-1', 'Rose petals', 'Dried whole, for scent without sharpness.'],
      ['saffron', 'Saffron', 'A few threads per tin give warmth and a gold tint.']
    ],
    price: { 50: 420, 100: 690, 250: 1520 },
    brew: { temp: 90, mins: 3, grams: 2, iced: 'Steep 5 g in 500 ml of cold water in the fridge for 6 hours.' },
    liquor: '#c8622c',
    theme: { c1: '#cf2f58', c2: '#6d0d2a', c3: '#2b0311', ink: '#fff2ea', accent: '#ffd8a8', on: '#3d0718', tin: '#a5133b', tinInk: '#fff1de', foil: '#e8bd74' },
    weather: { kind: 'sprite', sprites: ['petal-1', 'petal-2'], count: 16, size: [14, 34], vy: 26, vx: 16 },
    scene: [
      ['rose', -0.66, 0.19, 0.50, -8, 0], ['rose-blush', 0.63, -0.22, 0.36, 12, 0],
      ['rose-leaf', 0.80, 0.07, 0.34, 28, 0], ['bud', -0.50, -0.34, 0.31, -24, 0],
      ['petal-1', 0.46, 0.30, 0.21, 18, 1], ['petal-2', -0.30, 0.45, 0.24, -12, 1],
      ['saffron', 0.55, 0.46, 0.29, 8, 1], ['petal-2', -0.93, -0.36, 0.15, 40, 0, 2],
      ['rose', -1.34, 0.56, 0.62, 20, 1, 6], ['petal-1', 1.12, -0.46, 0.19, -30, 1, 3]
    ]
  },
  {
    id: 'grishma', name: 'Grishma', hindi: 'ग्रीष्म', season: 'Summer',
    from: [5, 15], months: 'Mid-May to mid-July',
    title: 'Lemon and mint', family: 'Green', flavour: 'citrus', caffeine: 'Low',
    leaf: 'Nilgiri green', icon: 'lemon',
    line: 'Made to be poured over ice.',
    summary: 'Nilgiri green leaf with lemon peel and spearmint. Brew it hot and chill it, or leave it overnight in the fridge.',
    tasting: ['Lemon peel', 'Cool spearmint', 'Clean green finish'],
    pairs: 'Cucumber chaat, melon, long afternoons.',
    ingredients: [
      ['green-leaf', 'Nilgiri green leaf', 'Hill-grown and gently dried.'],
      ['lemon', 'Lemon peel', 'Sharp, bright and a little sweet.'],
      ['mint-leaf', 'Spearmint', 'The cooling note that lingers.']
    ],
    price: { 50: 260, 100: 420, 250: 930 },
    brew: { temp: 80, mins: 2.5, grams: 2, iced: 'Steep 6 g in 500 ml of cold water in the fridge for 6 hours. Serve over ice with a lemon slice.' },
    liquor: '#c9cf4a',
    theme: { c1: '#1b9db3', c2: '#075a76', c3: '#022a3d', ink: '#effcff', accent: '#ffe66d', on: '#05303f', tin: '#0b6c87', tinInk: '#fbf6e4', foil: '#e8c57c' },
    weather: { kind: 'sprite', sprites: ['drop'], count: 18, size: [6, 22], vy: -34, vx: 4 },
    scene: [
      ['lemon', -0.60, -0.17, 0.39, -14, 0], ['mint', -0.74, 0.22, 0.46, -22, 0],
      ['lemon-2', 0.62, 0.23, 0.42, 16, 0], ['ice-2', 0.52, -0.35, 0.24, 22, 0],
      ['ice-1', -0.41, 0.40, 0.28, -10, 1], ['mint-leaf', 0.36, 0.47, 0.23, 48, 1],
      ['drop', 0.84, -0.08, 0.10, 0, 0], ['drop', -0.33, -0.46, 0.08, 0, 1],
      ['orange', -1.36, 0.54, 0.56, 12, 1, 6], ['mint-leaf', 1.12, -0.44, 0.24, -50, 1, 3]
    ]
  },
  {
    id: 'varsha', name: 'Varsha', hindi: 'वर्षा', season: 'Monsoon',
    from: [7, 15], months: 'Mid-July to mid-September',
    title: 'Tulsi and ginger', family: 'Herbal', flavour: 'herbal', caffeine: 'None',
    leaf: 'Whole tulsi leaf', icon: 'tulsi',
    line: 'For the sound of rain on the window.',
    summary: 'Whole tulsi leaf with slices of dried ginger. Peppery, green and warming, with no tea leaf and so no caffeine.',
    tasting: ['Clove-like tulsi', 'Ginger heat', 'Wet garden green'],
    pairs: 'Pakoras, roasted corn, an open balcony door.',
    ingredients: [
      ['tulsi', 'Tulsi', 'Holy basil, dried leaf and flower.'],
      ['ginger', 'Ginger', 'Sliced and dried for a steady heat.']
    ],
    price: { 50: 240, 100: 390, 250: 860 },
    brew: { temp: 100, mins: 5, grams: 2, iced: 'Brew at double strength for 5 minutes, then pour over a full glass of ice.' },
    liquor: '#b99a35',
    theme: { c1: '#2f8d58', c2: '#0e4c2f', c3: '#031f10', ink: '#effbf0', accent: '#ecd48e', on: '#0a2a19', tin: '#15552f', tinInk: '#fbf3dc', foil: '#e3c075' },
    weather: { kind: 'rain', count: 110 },
    scene: [
      ['tulsi', -0.64, 0.02, 0.68, -14, 0], ['big-leaf', 0.66, -0.20, 0.50, 24, 0],
      ['green-leaf', 0.86, 0.20, 0.22, 36, 0], ['ginger', 0.54, 0.35, 0.42, -8, 1],
      ['leaf', -0.44, 0.43, 0.27, -52, 1], ['raindrop', 0.40, -0.43, 0.15, 8, 1],
      ['drop', -0.40, -0.34, 0.10, 0, 0], ['mint-leaf', -0.95, -0.32, 0.20, -40, 0, 2],
      ['big-leaf', -1.34, 0.56, 0.66, -35, 1, 6], ['leaf', 1.14, -0.46, 0.26, 60, 1, 3]
    ]
  },
  {
    id: 'sharad', name: 'Sharad', hindi: 'शरद्', season: 'Autumn',
    from: [9, 15], months: 'Mid-September to mid-November',
    title: 'Jasmine green', family: 'Green', flavour: 'floral', caffeine: 'Low',
    leaf: 'Jasmine-scented green', icon: 'jasmine',
    line: 'Clear skies and a pale gold cup.',
    summary: 'Green leaf scented with jasmine blossom until the flower is in every sip. Quiet, sweet and very clean.',
    tasting: ['Night jasmine', 'Sweet hay', 'Soft, dry finish'],
    pairs: 'Steamed rice cakes, pears, evening air.',
    ingredients: [
      ['pale-leaf', 'Green leaf', 'Delicate, so keep the water below boiling.'],
      ['jasmine', 'Jasmine blossom', 'Layered with the leaf to scent it.']
    ],
    price: { 50: 290, 100: 480, 250: 1060 },
    brew: { temp: 80, mins: 2.5, grams: 2, iced: 'Steep 6 g in 500 ml of cold water in the fridge for 8 hours.' },
    liquor: '#d9c15a',
    theme: { c1: '#fffbef', c2: '#f4e6c5', c3: '#dfc491', ink: '#2e2412', accent: '#2e2412', on: '#fff6e0', tin: '#f8f0da', tinInk: '#2a2113', foil: '#b78a3d' },
    weather: { kind: 'sprite', sprites: ['pale-petal'], count: 14, size: [12, 30], vy: 20, vx: 24 },
    scene: [
      ['jasmine', -0.58, -0.20, 0.38, -16, 0], ['pale-leaf', -0.76, 0.20, 0.34, -34, 0],
      ['bud', 0.64, -0.17, 0.44, 22, 0], ['jasmine-2', 0.56, 0.30, 0.39, 18, 1],
      ['pale-petal', -0.40, 0.40, 0.22, -20, 1], ['green-leaf', 0.36, -0.47, 0.18, 40, 0],
      ['bud', -0.92, -0.40, 0.22, -50, 0, 2], ['pale-petal', 0.88, 0.04, 0.12, 60, 0, 1],
      ['jasmine', -1.34, 0.55, 0.58, 14, 1, 6], ['pale-leaf', 1.14, -0.46, 0.25, 70, 1, 3]
    ]
  },
  {
    id: 'hemanta', name: 'Hemanta', hindi: 'हेमन्त', season: 'Pre-winter',
    from: [11, 15], months: 'Mid-November to mid-January',
    title: 'Cinnamon and cardamom', family: 'Black', flavour: 'spice', caffeine: 'High',
    leaf: 'Assam black', icon: 'cinnamon',
    line: 'A strong cup for cold mornings.',
    summary: 'Malty Assam with cinnamon bark, green cardamom, star anise and a little orange peel. It holds up well to milk.',
    tasting: ['Malt', 'Sweet cinnamon', 'Cardamom lift'],
    pairs: 'Gajar halwa, buttered toast, a heavy blanket.',
    ingredients: [
      ['black-leaf', 'Assam leaf', 'Full-bodied and malty.'],
      ['cinnamon', 'Cinnamon', 'Rolled bark, sweet and woody.'],
      ['cardamom', 'Green cardamom', 'Lightly crushed to open the pod.'],
      ['anise', 'Star anise', 'A single point of liquorice sweetness.'],
      ['orange', 'Orange peel', 'A bright edge under the spice.']
    ],
    price: { 50: 270, 100: 450, 250: 990 },
    brew: { temp: 100, mins: 4, grams: 2.5, iced: 'Brew at double strength for 4 minutes, sweeten while hot, then pour over ice.' },
    liquor: '#8d3a0f',
    theme: { c1: '#c96d22', c2: '#702a0b', c3: '#290c03', ink: '#fff1df', accent: '#ffd18c', on: '#3b1503', tin: '#8b3a12', tinInk: '#fff0d2', foil: '#e9bd70' },
    weather: { kind: 'ember', count: 38 },
    scene: [
      ['wood', -0.80, 0.54, 0.50, -10, 0], ['wood-2', 0.84, 0.52, 0.48, 14, 0],
      ['cinnamon', -0.52, -0.17, 0.45, -24, 0], ['anise', 0.57, -0.25, 0.33, 12, 0],
      ['cardamom', -0.31, 0.43, 0.20, -40, 1], ['cardamom-2', 0.42, 0.45, 0.21, 16, 1],
      ['cinnamon-2', 0.88, -0.02, 0.30, 36, 0], ['black-leaf', 0.30, -0.50, 0.16, 46, 1],
      ['anise', -1.30, 0.56, 0.50, 30, 1, 6], ['orange', -1.25, -0.55, 0.22, -18, 0, 2],
      ['cardamom', 1.14, -0.46, 0.20, 60, 1, 3]
    ]
  },
  {
    id: 'shishira', name: 'Shishira', hindi: 'शिशिर', season: 'Winter',
    from: [1, 15], months: 'Mid-January to mid-March',
    title: 'Butterfly pea and lavender', family: 'Herbal', flavour: 'floral', caffeine: 'None',
    leaf: 'Butterfly pea flower', icon: 'pea',
    line: 'Pours blue. Turns violet with lemon.',
    summary: 'Butterfly pea flower with lavender buds. A mild, caffeine-free infusion that changes colour when you add something sour.',
    tasting: ['Soft lavender', 'Earthy bloom', 'Round and mild'],
    pairs: 'Honey cake, late reading, an early night.',
    ingredients: [
      ['pea', 'Butterfly pea', 'The source of the deep blue colour.'],
      ['lavender', 'Lavender', 'Used sparingly so it stays gentle.']
    ],
    price: { 50: 320, 100: 520, 250: 1150 },
    brew: { temp: 95, mins: 5, grams: 1.5, iced: 'Brew 3 g in 200 ml for 5 minutes, pour over ice, then add lemon at the table.' },
    liquor: '#2d3fc4',
    theme: { c1: '#6b4bd0', c2: '#2f1b7c', c3: '#0f0733', ink: '#f2eeff', accent: '#dccbff', on: '#1c0e52', tin: '#33207d', tinInk: '#f6efdc', foil: '#dfbd7c' },
    weather: { kind: 'frost', count: 60 },
    scene: [
      ['lavender', -0.64, 0.04, 0.66, -18, 0], ['pea', 0.58, -0.22, 0.37, 18, 0],
      ['lavender', 0.76, 0.19, 0.52, 28, 0], ['pea', -0.50, -0.36, 0.23, -26, 0],
      ['violet-petal', -0.40, 0.42, 0.24, -18, 1], ['drop', 0.36, 0.45, 0.11, 0, 1],
      ['violet-petal', 0.40, 0.34, 0.17, 54, 1], ['pea', -1.32, 0.55, 0.56, 16, 1, 6],
      ['violet-petal', 1.12, -0.45, 0.20, -40, 1, 3], ['drop', -0.92, -0.30, 0.07, 0, 0, 1]
    ]
  }
];
