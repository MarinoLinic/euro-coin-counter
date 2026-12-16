'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  DENOMINATIONS,
  parseWeightInput,
  calculateDenomination,
  calculateTotals,
  formatEuro,
} = require('../calculator.js');

function byId(id) {
  const denom = DENOMINATIONS.find((d) => d.id === id);
  assert.ok(denom, `Missing denomination ${id}`);
  return denom;
}

test('official EU 729/2014 Euro coin weights are preserved', () => {
  const expected = [
    ['1c', 1, 2.30],
    ['2c', 2, 3.06],
    ['5c', 5, 3.92],
    ['10c', 10, 4.10],
    ['20c', 20, 5.74],
    ['50c', 50, 7.80],
    ['1e', 100, 7.50],
    ['2e', 200, 8.50],
  ];

  assert.equal(DENOMINATIONS.length, expected.length);
  expected.forEach(([id, cents, weight], index) => {
    assert.equal(DENOMINATIONS[index].id, id);
    assert.equal(DENOMINATIONS[index].cents, cents);
    assert.equal(DENOMINATIONS[index].weightGrams, weight);
  });

  // 50 cent coin is intentionally heavier than €1.
  assert.ok(byId('50c').weightGrams > byId('1e').weightGrams);
});

test('parseWeightInput handles dots, commas, empty prefixes, and invalid strings', () => {
  assert.deepEqual(parseWeightInput(''), { state: 'empty', grams: null });
  assert.deepEqual(parseWeightInput('   '), { state: 'empty', grams: null });
  assert.deepEqual(parseWeightInput('.'), { state: 'empty', grams: null });
  assert.deepEqual(parseWeightInput(','), { state: 'empty', grams: null });

  assert.deepEqual(parseWeightInput('142.5'), { state: 'valid', grams: 142.5 });
  assert.deepEqual(parseWeightInput(' 39,2 '), { state: 'valid', grams: 39.2 });
  assert.deepEqual(parseWeightInput('142.'), { state: 'valid', grams: 142 });
  assert.deepEqual(parseWeightInput(',5'), { state: 'valid', grams: 0.5 });
  assert.deepEqual(parseWeightInput('0'), { state: 'valid', grams: 0 });

  assert.deepEqual(parseWeightInput('-5'), { state: 'invalid', grams: null });
  assert.deepEqual(parseWeightInput('12.3.4'), { state: 'invalid', grams: null });
  assert.deepEqual(parseWeightInput('12,3,4'), { state: 'invalid', grams: null });
  assert.deepEqual(parseWeightInput('1e3'), { state: 'invalid', grams: null });
  assert.deepEqual(parseWeightInput('abc'), { state: 'invalid', grams: null });
});

test('tare subtraction handles zero tare, positive tare, and weights at or below tare', () => {
  const c10 = byId('10c'); // 4.10 g each

  const noTare = calculateDenomination(c10, '41.0', 0);
  assert.equal(noTare.status, 'ok');
  assert.equal(noTare.netGrams, 41);
  assert.equal(noTare.coinCount, 10);
  assert.equal(noTare.valueCents, 100);

  const withTare = calculateDenomination(c10, '56.0', 15.0);
  assert.equal(withTare.status, 'ok');
  assert.equal(withTare.netGrams, 41);
  assert.equal(withTare.coinCount, 10);
  assert.equal(withTare.valueCents, 100);

  const equalTare = calculateDenomination(c10, '15.0', 15.0);
  assert.equal(equalTare.status, 'below_tare');
  assert.equal(equalTare.coinCount, 0);
  assert.equal(equalTare.valueCents, 0);

  const underTare = calculateDenomination(c10, '10.2', 15.0);
  assert.equal(underTare.status, 'below_tare');
  assert.equal(underTare.coinCount, 0);
  assert.equal(underTare.valueCents, 0);

  const zeroMeasured = calculateDenomination(c10, '0', 15.0);
  assert.equal(zeroMeasured.status, 'empty');
  assert.equal(zeroMeasured.coinCount, 0);
});

test('half-coin sanity check flags [0.35, 0.65] boundaries and sub-single-coin remnants', () => {
  const e1 = byId('1e'); // 7.50 g -> 10.0x = 75.00 g

  const lowOk = calculateDenomination(e1, String(10.34 * 7.50), 0);
  assert.equal(lowOk.status, 'ok');
  assert.equal(lowOk.coinCount, 10);

  const lowEdge = calculateDenomination(e1, String(10.35 * 7.50), 0);
  assert.equal(lowEdge.status, 'check_cup');

  const midWarn = calculateDenomination(e1, String(10.50 * 7.50), 0);
  assert.equal(midWarn.status, 'check_cup');

  const highEdge = calculateDenomination(e1, String(10.65 * 7.50), 0);
  assert.equal(highEdge.status, 'check_cup');

  const highOk = calculateDenomination(e1, String(10.66 * 7.50), 0);
  assert.equal(highOk.status, 'ok');
  assert.equal(highOk.coinCount, 11);

  // Exact IEEE-754 sensitive multiples should stay OK.
  const exact1c = calculateDenomination(byId('1c'), '6.90', 0);
  assert.equal(exact1c.status, 'ok');
  assert.equal(exact1c.coinCount, 3);

  const exact2c = calculateDenomination(byId('2c'), '9.18', 0);
  assert.equal(exact2c.status, 'ok');
  assert.equal(exact2c.coinCount, 3);

  // A stray 1c coin (2.30 g) in the €2 cup (8.50 g) has frac ~0.27 and 0 rounded coins.
  const strayIn2e = calculateDenomination(byId('2e'), '2.30', 0);
  assert.equal(strayIn2e.coinCount, 0);
  assert.equal(strayIn2e.status, 'check_cup');
});

test('calculateTotals sums integer cents and statuses across all 8 denominations cleanly', () => {
  const inputs = {
    '1c': '23.0',    // 10 coins = €0.10 (OK)
    '2c': '15,3',    // 5 coins  = €0.10 (OK)
    '5c': '39.2',    // 10 coins = €0.50 (OK)
    '10c': '41.0',   // 10 coins = €1.00 (OK)
    '20c': '57.4',   // 10 coins = €2.00 (OK)
    '50c': '78.0',   // 10 coins = €5.00 (OK)
    '1e': '101.25',  // 13.5x -> 14 coins = €14.00 (Check cup)
    '2e': '85.0',    // 10 coins = €20.00 (OK)
  };

  const results = DENOMINATIONS.map((d) => calculateDenomination(d, inputs[d.id], 0));
  const totals = calculateTotals(results);

  assert.equal(totals.totalCoins, 79);
  assert.equal(totals.totalCents, 4270);
  assert.equal(totals.warningCount, 1);
  assert.equal(totals.invalidCount, 0);
  assert.equal(totals.enteredCount, 8);
  assert.equal(formatEuro(totals.totalCents), '€42.70');
  assert.equal(formatEuro(0), '€0.00');
  assert.equal(formatEuro(123456), '€1,234.56');
});
