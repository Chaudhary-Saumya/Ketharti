// All editable content lives here.
export const company = {
  name: 'Ketharti Ventures Pvt. Ltd.',
  email: 'info@kethartiventures.com',
  phone: '+91 99981 30623',
  whatsapp: '919998130623',
  address: ['At Sedrasan, Palanpur', 'Gujarat 385520', 'India'],
  hours: 'Monday to Saturday, 10:00 to 18:30 IST',
  // TODO: add real Instagram and LinkedIn profile URLs when ready.
  social: {
    whatsapp: 'https://wa.me/919998130623',
    instagram: '',
    linkedin: '',
  },
}

// Images: files in public/img. To use a real photo, drop it there and change the name.
export const img = (name) => window.__IMG?.[name] ?? `${import.meta.env.BASE_URL}img/${name}.jpg?v=5`

// Order matters: each category lights one arm of the logo mark.
export const categories = [
  {
    id: 'packaging', name: 'Packaging material', short: 'Packaging', image: 'jute',
    summary: 'Jute sacks, corrugated rolls and boxes, laminated rolls and flexible pouches for export.',
    products: [
      { name: 'Jute sacks and bags', image: 'jute', detail: 'Plain or printed hessian for produce, coffee and retail.' },
      { name: 'Corrugated rolls and boxes', image: 'corrugated', detail: 'Two-ply flute rolls and kraft shipping boxes for wrapping, packing and void protection.' },
      { name: 'Laminated rolls', image: 'laminated-rolls', detail: 'Multi-layer barrier film rolls for automated food, spice and retail packaging lines.' },
      { name: 'Flexible pouches', image: 'flexible-pouches', detail: 'Stand-up, zipper and barrier pouches in kraft, matte and foil finishes, plain or custom-printed.' },
    ],
  },
  {
    id: 'spices', name: 'Spices and vegetables', short: 'Spices', image: 'chilli',
    summary: 'Whole and ground spices, blended masalas, fresh onions and dehydrated powders, cleaned and packed for export.',
    products: [
      { name: 'Turmeric powder', image: 'turmeric', detail: 'Finely ground, with curcumin level stated per lot.' },
      { name: 'Red chilli powder', image: 'chilli', detail: 'Mild to hot grades, matched to your sample.' },
      { name: 'Cumin seed', image: 'cumin', detail: 'Machine-cleaned whole seed from Gujarat growing belts.' },
      { name: 'Green cardamom', image: 'cardamom', detail: 'Graded by pod size and colour.' },
      { name: 'Blended masalas', image: 'masala', detail: 'Custom and classic Indian spice blends, freshly milled and sealed for aroma.' },
      { name: 'Onion', image: 'onion', detail: 'Fresh export-grade red onions, cured, sorted and graded by bulb size.' },
      { name: 'Onion powder', image: 'onion-powder', detail: 'Dehydrated red or white onion milled to fine mesh for food manufacturing.' },
      { name: 'Garlic powder', image: 'garlic-powder', detail: 'Clean, free-flowing dehydrated garlic powder with strong natural aroma.' },
    ],
  },
  {
    id: 'agriculture', name: 'Agriculture products', short: 'Agriculture', image: 'wheat',
    summary: 'Grains, pulses, millets and oilseeds sourced at harvest and packed to order.',
    products: [
      { name: 'Wheat', image: 'wheat', detail: 'Milling wheat, cleaned and moisture-checked.' },
      { name: 'Rice', image: 'rice', detail: 'Long-grain basmati and non-basmati varieties.' },
      { name: 'Chickpeas', image: 'chickpea', detail: 'Kabuli and desi types, sized by count.' },
      { name: 'Groundnuts', image: 'groundnut', detail: 'Java and bold kernels, hand-picked and selected.' },
      { name: 'Pulses', image: 'pulses', detail: 'Cleaned and sorted Indian lentils including toor, moong, masoor and chana dal.' },
      { name: 'Millet', image: 'millet', detail: 'Export-grade pearl millet (bajra) and whole grain millets, machine-cleaned.' },
      { name: 'Maize', image: 'maize', detail: 'Dried yellow maize kernels suited for food, milling and feed applications.' },
    ],
  },
  {
    id: 'biodegradable', name: 'Biodegradable products', short: 'Biodegradable', image: 'areca',
    summary: 'Areca leaf tableware and plant-based compostable bags made for everyday commercial use.',
    products: [
      { name: 'Areca leaf plates', image: 'areca', detail: 'Pressed from fallen palm sheaths, round and square.' },
      { name: 'Compostable bags', image: 'compostable', detail: 'Plant-starch biodegradable carry bags and mailers, plain or custom-printed.' },
    ],
  },
  {
    id: 'handicraft', name: 'Handicraft products', short: 'Handicraft', image: 'basket',
    summary: 'Woven, printed and beaten by hand in workshops across India.',
    products: [
      { name: 'Coiled grass baskets', image: 'basket', detail: 'Storage and table baskets with dyed band patterns.' },
      { name: 'Block-printed textiles', image: 'blockprint', detail: 'Hand-stamped cotton by the metre or as table linen.' },
      { name: 'Hammered brassware', image: 'brass', detail: 'Bowls, trays and vessels with a hand-beaten finish.' },
    ],
  },
]

export const steps = [
  ['Enquiry', 'Tell us the product, quantity, packing and destination port.'],
  ['Sample', 'We send a sample and a written quotation for you to approve.'],
  ['Production', 'Your order is sourced, made and packed to the approved sample.'],
  ['Inspection', 'Goods are checked before loading, and you see photos of the lot.'],
  ['Shipment', 'We book freight and send the export documents for clearance.'],
]

export const documents = [
  ['Commercial invoice', 'The value, terms and parties of the sale.'],
  ['Packing list', 'Contents, weights and marks for every package.'],
  ['Bill of lading', 'The carrier’s receipt and title for sea cargo.'],
  ['Certificate of origin', 'Confirms the goods were produced in India.'],
  ['Phytosanitary certificate', 'Plant health clearance for farm produce and spices.'],
]
// sample answers: confirm before launch
export const faqs = [
  ['Can I order samples first?', 'Yes. We send a sample for approval before production. Courier charges are agreed with you beforehand.'],
  ['Can I mix products in one container?', 'In many cases, yes. Tell us the lines and quantities and we will confirm what can travel together.'],
  ['Which shipping terms do you quote?', 'Ask for FOB, CFR or CIF and name your destination port.'],
  ['Can you pack under my brand?', 'Send your artwork and pack sizes, and we will confirm what is possible for that product.'],
]

// Certificates page. For each one you actually hold: put the scan in public/certificates/,
// set `file` (e.g. 'certificates/iec.jpg') and `number`. DELETE the ones you do not hold.
export const certificates = [
  { id: 'iec', name: 'Import Export Code', short: 'IEC', issuer: 'Directorate General of Foreign Trade', about: 'The basic code an Indian business needs to export.', file: '', number: '' },
  { id: 'gst', name: 'GST registration', short: 'GST', issuer: 'Goods and Services Tax Department', about: 'Tax registration used on invoices and export filings.', file: '', number: '' },
  { id: 'udyam', name: 'Udyam registration', short: 'MSME', issuer: 'Ministry of MSME', about: 'Registration as a micro, small or medium enterprise.', file: '', number: '' },
  { id: 'fssai', name: 'FSSAI licence', short: 'FSSAI', issuer: 'Food Safety and Standards Authority of India', about: 'Licence for handling and exporting food products.', file: '', number: '' },
  { id: 'spices', name: 'Spice exporter registration', short: 'CRES', issuer: 'Spices Board India', about: 'Registration required to export spices.', file: '', number: '' },
  { id: 'apeda', name: 'APEDA membership', short: 'RCMC', issuer: 'Agricultural and Processed Food Products Export Development Authority', about: 'For exporting scheduled farm and processed food products.', file: '', number: '' },
]
