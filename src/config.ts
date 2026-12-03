// Owner settings. Everything marked PLACEHOLDER must be replaced before launch.
// The site URL lives in astro.config.mjs (`site`).

// WhatsApp number in international format, digits only (230 + number).
export const WHATSAPP_NUMBER = '23058150511';

export const BUSINESS = {
  name: 'NouZardin',
  phoneDisplay: '+230 5815 0511',
  hours: 'Mo-Sa 09:00-17:00', // PLACEHOLDER
};

// PLACEHOLDER: delivery areas and fees in MUR.
export const DELIVERY_AREAS = [
  { name: 'Port Louis', fee: 150 },
  { name: 'Plaines Wilhems', fee: 150 },
  { name: 'Moka', fee: 150 },
  { name: 'Pamplemousses', fee: 200 },
  { name: 'Rivière du Rempart', fee: 200 },
  { name: 'Flacq', fee: 250 },
  { name: 'Grand Port', fee: 250 },
  { name: 'Black River', fee: 250 },
  { name: 'Savanne', fee: 300 },
];

export const CATEGORIES = [
  'indoor-plants',
  'outdoor-plants',
  'pots',
  'soil-fertiliser',
  'tools',
  'bundles',
] as const;
export type Category = (typeof CATEGORIES)[number];
