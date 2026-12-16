# <img src="favicon.svg" alt="" width="24" height="24"> Euro Coin Counter

Client-side web app for counting Euro coins by weight on a kitchen scale at the end of a retail shift. Enter the measured weight in grams for each denomination to see the rounded coin count, Euro subtotal, grand total, and stray-coin warnings.

Live app: https://marinolinic.github.io/euro-coin-counter/

![Euro Coin Counter desktop view](docs/screenshots/desktop.png)

![Euro Coin Counter mobile view](docs/screenshots/mobile.png)

## How it works

- **Language switcher:** Opens in Croatian by default (`HR / EN` toggle in the header, or `?lang=en` in the URL) without clearing entered weights when switching languages.
- **Optional cup tare:** Leave `Tara čaše` / `Cup tare` at `0` if you already tared the empty cup on your scale, or enter the empty cup's weight once to subtract it from every denomination row. Keep or clear the tare value on reset using `Zadrži pri brisanju` / `Keep on reset`.
- **Decimal input:** Accepts both `.` and `,` as decimal separators (such as `39.2` or `39,2`) and supports `Enter` / arrow navigation between fields.
- **Half-coin check (`Provjeri čašu` / `Check cup`):** Computes `unroundedCount = netWeight / coinWeight`. When the fractional part is between `0.35` and `0.65` (inclusive), or when a positive net weight rounds to `0` coins, the row highlights amber so you can spot a stray coin from another denomination or a tare mistake.
- **No stored data:** Everything runs locally in browser memory with no cookies or local storage. Refreshing the page starts a blank count in Croatian.

## Official Euro coin weights

Specifications follow Council Regulation (EU) No 729/2014:

| Coin | Face Value | Weight per Coin (g) |
| :--- | :--- | :--- |
| 1 cent | €0.01 | 2.30 |
| 2 cents | €0.02 | 3.06 |
| 5 cents | €0.05 | 3.92 |
| 10 cents | €0.10 | 4.10 |
| 20 cents | €0.20 | 5.74 |
| 50 cents | €0.50 | 7.80 |
| €1 | €1.00 | 7.50 |
| €2 | €2.00 | 8.50 |

50 cents (`7.80 g`) is intentionally heavier than €1 (`7.50 g`).

## Local use and verification

Open `index.html` directly in any browser or serve the folder over a static HTTP server. No build step or runtime package install is required.

Run the calculation unit tests with Node:

```sh
node --test tests/calculator.test.js
```

## Limitations

- Weighing very large single batches (roughly 150+ heavily circulated 1c, 2c, or 5c coins at once) can accumulate natural wear drift across half a coin weight and trigger **Check cup** even when no stray coin is present.
- Counts are intentionally ephemeral and clear whenever you reload the page.
