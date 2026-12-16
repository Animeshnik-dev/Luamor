/* PIN gate. The short-lived unlock ticket is memory-only and cleared on exit. */
(function () {
  'use strict';
  var gate = document.querySelector('[data-vault-gate]'); if (!gate) return;
  var content = document.querySelector('[data-vault-content]'), form = document.querySelector('[data-vault-unlock]');
  var pin = document.getElementById('vault-pin'), repeat = document.getElementById('vault-pin-repeat');
  var note = document.querySelector('[data-vault-status]'), list = document.querySelector('[data-backup-list]');
  var token = null, configured = null, offset = 0, expires, pending = false, epoch = 0, fileTurn = 0, listGeneration = 0;
  var requests = new Set(), downloads = new Set(), leaving = false;
  function say(selector, text) { document.querySelector(selector).textContent = text; }
  async function api(path, method, body, download) {
    var controller = new AbortController(), timeout = setTimeout(function () { controller.abort(); }, 20000);
    requests.add(controller);
    try {
      var response = await fetch(path, {method: method || 'GET', cache: 'no-store', credentials: 'same-origin', signal: controller.signal,
        headers: Object.assign({'Content-Type': 'application/json', 'X-Kingmor-Workspace': '1'}, token ? {'X-Kingmor-Vault': token} : {}),
        body: body === undefined ? undefined : JSON.stringify(body)});
      if (response.status === 401) lock();
      if (!response.ok) { var error = await response.json(); throw Error(error.error || 'Vault request failed.'); }
      return await (download ? response.blob() : response.json());
    } finally { clearTimeout(timeout); requests.delete(controller); }
  }
  function lock() {
    epoch++; fileTurn++; listGeneration++; token = null; source = null; pending = false;
    form.querySelector('button').disabled = configured === null;
    document.querySelector('[data-backup-save] button[type=submit]').disabled = false;
    document.querySelectorAll('.pin-settings button[type=submit]').forEach(function (button) { button.disabled = false; });
    requests.forEach(function (controller) { controller.abort(); }); requests.clear();
    downloads.forEach(function (url) { URL.revokeObjectURL(url); }); downloads.clear();
    document.querySelector('[data-backup-save]').reset();
    ['[data-backup-file-name]','[data-backup-save-status]','[data-backup-list-status]','[data-vault-pin-status]'].forEach(function (selector) { say(selector, ''); });
    if (fileInput) fileInput.value = ''; clearTimeout(expires); gate.hidden = false; content.hidden = true; list.textContent = ''; pin.value = ''; repeat.value = '';
    document.querySelectorAll('.pin-settings input').forEach(function (input) { input.value = ''; });
    note.textContent = 'Vault locked. Enter your PIN to continue.';
  }
  async function status() {
    var turn = epoch;
    form.querySelector('button').disabled = true;
    try {
      var data = await api('/api/backups/status'); if (leaving || turn !== epoch) return; configured = data.configured;
      repeat.parentElement.hidden = configured;
      repeat.required = !configured;
      var heading = document.querySelector('[data-vault-heading]'), button = form.querySelector('button');
      heading.dataset.i18n = configured ? 'Unlock your backups' : 'Create PIN';
      button.dataset.i18n = configured ? 'Unlock vault' : 'Create PIN';
      heading.textContent = window.kingmorT ? kingmorT(heading.dataset.i18n) : heading.dataset.i18n;
      button.textContent = window.kingmorT ? kingmorT(button.dataset.i18n) : button.dataset.i18n;
      note.textContent = configured ? '' : 'Choose a 6–12 digit PIN. Without it, no source backup can be created or opened.';
      form.querySelector('button').disabled = false;
    } catch (error) { if (!leaving && turn === epoch) note.textContent = error.name === 'AbortError' ? 'Request timed out. Reload this page to retry.' : error.message; }
  }
  async function load() {
    if (!token || leaving) return;
    var turn = epoch, generation = ++listGeneration;
    say('[data-backup-list-status]', 'Loading your backups…');
    try {
      var data = await api('/api/backups?offset=' + offset);
      if (turn !== epoch || generation !== listGeneration || !token) return;
      list.textContent = '';
      data.backups.forEach(function (item) {
        var row = document.createElement('article'); row.className = 'backup-item';
        var info = document.createElement('div'), title = document.createElement('b'), meta = document.createElement('small');
        title.textContent = item.name; meta.textContent = Math.ceil(item.bytes / 1024) + ' KB · ' + new Date(item.createdAt).toLocaleDateString(document.documentElement.lang);
        info.append(title, meta); row.appendChild(info);
        ['Download', 'Delete'].forEach(function (action) {
          var button = document.createElement('button'); button.type = 'button'; button.className = 'btn btn-ghost btn-sm'; button.textContent = action;
          button.addEventListener('click', async function () {
            if (action === 'Delete' && !window.confirm('Permanently delete this backup? Your Dashboard script is not affected.')) return;
            button.disabled = true;
            try {
              if (action === 'Download') {
                var blob = await api('/api/backups/' + encodeURIComponent(item.id) + '/download', 'POST', {}, true);
                if (turn !== epoch || !token) return;
                var url = URL.createObjectURL(blob), link = document.createElement('a');
                link.href = url; link.download = item.name.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/\.lua$/i, '') + '.lua';
                downloads.add(url); document.body.appendChild(link); link.click(); link.remove(); setTimeout(function () { URL.revokeObjectURL(url); downloads.delete(url); }, 1000);
              } else { await api('/api/backups/' + encodeURIComponent(item.id), 'DELETE', {}); if (turn !== epoch || !token || leaving) return; await load(); }
            } catch (error) { if (turn === epoch && !leaving) say('[data-backup-list-status]', error.message); }
            finally { button.disabled = false; }
          }); row.appendChild(button);
        }); list.appendChild(row);
      });
      if (!data.backups.length) list.textContent = 'No backups here yet. Save a source file to start your archive.';
      document.querySelector('[data-backup-prev]').disabled = offset === 0;
      document.querySelector('[data-backup-next]').disabled = !data.more;
      say('[data-backup-list-status]', '');
    } catch (error) { if (turn === epoch && generation === listGeneration) say('[data-backup-list-status]', error.message); }
  }
  form.addEventListener('submit', async function (event) {
    event.preventDefault(); if (pending || configured === null) return;
    if (!configured && pin.value !== repeat.value) { note.textContent = 'PINs do not match.'; return; }
    pending = true; var turn = epoch, button = form.querySelector('button'); button.disabled = true;
    var input = pin.value; pin.value = ''; repeat.value = ''; note.textContent = 'Verifying…';
    try {
      if (!configured) { await api('/api/backups/setup', 'POST', {pin: input}); input = ''; if (turn !== epoch) return; await status(); if (turn !== epoch || leaving) return; note.textContent = 'PIN created. Enter it to unlock your vault.'; return; }
      var data = await api('/api/backups/unlock', 'POST', {pin: input}); input = ''; if (turn !== epoch) return; token = data.token;
      gate.hidden = true; content.hidden = false; note.textContent = ''; offset = 0;
      clearTimeout(expires); expires = setTimeout(lock, data.expiresIn * 1000); await load();
    } catch (error) { if (turn === epoch && !leaving) note.textContent = error.name === 'AbortError' ? 'Request timed out. Please try again.' : error.message; }
    finally { input = ''; if (turn === epoch) { pending = false; button.disabled = false; } }
  });
  document.querySelector('[data-vault-lock]').addEventListener('click', lock);
  document.querySelector('[data-backup-refresh]').addEventListener('click', load);
  document.querySelector('[data-backup-prev]').addEventListener('click', function () { offset = Math.max(0, offset - 50); load(); });
  document.querySelector('[data-backup-next]').addEventListener('click', function () { offset += 50; load(); });
  var fileInput = document.getElementById('backup-file'), source = null;
  fileInput.addEventListener('change', async function () {
    source = null; var turn = ++fileTurn, lockEpoch = epoch, file = fileInput.files[0]; if (!file || !token) return;
    if (file.size > 2097152 || !/\.(lua|luau|txt)$/i.test(file.name)) { say('[data-backup-file-name]', 'Choose a Lua/Luau text file up to 2 MiB.'); fileInput.value = ''; return; }
    try {
      var text = await file.text(); if (!token || turn !== fileTurn || lockEpoch !== epoch || leaving) return;
      source = text; document.getElementById('backup-script').value = '';
      say('[data-backup-file-name]', file.name); document.getElementById('backup-name').value = file.name;
    } catch (error) { if (token && turn === fileTurn && lockEpoch === epoch && !leaving) say('[data-backup-file-name]', 'Could not read this file. Please choose it again.'); }
  });
  document.getElementById('backup-script').addEventListener('change', function () { fileTurn++; source = null; fileInput.value = ''; say('[data-backup-file-name]', ''); });
  document.querySelector('[data-backup-save]').addEventListener('submit', async function (event) {
    event.preventDefault(); var turn = epoch, button = event.currentTarget.querySelector('button[type=submit]'); if (button.disabled || !token) return;
    var body = {name: document.getElementById('backup-name').value.trim()}, scriptId = document.getElementById('backup-script').value;
    if (scriptId) body.scriptId = scriptId; else if (source !== null) body.source = source; else { say('[data-backup-save-status]', 'Choose a script or upload a source file.'); return; }
    button.disabled = true;
    try { await api('/api/backups', 'POST', body); body = {}; if (turn !== epoch || !token || leaving) return; source = null; fileInput.value = ''; offset = 0; say('[data-backup-save-status]', 'Backup encrypted and saved.'); await load(); }
    catch (error) { if (turn === epoch && !leaving) say('[data-backup-save-status]', error.message); }
    finally { body = {}; if (turn === epoch) button.disabled = false; }
  });
  document.querySelectorAll('[data-vault-pin-change], [data-vault-reset]').forEach(function (form) {
    form.addEventListener('submit', async function (event) {
      event.preventDefault(); var turn = epoch, button = form.querySelector('button'); if (button.disabled || !token) return; button.disabled = true;
      var resetting = form.hasAttribute('data-vault-reset');
      var body = resetting ? {reset: true, currentPin: form.elements.currentPin.value, confirm: form.elements.confirm.value} :
        {currentPin: document.getElementById('vault-current-pin').value, newPin: document.getElementById('vault-new-pin').value};
      form.querySelectorAll('input[type=password]').forEach(function (input) { input.value = ''; });
      try { await api('/api/backups/pin', 'POST', body); body = {}; if (turn !== epoch || leaving) return; lock(); var lockedEpoch = epoch; await status(); if (lockedEpoch !== epoch || leaving) return; note.textContent = resetting ? 'Vault reset. Set a new PIN to start again.' : 'PIN changed. Unlock with your new PIN.'; }
      catch (error) { if (turn === epoch && !leaving) say('[data-vault-pin-status]', error.message); }
      finally { body = {}; if (turn === epoch) button.disabled = false; }
    });
  });
  window.addEventListener('pagehide', function () { leaving = true; lock(); });
  window.addEventListener('pageshow', function (event) { if (event.persisted) { leaving = false; lock(); status(); } });
  status();
})();
