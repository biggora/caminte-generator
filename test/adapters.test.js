var assert = require('node:assert/strict');
var fs = require('node:fs');
var os = require('node:os');
var path = require('node:path');
var cp = require('node:child_process');
var adapters = require('../lib/adapters');
var registry = require('../lib/adapter-registry.json');

describe('core adapter contract', function () {
    Object.keys(registry).forEach(function (name) {
        if (name === 'http') { return; }
        [name].concat(registry[name].aliases).forEach(function (alias) {
            it('resolves ' + alias + ' and its uppercase spelling', function () {
                assert.equal(adapters.canonicalName(alias.toUpperCase()), name);
                assert.ok(adapters.isSupported(alias));
                var driver = adapters.adapterPackage(alias);
                assert.equal(driver && driver.npm, registry[name].driver);
                if (driver) { assert.ok(driver.version && driver.version !== '*'); }
            });
        });
    });

    it('does not treat prototype properties or unknown names as adapters', function () {
        ['constructor', '__proto__', 'oracle', '', null, undefined].forEach(function (name) {
            assert.equal(adapters.canonicalName(name), undefined);
            assert.equal(adapters.adapterPackage(name), undefined);
        });
    });

    it('keeps browser HTTP out of Node scaffolding', function () {
        assert.equal(adapters.isSupported('http'), false);
        assert.match(adapters.help(), /http.*browser/i);
    });

    it('ships capability metadata without requiring database drivers', function () {
        Object.keys(registry).forEach(function (name) {
            var capabilities = registry[name].capabilities;
            assert.ok(capabilities, name);
            assert.equal(adapters.isSupported(name), capabilities.runtime === 'node');
            assert.equal(typeof capabilities.transactions, 'boolean');
            assert.equal(typeof capabilities.rawQuery, 'boolean');
            assert.equal(typeof capabilities.autoupdate, 'string');
            assert.equal(typeof capabilities.automigrate, 'string');
            assert.equal(typeof capabilities.isActual, 'boolean');
        });
        assert.equal(registry.cassandra.capabilities.automigrate, 'drop-and-recreate-tables');
    });

    it('checks a snapshot against a core checkout and detects drift', function () {
        var base = fs.realpathSync(os.tmpdir());
        var temporary = fs.mkdtempSync(path.join(base, 'caminte-registry-'));
        try {
            fs.mkdirSync(path.join(temporary, 'scripts'));
            fs.mkdirSync(path.join(temporary, 'lib'));
            fs.copyFileSync(path.resolve(__dirname, '../scripts/sync-adapters.js'),
                path.join(temporary, 'scripts/sync-adapters.js'));
            ['adapter-registry.json', 'driver-versions.json'].forEach(function (file) {
                fs.copyFileSync(path.resolve(__dirname, '../lib', file), path.join(temporary, 'lib', file));
            });
            var source = path.join(temporary, 'core.json');
            fs.writeFileSync(source, JSON.stringify(registry));
            function sync(args) {
                return cp.spawnSync(process.execPath, [path.join(temporary, 'scripts/sync-adapters.js'), source].concat(args),
                    { encoding: 'utf8' });
            }
            assert.equal(sync(['--check']).status, 0);
            var changed = JSON.parse(JSON.stringify(registry));
            changed.postgres.aliases.push('new-pg-alias');
            fs.writeFileSync(source, JSON.stringify(changed));
            assert.notEqual(sync(['--check']).status, 0);
            assert.equal(sync([]).status, 0);
            assert.equal(sync(['--check']).status, 0);
            changed.postgres.capabilities.transactions = !changed.postgres.capabilities.transactions;
            fs.writeFileSync(source, JSON.stringify(changed));
            assert.notEqual(sync(['--check']).status, 0);
            assert.equal(sync([]).status, 0);
            assert.deepEqual(JSON.parse(fs.readFileSync(path.join(temporary, 'lib/adapter-registry.json'))), changed);
            changed.postgres.driver = 'unreviewed-driver';
            fs.writeFileSync(source, JSON.stringify(changed));
            var missing = sync([]);
            assert.notEqual(missing.status, 0);
            assert.match(missing.stderr, /unreviewed-driver/);
            assert.equal(JSON.parse(fs.readFileSync(path.join(temporary, 'lib/adapter-registry.json'))).postgres.driver, 'pg');
        } finally {
            assert.equal(path.dirname(fs.realpathSync(temporary)), base);
            assert.ok(path.basename(temporary).startsWith('caminte-registry-'));
            fs.rmSync(temporary, { recursive: true, force: true });
        }
    });
});
