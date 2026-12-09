// Envío directo de los formularios de registro (Action Network), como en el portal original.
(function () {
  'use strict';
  if (window.__sumar_signup) return;
  window.__sumar_signup = true;
  var ENDPOINT = 'https://actionnetwork.org/api/v2/forms/0def2fa6-bc4a-49ea-a670-dda66ffc4f4c/submissions';

  function digits(v) { return String(v || '').trim(); }

  function buildPayload(form) {
    var fd = new FormData(form);
    var firstName = digits(fd.get('first_name'));
    var email = digits(fd.get('email'));
    var phone = digits(fd.get('phone'));
    var zip = digits(fd.get('zip'));
    var person = {
      given_name: firstName,
      email_addresses: [{ address: email, status: 'subscribed' }],
      postal_addresses: [{ postal_code: zip, country: 'ES' }],
      custom_fields: { GDPR: '1' }
    };
    if (phone) {
      person.phone_numbers = [{ number: phone, number_type: 'Mobile', status: 'subscribed' }];
    }
    return {
      person: person,
      'action_network:referrer_data': { source: 'sumar-andalucia-home' },
      triggers: { autoresponse: { enabled: true } }
    };
  }

  function init(form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!form.reportValidity()) return;
      var status = form.querySelector('.form-status');
      var btn = form.querySelector('button[type="submit"]');
      var original = btn ? btn.textContent : '';
      if (btn) { btn.disabled = true; btn.textContent = 'Enviando…'; }
      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(buildPayload(form))
      }).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        window.location.assign('/voluntarias/gracias.html');
      }).catch(function (err) {
        console.error('Error enviando a Action Network:', err);
        if (status) status.textContent = 'No hemos podido enviar el formulario ahora mismo. Inténtalo de nuevo en unos segundos.';
        if (btn) { btn.disabled = false; btn.textContent = original; }
      });
    });
  }

  function run() {
    document.querySelectorAll('.signup-form').forEach(init);
  }
  document.addEventListener('astro:page-load', run);
})();
