// Extraído del portal original (funcionalidad de formularios y popups).
(function () {
  'use strict';
  if (window.__sumar_participation) return;
  window.__sumar_participation = true;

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
  function initParticipationModals() {
    const modals = Array.from(document.querySelectorAll('.smodal'));
    if (!modals.length) return;

    let activeModal = null;
    let lastTrigger = null;

    function openModal(id, trigger) {
      const modal = document.getElementById(id);
      if (!modal) return;
      if (activeModal && activeModal !== modal) closeModal(activeModal);
      activeModal = modal;
      lastTrigger = trigger || document.activeElement;
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      const firstInput = modal.querySelector('input:not([type="hidden"]), select, button.sdon-freq__btn');
      if (firstInput instanceof HTMLElement) {
        later(() => firstInput.focus(), 60);
      }
    }

    function closeModal(modal) {
      const target = modal || activeModal;
      if (!target) return;
      target.classList.remove('is-open');
      target.setAttribute('aria-hidden', 'true');
      if (activeModal === target) activeModal = null;
      document.body.style.overflow = '';
      if (lastTrigger instanceof HTMLElement) {
        lastTrigger.focus();
        lastTrigger = null;
      }
    }

    document.querySelectorAll('[data-open-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-open-modal');
        if (id) openModal(id, btn);
      });
    });

    // Toda la tarjeta de #como-participar funciona como botón interactivo además de su botón interior
    document.querySelectorAll('.pcard').forEach((card) => {
      card.addEventListener('click', (e) => {
        const target = e.target;
        if (target instanceof Element && target.closest('a, button')) return;
        const innerAction = card.querySelector('.pcard__btn');
        if (innerAction instanceof HTMLElement) {
          innerAction.click();
        }
      });
    });

    modals.forEach((modal) => {
      modal.querySelectorAll('[data-close-modal]').forEach((el) => {
        el.addEventListener('click', () => closeModal(modal));
      });
    });

    listen(document, 'keydown', (e) => {
      if (e.key === 'Escape' && activeModal) {
        e.preventDefault();
        closeModal(activeModal);
      }
    });

    // 1. Modal Red de voluntarias (conectado en vivo a Action Network)
    const volForm = document.getElementById('modal-vol-form');
    const volStatus = document.getElementById('modal-vol-status');
    const volZip = document.getElementById('mvol_zip');
    const volBadge = document.getElementById('mvol-prov-badge');

    if (volZip && volBadge) {
      volZip.addEventListener('input', () => {
        const prov = detectProvince(volZip.value);
        if (prov) {
          volBadge.textContent = prov;
          volBadge.classList.add('is-visible');
        } else {
          volBadge.classList.remove('is-visible');
        }
      });
    }

    if (volForm instanceof HTMLFormElement && volStatus) {
      volForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        volStatus.textContent = '';
        volStatus.className = 'smodal__status';
        if (!volForm.reportValidity()) {
          volStatus.textContent = 'Completa los campos obligatorios y acepta la política de privacidad.';
          volStatus.classList.add('smodal__status--err');
          return;
        }
        const fd = new FormData(volForm);
        const firstName = String(fd.get('first_name') || '').trim();
        const lastName = String(fd.get('last_name') || '').trim();
        const email = String(fd.get('email') || '').trim();
        const phone = formatPhoneForAN(String(fd.get('phone') || '').trim());
        const zip = String(fd.get('zip_code') || '').trim();
        const btn = volForm.querySelector('button[type="submit"]');
        const origText = btn ? btn.textContent : '';

        if (btn instanceof HTMLButtonElement) {
          btn.disabled = true;
          btn.textContent = 'Enviando…';
        }

        const postalEntry = { postal_code: zip };
        if (/^\d{5}$/.test(zip)) postalEntry.country = 'ES';
        const personObj = {
          given_name: firstName,
          family_name: lastName,
          email_addresses: [{ address: email, status: 'subscribed' }],
          postal_addresses: [postalEntry],
          custom_fields: { GDPR: '1' },
        };
        if (phone) {
          personObj.phone_numbers = [{ number: phone, number_type: 'Mobile', status: 'subscribed' }];
        }

        try {
          const endpoint = (volForm.dataset.endpoint || '').trim();
          if (endpoint) {
            const res = await fetch(endpoint, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
              body: JSON.stringify({
                person: personObj,
                'action_network:referrer_data': { source: 'sumar-andalucia-modal-voluntarias' },
                triggers: { autoresponse: { enabled: true } },
              }),
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
          }
          volForm.reset();
          if (volBadge) volBadge.classList.remove('is-visible');
          volStatus.innerHTML =
            `<strong>¡Gracias, ${firstName}!</strong> Ya formas parte de la red de voluntariado de Sumar Andalucía. Te escribiremos muy pronto.`;
          volStatus.classList.add('smodal__status--ok');
        } catch (err) {
          console.error('Error en modal voluntarias:', err);
          volStatus.textContent = 'No hemos podido registrar tu inscripción ahora mismo. Inténtalo de nuevo en unos segundos.';
          volStatus.classList.add('smodal__status--err');
        } finally {
          if (btn instanceof HTMLButtonElement) {
            btn.disabled = false;
            btn.textContent = origText;
          }
        }
      });
    }

    // 2. Modal Hazte miembro (Action Network oficial + renovación en vivo + cuota reducida sin cortes)
    const memForm = document.getElementById('modal-mem-form');
    const memStatus = document.getElementById('modal-mem-status');
    const memQuota = document.getElementById('mmem_quota');
    const memPeriod = document.getElementById('mmem_period');
    const memRenewal = document.getElementById('mmem-renewal');
    const memReducedWrap = document.getElementById('mmem-reduced-wrap');
    const memReducedSelect = document.getElementById('mmem_reduced_reason');

    const PERIOD_LABELS = { '1': 'mes', '3': 'trimestre', '6': 'semestre', '12': 'año' };

    function updateMemberRenewal() {
      if (!(memQuota instanceof HTMLSelectElement) || !(memPeriod instanceof HTMLSelectElement) || !memRenewal) return;
      const q = parseFloat(memQuota.value || '5');
      const months = parseInt(memPeriod.value || '1', 10);
      const total = (q * months).toFixed(2).replace('.', ',');
      memRenewal.textContent = `${total} € / ${PERIOD_LABELS[String(months)] || 'mes'}`;
      const isReduced = q === 2;
      if (memReducedWrap) memReducedWrap.classList.toggle('is-hidden', !isReduced);
      if (memReducedSelect instanceof HTMLSelectElement) memReducedSelect.required = isReduced;
    }

    if (memQuota && memPeriod) {
      memQuota.addEventListener('change', updateMemberRenewal);
      memPeriod.addEventListener('change', updateMemberRenewal);
      updateMemberRenewal();
    }

    if (memForm instanceof HTMLFormElement && memStatus) {
      memForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        memStatus.textContent = '';
        memStatus.className = 'smodal__status';
        if (!memForm.reportValidity()) {
          memStatus.textContent = 'Revisa los campos obligatorios, el Código Ético y la política de privacidad.';
          memStatus.classList.add('smodal__status--err');
          return;
        }

        const fd = new FormData(memForm);
        const firstName = String(fd.get('first_name') || '').trim();
        const lastName = String(fd.get('last_name') || '').trim();
        const dni = String(fd.get('dni') || '').trim();
        const birthDate = String(fd.get('birth_date') || '').trim();
        const email = String(fd.get('email') || '').trim();
        const phone = formatPhoneForAN(String(fd.get('phone') || '').trim());
        const address = String(fd.get('address') || '').trim();
        const city = String(fd.get('city') || '').trim();
        const province = String(fd.get('province') || '').trim();
        const zip = String(fd.get('zip_code') || '').trim();
        const quota = String(fd.get('quota') || '5');
        const period = String(fd.get('period') || '1');
        const reducedReason = quota === '2' ? String(fd.get('reduced_reason') || '') : '';
        const renewalText = memRenewal ? memRenewal.textContent : '';
        const btn = memForm.querySelector('button[type="submit"]');
        const origText = btn ? btn.textContent : '';

        if (btn instanceof HTMLButtonElement) {
          btn.disabled = true;
          btn.textContent = 'Enviando…';
        }

        const postalEntry = {
          address_lines: [address],
          locality: city,
          region: province,
          postal_code: zip,
          country: 'ES',
        };
        const personObj = {
          given_name: firstName,
          family_name: lastName,
          email_addresses: [{ address: email, status: 'subscribed' }],
          postal_addresses: [postalEntry],
          custom_fields: {
            DNI: dni,
            fecha_nacimiento: birthDate,
            cuota_mensual: quota,
            periodicidad: PERIOD_LABELS[period] || period,
            motivo_cuota_reducida: reducedReason,
            codigo_etico: '1',
            GDPR: '1',
          },
        };
        if (phone) {
          personObj.phone_numbers = [{ number: phone, number_type: 'Mobile', status: 'subscribed' }];
        }

        try {
          const endpoint = (memForm.dataset.endpoint || '').trim();
          if (endpoint) {
            const res = await fetch(endpoint, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
              body: JSON.stringify({
                person: personObj,
                'action_network:referrer_data': { source: 'sumar-andalucia-modal-miembro' },
                triggers: { autoresponse: { enabled: true } },
              }),
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
          }
          memForm.reset();
          updateMemberRenewal();
          memStatus.innerHTML =
            `<strong>¡Bienvenida/o, ${firstName}!</strong> Hemos registrado tu solicitud de alta (<strong>${renewalText}</strong>). Si necesitas finalizar la domiciliación bancaria, puedes hacerlo también en:<br><a href="https://movimientosumar.es/hazte-miembro/" target="_blank" rel="noopener">movimientosumar.es/hazte-miembro &nearr;</a>`;
          memStatus.classList.add('smodal__status--ok');
        } catch (err) {
          console.error('Error enviando alta de miembro a Action Network:', err);
          memStatus.innerHTML =
            `No hemos podido completar el envío directo ahora mismo. Puedes finalizar tu alta (<strong>${renewalText}</strong>) en la página oficial:<br><a href="https://movimientosumar.es/hazte-miembro/" target="_blank" rel="noopener">Ir a movimientosumar.es/hazte-miembro &nearr;</a>`;
          memStatus.classList.add('smodal__status--err');
        } finally {
          if (btn instanceof HTMLButtonElement) {
            btn.disabled = false;
            btn.textContent = origText;
          }
        }
      });
    }
  }


  function run() { initParticipationModals(); }
  document.addEventListener('astro:page-load', run);
})();
