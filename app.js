(function () {
  'use strict';

  const Calc = window.EuroCoinCalculator;
  if (!Calc) {
    throw new Error('EuroCoinCalculator failed to load.');
  }

  const DENOMS = Calc.DENOMINATIONS;

  const TRANSLATIONS = {
    hr: {
      pageTitle: 'Brojač euro kovanica',
      metaDescription: 'Brojite euro kovanice iz blagajne vaganjem u gramima uz odbitak tare čaše i provjeru grešaka.',
      brandTitle: 'Brojač euro kovanica',
      totalLabel: 'Ukupno',
      resetBtn: 'Novo brojanje',
      langSwitchAria: 'Odabir jezika',
      tareSectionAria: 'Tara čaše',
      tareLabel: 'Tara čaše',
      tareHint: 'Težina prazne čaše u gramima. Ostavite 0 ako je vaga tarirana.',
      tarePlaceholder: '0,00',
      clearTareAria: 'Obriši taru čaše',
      keepTare: 'Zadrži pri brisanju',
      tareError: 'Unesite ispravnu nenegativnu težinu u gramima.',
      ledgerAria: 'Apoeni euro kovanica',
      colCoin: 'Kovanica',
      colWeight: 'Izmjereno (g)',
      colNet: 'Neto (g)',
      colCoins: 'Kovanice',
      colSubtotal: 'Iznos',
      colStatus: 'Provjera',
      weightPlaceholder: '0,0',
      weightAria: (label) => `${label} izmjerena težina u gramima`,
      clearWeightAria: (label) => `Obriši težinu za ${label}`,
      mobileNet: (netStr) => `(neto ${netStr})`,
      statusOk: 'U redu',
      statusCheckCup: 'Provjeri čašu',
      statusBelowTare: '≤ tara',
      statusInvalid: 'Neispravno',
      warningJump: (count) => `${count} Provjeri čašu`,
      footerNote: 'Službene mase prema Uredbi Vijeća (EU) br. 729/2014. Sve se računa lokalno u pregledniku; osvježavanje briše unose.',
      footerSource: 'Izvorni kod na GitHubu',
      denoms: {
        '1c': '1 cent',
        '2c': '2 centa',
        '5c': '5 centi',
        '10c': '10 centi',
        '20c': '20 centi',
        '50c': '50 centi',
        '1e': '1 euro',
        '2e': '2 eura',
      },
    },
    en: {
      pageTitle: 'Euro Coin Counter',
      metaDescription: 'Count Euro register coins by weight in grams with cup tare subtraction and stray-coin checks.',
      brandTitle: 'Euro Coin Counter',
      totalLabel: 'Total',
      resetBtn: 'New count',
      langSwitchAria: 'Language selection',
      tareSectionAria: 'Cup tare weight',
      tareLabel: 'Cup tare',
      tareHint: 'Empty cup weight in grams. Leave at 0 if tared on your scale.',
      tarePlaceholder: '0.00',
      clearTareAria: 'Clear cup tare',
      keepTare: 'Keep on reset',
      tareError: 'Enter a valid non-negative weight in grams.',
      ledgerAria: 'Euro coin denominations',
      colCoin: 'Coin',
      colWeight: 'Measured (g)',
      colNet: 'Net (g)',
      colCoins: 'Coins',
      colSubtotal: 'Subtotal',
      colStatus: 'Check',
      weightPlaceholder: '0.0',
      weightAria: (label) => `${label} measured weight in grams`,
      clearWeightAria: (label) => `Clear ${label} weight`,
      mobileNet: (netStr) => `(net ${netStr})`,
      statusOk: 'OK',
      statusCheckCup: 'Check cup',
      statusBelowTare: '≤ tare',
      statusInvalid: 'Invalid',
      warningJump: (count) => `${count} Check cup`,
      footerNote: 'Official weights per Council Regulation (EU) No 729/2014. Runs locally in your browser; refreshing clears all inputs.',
      footerSource: 'Source on GitHub',
      denoms: {
        '1c': '1 cent',
        '2c': '2 cents',
        '5c': '5 cents',
        '10c': '10 cents',
        '20c': '20 cents',
        '50c': '50 cents',
        '1e': '€1',
        '2e': '€2',
      },
    },
  };

  let currentLang = 'hr';

  const metaDescriptionEl = document.querySelector('meta[name="description"]');
  const brandTitleEl = document.getElementById('brand-title');
  const grandTotalLabelEl = document.getElementById('grand-total-label');
  const grandTotalEl = document.getElementById('grand-total');
  const totalCoinsEl = document.getElementById('total-coins');
  const warningJumpBtn = document.getElementById('warning-jump-btn');
  const warningJumpTextEl = document.getElementById('warning-jump-text');
  const langSwitchEl = document.getElementById('lang-switch');
  const langButtons = Array.from(document.querySelectorAll('.lang-switch__btn'));
  const resetBtn = document.getElementById('reset-btn');
  const tareSectionEl = document.getElementById('tare-section');
  const tareLabelEl = document.getElementById('tare-label');
  const tareHintEl = document.getElementById('tare-hint');
  const tareInput = document.getElementById('cup-tare');
  const tareField = document.querySelector('[data-field="tare"]');
  const clearTareBtn = document.getElementById('clear-tare-btn');
  const keepTareCheckbox = document.getElementById('keep-tare');
  const keepTareLabelEl = document.getElementById('keep-tare-label');
  const tareErrorEl = document.getElementById('tare-error');
  const ledgerSectionEl = document.getElementById('ledger-section');
  const colCoinEl = document.getElementById('col-coin');
  const colWeightEl = document.getElementById('col-weight');
  const colNetEl = document.getElementById('col-net');
  const colCoinsEl = document.getElementById('col-coins');
  const colSubtotalEl = document.getElementById('col-subtotal');
  const colStatusEl = document.getElementById('col-status');
  const coinListEl = document.getElementById('coin-list');
  const footerNoteEl = document.getElementById('footer-note');
  const footerSourceLinkEl = document.getElementById('footer-source-link');

  /** @type {Array<{ denom: object, rowEl: HTMLElement, nameEl: HTMLElement, unitEl: HTMLElement, fieldEl: HTMLElement, inputEl: HTMLInputElement, clearBtn: HTMLButtonElement, netEl: HTMLElement, countEl: HTMLElement, subtotalEl: HTMLElement, statusEl: HTMLElement }>} */
  const rowRefs = [];

  function getInitialLang() {
    const param = new URLSearchParams(window.location.search).get('lang');
    return param === 'en' ? 'en' : 'hr';
  }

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

      const unitEl = document.createElement('span');
      unitEl.className = 'coin-unit-weight';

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

      const unitSuffix = document.createElement('span');
      unitSuffix.className = 'weight-field__unit';
      unitSuffix.setAttribute('aria-hidden', 'true');
      unitSuffix.textContent = 'g';

      const clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.className = 'field-clear-btn';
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

      const subtotalEl = document.createElement('div');
      subtotalEl.className = 'coin-row__subtotal';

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
        nameEl,
        unitEl,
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
    return `${Calc.formatDecimal(grams, 2, currentLang)} g`;
  }

  function renderStatus(statusEl, result) {
    const t = TRANSLATIONS[currentLang];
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
      badge.appendChild(document.createTextNode(t.statusOk));
      statusEl.appendChild(badge);
      return;
    }

    if (result.status === 'check_cup') {
      const badge = document.createElement('span');
      badge.className = 'status-badge status-badge--warning';
      badge.appendChild(createWarnIcon());
      badge.appendChild(document.createTextNode(t.statusCheckCup));
      statusEl.appendChild(badge);

      const ratio = document.createElement('span');
      ratio.className = 'status-detail';
      ratio.textContent = `${Calc.formatDecimal(result.unroundedCount, 2, currentLang)}x`;
      statusEl.appendChild(ratio);
      return;
    }

    if (result.status === 'below_tare') {
      const badge = document.createElement('span');
      badge.className = 'status-badge status-badge--neutral';
      badge.textContent = t.statusBelowTare;
      statusEl.appendChild(badge);
      return;
    }

    const badge = document.createElement('span');
    badge.className = 'status-badge status-badge--invalid';
    badge.textContent = t.statusInvalid;
    statusEl.appendChild(badge);
  }

  function applyLanguage(lang) {
    currentLang = lang === 'en' ? 'en' : 'hr';
    const t = TRANSLATIONS[currentLang];

    document.documentElement.lang = currentLang;
    document.title = t.pageTitle;
    if (metaDescriptionEl) {
      metaDescriptionEl.setAttribute('content', t.metaDescription);
    }

    brandTitleEl.textContent = t.brandTitle;
    grandTotalLabelEl.textContent = t.totalLabel;
    resetBtn.textContent = t.resetBtn;
    langSwitchEl.setAttribute('aria-label', t.langSwitchAria);

    for (let i = 0; i < langButtons.length; i += 1) {
      const btn = langButtons[i];
      btn.setAttribute('aria-pressed', btn.dataset.lang === currentLang ? 'true' : 'false');
    }

    tareSectionEl.setAttribute('aria-label', t.tareSectionAria);
    tareLabelEl.textContent = t.tareLabel;
    tareHintEl.textContent = t.tareHint;
    tareInput.placeholder = t.tarePlaceholder;
    clearTareBtn.setAttribute('aria-label', t.clearTareAria);
    keepTareLabelEl.textContent = t.keepTare;
    tareErrorEl.textContent = t.tareError;

    ledgerSectionEl.setAttribute('aria-label', t.ledgerAria);
    colCoinEl.textContent = t.colCoin;
    colWeightEl.textContent = t.colWeight;
    colNetEl.textContent = t.colNet;
    colCoinsEl.textContent = t.colCoins;
    colSubtotalEl.textContent = t.colSubtotal;
    colStatusEl.textContent = t.colStatus;

    footerNoteEl.textContent = t.footerNote;
    footerSourceLinkEl.textContent = t.footerSource;

    for (let i = 0; i < rowRefs.length; i += 1) {
      const ref = rowRefs[i];
      const denomLabel = t.denoms[ref.denom.id] || ref.denom.label;
      ref.nameEl.textContent = denomLabel;
      ref.unitEl.textContent = formatGrams(ref.denom.weightGrams);
      ref.inputEl.placeholder = t.weightPlaceholder;
      ref.inputEl.setAttribute('aria-label', t.weightAria(denomLabel));
      ref.clearBtn.setAttribute('aria-label', t.clearWeightAria(denomLabel));
    }

    updateAll();
  }

  function updateAll() {
    const t = TRANSLATIONS[currentLang];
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
        ref.netEl.textContent = formatGrams(0);
      } else {
        ref.netEl.textContent = '-';
      }

      ref.countEl.replaceChildren();
      ref.countEl.appendChild(
        document.createTextNode(Calc.formatCoinCount(result.coinCount, currentLang)),
      );

      if (tareGrams > 0 && (result.status === 'ok' || result.status === 'check_cup')) {
        const netHint = document.createElement('span');
        netHint.className = 'mobile-net-hint';
        netHint.textContent = t.mobileNet(formatGrams(result.netGrams));
        ref.countEl.appendChild(netHint);
      }

      ref.subtotalEl.textContent = Calc.formatEuro(result.valueCents, currentLang);
      renderStatus(ref.statusEl, result);
    }

    const totals = Calc.calculateTotals(results);
    grandTotalEl.textContent = Calc.formatEuro(totals.totalCents, currentLang);
    totalCoinsEl.textContent = Calc.formatCoinCount(totals.totalCoins, currentLang);

    if (totals.warningCount > 0) {
      warningJumpBtn.hidden = false;
      warningJumpTextEl.textContent = t.warningJump(totals.warningCount);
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

  for (let i = 0; i < langButtons.length; i += 1) {
    const btn = langButtons[i];
    btn.addEventListener('click', () => {
      applyLanguage(btn.dataset.lang);
    });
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
    applyLanguage(getInitialLang());
  });

  buildRows();
  resetShift(true);
  applyLanguage(getInitialLang());
}());
