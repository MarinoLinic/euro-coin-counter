(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.EuroCoinCalculator = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /**
   * Official Euro coin masses and dimensions per Council Regulation (EU) No 729/2014.
   * Note: 50 cents (7.80 g) is intentionally heavier than €1 (7.50 g).
   */
  const DENOMINATIONS = Object.freeze([
    Object.freeze({
      id: '1c',
      label: '1 cent',
      shortLabel: '1c',
      cents: 1,
      weightGrams: 2.30,
      diameterMm: 16.25,
      material: 'copper',
    }),
    Object.freeze({
      id: '2c',
      label: '2 cents',
      shortLabel: '2c',
      cents: 2,
      weightGrams: 3.06,
      diameterMm: 18.75,
      material: 'copper',
    }),
    Object.freeze({
      id: '5c',
      label: '5 cents',
      shortLabel: '5c',
      cents: 5,
      weightGrams: 3.92,
      diameterMm: 21.25,
      material: 'copper',
    }),
    Object.freeze({
      id: '10c',
      label: '10 cents',
      shortLabel: '10c',
      cents: 10,
      weightGrams: 4.10,
      diameterMm: 19.75,
      material: 'gold',
    }),
    Object.freeze({
      id: '20c',
      label: '20 cents',
      shortLabel: '20c',
      cents: 20,
      weightGrams: 5.74,
      diameterMm: 22.25,
      material: 'gold-flower',
    }),
    Object.freeze({
      id: '50c',
      label: '50 cents',
      shortLabel: '50c',
      cents: 50,
      weightGrams: 7.80,
      diameterMm: 24.25,
      material: 'gold',
    }),
    Object.freeze({
      id: '1e',
      label: '€1',
      shortLabel: '€1',
      cents: 100,
      weightGrams: 7.50,
      diameterMm: 23.25,
      material: 'bimetal-1e',
    }),
    Object.freeze({
      id: '2e',
      label: '€2',
      shortLabel: '€2',
      cents: 200,
      weightGrams: 8.50,
      diameterMm: 25.75,
      material: 'bimetal-2e',
    }),
  ]);

  const HALF_COIN_LOW = 0.35;
  const HALF_COIN_HIGH = 0.65;
  const EPS = 1e-9;

  const euroFormatters = {
    en: new Intl.NumberFormat('en-IE', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }),
    hr: new Intl.NumberFormat('hr-HR', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }),
  };

  /**
   * Parses a user-entered weight string in grams, supporting both dot and comma decimals.
   * @param {unknown} raw
   * @returns {{ state: 'empty' | 'invalid' | 'valid', grams: number | null }}
   */
  function parseWeightInput(raw) {
    const trimmed = (raw == null ? '' : String(raw)).trim();
    if (trimmed === '' || trimmed === '.' || trimmed === ',') {
      return { state: 'empty', grams: null };
    }

    const normalized = trimmed.replace(',', '.');
    if (!/^(?:\d+\.?\d*|\.\d+)$/.test(normalized)) {
      return { state: 'invalid', grams: null };
    }

    const grams = Number(normalized);
    if (!Number.isFinite(grams)) {
      return { state: 'invalid', grams: null };
    }

    return { state: 'valid', grams };
  }

  /**
   * Computes coin count, integer-cent subtotal, and accuracy status for one denomination.
   * @param {{ cents: number, weightGrams: number }} denom
   * @param {unknown} rawWeight
   * @param {number} tareGrams
   */
  function calculateDenomination(denom, rawWeight, tareGrams) {
    const parsed = parseWeightInput(rawWeight);
    if (parsed.state === 'empty') {
      return {
        status: 'empty',
        measuredGrams: null,
        netGrams: null,
        unroundedCount: 0,
        coinCount: 0,
        valueCents: 0,
      };
    }

    if (parsed.state === 'invalid') {
      return {
        status: 'invalid',
        measuredGrams: null,
        netGrams: null,
        unroundedCount: 0,
        coinCount: 0,
        valueCents: 0,
      };
    }

    const measuredGrams = parsed.grams;
    const safeTare = Number.isFinite(tareGrams) && tareGrams > 0 ? tareGrams : 0;
    const netGrams = measuredGrams - safeTare;

    if (netGrams <= 0) {
      if (safeTare > 0 && measuredGrams > 0) {
        return {
          status: 'below_tare',
          measuredGrams,
          netGrams,
          unroundedCount: 0,
          coinCount: 0,
          valueCents: 0,
        };
      }
      return {
        status: 'empty',
        measuredGrams,
        netGrams: 0,
        unroundedCount: 0,
        coinCount: 0,
        valueCents: 0,
      };
    }

    const unroundedCount = netGrams / denom.weightGrams;
    const coinCount = Math.round(unroundedCount);
    const valueCents = coinCount * denom.cents;
    const frac = unroundedCount - Math.floor(unroundedCount);
    const isHalfCoin = frac >= HALF_COIN_LOW - EPS && frac <= HALF_COIN_HIGH + EPS;
    // Flag positive weights below half of one coin (e.g. a stray lighter coin in the €2 cup).
    const isSubSingleCoin = coinCount === 0;
    const status = isHalfCoin || isSubSingleCoin ? 'check_cup' : 'ok';

    return {
      status,
      measuredGrams,
      netGrams,
      unroundedCount,
      coinCount,
      valueCents,
    };
  }

  /**
   * Aggregates coin counts, total cents, and status counts across denomination results.
   * @param {Array<{ status: string, coinCount: number, valueCents: number }>} results
   */
  function calculateTotals(results) {
    let totalCoins = 0;
    let totalCents = 0;
    let warningCount = 0;
    let invalidCount = 0;
    let enteredCount = 0;

    for (let i = 0; i < results.length; i += 1) {
      const r = results[i];
      totalCoins += r.coinCount;
      totalCents += r.valueCents;
      if (r.status === 'check_cup') {
        warningCount += 1;
      } else if (r.status === 'invalid') {
        invalidCount += 1;
      }
      if (r.status !== 'empty') {
        enteredCount += 1;
      }
    }

    return {
      totalCoins,
      totalCents,
      warningCount,
      invalidCount,
      enteredCount,
    };
  }

  /**
   * Formats an integer cent amount as Euro currency in the requested language.
   * @param {number} cents
   * @param {'en' | 'hr'} [lang='en']
   */
  function formatEuro(cents, lang = 'en') {
    const safeCents = Number.isFinite(cents) ? cents : 0;
    const formatter = euroFormatters[lang] || euroFormatters.en;
    return formatter.format(safeCents === 0 ? 0 : safeCents / 100);
  }

  /**
   * Formats a numeric value with fixed decimal places and locale decimal mark.
   * @param {number} value
   * @param {number} digits
   * @param {'en' | 'hr'} [lang='en']
   */
  function formatDecimal(value, digits, lang = 'en') {
    const fixed = Number(value).toFixed(digits);
    return lang === 'hr' ? fixed.replace('.', ',') : fixed;
  }

  /**
   * Formats a coin count with correct English or Croatian pluralization.
   * @param {number} count
   * @param {'en' | 'hr'} [lang='en']
   */
  function formatCoinCount(count, lang = 'en') {
    if (lang === 'hr') {
      const abs = Math.abs(count);
      const mod100 = abs % 100;
      const mod10 = abs % 10;
      const word =
        mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)
          ? 'kovanice'
          : 'kovanica';
      return `${count} ${word}`;
    }
    return `${count} ${count === 1 ? 'coin' : 'coins'}`;
  }

  return {
    DENOMINATIONS,
    parseWeightInput,
    calculateDenomination,
    calculateTotals,
    formatEuro,
    formatDecimal,
    formatCoinCount,
  };
}));
