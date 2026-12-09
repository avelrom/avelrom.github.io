// Extraído del portal original (funcionalidad de formularios y popups).
(function () {
  'use strict';

  let scope = [];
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
    return SPAIN_PROVINCES[cleaned.slice(0, 2)] || null;
  }

  function formatPhoneForAN(raw) {
    const cleaned = String(raw || '').replace(/[\s\-().]/g, '');
    if (!cleaned) return '';
    if (cleaned.startsWith('+')) return cleaned;
    if (cleaned.startsWith('00')) return '+' + cleaned.slice(2);
    if (/^[6789]\d{8}$/.test(cleaned)) return '+34' + cleaned;
    if (/^34[6789]\d{8}$/.test(cleaned)) return '+' + cleaned;
    return cleaned;
  }

  function listen(target, type, fn, opts) {
    target.addEventListener(type, fn, opts);
    scope.push(() => target.removeEventListener(type, fn, opts));
  }
  function every(ms, fn) {
    const id = window.setInterval(fn, ms);
    scope.push(() => window.clearInterval(id));
    return id;
  }
  function later(fn, ms) {
    const id = window.setTimeout(fn, ms);
    scope.push(() => window.clearTimeout(id));
    return id;
  }
  function frame(fn) {
    const id = window.requestAnimationFrame(fn);
    scope.push(() => window.cancelAnimationFrame(id));
    return id;
  }
  function initHomeForm() {
    const form = document.getElementById('home-signup-form');
    const statusEl = document.getElementById('home-form-status');
    const zipInput = document.getElementById('home_zip');
    const pill = document.getElementById('home-province-pill');
    const pillName = document.getElementById('home-province-name');

    if (!(form instanceof HTMLFormElement) || !(statusEl instanceof HTMLElement)) return;

    const endpoint = (form.dataset.endpoint || '').trim();
    const submitBtn = form.querySelector('button[type="submit"]');

    if (zipInput && pill && pillName) {
      zipInput.addEventListener('input', () => {
        const prov = detectProvince(zipInput.value);
        if (prov) {
          pillName.textContent = prov;
          pill.classList.add('is-visible');
          zipInput.classList.add('has-province');
        } else {
          pill.classList.remove('is-visible');
          zipInput.classList.remove('has-province');
        }
      });
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      statusEl.textContent = '';
      statusEl.className = 'form-status';

      if (!form.reportValidity()) return;

      const fd = new FormData(form);
      const firstName = String(fd.get('first_name') || '').trim();
      const email = String(fd.get('email') || '').trim();
      const phoneRaw = String(fd.get('phone') || '').trim();
      const zipCode = String(fd.get('zip_code') || '').trim();
      const consent = fd.get('gdpr') === '1';

      if (!firstName || !email || !phoneRaw || !zipCode || !consent) {
        statusEl.textContent = 'Revisa los campos obligatorios y acepta la política de privacidad.';
        statusEl.classList.add('form-status--err');
        return;
      }

      const province = detectProvince(zipCode);
      const phoneFormatted = formatPhoneForAN(phoneRaw);
      const origText = submitBtn ? submitBtn.textContent : '';

      if (submitBtn instanceof HTMLButtonElement) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Enviando…';
      }

      try {
        sessionStorage.setItem(
          'sumar_voluntaria',
          JSON.stringify({ firstName, province, zipCode })
        );
      } catch {
        // Sin sessionStorage
      }

      const postalEntry = { postal_code: zipCode };
      if (/^\d{5}$/.test(zipCode)) postalEntry.country = 'ES';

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
        'action_network:referrer_data': { source: 'sumar-andalucia-home' },
        triggers: { autoresponse: { enabled: true } },
      };

      try {
        if (endpoint) {
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify(payload),
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
        }
        window.location.assign('/voluntarias/gracias.html');
      } catch (err) {
        console.error('Error enviando a Action Network:', err);
        statusEl.textContent =
          'No hemos podido enviar el formulario ahora mismo. Inténtalo de nuevo en unos segundos.';
        statusEl.classList.add('form-status--err');
        if (submitBtn instanceof HTMLButtonElement) {
          submitBtn.disabled = false;
          submitBtn.textContent = origText;
        }
      }
    });
  }


  function run() { initHomeForm(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();
