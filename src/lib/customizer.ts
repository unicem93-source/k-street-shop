import type { Product } from '../data/products';
import { rupees } from './money';

// ---------- Option lists (the single source of truth for labels and prices) ----------

export const PREMIUM_COLOUR_PRICE = rupees(20);
export const TEXT_PRICE = rupees(30);
export const TEXT_MAX_LENGTH = 20;
/** Price ceilings from the PRD, however an item is customized. */
export const BASIC_MAX_PRICE = rupees(650);
export const FANCY_MAX_PRICE = rupees(699);

export const COLOURS = [
  { id: 'white', label: 'White', hex: '#f7f6f2', premium: false },
  { id: 'black', label: 'Black', hex: '#1f1f24', premium: false },
  { id: 'heather-grey', label: 'Heather grey', hex: '#9a9ca3', premium: false },
  { id: 'navy', label: 'Navy', hex: '#1f2f55', premium: false },
  { id: 'sage-green', label: 'Sage green', hex: '#9db59a', premium: true },
  { id: 'coral', label: 'Coral', hex: '#f27c6b', premium: true },
] as const;

export const SLEEVES = [
  { id: 'half', label: 'Half sleeve', pricePaise: 0 },
  { id: 'crop', label: 'Crop top', pricePaise: 0 },
  { id: 'full', label: 'Full sleeve', pricePaise: rupees(20) },
] as const;

/** Original motifs inspired by K-street trends (no logos, characters or idol references). */
export const DESIGNS = [
  { id: 'none', label: 'None', pricePaise: 0 },
  { id: 'ribbon', label: 'Ribbon bow', pricePaise: rupees(30) },
  { id: 'checkerboard', label: 'Checkerboard', pricePaise: rupees(30) },
  { id: 'cherries', label: 'Cherries', pricePaise: rupees(30) },
  { id: 'y2k-sparkles', label: 'Y2K sparkles', pricePaise: rupees(50) },
  { id: 'varsity', label: 'Varsity 07', pricePaise: rupees(50) },
  { id: 'butterfly', label: 'Butterfly', pricePaise: rupees(50) },
] as const;

/** Skirt style options. All free (₹0), so the ₹650 / ₹699 price ceilings still hold. */
export const HEMS = [
  { id: 'plain', label: 'Plain' },
  { id: 'lace', label: 'Lace trim' },
  { id: 'ruffle', label: 'Ruffle hem' },
  { id: 'band', label: 'Contrast band' },
] as const;

export const WAISTS = [
  { id: 'plain', label: 'Plain' },
  { id: 'bow', label: 'Ribbon bow' },
  { id: 'belt', label: 'Belt & buckle' },
  { id: 'contrast', label: 'Contrast waistband' },
] as const;

export const PRINT_STYLES = [
  { id: 'small', label: 'All-over small' },
  { id: 'large', label: 'All-over large' },
  { id: 'border', label: 'Border print' },
] as const;

export type HemId = (typeof HEMS)[number]['id'];
export type WaistId = (typeof WAISTS)[number]['id'];
export type PrintStyleId = (typeof PRINT_STYLES)[number]['id'];

export type PaletteColourId = (typeof COLOURS)[number]['id'];
/** 'original' = the product's own colour (free). */
export type ColourId = PaletteColourId | 'original';
export type SleeveId = (typeof SLEEVES)[number]['id'];
export type DesignId = (typeof DESIGNS)[number]['id'];

/**
 * Customization of one product.
 * T-shirts: sleeve + text. Skirts: hem + waist + printStyle. Both: colour + design.
 */
export interface CustomConfig {
  colour: ColourId;
  design: DesignId;
  sleeve?: SleeveId;
  text?: string;
  hem?: HemId;
  waist?: WaistId;
  printStyle?: PrintStyleId;
}

export const isTee = (product: Product) => product.art.kind === 'tee';

/** Starting point in the customizer: the product exactly as sold. */
export function defaultConfig(product: Product): CustomConfig {
  const colour: ColourId = product.colourName ? 'original' : 'white';
  if (product.art.kind === 'tee') return { colour, design: 'none', sleeve: product.art.sleeve, text: '' };
  const lace = product.art.shape === 'lace-slip'; // sold with a lace hem and a little bow
  return { colour, design: 'none', hem: lace ? 'lace' : 'plain', waist: lace ? 'bow' : 'plain', printStyle: 'small' };
}

/** What a shopper can change on this product (shown on product pages and in the studio). */
export const customizableParts = (product: Product): string[] =>
  isTee(product) ? ['Colour', 'Sleeves', 'Design', 'Your text'] : ['Colour', 'Print', 'Hem', 'Waist'];

export const getHem = (id: HemId) => HEMS.find((h) => h.id === id)!;
export const getWaist = (id: WaistId) => WAISTS.find((w) => w.id === id)!;
export const getPrintStyle = (id: PrintStyleId) => PRINT_STYLES.find((p) => p.id === id)!;

/** Colour options for a product: "Original (Lilac)" first, when the product has its own colour. */
export function colourOptions(product: Product) {
  const palette = COLOURS.map((c) => ({ id: c.id as ColourId, label: c.label, hex: c.hex, premium: c.premium }));
  return product.colourName
    ? [{ id: 'original' as ColourId, label: `Original (${product.colourName})`, hex: product.art.base, premium: false }, ...palette]
    : palette;
}

// ---------- Lookups ----------

export const getSleeve = (id: SleeveId) => SLEEVES.find((s) => s.id === id)!;
export const getDesign = (id: DesignId) => DESIGNS.find((d) => d.id === id)!;
export const colourPrice = (id: ColourId) =>
  COLOURS.find((c) => c.id === id)?.premium ? PREMIUM_COLOUR_PRICE : 0;

export function colourLabel(product: Product, id: ColourId): string {
  if (id === 'original') return product.colourName ?? 'Original';
  return COLOURS.find((c) => c.id === id)!.label;
}

export function colourHex(product: Product, id: ColourId): string {
  if (id === 'original') return product.art.base;
  return COLOURS.find((c) => c.id === id)!.hex;
}

// ---------- Custom text rules ----------

/** Characters that are NOT allowed: anything except letters, digits, space and . , ! ? ' - & */
const DISALLOWED_CHARS = /[^A-Za-z0-9 .,!?'&-]/g;
const ALLOWED_TEXT = /^[A-Za-z0-9 .,!?'&-]*$/;

/** Runs on every keystroke: drops disallowed characters and blocks anything past 20 characters. */
export function sanitizeTextInput(raw: string): string {
  return raw.replace(DISALLOWED_CHARS, '').slice(0, TEXT_MAX_LENGTH);
}

/** The text that is priced, printed and saved: trimmed, so "   " becomes "". */
export function normalizeText(text: string | undefined): string {
  return (text ?? '').trim();
}

export function hasDisallowedChars(raw: string): boolean {
  return raw.replace(DISALLOWED_CHARS, '') !== raw;
}

// ---------- Pricing ----------

export interface PriceLine {
  label: string;
  pricePaise: number;
}

/** One row per option, so the UI can show exactly where the price comes from. */
export function priceBreakdown(product: Product, config: CustomConfig): PriceLine[] {
  const lines: PriceLine[] = [
    { label: product.name, pricePaise: product.pricePaise },
    { label: `Colour: ${colourLabel(product, config.colour)}`, pricePaise: colourPrice(config.colour) },
  ];
  if (isTee(product) && config.sleeve) {
    lines.push({ label: getSleeve(config.sleeve).label, pricePaise: getSleeve(config.sleeve).pricePaise });
  }
  lines.push({
    label: `${isTee(product) ? 'Design' : 'Print'}: ${getDesign(config.design).label}`,
    pricePaise: getDesign(config.design).pricePaise,
  });
  if (isTee(product)) {
    const text = normalizeText(config.text);
    lines.push({ label: text ? 'Custom text' : 'No custom text', pricePaise: text ? TEXT_PRICE : 0 });
  } else {
    // Free style options are still listed, so shoppers can see they cost nothing.
    if (config.hem) lines.push({ label: `Hem: ${getHem(config.hem).label}`, pricePaise: 0 });
    if (config.waist) lines.push({ label: `Waist: ${getWaist(config.waist).label}`, pricePaise: 0 });
  }
  return lines;
}

/** Total price of a customized product, in paise. */
export function customPrice(product: Product, config: CustomConfig): number {
  return priceBreakdown(product, config).reduce((sum, line) => sum + line.pricePaise, 0);
}

/** Readable summary, e.g. 'Coral · Full sleeve · Butterfly · "HELLO"'. */
export function describeCustom(product: Product, config: CustomConfig): string {
  const parts = [colourLabel(product, config.colour)];
  if (isTee(product) && config.sleeve) parts.push(getSleeve(config.sleeve).label);
  if (config.design !== 'none') {
    if (isTee(product)) parts.push(getDesign(config.design).label);
    else {
      const layout = config.printStyle === 'large' ? 'large ' : config.printStyle === 'border' ? 'border ' : '';
      parts.push(`${getDesign(config.design).label} ${layout}print`);
    }
  }
  if (config.hem && config.hem !== 'plain') parts.push(getHem(config.hem).label);
  if (config.waist && config.waist !== 'plain') parts.push(getWaist(config.waist).label);
  const text = normalizeText(config.text);
  if (text) parts.push(`"${text}"`);
  return parts.join(' · ');
}

// ---------- Validation (used when reading the cart back from localStorage) ----------

export function isCustomConfig(product: Product, value: unknown): value is CustomConfig {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  const colourOk = (v.colour === 'original' && !!product.colourName) || COLOURS.some((c) => c.id === v.colour);
  if (!colourOk || !DESIGNS.some((d) => d.id === v.design)) return false;

  if (!isTee(product)) {
    // Missing = "as sold" (carts and orders saved before these options existed stay valid).
    const optional = (list: readonly { id: string }[], x: unknown) => x === undefined || list.some((o) => o.id === x);
    return (
      v.sleeve === undefined &&
      v.text === undefined &&
      optional(HEMS, v.hem) &&
      optional(WAISTS, v.waist) &&
      optional(PRINT_STYLES, v.printStyle)
    );
  }
  if (v.hem !== undefined || v.waist !== undefined || v.printStyle !== undefined) return false;
  return (
    SLEEVES.some((s) => s.id === v.sleeve) &&
    typeof v.text === 'string' &&
    v.text.length <= TEXT_MAX_LENGTH &&
    v.text === normalizeText(v.text) &&
    ALLOWED_TEXT.test(v.text)
  );
}
