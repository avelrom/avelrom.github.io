/**
 * Sumar Andalucía · Portal de Voluntariado y Activismo Digital
 * Compatible tanto en servidor web (http/https) como abierto en local (file://).
 */
(function () {
  'use strict';

  const SPAIN_PROVINCES = {
    '01': 'Álava', '02': 'Albacete', '03': 'Alicante', '04': 'Almería',
    '05': 'Ávila', '06': 'Badajoz', '07': 'Illes Balears', '08': 'Barcelona',
    '09': 'Burgos', '10': 'Cáceres', '11': 'Cádiz', '12': 'Castellón',
    '13': 'Ciudad Real', '14': 'Córdoba', '15': 'A Coruña', '16': 'Cuenca',
    '17': 'Girona', '18': 'Granada', '19': 'Guadalajara', '20': 'Gipuzkoa',
    '21': 'Huelva', '22': 'Huesca', '23': 'Jaén', '24': 'León',
    '25': 'Lleida', '26': 'La Rioja', '27': 'Lugo', '28': 'Madrid',
    '29': 'Málaga', '30': 'Murcia', '31': 'Navarra', '32': 'Ourense',
    '33': 'Asturias', '34': 'Palencia', '35': 'Las Palmas', '36': 'Pontevedra',
    '37': 'Salamanca', '38': 'S. C. de Tenerife', '39': 'Cantabria', '40': 'Segovia',
    '41': 'Sevilla', '42': 'Soria', '43': 'Tarragona', '44': 'Teruel',
    '45': 'Toledo', '46': 'Valencia', '47': 'Valladolid', '48': 'Bizkaia',
    '49': 'Zamora', '50': 'Zaragoza', '51': 'Ceuta', '52': 'Melilla',
  };

  function detectProvince(zipValue) {
    const cleaned = String(zipValue || '').trim();
    if (!/^\d{5}$/.test(cleaned)) return null;
    const prefix = cleaned.slice(0, 2);
    return SPAIN_PROVINCES[prefix] || null;
  }

  /* --------------------------------------------------------------------------
     0. Rotación sutil de fotografías históricas del 4D (fundido + paneo suave)
     -------------------------------------------------------------------------- */
  function initBackgroundSlideshow() {
    const container = document.querySelector('[data-photo-slideshow]');
    if (!(container instanceof HTMLElement)) return;

    const slides = Array.from(container.querySelectorAll('.hero-poster__slide'));
    if (slides.length < 2) return;

    let currentIdx = 0;
    const INTERVAL_MS = 6800;
    const FADE_MS = 2300;

    // Arranca el movimiento cinematográfico de la primera foto tras el primer pintado
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        slides[0].classList.add('is-active', 'is-panning');
      });
    });

    window.setInterval(() => {
      const prevIdx = currentIdx;
      const nextIdx = (currentIdx + 1) % slides.length;
      const prevSlide = slides[prevIdx];
      const nextSlide = slides[nextIdx];

      // Posiciona la siguiente foto en su punto inicial antes de iniciar el fundido y paneo
      nextSlide.style.transition = 'none';
      nextSlide.classList.remove('is-active', 'is-prev', 'is-panning');
      void nextSlide.offsetWidth;
      nextSlide.style.transition = '';

      // Mantiene la anterior visible debajo mientras la nueva entra y se desplaza suavemente
      prevSlide.classList.remove('is-active');
      prevSlide.classList.add('is-prev');
      nextSlide.classList.add('is-active', 'is-panning');

      currentIdx = nextIdx;

      // Al terminar el fundido, limpia la foto saliente para su próximo ciclo
      window.setTimeout(() => {
        prevSlide.style.transition = 'none';
        prevSlide.classList.remove('is-prev', 'is-panning');
        void prevSlide.offsetWidth;
        prevSlide.style.transition = '';
      }, FADE_MS);
    }, INTERVAL_MS);
  }

  /* --------------------------------------------------------------------------
     1. Efecto escritura de ordenador línea a línea:
        Levantémonos (fijo)
        por una tierra inclusiva,
        de cuidados,
        de derechos,
        sin complejos
        y [sin fascismo.] (selección desde el cursor de derecha a izquierda)
     -------------------------------------------------------------------------- */
  function initTypewriterHeadline() {
    const headline = document.querySelector('[data-typewriter-lines]');
    if (!(headline instanceof HTMLElement)) return;

    const lineEls = Array.from(headline.querySelectorAll('[data-tw-line]'));
    if (!lineEls.length) return;

    const LINES = [
      {
        segments: [
          { text: 'por una tierra ', style: 'regular', charMin: 40, charJitter: 16 },
          { text: 'inclusiva,', style: 'bold', charMin: 64, charJitter: 22 },
        ],
        pauseAfter: 290,
      },
      {
        segments: [{ text: 'de cuidados,', style: 'bold', charMin: 64, charJitter: 22 }],
        pauseAfter: 290,
      },
      {
        segments: [{ text: 'de derechos,', style: 'bold', charMin: 64, charJitter: 22 }],
        pauseAfter: 290,
      },
      {
        segments: [{ text: 'sin complejos', style: 'bold', charMin: 64, charJitter: 22 }],
        pauseAfter: 330,
      },
      {
        segments: [
          { text: 'y ', style: 'bold', charMin: 64, charJitter: 22 },
          { text: 'sin fascismo.', style: 'select', charMin: 64, charJitter: 22 },
        ],
        pauseAfter: 0,
      },
    ];

    const LINE_CHARS = LINES.map((line) => {
      const chars = [];
      line.segments.forEach((seg) => {
        for (const ch of seg.text) {
          chars.push({
            ch,
            style: seg.style,
            charMin: seg.charMin,
            charJitter: seg.charJitter,
          });
        }
      });
      return chars;
    });

    const buildLineHTML = (chars, selected) => {
      if (!chars.length) return '';
      let html = '';
      let curStyle = null;
      let buf = '';
      const flush = () => {
        if (!buf) return;
        if (curStyle === 'bold') html += `<strong>${buf}</strong>`;
        else if (curStyle === 'select') {
          const cls = selected ? 'tw-select is-selected' : 'tw-select';
          html += `<strong><span class="${cls}">${buf}</span></strong>`;
        } else html += buf;
        buf = '';
      };
      chars.forEach((item) => {
        if (item.style !== curStyle) {
          flush();
          curStyle = item.style;
        }
        buf += item.ch;
      });
      flush();
      return html;
    };

    let lineIdx = 0;
    let charIdx = 0;
    let timerId = null;

    const render = (activeLine, visibleChars, cursorMode = 'blink', selected = false) => {
      const cursorClass =
        cursorMode === 'solid'
          ? 'tw-cursor tw-cursor--solid'
          : cursorMode === 'hidden'
            ? 'tw-cursor tw-cursor--hidden'
            : 'tw-cursor';
      const cursorHTML = `<span class="${cursorClass}" aria-hidden="true"></span>`;

      lineEls.forEach((el, idx) => {
        if (idx < activeLine) {
          el.innerHTML = buildLineHTML(LINE_CHARS[idx], false);
        } else if (idx === activeLine) {
          const slice = LINE_CHARS[idx].slice(0, visibleChars);
          el.innerHTML = buildLineHTML(slice, selected) + cursorHTML;
        } else {
          el.innerHTML = '';
        }
      });
    };

    const tick = () => {
      clearTimeout(timerId);
      const lineCfg = LINES[lineIdx];
      const currentChars = LINE_CHARS[lineIdx];

      if (charIdx < currentChars.length) {
        const currentChar = currentChars[charIdx];
        charIdx += 1;
        render(lineIdx, charIdx, 'solid', false);
        const speed = currentChar.charMin + Math.floor(Math.random() * currentChar.charJitter);
        timerId = window.setTimeout(tick, speed);
      } else if (lineIdx < LINES.length - 1) {
        render(lineIdx, charIdx, 'blink', false);
        lineIdx += 1;
        charIdx = 0;
        timerId = window.setTimeout(tick, lineCfg.pauseAfter);
      } else {
        // Termina de escribir, pausa breve y barre la selección desde la derecha ocultando el cursor
        render(lineIdx, charIdx, 'blink', false);
        timerId = window.setTimeout(() => {
          const selectSpan = headline.querySelector('.tw-select');
          const cursorSpan = headline.querySelector('.tw-cursor');
          if (selectSpan) {
            void selectSpan.offsetWidth;
            selectSpan.classList.add('is-selected');
          }
          if (cursorSpan) {
            cursorSpan.classList.add('tw-cursor--hidden');
          }
        }, 220);
      }
    };

    const startSequence = () => {
      clearTimeout(timerId);
      lineIdx = 0;
      charIdx = 0;
      render(0, 0, 'blink', false);
      timerId = window.setTimeout(tick, 280);
    };

    headline.addEventListener('click', startSequence);
    headline.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        startSequence();
      }
    });

    startSequence();
  }

  /* --------------------------------------------------------------------------
     2. Formulario principal (index.html)
     -------------------------------------------------------------------------- */
  function initSignupForm() {
    const form = document.getElementById('voluntarias-form');
    const statusEl = document.getElementById('form-status');

    if (!(form instanceof HTMLFormElement) || !(statusEl instanceof HTMLElement)) {
      return;
    }

    const firstNameInput = form.querySelector('#first_name');
    const emailInput = form.querySelector('#email');
    const phoneInput = form.querySelector('#phone');
    const zipInput = form.querySelector('#zip_code');
    const gdprCheckbox = form.querySelector('#gdpr_consent');
    const submitBtn = form.querySelector('button[type="submit"]');
    const provinceTag = document.getElementById('province-tag');
    const provinceNameEl = document.getElementById('province-name');

    // Normaliza teléfonos españoles de 9 dígitos a formato internacional +34 para Action Network
    const formatPhoneForAN = (raw) => {
      const cleaned = String(raw || '').replace(/[\s\-().]/g, '');
      if (!cleaned) return '';
      if (cleaned.startsWith('+')) return cleaned;
      if (cleaned.startsWith('00')) return '+' + cleaned.slice(2);
      if (/^[6789]\d{8}$/.test(cleaned)) return '+34' + cleaned;
      if (/^34[6789]\d{8}$/.test(cleaned)) return '+' + cleaned;
      return cleaned;
    };

    const endpoint = (form.dataset.endpoint || '').trim();
    const successUrl = form.dataset.success || 'gracias.html';
    const fallbackUrl = form.getAttribute('action') || '';

    const clearStatus = () => {
      statusEl.textContent = '';
      statusEl.classList.remove('form-status--error');
    };

    const showError = (message, includeFallback = false) => {
      statusEl.textContent = message;
      statusEl.classList.add('form-status--error');

      if (includeFallback && fallbackUrl && fallbackUrl.startsWith('http')) {
        const link = document.createElement('a');
        link.className = 'form-status__link';
        link.href = fallbackUrl;
        link.target = '_blank';
        link.rel = 'noopener';
        link.textContent = 'Abrir el formulario alternativo';
        statusEl.append(' ', link);
      }
    };

    const updateProvinceBadge = () => {
      if (!zipInput || !provinceTag || !provinceNameEl) return;
      const province = detectProvince(zipInput.value);
      if (province) {
        provinceNameEl.textContent = province;
        provinceTag.classList.add('is-visible');
        provinceTag.setAttribute('aria-hidden', 'false');
      } else {
        provinceTag.classList.remove('is-visible');
        provinceTag.setAttribute('aria-hidden', 'true');
      }
    };

    [firstNameInput, emailInput, phoneInput, zipInput].forEach((el) => {
      if (!el) return;
      el.addEventListener('input', () => {
        clearStatus();
        if (el === zipInput) updateProvinceBadge();
      });
    });

    if (gdprCheckbox) {
      gdprCheckbox.addEventListener('change', clearStatus);
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      clearStatus();

      if (!form.reportValidity()) {
        return;
      }

      const formData = new FormData(form);
      const firstName = String(formData.get('first_name') || '').trim();
      const email = String(formData.get('email') || '').trim();
      const phoneRaw = String(formData.get('phone') || '').trim();
      const zipCode = String(formData.get('zip_code') || '').trim();
      const consent = formData.get('gdpr_consent') === '1';

      if (!firstName || !email || !phoneRaw || !zipCode || !consent) {
        showError('Revisa los campos obligatorios y acepta la política de privacidad.');
        return;
      }

      const phoneFormatted = formatPhoneForAN(phoneRaw);
      const province = detectProvince(zipCode);
      const originalBtnText = submitBtn ? submitBtn.textContent : '';

      if (submitBtn instanceof HTMLButtonElement) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sumándote…';
      }
      form.setAttribute('aria-busy', 'true');

      try {
        sessionStorage.setItem(
          'sumar_voluntaria',
          JSON.stringify({ firstName, province, zipCode })
        );
      } catch {
        // Ignorar si sessionStorage no está disponible
      }

      const postalEntry = { postal_code: zipCode };
      if (/^\d{5}$/.test(zipCode)) {
        postalEntry.country = 'ES';
      }

      const personObj = {
        given_name: firstName,
        email_addresses: [{ address: email, status: 'subscribed' }],
        postal_addresses: [postalEntry],
        custom_fields: { GDPR: '1' },
      };

      if (phoneFormatted) {
        personObj.phone_numbers = [
          { number: phoneFormatted, number_type: 'Mobile', status: 'subscribed' },
        ];
      }

      const payload = {
        person: personObj,
        'action_network:referrer_data': {
          source: 'sumar-andalucia-voluntarias',
        },
        triggers: {
          autoresponse: { enabled: true },
        },
      };

      try {
        if (endpoint) {
          const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify(payload),
          });

          if (!response.ok) {
            throw new Error(`El servidor respondió con estado ${response.status}`);
          }
        } else {
          await new Promise((resolve) => setTimeout(resolve, 420));
        }

        window.location.assign(successUrl);
      } catch (error) {
        console.error('Error al enviar la inscripción:', error);
        showError(
          'No hemos podido completar el envío en este momento. Inténtalo de nuevo en unos segundos.',
          true
        );
        if (submitBtn instanceof HTMLButtonElement) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalBtnText;
        }
        form.removeAttribute('aria-busy');
      }
    });
  }

  /* --------------------------------------------------------------------------
     3. Página de gracias y compartición WhatsApp (gracias.html)
     -------------------------------------------------------------------------- */
  function initThanksPage() {
    const waShare = document.getElementById('wa-share');
    const copyBtn = document.getElementById('copy-share');
    const greetingEl = document.getElementById('thanks-title');
    const provinceLineEl = document.getElementById('thanks-province-note');

    try {
      const raw = sessionStorage.getItem('sumar_voluntaria');
      if (raw) {
        const data = JSON.parse(raw);
        if (greetingEl && data.firstName) {
          greetingEl.textContent = `¡Gracias por sumarte, ${data.firstName}!`;
        }
        if (provinceLineEl && data.province) {
          provinceLineEl.textContent = `Ya estás conectada desde ${data.province}. Comparte este mensaje por WhatsApp para animar a más compañeras y compañeros a sumarse:`;
        }
      }
    } catch {
      // Sin personalización si no hay sessionStorage
    }

    if (waShare instanceof HTMLAnchorElement && waShare.dataset.text) {
      const ua = navigator.userAgent;
      const isIOS =
        /iPad|iPhone|iPod/.test(ua) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      const isMobile = isIOS || /Android|Mobi/i.test(ua);
      const rawText = waShare.dataset.text;
      const formatted = isIOS
        ? rawText.replace(/https:\/\/(\S+?)\/?(?=\s|$)/g, '$1')
        : rawText;
      const encoded = encodeURIComponent(formatted);

      if (isIOS) {
        waShare.href = `whatsapp://send?text=${encoded}`;
        waShare.removeAttribute('target');
      } else if (isMobile) {
        waShare.href = `https://wa.me/?text=${encoded}`;
      } else {
        waShare.href = `https://api.whatsapp.com/send?text=${encoded}`;
      }
    }

    if (copyBtn instanceof HTMLButtonElement && waShare instanceof HTMLAnchorElement) {
      const textToCopy = waShare.dataset.text || '';
      const originalLabel = copyBtn.textContent;

      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(textToCopy);
          copyBtn.textContent = '✓ Mensaje copiado al portapapeles';
          copyBtn.classList.add('is-copied');
          setTimeout(() => {
            copyBtn.textContent = originalLabel;
            copyBtn.classList.remove('is-copied');
          }, 2600);
        } catch {
          const area = document.createElement('textarea');
          area.value = textToCopy;
          area.style.position = 'fixed';
          area.style.opacity = '0';
          document.body.appendChild(area);
          area.select();
          document.execCommand('copy');
          document.body.removeChild(area);
          copyBtn.textContent = '✓ Mensaje copiado';
          copyBtn.classList.add('is-copied');
          setTimeout(() => {
            copyBtn.textContent = originalLabel;
            copyBtn.classList.remove('is-copied');
          }, 2600);
        }
      });
    }
  }

  function boot() {
    initBackgroundSlideshow();
    initTypewriterHeadline();
    initSignupForm();
    initThanksPage();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
