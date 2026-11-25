import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
const nonce = process.argv[2]; assert.match(nonce, /^[a-f0-9]{32}$/);
const db = new Database(`C:/ProgramData/EnterpriseAgentP3-${nonce}/authority/application-owners.sqlite`, { readonly: true });
try {
  const owners = db.prepare('SELECT count(*) AS n FROM owners').get();
  const history = db.prepare('SELECT body FROM ownership_history').all().map(row => JSON.parse(row.body));
  assert.equal(owners.n, 0); assert.equal(history.length, 1); assert.equal(history[0].activity.length, 1);
  const activity = history[0].activity[0], body = JSON.parse(activity.body);
  assert.equal(activity.state, 'exited'); assert.equal(body.stage, 'scheduled-owner-verified'); assert.equal(body.nonce, nonce);
  console.log(JSON.stringify({ status: 'ownership-history-verified', ownersRemaining: owners.n,
    task: history[0].owner.task, activity: activity.id, stage: body.stage, nonce }, null, 2));
} finally { db.close(); }
