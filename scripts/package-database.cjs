'use strict';

const assert = require('node:assert/strict');
const sqlite3 = require('sqlite3');
const database = new sqlite3.Database(process.argv[2], sqlite3.OPEN_READONLY);
const query = sql => new Promise((resolve, reject) => {
    database.all(sql, (err, rows) => err ? reject(err) : resolve(rows));
});

async function check() {
    try {
        assert.deepEqual(await query('PRAGMA integrity_check'), [{ integrity_check: 'ok' }]);
        assert.deepEqual(await query('SELECT COUNT(*) AS count FROM "User"'), [{ count: 0 }]);
    } finally {
        await new Promise((resolve, reject) => database.close(err => err ? reject(err) : resolve()));
    }
}
check().catch(err => { console.error(err); process.exitCode = 1; });
