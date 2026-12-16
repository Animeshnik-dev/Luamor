/* Script transfer: server-issued intent + authoritative five-second delay. */
(function () {
  'use strict';
  var dialog = document.querySelector('[data-transfer-dialog]'); if (!dialog) return;
  var form = dialog.querySelector('form'), input = document.getElementById('transfer-recipient');
  var review = dialog.querySelector('[data-transfer-review]'), confirm = dialog.querySelector('[data-transfer-confirm]');
  var agree = dialog.querySelector('[data-transfer-agree]'), status = dialog.querySelector('[data-transfer-status]');
  var scriptId = '', intent = null, readyAt = 0, timer, busy = false, generation = 0;
  async function request(path, body) {
    var controller = new AbortController(), timeout = setTimeout(function () { controller.abort(); }, 15000);
    try {
      var response = await fetch(path, {method: 'POST', credentials: 'same-origin', cache: 'no-store', signal: controller.signal,
        headers: {'Content-Type': 'application/json', 'X-Kingmor-Workspace': '1'}, body: JSON.stringify(body)});
      var data = await response.json(); if (!response.ok) throw Error(data.error || 'Transfer could not be saved.'); return data;
    } finally { clearTimeout(timeout); }
  }
  function tick() {
    var left = Math.max(0, Math.ceil((readyAt - Date.now()) / 1000));
    confirm.disabled = busy || !intent || left > 0 || !agree.checked;
    dialog.querySelector('[data-transfer-countdown]').textContent = left ? 'Read the warning. Confirm is available in ' + left + 's.' : 'Review the recipient carefully before confirming.';
  }
  function reset() { generation++; clearInterval(timer); intent = null; busy = false; input.readOnly = false; agree.checked = false; review.hidden = true; form.reset(); form.querySelector('button[type=submit]').disabled = false; status.textContent = ''; }
  document.querySelectorAll('[data-transfer-script]').forEach(function (button) {
    button.addEventListener('click', function () {
      reset(); scriptId = button.dataset.transferScript;
      dialog.querySelector('[data-transfer-script-name]').textContent = button.dataset.transferName;
      document.querySelectorAll('.menu.show').forEach(function (menu) { menu.classList.remove('show'); document.querySelectorAll('.dots[aria-controls]').forEach(function (button) { if (button.getAttribute('aria-controls') === menu.id) button.setAttribute('aria-expanded','false'); }); });
      dialog.showModal(); input.focus();
    });
  });
  dialog.querySelector('[data-transfer-close]').addEventListener('click', function () { if (!busy) dialog.close(); });
  dialog.addEventListener('cancel', function (event) { if (busy) event.preventDefault(); });
  dialog.addEventListener('close', reset);
  input.addEventListener('input', function () { intent = null; review.hidden = true; clearInterval(timer); });
  agree.addEventListener('change', tick);
  form.addEventListener('submit', async function (event) {
    event.preventDefault(); if (busy) return;
    busy = true; input.readOnly = true; var turn = generation; intent = null; review.hidden = true; status.textContent = 'Checking ownership and recipient…'; form.querySelector('button[type=submit]').disabled = true;
    try {
      var data = await request('/api/script/transfer/start', {scriptId: scriptId, toUsername: input.value.trim()});
      if (turn !== generation || !dialog.open) return;
      intent = data.transferId; readyAt = Date.now() + Math.max(5000, data.confirmAfterMs || 0); agree.checked = false;
      dialog.querySelector('[data-transfer-warning]').textContent = data.warning;
      dialog.querySelector('[data-transfer-target]').textContent = 'New owner: ' + data.recipient.username + ' · ' + data.recipient.id;
      review.hidden = false; status.textContent = ''; clearInterval(timer); timer = setInterval(tick, 250);
    } catch (error) { if (turn === generation) status.textContent = error.name === 'AbortError' ? 'Request timed out. Please try again.' : error.message; }
    finally { if (turn === generation) { busy = false; input.readOnly = false; form.querySelector('button[type=submit]').disabled = false; tick(); } }
  });
  confirm.addEventListener('click', async function () {
    if (busy || confirm.disabled || !intent) return;
    busy = true; input.readOnly = true; tick(); status.textContent = 'Transferring ownership…';
    try {
      var data = await request('/api/script/transfer/confirm', {transferId: intent});
      if (data.ok !== true) throw Error('Transfer was not confirmed.');
      location.replace('/dashboard');
    } catch (error) { busy = false; input.readOnly = false; intent = null; review.hidden = true; status.textContent = error.message + ' Review a new transfer to retry.'; form.querySelector('button[type=submit]').disabled = false; }
  });
})();
