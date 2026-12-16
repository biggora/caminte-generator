// Sync the complete registry, including capabilities, from a reviewed caminte checkout.
// Driver version ranges remain an explicit scaffolding policy in driver-versions.json.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

assert.ok(process.argv[2] && process.argv.length <= 4 &&
    (!process.argv[3] || process.argv[3] === '--check'),
    'Usage: node scripts/sync-adapters.js <caminte/lib/adapter-registry.json> [--check]');
const source = JSON.parse(fs.readFileSync(path.resolve(process.argv[2]), 'utf8'));
const versions = require('../lib/driver-versions.json');
for (const entry of Object.values(source)) {
    if (entry.driver) {
        assert.ok(Object.hasOwn(versions, entry.driver), 'Review a version range for ' + entry.driver);
    }
}
const target = path.join(__dirname, '../lib/adapter-registry.json');
if (process.argv[3] === '--check') {
    assert.deepEqual(JSON.parse(fs.readFileSync(target, 'utf8')), source, 'Adapter registry is out of sync');
} else {
    fs.writeFileSync(target, JSON.stringify(source, null, 2) + '\n');
}
console.log('Adapter registry matches ' + path.resolve(process.argv[2]));
