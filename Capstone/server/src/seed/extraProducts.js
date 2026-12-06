function buildExtraProducts(catBySlug) {
  return [
    {
      name: 'Aura Bluetooth Portable Speaker',
      slug: 'aura-bluetooth-portable-speaker',
      brand: 'Velora Acoustics',
      description:
        '360-degree omnidirectional portable speaker with IP67 dust and water resistance, 18-hour battery life, and deep bass passive radiators.',
      price: 4999,
      compareAtPrice: 5999,
      images: [
        'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1589003077984-894e133dabab?auto=format&fit=crop&w=900&q=80',
      ],
      categoryId: catBySlug['audio-tech'],
      stock: 20,
      variants: [
        { size: 'Compact', color: 'Forest Green', sku: 'VLR-SPK-GRN', stock: 10 },
        { size: 'Compact', color: 'Midnight Black', sku: 'VLR-SPK-BLK', stock: 10 },
      ],
      status: 'active',
      featured: true,
    },
    {
      name: 'Echo USB-C Studio Condenser Mic',
      slug: 'echo-usbc-studio-condenser-mic',
      brand: 'Velora Tech',
      description:
        'Cardioid studio USB-C condenser microphone with zero-latency headphone monitoring, gain dial, and weighted desk shock stand.',
      price: 6499,
      compareAtPrice: 7499,
      images: [
        'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=900&q=80',
      ],
      categoryId: catBySlug['audio-tech'],
      stock: 14,
      variants: [{ size: 'Desktop', color: 'Matte Black', sku: 'VLR-MIC-BLK', stock: 14 }],
      status: 'active',
      featured: false,
    },
    {
      name: 'MagCharge 3-in-1 Qi2 Dock',
      slug: 'magcharge-3in1-qi2-dock',
      brand: 'Velora Tech',
      description:
        'Foldable magnetic 15W Qi2 wireless charging station for smartphone, earbuds, and smartwatch with BIS-certified 30W Indian adapter.',
      price: 3499,
      compareAtPrice: null,
      images: [
        'https://images.unsplash.com/photo-1615526675159-e248c3021d3f?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=900&q=80',
      ],
      categoryId: catBySlug['audio-tech'],
      stock: 25,
      variants: [
        { size: '3-in-1', color: 'Titanium Grey', sku: 'VLR-CHG-GRY', stock: 15 },
        { size: '3-in-1', color: 'Chalk White', sku: 'VLR-CHG-WHT', stock: 10 },
      ],
      status: 'active',
      featured: false,
    },
    {
      name: 'Linen-Cotton Mandarin Collar Shirt',
      slug: 'linen-cotton-mandarin-collar-shirt',
      brand: 'Velora Atelier',
      description:
        'Breathable 55% European flax linen and 45% Indian combed cotton shirt tailored for humid Indian summers and smart-casual evenings.',
      price: 2499,
      compareAtPrice: 2999,
      images: [
        'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=900&q=80',
      ],
      categoryId: catBySlug['apparel'],
      stock: 28,
      variants: [
        { size: 'M', color: 'Ivory', sku: 'VLR-LN-M-IVR', stock: 10 },
        { size: 'L', color: 'Indigo', sku: 'VLR-LN-L-IND', stock: 10 },
        { size: 'XL', color: 'Indigo', sku: 'VLR-LN-XL-IND', stock: 8 },
      ],
      status: 'active',
      featured: true,
    },
    {
      name: 'Relaxed Chinos — Stretch Twill',
      slug: 'relaxed-chinos-stretch-twill',
      brand: 'Velora Atelier',
      description:
        'Tapered everyday chinos woven with 2% elastane cotton twill, concealed coin pocket, and enzyme-washed soft handfeel.',
      price: 2799,
      compareAtPrice: null,
      images: [
        'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=900&q=80',
      ],
      categoryId: catBySlug['apparel'],
      stock: 30,
      variants: [
        { size: '30', color: 'Olive', sku: 'VLR-CH-30-OLV', stock: 10 },
        { size: '32', color: 'Khaki', sku: 'VLR-CH-32-KHK', stock: 12 },
        { size: '34', color: 'Olive', sku: 'VLR-CH-34-OLV', stock: 8 },
      ],
      status: 'active',
      featured: false,
    },
    {
      name: 'All-Weather Technical Windbreaker',
      slug: 'all-weather-technical-windbreaker',
      brand: 'Velora Motion',
      description:
        'Packable DWR water-repellent ripstop shell with sealed seams, underarm vents, and reflective commuter trim.',
      price: 4299,
      compareAtPrice: 4999,
      images: [
        'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=80',
      ],
      categoryId: catBySlug['apparel'],
      stock: 16,
      variants: [
        { size: 'M', color: 'Deep Navy', sku: 'VLR-WB-M-NVY', stock: 8 },
        { size: 'L', color: 'Charcoal', sku: 'VLR-WB-L-CHR', stock: 8 },
      ],
      status: 'active',
      featured: false,
    },
    {
      name: 'Handcrafted Terracotta Table Planter Set',
      slug: 'handcrafted-terracotta-table-planter-set',
      brand: 'Velora Home',
      description:
        'Pair of breathable studio-crafted terracotta planters with drainage trays, shaped by artisans in Pondicherry for indoor greens.',
      price: 1499,
      compareAtPrice: 1899,
      images: [
        'https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1459411552884-841db9b3cc2a?auto=format&fit=crop&w=900&q=80',
      ],
      categoryId: catBySlug['home-living'],
      stock: 35,
      variants: [{ size: 'Set of 2', color: 'Natural Terracotta', sku: 'VLR-PL-TER', stock: 35 }],
      status: 'active',
      featured: false,
    },
    {
      name: 'Artisan Brass & Soy Scented Candle',
      slug: 'artisan-brass-soy-scented-candle',
      brand: 'Velora Home',
      description:
        'Hand-poured 100% natural soy wax candle housed in a reusable hammered brass vessel infused with Mysore sandalwood and cedarwood.',
      price: 1299,
      compareAtPrice: null,
      images: [
        'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1602874801007-bd458bb1b8b6?auto=format&fit=crop&w=900&q=80',
      ],
      categoryId: catBySlug['home-living'],
      stock: 40,
      variants: [
        { size: '250g', color: 'Sandalwood & Cedar', sku: 'VLR-CND-SND', stock: 22 },
        { size: '250g', color: 'Jasmine & Vetiver', sku: 'VLR-CND-JAS', stock: 18 },
      ],
      status: 'active',
      featured: false,
    },
    {
      name: 'Nomad Tech Organizer Pouch',
      slug: 'nomad-tech-organizer-pouch',
      brand: 'Velora Carry',
      description:
        'Accordion-style water-resistant cable, power-bank, SSD, and adapter organizer with elastic loops and quick-access magnetic slip pocket.',
      price: 1899,
      compareAtPrice: 2299,
      images: [
        'https://images.unsplash.com/photo-1581605405669-fcdf81165afa?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1547949003-9792a18a2601?auto=format&fit=crop&w=900&q=80',
      ],
      categoryId: catBySlug['carry-travel'],
      stock: 26,
      variants: [
        { size: 'Standard', color: 'Charcoal', sku: 'VLR-TP-CHR', stock: 14 },
        { size: 'Standard', color: 'Navy', sku: 'VLR-TP-NVY', stock: 12 },
      ],
      status: 'active',
      featured: false,
    },
    {
      name: 'AeroShield Laptop Sleeve',
      slug: 'aeroshield-laptop-sleeve',
      brand: 'Velora Carry',
      description:
        '360-degree corner-bumper protective sleeve lined with plush microfiber and recycled woven twill exterior.',
      price: 1599,
      compareAtPrice: null,
      images: [
        'https://images.unsplash.com/photo-1603302576837-37561b2e2302?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?auto=format&fit=crop&w=900&q=80',
      ],
      categoryId: catBySlug['carry-travel'],
      stock: 22,
      variants: [
        { size: '14-inch', color: 'Slate Grey', sku: 'VLR-LS-14G', stock: 12 },
        { size: '16-inch', color: 'Slate Grey', sku: 'VLR-LS-16G', stock: 10 },
      ],
      status: 'active',
      featured: false,
    },
    {
      name: 'ErgoFlow Aluminium Laptop Stand',
      slug: 'ergoflow-aluminium-laptop-stand',
      brand: 'Velora Workspace',
      description:
        'CNC-anodized unibody aluminum desk riser elevating laptops 15cm for posture alignment with silicone anti-slip pads and cable pass-through.',
      price: 2299,
      compareAtPrice: 2799,
      images: [
        'https://images.unsplash.com/photo-1527443195645-1133f7f28990?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?auto=format&fit=crop&w=900&q=80',
      ],
      categoryId: catBySlug['workspace'],
      stock: 24,
      variants: [
        { size: 'Universal', color: 'Space Grey', sku: 'VLR-LS-SPG', stock: 14 },
        { size: 'Universal', color: 'Silver', sku: 'VLR-LS-SLV', stock: 10 },
      ],
      status: 'active',
      featured: false,
    },
    {
      name: 'Precision Brass Pen & Dot-Grid Notebook Set',
      slug: 'precision-brass-pen-notebook-set',
      brand: 'Velora Workspace',
      description:
        'Balanced machined brass rollerball pen paired with a 120gsm Japanese-paper lay-flat A5 dot-grid journal.',
      price: 1999,
      compareAtPrice: null,
      images: [
        'https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=900&q=80',
      ],
      categoryId: catBySlug['workspace'],
      stock: 18,
      variants: [
        { size: 'A5 Set', color: 'Brushed Brass', sku: 'VLR-PN-BRS', stock: 10 },
        { size: 'A5 Set', color: 'Matte Black', sku: 'VLR-PN-BLK', stock: 8 },
      ],
      status: 'active',
      featured: false,
    },
  ];
}

module.exports = buildExtraProducts;
