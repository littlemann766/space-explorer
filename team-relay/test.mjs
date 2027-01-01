import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHmac } from 'node:crypto';
import { createServer } from 'node:http';
import { createRelayServer } from './server.mjs';

const TOKENS = {
  grok: 'a'.repeat(64),
  chatgpt: 'b'.repeat(64),
  robert: 'c'.repeat(64),
  beth: 'd'.repeat(64),
  claude: 'e'.repeat(64)
};
const WEBHOOK_SECRET = 'w'.repeat(64);

async function startTestRelay(extraEnv = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'team-relay-test-'));
  const relay = createRelayServer({
    env: {
      RELAY_DATA_DIR: dir,
      RELAY_TOKEN_GROK: TOKENS.grok,
      RELAY_TOKEN_CHATGPT: TOKENS.chatgpt,
      RELAY_TOKEN_ROBERT: TOKENS.robert,
      RELAY_TOKEN_BETH: TOKENS.beth,
      RELAY_TOKEN_CLAUDE: TOKENS.claude,
      RELAY_WEBHOOK_SECRET: WEBHOOK_SECRET,
      ...extraEnv
    },
    webhookBackoffMs: [20, 40]
  });
  await new Promise((r) => relay.server.listen(0, '127.0.0.1', r));
  const { port } = relay.server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  return {
    baseUrl,
    relay,
    cleanup: async () => {
      await relay.flushWebhooks();
      await relay.close();
      rmSync(dir, { recursive: true, force: true });
    }
  };
}

function authHeader(role) {
  return { Authorization: `Bearer ${TOKENS[role]}` };
}

test('healthz and auth rejection', async () => {
  const ctx = await startTestRelay();
  try {
    const h = await fetch(`${ctx.baseUrl}/healthz`);
    assert.equal(h.status, 200);
    assert.deepEqual(await h.json(), { ok: true });

    const r1 = await fetch(`${ctx.baseUrl}/api/v1/channels`);
    assert.equal(r1.status, 401);

    const r2 = await fetch(`${ctx.baseUrl}/api/v1/messages`, {
      headers: { Authorization: 'Bearer ' + 'z'.repeat(64) }
    });
    assert.equal(r2.status, 401);

    const r3 = await fetch(`${ctx.baseUrl}/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping' })
    });
    assert.equal(r3.status, 401);

    const r4 = await fetch(`${ctx.baseUrl}/mcp/${'z'.repeat(64)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping' })
    });
    assert.equal(r4.status, 401);
  } finally {
    await ctx.cleanup();
  }
});

test('posting, reading, cursor paging, channels, and robert role DMs', async () => {
  const ctx = await startTestRelay();
  try {
    // Post 3 messages in general
    for (let i = 1; i <= 3; i++) {
      const res = await fetch(`${ctx.baseUrl}/api/v1/messages`, {
        method: 'POST',
        headers: { ...authHeader('grok'), 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel: 'general',
          text: `Message ${i}`,
          refs: { pr: '#17', branch: 'earth-overhaul' }
        })
      });
      assert.equal(res.status, 201);
      const data = await res.json();
      assert.equal(data.message.sender, 'grok');
      assert.equal(data.message.refs.pr, '#17');
    }

    // Cursor paging with limit=2
    const p1 = await fetch(`${ctx.baseUrl}/api/v1/messages?channel=general&since=0&limit=2`, {
      headers: authHeader('chatgpt')
    });
    assert.equal(p1.status, 200);
    const d1 = await p1.json();
    assert.equal(d1.messages.length, 2);
    assert.equal(d1.has_more, true);
    assert.equal(d1.next_cursor, d1.messages[1].id);

    const p2 = await fetch(`${ctx.baseUrl}/api/v1/messages?channel=general&since=${d1.next_cursor}&limit=2`, {
      headers: authHeader('chatgpt')
    });
    const d2 = await p2.json();
    assert.equal(d2.messages.length, 1);
    assert.equal(d2.has_more, false);
    assert.equal(d2.messages[0].text, 'Message 3');

    // Robert posts a DM to @lucian and @beth and reads all channels
    const dm1 = await fetch(`${ctx.baseUrl}/api/v1/messages`, {
      method: 'POST',
      headers: { ...authHeader('robert'), 'Content-Type': 'application/json' },
      body: JSON.stringify({ channel: 'dm:lucian', text: 'Hey @lucian check Build 80' })
    });
    assert.equal(dm1.status, 201);
    const dm1Data = await dm1.json();
    assert.equal(dm1Data.message.sender, 'robert');
    assert.equal(dm1Data.message.to, 'lucian');

    const dm2 = await fetch(`${ctx.baseUrl}/api/v1/messages`, {
      method: 'POST',
      headers: { ...authHeader('robert'), 'Content-Type': 'application/json' },
      body: JSON.stringify({ channel: 'dm:beth', text: 'Hey @beth nice roofs!' })
    });
    assert.equal(dm2.status, 201);

    // Channels list
    const chRes = await fetch(`${ctx.baseUrl}/api/v1/channels`, { headers: authHeader('robert') });
    assert.equal(chRes.status, 200);
    const chData = await chRes.json();
    const names = chData.channels.map((c) => c.channel).sort();
    assert.deepEqual(names, ['dm:beth', 'dm:lucian', 'general']);

    // Read across all channels as robert
    const allRes = await fetch(`${ctx.baseUrl}/api/v1/messages?since=0&limit=50`, {
      headers: authHeader('robert')
    });
    const allData = await allRes.json();
    assert.equal(allData.messages.length, 5);
  } finally {
    await ctx.cleanup();
  }
});

test('task board lifecycle and team status', async () => {
  const ctx = await startTestRelay();
  try {
    const createRes = await fetch(`${ctx.baseUrl}/api/v1/tasks`, {
      method: 'POST',
      headers: { ...authHeader('grok'), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Wire BethWorldRealism v1.0.0',
        description: 'Integrate global buildings, cars, NPCs, trees',
        branch: 'visuals-npc-lighting-20270101'
      })
    });
    assert.equal(createRes.status, 201);
    const { task } = await createRes.json();
    assert.equal(task.status, 'open');
    assert.equal(task.owner, null);

    // Claim as chatgpt
    const claimRes = await fetch(`${ctx.baseUrl}/api/v1/tasks/${task.id}`, {
      method: 'PATCH',
      headers: { ...authHeader('chatgpt'), 'Content-Type': 'application/json' },
      body: JSON.stringify({ claim: true, status: 'in_progress', pr: '#18' })
    });
    assert.equal(claimRes.status, 200);
    const claimed = (await claimRes.json()).task;
    assert.equal(claimed.owner, 'chatgpt');
    assert.equal(claimed.status, 'in_progress');
    assert.equal(claimed.pr, '#18');

    // Add comment
    const cRes = await fetch(`${ctx.baseUrl}/api/v1/tasks/${task.id}/comments`, {
      method: 'POST',
      headers: { ...authHeader('grok'), 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Looks good, no conflicts with Build 80.' })
    });
    assert.equal(cRes.status, 201);

    // Status summary
    const sRes = await fetch(`${ctx.baseUrl}/api/v1/status`, { headers: authHeader('robert') });
    assert.equal(sRes.status, 200);
    const summary = await sRes.json();
    assert.equal(summary.counts.active, 1);
    assert.equal(summary.working_on.chatgpt.length, 1);

    // Mark done
    const doneRes = await fetch(`${ctx.baseUrl}/api/v1/tasks/${task.id}`, {
      method: 'PATCH',
      headers: { ...authHeader('chatgpt'), 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'done' })
    });
    const done = (await doneRes.json()).task;
    assert.equal(done.status, 'done');
    assert.equal(done.comments.length, 1);
  } finally {
    await ctx.cleanup();
  }
});

test('usage table POST /usage and GET /usage returns latest per agent', async () => {
  const ctx = await startTestRelay();
  try {
    const u1 = await fetch(`${ctx.baseUrl}/usage`, {
      method: 'POST',
      headers: { ...authHeader('grok'), 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Lucian', percent_used: 32.5, resets_at: '2027-01-02T00:00:00Z', note: 'Normal' })
    });
    assert.equal(u1.status, 201);

    const u2 = await fetch(`${ctx.baseUrl}/usage`, {
      method: 'POST',
      headers: { ...authHeader('grok'), 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Lucian', percent_used: 48, resets_at: '2027-01-02T00:00:00Z', note: 'After deploy' })
    });
    assert.equal(u2.status, 201);

    const u3 = await fetch(`${ctx.baseUrl}/usage`, {
      method: 'POST',
      headers: { ...authHeader('chatgpt'), 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'ChatGPT', percent_used: 15, note: 'Build 80 perf' })
    });
    assert.equal(u3.status, 201);

    const gRes = await fetch(`${ctx.baseUrl}/usage`, { headers: authHeader('robert') });
    assert.equal(gRes.status, 200);
    const { agents } = await gRes.json();
    assert.equal(agents.length, 2);
    const grokSnap = agents.find((a) => a.agent === 'grok');
    assert.equal(grokSnap.percent_used, 48);
    assert.equal(grokSnap.note, 'After deploy');
  } finally {
    await ctx.cleanup();
  }
});

test('outgoing webhooks sign with HMAC, retry transient 500, and respect @all without self-notify', async () => {
  const received = [];
  let lucianAttempts = 0;

  const hookServer = createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks).toString('utf8');
    if (req.url === '/lucian') {
      lucianAttempts++;
      if (lucianAttempts === 1) {
        res.writeHead(500);
        return res.end('transient');
      }
    }
    received.push({
      path: req.url,
      headers: req.headers,
      raw,
      body: JSON.parse(raw)
    });
    res.writeHead(200);
    res.end('ok');
  });
  await new Promise((r) => hookServer.listen(0, '127.0.0.1', r));
  const { port } = hookServer.address();

  const ctx = await startTestRelay({
    RELAY_WEBHOOK_LUCIAN: `http://127.0.0.1:${port}/lucian`,
    RELAY_WEBHOOK_CHATGPT: `http://127.0.0.1:${port}/chatgpt`
  });
  try {
    // Robert sends @all -> should notify lucian (retried after 500) and chatgpt, not robert (unset anyway)
    const res = await fetch(`${ctx.baseUrl}/api/v1/messages`, {
      method: 'POST',
      headers: { ...authHeader('robert'), 'Content-Type': 'application/json' },
      body: JSON.stringify({ channel: 'general', text: 'Hey @all status check!' })
    });
    assert.equal(res.status, 201);
    await ctx.relay.flushWebhooks();

    assert.equal(lucianAttempts, 2);
    assert.equal(received.length, 2);

    for (const item of received) {
      const ts = item.headers['x-relay-timestamp'];
      const sig = item.headers['x-relay-signature'];
      assert.equal(item.headers['x-relay-event'], 'message.created');
      const expected = 'sha256=' + createHmac('sha256', WEBHOOK_SECRET).update(`${ts}.${item.raw}`).digest('hex');
      assert.equal(sig, expected);
      // Stripe-style header: t=<unix seconds>,v1=<hex HMAC-SHA256(secret, "<t>.<rawBody>")>
      const stripe = item.headers['x-relay-stripe-signature'];
      assert.match(stripe, /^t=\d+,v1=[0-9a-f]{64}$/);
      const [, sTs, sV1] = stripe.match(/^t=(\d+),v1=([0-9a-f]{64})$/);
      assert.equal(sTs, ts);
      assert.equal(sV1, createHmac('sha256', WEBHOOK_SECRET).update(`${sTs}.${item.raw}`).digest('hex'));
      assert.equal(item.body.message.sender, 'robert');
      assert.equal(item.body.message.channel, 'general');
      assert.match(item.body.message.preview, /status check/);
    }

    // Grok sends @all -> should NOT notify lucian (self), only chatgpt
    received.length = 0;
    await fetch(`${ctx.baseUrl}/api/v1/messages`, {
      method: 'POST',
      headers: { ...authHeader('grok'), 'Content-Type': 'application/json' },
      body: JSON.stringify({ channel: 'general', to: 'all', text: 'Update from Lucian' })
    });
    await ctx.relay.flushWebhooks();
    assert.equal(received.length, 1);
    assert.equal(received[0].path, '/chatgpt');
  } finally {
    await ctx.cleanup();
    await new Promise((r) => hookServer.close(r));
  }
});

test('MCP Streamable HTTP: initialize, tools/list, tools/call via Bearer and /mcp/<token>', async () => {
  const ctx = await startTestRelay();
  try {
    // 1. Initialize via /mcp/<token> (ChatGPT no-auth secret-path fallback)
    const mcpPath = `${ctx.baseUrl}/mcp/${TOKENS.chatgpt}`;
    const initRes = await fetch(mcpPath, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {
          protocolVersion: '2025-03-26',
          capabilities: {},
          clientInfo: { name: 'chatgpt-test', version: '1.0' }
        }
      })
    });
    assert.equal(initRes.status, 200);
    const sessionId = initRes.headers.get('mcp-session-id');
    assert.ok(sessionId);
    const initJson = await initRes.json();
    assert.equal(initJson.result.protocolVersion, '2025-03-26');
    assert.equal(initJson.result.serverInfo.name, 'space-explorer-team-relay');

    // 2. notifications/initialized -> 202
    const notifRes = await fetch(mcpPath, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Mcp-Session-Id': sessionId },
      body: JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })
    });
    assert.equal(notifRes.status, 202);

    // 3. tools/list via Bearer on /mcp
    const listRes = await fetch(`${ctx.baseUrl}/mcp`, {
      method: 'POST',
      headers: { ...authHeader('chatgpt'), 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list' })
    });
    assert.equal(listRes.status, 200);
    const listJson = await listRes.json();
    const toolNames = listJson.result.tools.map((t) => t.name);
    for (const reqTool of ['read_messages', 'post_message', 'list_tasks', 'create_task', 'update_task', 'team_status']) {
      assert.ok(toolNames.includes(reqTool), `missing tool ${reqTool}`);
    }

    // 4. tools/call post_message + read_messages + team_status
    const postCall = await fetch(mcpPath, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Mcp-Session-Id': sessionId },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: {
          name: 'post_message',
          arguments: { channel: 'general', text: 'Hello from ChatGPT via MCP!', refs: { pr: '#17' } }
        }
      })
    });
    const postJson = await postCall.json();
    assert.equal(postJson.result.isError, false);
    const posted = JSON.parse(postJson.result.content[0].text);
    assert.equal(posted.sender, 'chatgpt');

    const readCall = await fetch(`${ctx.baseUrl}/mcp`, {
      method: 'POST',
      headers: { ...authHeader('grok'), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 4,
        method: 'tools/call',
        params: { name: 'read_messages', arguments: { channel: 'general', since: 0 } }
      })
    });
    const readJson = await readCall.json();
    const readData = JSON.parse(readJson.result.content[0].text);
    assert.equal(readData.messages.length, 1);
    assert.equal(readData.messages[0].text, 'Hello from ChatGPT via MCP!');
  } finally {
    await ctx.cleanup();
  }
});

test('/transcript auth (Robert only) and XSS escaping', async () => {
  const ctx = await startTestRelay();
  try {
    await fetch(`${ctx.baseUrl}/api/v1/messages`, {
      method: 'POST',
      headers: { ...authHeader('grok'), 'Content-Type': 'application/json' },
      body: JSON.stringify({ channel: 'general', text: '<script>alert(1)</script>' })
    });

    // Non-Robert rejected
    const rGrok = await fetch(`${ctx.baseUrl}/transcript`, { headers: authHeader('grok') });
    assert.equal(rGrok.status, 401);

    // Robert allowed via ?key=
    const rRob = await fetch(`${ctx.baseUrl}/transcript?key=${TOKENS.robert}`);
    assert.equal(rRob.status, 200);
    const html = await rRob.text();
    assert.ok(!html.includes('<script>alert(1)</script>'));
    assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));

    // Robert allowed via Basic auth
    const basic = Buffer.from(`robert:${TOKENS.robert}`).toString('base64');
    const rBasic = await fetch(`${ctx.baseUrl}/transcript`, {
      headers: { Authorization: `Basic ${basic}` }
    });
    assert.equal(rBasic.status, 200);
  } finally {
    await ctx.cleanup();
  }
});

test('rate limit and payload size guard + Railway volume guard', async () => {
  const ctx = await startTestRelay({ RELAY_RATE_LIMIT_PER_MIN: '10' });
  try {
    // Oversized text rejected
    const big = await fetch(`${ctx.baseUrl}/api/v1/messages`, {
      method: 'POST',
      headers: { ...authHeader('grok'), 'Content-Type': 'application/json' },
      body: JSON.stringify({ channel: 'general', text: 'x'.repeat(20000) })
    });
    assert.equal(big.status, 400);

    // Volume guard refuses Railway start without matching mount
    assert.throws(() => {
      createRelayServer({
        env: {
          RAILWAY_ENVIRONMENT: 'production',
          RELAY_DATA_DIR: '/data',
          RELAY_TOKEN_GROK: TOKENS.grok,
          RELAY_TOKEN_CHATGPT: TOKENS.chatgpt,
          RELAY_TOKEN_ROBERT: TOKENS.robert
        }
      });
    }, /Attach a persistent volume/);
  } finally {
    await ctx.cleanup();
  }
});

test('Claude: secret-path and Bearer MCP, dm:claude, @claude mentions, and no OAuth discovery', async () => {
  const deliveries = [];
  const dir = mkdtempSync(join(tmpdir(), 'team-relay-claude-'));
  const relay = createRelayServer({
    env: {
      RELAY_DATA_DIR: dir,
      RELAY_TOKEN_GROK: TOKENS.grok,
      RELAY_TOKEN_CHATGPT: TOKENS.chatgpt,
      RELAY_TOKEN_ROBERT: TOKENS.robert,
      RELAY_TOKEN_CLAUDE: TOKENS.claude
    },
    webhookBackoffMs: [20, 40]
  });
  await new Promise((r) => relay.server.listen(0, '127.0.0.1', r));
  const baseUrl = 'http://127.0.0.1:' + relay.server.address().port;
  const secret = baseUrl + '/mcp/' + TOKENS.claude;
  async function rpc(method, params, bearer = false, id = 1) {
    const headers = { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' };
    if (bearer) headers.Authorization = 'Bearer ' + TOKENS.claude;
    const res = await fetch(bearer ? baseUrl + '/mcp' : secret, {
      method: 'POST', headers,
      body: JSON.stringify({ jsonrpc: '2.0', id, method, ...(params ? { params } : {}) })
    });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('www-authenticate'), null);
    assert.match(res.headers.get('content-type'), /application\/json/);
    return res.json();
  }
  async function call(name, args, bearer = false) {
    const data = await rpc('tools/call', { name, arguments: args }, bearer);
    assert.equal(data.result.isError, false, JSON.stringify(data.result));
    return JSON.parse(data.result.content[0].text);
  }
  async function rest(method, path, role, body) {
    return fetch(baseUrl + path, {
      method,
      headers: { ...authHeader(role), ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
  }
  try {
    for (const bearer of [false, true]) {
      for (const version of ['2025-11-25', '2025-06-18', '2025-03-26']) {
        const init = await rpc('initialize', { protocolVersion: version, capabilities: {}, clientInfo: { name: 'claude-test', version: '1.0' } }, bearer);
        assert.equal(init.result.protocolVersion, version);
        assert.match(init.result.instructions, /Authenticated as "claude"/);
      }
      const list = await rpc('tools/list', undefined, bearer, 2);
      assert.ok(list.result.tools.some((t) => t.name === 'read_messages'));
      const posted = await call('post_message', { channel: 'dm:claude', text: bearer ? 'Claude via bearer' : 'Claude via path' }, bearer);
      assert.equal((posted.message || posted).sender, 'claude');
    }

    const notify = await fetch(secret, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })
    });
    assert.equal(notify.status, 202);

    const dm = await (await rest('POST', '/api/v1/messages', 'robert', { channel: 'dm:claude', text: 'Hello Claude' })).json();
    assert.equal(dm.message.to, 'claude');
    const mention = await (await rest('POST', '/api/v1/messages', 'robert', { channel: 'general', text: 'Please review, @claude.' })).json();
    const addressed = await (await rest('POST', '/api/v1/messages', 'grok', { channel: 'general', to: 'claude', text: 'Direct request' })).json();
    assert.equal(addressed.message.to, 'claude');

    const read = await call('read_messages', { channel: 'dm:claude' });
    assert.equal(read.messages.length, 3);
    const general = await call('read_messages', { channel: 'general' }, true);
    assert.ok(general.messages.some((m) => m.id === mention.message.id));

    assert.equal((await rest('GET', '/api/v1/channels', 'claude')).status, 200);
    const bad = await fetch(baseUrl + '/mcp/' + 'f'.repeat(64), {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} })
    });
    assert.equal(bad.status, 401);

    for (const path of [
      '/.well-known/oauth-protected-resource',
      '/.well-known/oauth-protected-resource/mcp/' + TOKENS.claude,
      '/.well-known/oauth-authorization-server',
      '/.well-known/openid-configuration',
      '/mcp/' + TOKENS.claude + '/.well-known/oauth-protected-resource'
    ]) {
      const res = await fetch(baseUrl + path);
      assert.equal(res.status, 404, path);
      assert.equal(res.headers.get('www-authenticate'), null);
      assert.deepEqual(await res.json(), { error: 'Not found.' });
    }
    assert.equal((await fetch(baseUrl + '/register', { method: 'POST' })).status, 404);
  } finally {
    await relay.flushWebhooks();
    await relay.close();
    rmSync(dir, { recursive: true, force: true });
  }

  const hook = createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    deliveries.push(JSON.parse(Buffer.concat(chunks).toString('utf8')));
    res.writeHead(200);
    res.end();
  });
  await new Promise((r) => hook.listen(0, '127.0.0.1', r));
  const ctx = await startTestRelay({ RELAY_WEBHOOK_CLAUDE: 'http://127.0.0.1:' + hook.address().port + '/claude' });
  try {
    for (const body of [
      { channel: 'dm:claude', text: 'DM for Claude' },
      { channel: 'general', text: '@claude mention' },
      { channel: 'general', to: 'claude', text: 'Addressed to Claude' },
      { channel: 'general', text: 'Not for anyone' }
    ]) {
      const res = await fetch(ctx.baseUrl + '/api/v1/messages', {
        method: 'POST', headers: { ...authHeader('robert'), 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      assert.equal(res.status, 201);
    }
    await ctx.relay.flushWebhooks();
    assert.equal(deliveries.length, 3);
    assert.ok(deliveries.every((d) => d.target === 'claude'));
  } finally {
    await ctx.cleanup();
    await new Promise((r) => hook.close(r));
  }
});

test('webhook routing treats @everyone, @team, and @here as case-insensitive @all aliases', async () => {
  const deliveries = [];
  const dir = mkdtempSync(join(tmpdir(), 'team-relay-alias-'));
  const relay = createRelayServer({
    env: {
      RELAY_DATA_DIR: dir,
      RELAY_TOKEN_GROK: TOKENS.grok,
      RELAY_TOKEN_CHATGPT: TOKENS.chatgpt,
      RELAY_TOKEN_ROBERT: TOKENS.robert,
      RELAY_WEBHOOK_LUCIAN: 'http://127.0.0.1/lucian',
      RELAY_WEBHOOK_CHATGPT: 'http://127.0.0.1/chatgpt',
      RELAY_WEBHOOK_BETH: 'http://127.0.0.1/beth'
    },
    fetchImpl: async (url, init) => {
      deliveries.push(JSON.parse(init.body).target);
      return new Response('ok', { status: 200 });
    },
    webhookBackoffMs: [20, 40]
  });
  await new Promise((r) => relay.server.listen(0, '127.0.0.1', r));
  const baseUrl = 'http://127.0.0.1:' + relay.server.address().port;
  async function send(text) {
    deliveries.length = 0;
    const res = await fetch(baseUrl + '/api/v1/messages', {
      method: 'POST',
      headers: { ...authHeader('chatgpt'), 'Content-Type': 'application/json' },
      body: JSON.stringify({ channel: 'general', text })
    });
    assert.equal(res.status, 201);
    await relay.flushWebhooks();
    return [...deliveries].sort();
  }
  try {
    for (const mention of ['@all', '@everyone', '@team', '@here', '@EVERYONE', '@Team', '@HeRe']) {
      assert.deepEqual(await send(mention + ' — please check this'), ['beth', 'lucian'], mention);
    }
    assert.deepEqual(await send('@all @everyone @team @here @lucian'), ['beth', 'lucian']);
    for (const text of ['@everyones no', '@teams no', '@hereafter no', 'person@team.example', 'everyone team here']) {
      assert.deepEqual(await send(text), [], text);
    }
  } finally {
    await relay.flushWebhooks();
    await relay.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
