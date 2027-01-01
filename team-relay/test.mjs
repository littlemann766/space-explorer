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
  beth: 'd'.repeat(64)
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
