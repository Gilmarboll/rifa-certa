const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

// Apenas a demonstração local, com um único processo. Nunca salvar o restante
// do estado da aplicação (campanhas, pagamentos etc.) neste arquivo.
function snapshot({ boloes, bolaoTickets, bolaoTicketShares = [] }) {
  return { boloes, bolaoTickets, bolaoTicketShares };
}

function openDemoBoloes(directory) {
  const file = path.join(directory, 'boloes.json');
  fs.mkdirSync(directory, { recursive: true, mode: 0o700 });

  function read() {
    let raw;
    try {
      raw = fs.readFileSync(file, 'utf8');
    } catch (err) {
      if (err.code === 'ENOENT') return snapshot({ boloes: [], bolaoTickets: [] });
      throw err;
    }
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      throw new Error('Arquivo de bolões inválido. Verifique ' + file + ' antes de reiniciar.');
    }
    if (![data?.boloes, data?.bolaoTickets, data?.bolaoTicketShares].every(Array.isArray)) {
      throw new Error('Arquivo de bolões incompleto: ' + file);
    }
    return snapshot(data);
  }

  function write(data) {
    const temp = file + '.' + randomUUID() + '.tmp';
    const json = JSON.stringify(snapshot(data));
    const fd = fs.openSync(temp, 'wx', 0o600);
    try {
      try {
        fs.writeFileSync(fd, json);
        fs.fsyncSync(fd);
      } finally {
        fs.closeSync(fd);
      }
      fs.renameSync(temp, file);
    } catch (err) {
      fs.rmSync(temp, { force: true });
      throw err;
    }
  }

  return { read, write };
}

module.exports = { openDemoBoloes, snapshot };
