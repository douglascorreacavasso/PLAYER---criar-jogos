/* Opt-in download, automatic discovery once in installed PLAYER. Never executes a binary. */
(function () {
  'use strict';
  const checkButton = document.getElementById('player-update-check');
  const status = document.getElementById('player-update-status');
  const download = document.getElementById('player-update-download');
  if (!checkButton || !status || !download) return;
  const request = async path => {
    const result = await fetch('/api/player/update/' + path, { cache: 'no-store', credentials: 'same-origin' });
    const body = await result.json();
    if (!result.ok || !body.ok) throw new Error(body.erro || 'Verificação indisponível');
    return body;
  };
  async function check() {
    checkButton.disabled = true;
    download.hidden = true;
    status.textContent = 'Verificando versão…';
    try {
      const result = await request('check');
      if (result.candidate) {
        status.textContent = 'Nova versão ' + result.candidate.tag + ' — salve seu projeto e feche o PLAYER antes de executar o instalador.';
        download.hidden = false;
      } else status.textContent = 'Versão atual: ' + result.version + '. Nenhuma atualização compatível encontrada.';
    } catch (err) {
      status.textContent = err.message || 'Verificação indisponível; uso offline mantido.';
    } finally { checkButton.disabled = false; }
  }
  checkButton.addEventListener('click', check);
  request('status').then(result => {
    if (result.enabled) { checkButton.hidden = false; check(); }
  }).catch(() => {}); // previews or older offline backends must still open normally
})();
