const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { openDemoBoloes } = require('../demo-boloes');

// O executor do Node isola este arquivo: nunca usar o banco nem o login do projeto.
process.env.DATABASE_URL = '';
process.env.ADMIN_USER = 'teste';
process.env.ADMIN_PASSWORD = 'apenas-teste-local';

function tempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rifa-demo-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

async function start(dir) {
  delete require.cache[require.resolve('../server')];
  const { app, initDatabase } = require('../server');
  await initDatabase(dir);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  let token;
  async function request(url, method = 'GET', body, status = 200) {
    const res = await fetch(base + url, {
      method, body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (token || '') }
    });
    assert.equal(res.status, status, method + ' ' + url);
    if (res.ok) return res.json();
  }
  const close = () => new Promise(resolve => server.close(resolve));
  try {
    token = (await request('/api/admin/login', 'POST', {
      user: process.env.ADMIN_USER, password: process.env.ADMIN_PASSWORD
    })).token;
    return { request, close };
  } catch (err) {
    await close();
    throw err;
  }
}

const contest = { title: 'Teste', price: 10, date: '2099-01-01', closeTime: '11:00', drawTimes: '11:20' };
const customer = { name: 'Cliente teste', phone: '00000000000' };
const picks = [3, 25, 7, 5, 1, 6, 5, 18, 12, 16];

test('reinício mantém concurso, cartelas, reis, pontuação e link compartilhado', async t => {
  const dir = tempDir(t);
  let api = await start(dir);
  t.after(() => api.close());
  const b = await api.request('/api/admin/boloes', 'POST', contest);
  assert.equal(b.contestNumber, 1);
  const { tickets } = await api.request('/api/bolao/' + b.id + '/test-tickets', 'POST', {
    ...customer, games: [picks, [9, 24, 20, 16, 11, 22, 1, 17, 16, 12]]
  });
  const ids = tickets.map(ticket => ticket.id);
  const { url } = await api.request('/api/bolao-ticket-shares', 'POST', { ids });
  const share = new URL(url, 'http://localhost').searchParams.get('share');
  const { ticket } = await api.request('/api/bolao/' + b.id + '/test-ticket', 'POST', { ...customer, picks });
  await api.request('/api/admin/bolao/' + b.id + '/results', 'POST', { time: '11:20', groups: [3, 5, 5, 7, 25] });
  await api.request('/api/admin/bolao/' + b.id + '/status', 'PATCH', { status: 'pausado' });
  await api.close();
  api = await start(dir);
  const [loaded] = await api.request('/api/admin/boloes');
  assert.equal(loaded.id, b.id);
  assert.equal(loaded.status, 'pausado');
  assert.deepEqual(await api.request('/api/bolao-ticket-shares/' + share), { ids });
  for (const before of [...tickets, ticket]) {
    const after = await api.request('/api/bolao-ticket/' + before.id);
    assert.equal(after.bolao.contestNumber, 1);
    assert.equal(after.ticket.king, before.king);
    assert.deepEqual(after.ticket.picks, before.picks);
    assert.equal(after.ticket.score, before.id === ids[1] ? 0 : 5);
  }
  const next = await api.request('/api/admin/boloes', 'POST', contest);
  assert.equal(next.contestNumber, 2);
  const file = JSON.parse(fs.readFileSync(path.join(dir, 'boloes.json'), 'utf8'));
  assert.deepEqual(Object.keys(file).sort(), ['bolaoTicketShares', 'bolaoTickets', 'boloes']);
  await api.request('/.rifa-demo/boloes.json', 'GET', undefined, 404);
});

test('arquivo inválido não é substituído por uma lista vazia', t => {
  const dir = tempDir(t);
  const file = path.join(dir, 'boloes.json');
  for (const raw of ['{"boloes":', '{}']) {
    fs.writeFileSync(file, raw);
    assert.throws(() => openDemoBoloes(dir).read(), /Arquivo de bolões/);
    assert.equal(fs.readFileSync(file, 'utf8'), raw);
  }
});

test('falha ao gravar não confirma o bolão nem altera o último arquivo válido', async t => {
  const dir = tempDir(t);
  const api = await start(dir);
  t.after(() => api.close());
  const first = await api.request('/api/admin/boloes', 'POST', contest);
  const rename = t.mock.method(fs, 'renameSync', () => { throw new Error('Falha simulada'); });
  await api.request('/api/admin/boloes', 'POST', { ...contest, title: 'Não gravar' }, 500);
  rename.mock.restore();
  assert.deepEqual(await api.request('/api/admin/boloes'), [first]);
  assert.deepEqual(openDemoBoloes(dir).read().boloes, [first]);
  assert.deepEqual(fs.readdirSync(dir), ['boloes.json']);
});
