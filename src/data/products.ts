import { rupees } from '../lib/money';

export type Category = 'tshirts' | 'skirts';
export type Style = 'oversized' | 'crop' | 'graphic' | 'custom' | 'pleated' | 'denim' | 'satin';

export const CATEGORIES: { id: Category; label: string; styles: { id: Style; label: string }[] }[] = [
  {
    id: 'tshirts',
    label: 'T-shirts',
    styles: [
      { id: 'oversized', label: 'Oversized' },
      { id: 'crop', label: 'Crop & baby tees' },
      { id: 'graphic', label: 'Graphic tees' },
      { id: 'custom', label: 'Design your own' },
    ],
  },
  {
    id: 'skirts',
    label: 'Midi skirts',
    styles: [
      { id: 'pleated', label: 'Pleated' },
      { id: 'denim', label: 'Denim' },
      { id: 'satin', label: 'Satin & slip' },
    ],
  },
];

export const SIZES = ['XS', 'S', 'M', 'L', 'XL'] as const;
export type Size = (typeof SIZES)[number];

export type TeeFit = 'oversized' | 'baby';
export type SkirtShape = 'pleated' | 'check' | 'denim-button' | 'denim-slit' | 'slip' | 'lace-slip';

/** Describes how to draw a product in SVG, so we need no image files. */
export type ArtSpec =
  | {
      kind: 'tee';
      fit: TeeFit;
      sleeve: 'half' | 'crop' | 'full';
      base: string;
      accent: string;
      detail?: 'ringer' | 'rib' | 'varsity' | 'bow';
    }
  | { kind: 'skirt'; shape: SkirtShape; base: string; accent: string };

export interface Product {
  id: string; // also the URL slug: /product/:id
  name: string;
  category: Category;
  style: Style;
  pricePaise: number;
  description: string;
  details: string[];
  /** Name of the product's own colour, offered as "Original" in the customizer. */
  colourName?: string;
  art: ArtSpec;
  isNew?: boolean;
  /** Fancy items may cost up to ₹699 customized; basic items stay at or under ₹650. */
  fancy?: boolean;
  /** The blank "Design Your Own Tee": its page opens the customizer directly. */
  isCustom?: boolean;
}

export const CUSTOM_TEE_ID = 'design-your-own-tee';

const KNEE = 'Knee-length midi: about 70 cm from waist to hem';

export const PRODUCTS: Product[] = [
  // ---------- T-shirts ----------
  {
    id: 'everyday-oversized-tee',
    name: 'Everyday Oversized Tee',
    category: 'tshirts',
    style: 'oversized',
    pricePaise: rupees(449),
    description: 'A heavyweight, drop-shoulder tee with a relaxed boxy fit. The base of every outfit.',
    details: ['Oversized boxy fit, drop shoulders', '100% cotton, 240 gsm', 'Ribbed crew neck'],
    colourName: 'Ivory',
    art: { kind: 'tee', fit: 'oversized', sleeve: 'half', base: '#f1ece2', accent: '#d8cfbf' },
  },
  {
    id: 'ringer-boxy-tee',
    name: 'Ringer Boxy Tee',
    category: 'tshirts',
    style: 'oversized',
    pricePaise: rupees(499),
    description: 'A retro ringer tee with contrast neck and sleeve bands, cut wide and boxy.',
    details: ['Boxy fit', 'Contrast ribbed bands', '100% cotton'],
    colourName: 'White',
    art: { kind: 'tee', fit: 'oversized', sleeve: 'half', base: '#fbfaf7', accent: '#23305a', detail: 'ringer' },
  },
  {
    id: 'ribbon-baby-tee',
    name: 'Ribbon Baby Tee',
    category: 'tshirts',
    style: 'crop',
    pricePaise: rupees(499),
    description: 'A fitted, cropped baby tee finished with a little satin bow at the neckline.',
    details: ['Slim cropped fit', 'Stretch cotton jersey', 'Satin bow detail'],
    colourName: 'Baby pink',
    art: { kind: 'tee', fit: 'baby', sleeve: 'crop', base: '#f7cfd6', accent: '#d9567a', detail: 'bow' },
    isNew: true,
  },
  {
    id: 'cropped-rib-tee',
    name: 'Cropped Rib Tee',
    category: 'tshirts',
    style: 'crop',
    pricePaise: rupees(399),
    description: 'A soft ribbed crop tee that pairs perfectly with high-waist midi skirts.',
    details: ['Fitted cropped length', 'Rib-knit cotton blend', 'Great with high-waist skirts'],
    colourName: 'Butter yellow',
    art: { kind: 'tee', fit: 'baby', sleeve: 'crop', base: '#f6e3a3', accent: '#e2c56c', detail: 'rib' },
  },
  {
    id: 'varsity-07-tee',
    name: 'Varsity 07 Graphic Tee',
    category: 'tshirts',
    style: 'graphic',
    pricePaise: rupees(529),
    description: 'Collegiate-style "07" print on a melange oversized tee.',
    details: ['Oversized fit', 'Puff-print varsity graphic', 'Cotton-poly melange'],
    colourName: 'Melange grey',
    art: { kind: 'tee', fit: 'oversized', sleeve: 'half', base: '#cfd0d6', accent: '#1f2b55', detail: 'varsity' },
    isNew: true,
  },
  {
    id: CUSTOM_TEE_ID,
    name: 'Design Your Own Tee',
    category: 'tshirts',
    style: 'custom',
    pricePaise: rupees(449),
    description: 'A blank oversized tee: pick the colour, sleeves, design and your own text.',
    details: ['Oversized boxy fit', '100% cotton', 'Printed to order (demo)'],
    art: { kind: 'tee', fit: 'oversized', sleeve: 'half', base: '#f7f6f2', accent: '#2a2540' },
    isCustom: true,
  },

  // ---------- Midi skirts (all knee-length) ----------
  {
    id: 'pleated-tennis-midi',
    name: 'Pleated Tennis Midi Skirt',
    category: 'skirts',
    style: 'pleated',
    pricePaise: rupees(579),
    description: 'Crisp knife pleats in a soft lilac, lengthened to a flattering knee-length midi.',
    details: [KNEE, 'Knife pleats, high waist', 'Hidden side zip'],
    colourName: 'Lilac',
    art: { kind: 'skirt', shape: 'pleated', base: '#cfc5ee', accent: '#a99bd6' },
  },
  {
    id: 'check-pleated-midi',
    name: 'Check Pleated Midi Skirt',
    category: 'skirts',
    style: 'pleated',
    pricePaise: rupees(629),
    description: 'A preppy check pleated midi, the classic school-style look.',
    details: [KNEE, 'Woven check, pressed pleats', 'Fully lined'],
    colourName: 'Grey check',
    art: { kind: 'skirt', shape: 'check', base: '#b9bcc6', accent: '#2d3560' },
    isNew: true,
    fancy: true,
  },
  {
    id: 'denim-button-midi',
    name: 'Button-Front Denim Midi',
    category: 'skirts',
    style: 'denim',
    pricePaise: rupees(549),
    description: 'Mid-wash denim with a full button front and gold topstitching.',
    details: [KNEE, 'A-line, button front', 'Cotton denim'],
    colourName: 'Mid wash',
    art: { kind: 'skirt', shape: 'denim-button', base: '#5d80b3', accent: '#e9b44c' },
  },
  {
    id: 'front-slit-denim-midi',
    name: 'Front-Slit Denim Midi',
    category: 'skirts',
    style: 'denim',
    pricePaise: rupees(579),
    description: 'A straight light-wash denim midi with a front slit for easy movement.',
    details: [KNEE, 'Straight cut, front slit', 'Stretch denim'],
    colourName: 'Light wash',
    art: { kind: 'skirt', shape: 'denim-slit', base: '#9fbadc', accent: '#e9b44c' },
  },
  {
    id: 'satin-slip-midi',
    name: 'Satin Slip Midi Skirt',
    category: 'skirts',
    style: 'satin',
    pricePaise: rupees(579),
    description: 'A glossy bias-cut satin slip skirt that drapes and swishes as you walk.',
    details: [KNEE, 'Bias cut, elastic waist', 'Satin finish'],
    colourName: 'Champagne',
    art: { kind: 'skirt', shape: 'slip', base: '#e6d2b0', accent: '#f6ead6' },
  },
  {
    id: 'lace-trim-slip-midi',
    name: 'Lace-Trim Slip Midi',
    category: 'skirts',
    style: 'satin',
    pricePaise: rupees(629),
    description: 'A dusty-pink satin slip midi with a scalloped lace hem and a tiny bow.',
    details: [KNEE, 'Scalloped lace hem', 'Satin finish, elastic waist'],
    colourName: 'Dusty pink',
    art: { kind: 'skirt', shape: 'lace-slip', base: '#e8c3c7', accent: '#fffaf6' },
    isNew: true,
    fancy: true,
  },
];

export function getProduct(id: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}

export function isSize(value: unknown): value is Size {
  return typeof value === 'string' && (SIZES as readonly string[]).includes(value);
}

export const categoryOf = (id: Category) => CATEGORIES.find((c) => c.id === id)!;
export const styleLabel = (category: Category, style: Style) =>
  categoryOf(category).styles.find((s) => s.id === style)?.label ?? style;
