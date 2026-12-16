(function () {
  'use strict';

  const Calc = window.EuroCoinCalculator;
  if (!Calc) {
    throw new Error('EuroCoinCalculator failed to load.');
  }

  const DENOMS = Calc.DENOMINATIONS;

  const tareInput = document.getElementById('cup-tare');
  const tareField = document.querySelector('[data-field="tare"]');
  const clearTareBtn = document.getElementById('clear-tare-btn');
  const keepTareCheckbox = document.getElementById('keep-tare');
  const tareErrorEl = document.getElementById('tare-error');
  const grandTotalEl = document.getElementById('grand-total');
  const totalCoinsEl = document.getElementById('total-coins');
  const warningJumpBtn = document.getElementById('warning-jump-btn');
  const warningJumpTextEl = document.getElementById('warning-jump-text');
  const resetBtn = document.getElementById('reset-btn');
  const coinListEl = document.getElementById('coin-list');

  /** @type {Array<{ denom: object, rowEl: HTMLElement, fieldEl: HTMLElement, inputEl: HTMLInputElement, clearBtn: HTMLButtonElement, netEl: HTMLElement, countEl: HTMLElement, subtotalEl: HTMLElement, statusEl: HTMLElement }>} */
  const rowRefs = [];

  /**
   * Builds a proportional inline SVG representing each Euro coin denomination.
   * Sizes scale linearly from 16.25 mm (26 px) to 25.75 mm (38 px).
   * @param {{ shortLabel: string, diameterMm: number, material: string }} denom
   */
  function createCoinSvg(denom) {
    const px = Math.round(26 + ((denom.diameterMm - 16.25) / (25.75 - 16.25)) * 12);
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 40 40');
    svg.setAttribute('width', String(px));
    svg.setAttribute('height', String(px));
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('coin-svg');

    if (denom.material === 'gold-flower') {
      // 20-cent Spanish flower shape (7 lobes / 7 notches around radius 18)
      const path = document.createElementNS(ns, 'path');
      const cx = 20;
      const cy = 20;
      const points = [];
      const notches = 7;
      for (let i = 0; i < notches; i += 1) {
        const a0 = ((i * 2 * Math.PI) / notches) - Math.PI / 2;
        const aMid = (((i + 0.5) * 2 * Math.PI) / notches) - Math.PI / 2;
        const a1 = (((i + 1) * 2 * Math.PI) / notches) - Math.PI / 2;
        const rOuter = 18.6;
        const rNotch = 16.8;
        const x1 = (cx + rNotch * Math.cos(a0)).toFixed(2);
        const y1 = (cy + rNotch * Math.sin(a0)).toFixed(2);
        const xm = (cx + rOuter * Math.cos(aMid)).toFixed(2);
        const ym = (cy + rOuter * Math.sin(aMid)).toFixed(2);
        const x2 = (cx + rNotch * Math.cos(a1)).toFixed(2);
        const y2 = (cy + rNotch * Math.sin(a1)).toFixed(2);
        if (i === 0) {
          points.push(`M ${x1} ${y1}`);
        }
        points.push(`Q ${xm} ${ym} ${x2} ${y2}`);
      }
      points.push('Z');
      path.setAttribute('d', points.join(' '));
      path.setAttribute('fill', '#E2B74D');
      path.setAttribute('stroke', '#A97E1C');
      path.setAttribute('stroke-width', '1.6');
      svg.appendChild(path);
    } else if (denom.material === 'bimetal-1e' || denom.material === 'bimetal-2e') {
      const isOneEuro = denom.material === 'bimetal-1e';
      const outer = document.createElementNS(ns, 'circle');
      outer.setAttribute('cx', '20');
      outer.setAttribute('cy', '20');
      outer.setAttribute('r', '18.5');
      outer.setAttribute('fill', isOneEuro ? '#DFB34A' : '#D5DBE5');
      outer.setAttribute('stroke', isOneEuro ? '#A77C1B' : '#7E8796');
      outer.setAttribute('stroke-width', '1.6');
      svg.appendChild(outer);

      const inner = document.createElementNS(ns, 'circle');
      inner.setAttribute('cx', '20');
      inner.setAttribute('cy', '20');
      inner.setAttribute('r', '12.5');
      inner.setAttribute('fill', isOneEuro ? '#D7DCE6' : '#E2B649');
      inner.setAttribute('stroke', isOneEuro ? '#949CA9' : '#AF821F');
      inner.setAttribute('stroke-width', '1.2');
      svg.appendChild(inner);
    } else {
      const isCopper = denom.material === 'copper';
      const circle = document.createElementNS(ns, 'circle');
      circle.setAttribute('cx', '20');
      circle.setAttribute('cy', '20');
      circle.setAttribute('r', '18.5');
      circle.setAttribute('fill', isCopper ? '#C87E59' : '#E2B74D');
      circle.setAttribute('stroke', isCopper ? '#8E4B2B' : '#A97E1C');
      circle.setAttribute('stroke-width', '1.6');
      svg.appendChild(circle);
    }

    const text = document.createElementNS(ns, 'text');
    text.setAttribute('x', '20');
    text.setAttribute('y', '24.2');
    text.setAttribute('text-anchor', 'middle');
    text.setAttribute('font-family', 'IBM Plex Sans, system-ui, sans-serif');
    text.setAttribute('font-weight', '700');
    text.setAttribute('font-size', denom.shortLabel.length >= 3 ? '11.2' : '12.5');
    text.setAttribute('fill', denom.material === 'copper' ? '#2A1208' : '#1F1B12');
    text.textContent = denom.shortLabel;
    svg.appendChild(text);

    return svg;
  }

  function createOkIcon() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('width', '13');
    svg.setAttribute('height', '13');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('fill', 'currentColor');
    path.setAttribute('d', 'M13.5 4.2L6.4 11.3L2.5 7.4L3.7 6.2L6.4 8.9L12.3 3L13.5 4.2Z');
    svg.appendChild(path);
    return svg;
  }

  function createWarnIcon() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('width', '13');
    svg.setAttribute('height', '13');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('fill', 'currentColor');
    path.setAttribute('d', 'M8 1.5L15 14H1L8 1.5zm0 4.2a.8.8 0 0 0-.8.8v3.1a.8.8 0 0 0 1.6 0V6.5A.8.8 0 0 0 8 5.7zm0 6.8a.9.9 0 1 0 0-1.8.9.9 0 0 0 0 1.8z');
    svg.appendChild(path);
    return svg;
  }

  function buildRows() {
    const fragment = document.createDocumentFragment();

    DENOMS.forEach((denom, index) => {
      const inputId = `weight-${denom.id}`;
      const rowEl = document.createElement('div');
      rowEl.className = 'coin-row coin-row--empty';
      rowEl.dataset.denom = denom.id;

      const labelEl = document.createElement('label');
      labelEl.className = 'coin-row__identity';
      labelEl.setAttribute('for', inputId);

      const coinSlot = document.createElement('span');
      coinSlot.className = 'coin-slot';
      coinSlot.appendChild(createCoinSvg(denom));

      const labelText = document.createElement('span');
      labelText.className = 'coin-labels';

      const nameEl = document.createElement('span');
      nameEl.className = 'coin-name';
      nameEl.textContent = denom.label;

      const unitEl = document.createElement('span');
      unitEl.className = 'coin-unit-weight';
      unitEl.textContent = `${denom.weightGrams.toFixed(2)} g`;

      labelText.appendChild(nameEl);
      labelText.appendChild(unitEl);
      labelEl.appendChild(coinSlot);
      labelEl.appendChild(labelText);

      const inputWrap = document.createElement('div');
      inputWrap.className = 'coin-row__input';

      const fieldEl = document.createElement('div');
      fieldEl.className = 'weight-field';

      const inputEl = document.createElement('input');
      inputEl.id = inputId;
      inputEl.type = 'text';
      inputEl.inputMode = 'decimal';
      inputEl.autocomplete = 'off';
      inputEl.spellcheck = false;
      inputEl.enterKeyHint = index === DENOMS.length - 1 ? 'done' : 'next';
      inputEl.placeholder = '0.0';
      inputEl.setAttribute('aria-label', `${denom.label} measured weight in grams`);

      const unitSuffix = document.createElement('span');
      unitSuffix.className = 'weight-field__unit';
      unitSuffix.setAttribute('aria-hidden', 'true');
      unitSuffix.textContent = 'g';

      const clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.className = 'field-clear-btn';
      clearBtn.setAttribute('aria-label', `Clear ${denom.label} weight`);
      clearBtn.hidden = true;
      const clearGlyph = document.createElement('span');
      clearGlyph.setAttribute('aria-hidden', 'true');
      clearGlyph.textContent = '×';
      clearBtn.appendChild(clearGlyph);

      fieldEl.appendChild(inputEl);
      fieldEl.appendChild(unitSuffix);
      fieldEl.appendChild(clearBtn);
      inputWrap.appendChild(fieldEl);

      const netEl = document.createElement('div');
      netEl.className = 'coin-row__net';
      netEl.textContent = '-';

      const countEl = document.createElement('div');
      countEl.className = 'coin-row__count';
      countEl.textContent = '0';

      const subtotalEl = document.createElement('div');
      subtotalEl.className = 'coin-row__subtotal';
      subtotalEl.textContent = '€0.00';

      const statusEl = document.createElement('div');
      statusEl.className = 'coin-row__status';

      rowEl.appendChild(labelEl);
      rowEl.appendChild(inputWrap);
      rowEl.appendChild(netEl);
      rowEl.appendChild(countEl);
      rowEl.appendChild(subtotalEl);
      rowEl.appendChild(statusEl);

      fragment.appendChild(rowEl);

      const ref = {
        denom,
        rowEl,
        fieldEl,
        inputEl,
        clearBtn,
        netEl,
        countEl,
        subtotalEl,
        statusEl,
      };
      rowRefs.push(ref);

      inputEl.addEventListener('input', updateAll);

      inputEl.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          if (index < rowRefs.length - 1) {
            focusInput(rowRefs[index + 1].inputEl);
          } else {
            inputEl.blur();
          }
        } else if (event.key === 'ArrowDown') {
          event.preventDefault();
          if (index < rowRefs.length - 1) {
            focusInput(rowRefs[index + 1].inputEl);
          }
        } else if (event.key === 'ArrowUp') {
          event.preventDefault();
          if (index === 0) {
            focusInput(tareInput);
          } else {
            focusInput(rowRefs[index - 1].inputEl);
          }
        }
      });

      clearBtn.addEventListener('click', () => {
        inputEl.value = '';
        updateAll();
        inputEl.focus();
      });
    });

    coinListEl.appendChild(fragment);
  }

  function focusInput(inputEl) {
    inputEl.focus();
    if (inputEl.value !== '') {
      inputEl.select();
    }
  }

  function formatGrams(grams) {
    return `${grams.toFixed(2)} g`;
  }

  function renderStatus(statusEl, result) {
    statusEl.replaceChildren();

    if (result.status === 'empty') {
      const span = document.createElement('span');
      span.className = 'status-badge status-badge--empty';
      span.textContent = '-';
      statusEl.appendChild(span);
      return;
    }

    if (result.status === 'ok') {
      const badge = document.createElement('span');
      badge.className = 'status-badge status-badge--ok';
      badge.appendChild(createOkIcon());
      badge.appendChild(document.createTextNode('OK'));
      statusEl.appendChild(badge);
      return;
    }

    if (result.status === 'check_cup') {
      const badge = document.createElement('span');
      badge.className = 'status-badge status-badge--warning';
      badge.appendChild(createWarnIcon());
      badge.appendChild(document.createTextNode('Check cup'));
      statusEl.appendChild(badge);

      const ratio = document.createElement('span');
      ratio.className = 'status-detail';
      ratio.textContent = `${result.unroundedCount.toFixed(2)}x`;
      statusEl.appendChild(ratio);
      return;
    }

    if (result.status === 'below_tare') {
      const badge = document.createElement('span');
      badge.className = 'status-badge status-badge--neutral';
      badge.textContent = '≤ tare';
      statusEl.appendChild(badge);
      return;
    }

    const badge = document.createElement('span');
    badge.className = 'status-badge status-badge--invalid';
    badge.textContent = 'Invalid';
    statusEl.appendChild(badge);
  }

  function updateAll() {
    const rawTare = tareInput.value;
    const tareHasText = rawTare !== '';
    tareField.classList.toggle('has-value', tareHasText);
    clearTareBtn.hidden = !tareHasText;

    const tareParsed = Calc.parseWeightInput(rawTare);
    const tareInvalid = tareParsed.state === 'invalid';
    tareField.classList.toggle('weight-field--invalid', tareInvalid);
    tareInput.setAttribute('aria-invalid', tareInvalid ? 'true' : 'false');
    tareErrorEl.hidden = !tareInvalid;

    const tareGrams = tareParsed.state === 'valid' ? tareParsed.grams : 0;

    const results = [];
    let anyCoinText = false;
    let firstWarningInput = null;

    for (let i = 0; i < rowRefs.length; i += 1) {
      const ref = rowRefs[i];
      const raw = ref.inputEl.value;
      const hasText = raw !== '';
      if (hasText) {
        anyCoinText = true;
      }

      ref.fieldEl.classList.toggle('has-value', hasText);
      ref.clearBtn.hidden = !hasText;

      const result = Calc.calculateDenomination(ref.denom, raw, tareGrams);
      results.push(result);

      const isWarn = result.status === 'check_cup';
      const isInvalid = result.status === 'invalid';
      const isEmpty = result.status === 'empty';

      ref.fieldEl.classList.toggle('weight-field--invalid', isInvalid);
      ref.inputEl.setAttribute('aria-invalid', isInvalid ? 'true' : 'false');

      ref.rowEl.classList.toggle('coin-row--warning', isWarn);
      ref.rowEl.classList.toggle('coin-row--invalid', isInvalid);
      ref.rowEl.classList.toggle('coin-row--empty', isEmpty);

      if (isWarn && !firstWarningInput) {
        firstWarningInput = ref.inputEl;
      }

      if (result.status === 'ok' || result.status === 'check_cup') {
        ref.netEl.textContent = formatGrams(result.netGrams);
      } else if (result.status === 'below_tare') {
        ref.netEl.textContent = '0.0 g';
      } else {
        ref.netEl.textContent = '-';
      }

      ref.countEl.replaceChildren();
      const coinWord = result.coinCount === 1 ? 'coin' : 'coins';
      ref.countEl.appendChild(document.createTextNode(`${result.coinCount} ${coinWord}`));

      if (tareGrams > 0 && (result.status === 'ok' || result.status === 'check_cup')) {
        const netHint = document.createElement('span');
        netHint.className = 'mobile-net-hint';
        netHint.textContent = `(net ${formatGrams(result.netGrams)})`;
        ref.countEl.appendChild(netHint);
      }

      ref.subtotalEl.textContent = Calc.formatEuro(result.valueCents);
      renderStatus(ref.statusEl, result);
    }

    const totals = Calc.calculateTotals(results);
    grandTotalEl.textContent = Calc.formatEuro(totals.totalCents);
    totalCoinsEl.textContent = `${totals.totalCoins} ${totals.totalCoins === 1 ? 'coin' : 'coins'}`;

    if (totals.warningCount > 0) {
      warningJumpBtn.hidden = false;
      warningJumpTextEl.textContent = `${totals.warningCount} Check cup`;
      warningJumpBtn.dataset.targetId = firstWarningInput ? firstWarningInput.id : '';
    } else {
      warningJumpBtn.hidden = true;
      warningJumpBtn.dataset.targetId = '';
    }

    const canReset = anyCoinText || (tareHasText && !keepTareCheckbox.checked);
    resetBtn.disabled = !canReset;
  }

  function resetShift(forceClearTare) {
    for (let i = 0; i < rowRefs.length; i += 1) {
      rowRefs[i].inputEl.value = '';
    }
    if (forceClearTare || !keepTareCheckbox.checked) {
      tareInput.value = '';
    }
    if (forceClearTare) {
      keepTareCheckbox.checked = true;
    }
    updateAll();
  }

  tareInput.addEventListener('input', updateAll);
  tareInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === 'ArrowDown') {
      event.preventDefault();
      if (rowRefs.length > 0) {
        focusInput(rowRefs[0].inputEl);
      }
    }
  });

  clearTareBtn.addEventListener('click', () => {
    tareInput.value = '';
    updateAll();
    tareInput.focus();
  });

  keepTareCheckbox.addEventListener('change', updateAll);

  resetBtn.addEventListener('click', () => {
    resetShift(false);
    if (rowRefs.length > 0) {
      rowRefs[0].inputEl.focus();
    }
  });

  warningJumpBtn.addEventListener('click', () => {
    const targetId = warningJumpBtn.dataset.targetId;
    if (!targetId) {
      return;
    }
    const targetInput = document.getElementById(targetId);
    if (targetInput) {
      targetInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      focusInput(targetInput);
    }
  });

  // Always start completely blank on load or browser back/forward cache restore.
  window.addEventListener('pageshow', () => {
    resetShift(true);
  });

  buildRows();
  resetShift(true);
}());
