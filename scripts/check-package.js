'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawn, spawnSync } = require('node:child_process');

const documentation = [
    'README.md',
    'LICENSE',
    'CHANGELOG.md',
    'CONTRIBUTING.md'
];

const root = path.resolve(__dirname, '..');
const pkg = require('../package.json');
const temporaryBase = fs.realpathSync(os.tmpdir());
const temporary = fs.mkdtempSync(path.join(temporaryBase, pkg.name + '-package-'));
const consumer = path.join(temporary, 'consumer');
const env = { ...process.env, NODE_PATH: '', NODE_OPTIONS: '' };
delete env.CAMINTE_CORE;

const npmCli = process.env.npm_execpath || [
    path.join(path.dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js'),
    path.resolve(path.dirname(process.execPath), '../lib/node_modules/npm/bin/npm-cli.js')
].find(candidate => fs.existsSync(candidate));
assert.ok(npmCli, 'Cannot locate npm; run with npm exec -- node scripts/check-package.js');

const pathKey = Object.keys(env).find(key => key.toLowerCase() === 'path') || 'PATH';
env[pathKey] = [path.dirname(process.execPath), path.dirname(npmCli), env[pathKey]].join(path.delimiter);

function node(args, cwd = consumer) {
    return execFileSync(process.execPath, args, {
        cwd, env, encoding: 'utf8', timeout: 300000, maxBuffer: 8 * 1024 * 1024
    });
}

function npm(args, cwd = consumer) {
    return node([npmCli, ...args], cwd);
}

function install(dependencies, cwd = consumer) {
    npm(['install', '--omit=dev', '--ignore-scripts=false', '--no-audit', '--no-fund',
        '--package-lock=false', ...dependencies], cwd);
}

function checkDocumentation(installed) {
    for (const filename of documentation) {
        assert.ok(fs.statSync(path.join(installed, filename)).isFile(), 'Missing ' + filename);
        const markdown = fs.readFileSync(path.join(installed, filename), 'utf8')
            .replace(/^```[^\n]*\n[\s\S]*?^```/gm, '');
        for (const match of markdown.matchAll(/\]\(([^)\s]+)\)/g)) {
            if (/^(?:[a-z]+:|#)/i.test(match[1])) {
                continue;
            }
            const target = decodeURIComponent(match[1].split('#')[0]);
            assert.ok(fs.existsSync(path.resolve(installed, path.dirname(filename), target)),
                filename + ' links to missing ' + match[1]);
        }
    }
}

async function check() {
    console.log('Checking ' + pkg.name + '@' + pkg.version + ' on ' + process.version);
    const [archive] = JSON.parse(npm(['pack', '--json', '--ignore-scripts',
        '--pack-destination', temporary], root));
    const contents = archive.files.map(file => file.path);
    for (const filename of documentation) {
        assert.ok(contents.includes(filename), 'Archive is missing ' + filename);
    }
    assert.ok(!contents.some(filename =>
        /^(?:test\/|scripts\/|docs\/maintenance\/|\.github\/|\.claude\/|\.serena\/|node_modules\/|AGENTS\.md$|CLAUDE\.md$)/.test(filename)),
    'Archive contains development-only files');
    fs.mkdirSync(consumer);
    fs.writeFileSync(path.join(consumer, 'package.json'),
        JSON.stringify({ name: 'package-consumer', private: true, version: '0.0.0' }));
    install([path.join(temporary, archive.filename)]);
    const installed = path.join(consumer, 'node_modules', pkg.name);
    assert.ok(!fs.lstatSync(installed).isSymbolicLink(), 'Expected an archive install, not a link');
    assert.equal(JSON.parse(fs.readFileSync(path.join(installed, 'package.json'))).version, pkg.version);
    checkDocumentation(installed);
    const net = require('node:net');
    const executable = path.join(installed, 'bin', 'cjs');
    assert.ok(fs.existsSync(path.join(consumer, 'node_modules/.bin',
        process.platform === 'win32' ? 'cjs-rest.cmd' : 'cjs-rest')));
    assert.match(npm(['exec', '--no', '--', 'cjs-rest', '--help']), /--generate/);
    assert.match(node([executable, '--help']), /postgresql/);
    assert.equal(require(path.join(installed, 'lib/adapters')).adapterPackage('ARANGODB').npm, 'arangojs');
    const registry = require(path.join(installed, 'lib/adapter-registry.json'));
    assert.equal(registry.http.capabilities.runtime, 'browser');
    assert.equal(registry.cassandra.capabilities.automigrate, 'drop-and-recreate-tables');
    node([executable, '--init', 'application', '--adapter', 'SQLITE']);
    const application = path.join(consumer, 'application');
    assert.match(fs.readFileSync(path.join(application, '.env'), 'utf8'), /DB_DRIVER=sqlite3/);
    for (const filename of ['app.js', 'bin/www', 'config/index.js', '.gitignore', '.env']) {
        assert.ok(fs.existsSync(path.join(application, filename)), 'Missing generated ' + filename);
    }
    node([executable, '--generate', 'User', 'name', 'active:bool'], application);
    install([], application);
    console.log('Generated application uses caminte@' +
        JSON.parse(fs.readFileSync(path.join(application, 'node_modules/caminte/package.json'))).version);
    const port = await new Promise((resolve, reject) => {
        const listener = net.createServer();
        listener.listen(0, '127.0.0.1', () => {
            const selected = listener.address().port;
            listener.close(() => resolve(selected));
        });
        listener.on('error', reject);
    });
    const database = path.join(application, 'package.db');
    fs.copyFileSync(path.join(__dirname, 'package-database.cjs'), path.join(application, 'check-database.cjs'));
    const resource = 'http://127.0.0.1:' + port + '/api/users';
    async function request(method, url, body) {
        const response = await fetch(url, {
            method, headers: { 'Content-Type': 'application/json', Connection: 'close' },
            body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(5000)
        });
        const text = await response.text();
        return { status: response.status, body: text ? JSON.parse(text) : null };
    }
    async function portClosed() {
        await new Promise((resolve, reject) => {
            const socket = net.connect({ host: '127.0.0.1', port });
            socket.once('connect', () => {
                socket.destroy();
                reject(new Error('Application still accepts connections after shutdown'));
            });
            socket.once('error', err => err.code === 'ECONNREFUSED' ? resolve() : reject(err));
            socket.setTimeout(2000, () => { socket.destroy(); reject(new Error('Port probe timed out')); });
        });
    }
    for (const phase of ['initial', 'restart']) {
        let stdout = '';
        let stderr = '';
        const server = spawn(process.execPath, ['bin/www'], {
            cwd: application, env: { ...env, PORT: String(port), NODE_ENV: 'test',
                DB_DRIVER: 'sqlite3', DB_NAME: database }, stdio: ['ignore', 'pipe', 'pipe']
        });
        server.stdout.on('data', chunk => { stdout += chunk; });
        server.stderr.on('data', chunk => { stderr += chunk; });
        const stopped = new Promise(resolve => {
            server.once('error', error => resolve({ error }));
            server.once('close', (code, signal) => resolve({ code, signal }));
        });
        try {
            let healthy = false;
            for (let attempt = 0; attempt < 100; attempt++) {
                assert.equal(server.exitCode, null, 'Application exited: ' + stdout + stderr);
                assert.equal(server.signalCode, null, 'Application was terminated: ' + stdout + stderr);
                try {
                    const response = await fetch('http://127.0.0.1:' + port + '/health',
                        { headers: { Connection: 'close' }, signal: AbortSignal.timeout(2000) });
                    if (response.status === 200) {
                        assert.equal((await response.json()).status, 'ok');
                        healthy = true;
                        break;
                    }
                } catch (error) {
                    if (error.cause?.code !== 'ECONNREFUSED') {
                        throw error;
                    }
                }
                await new Promise(resolve => setTimeout(resolve, 200));
            }
            assert.ok(healthy, 'Application did not become healthy: ' + stdout + stderr);
            const before = await request('GET', resource);
            assert.equal(before.status, 200);
            assert.deepEqual(before.body.items, []);
            const created = await request('POST', resource, { name: 'Ada', active: true });
            assert.equal(created.status, 201);
            const user = created.body;
            assert.ok(user.id);
            const item = resource + '/' + user.id;
            const read = await request('GET', item);
            assert.equal(read.status, 200);
            assert.equal(read.body.name, 'Ada');
            assert.equal(Number(read.body.active), 1);
            const list = await request('GET', resource);
            assert.equal(list.status, 200);
            assert.ok(list.body.items.some(value => value.id === user.id && value.name === 'Ada'));
            const updated = await request('PUT', item, { name: 'Ada updated', active: false });
            assert.equal(updated.status, 200);
            assert.equal(updated.body.name, 'Ada updated');
            const reread = await request('GET', item);
            assert.equal(reread.status, 200);
            assert.equal(reread.body.name, 'Ada updated');
            assert.equal(Number(reread.body.active), 0);
            assert.equal((await request('DELETE', item)).status, 204);
            assert.equal((await request('GET', item)).status, 404);
            const empty = await request('GET', resource);
            assert.equal(empty.status, 200);
            assert.deepEqual(empty.body.items, []);
        } finally {
            let guard;
            try {
                assert.equal(server.exitCode, null, 'Unexpected application exit: ' + stdout + stderr);
                assert.equal(server.signalCode, null);
                // bin/www has no graceful-shutdown hook. Test real process
                // termination without installing a replacement application handler.
                assert.ok(server.kill('SIGTERM'), 'Could not request application shutdown');
                const result = await Promise.race([stopped, new Promise((_resolve, reject) => {
                    guard = setTimeout(() => {
                        server.kill('SIGKILL');
                        reject(new Error('Application shutdown timed out: ' + stdout + stderr));
                    }, 10000);
                })]);
                assert.ifError(result.error);
                assert.equal(result.code, null);
                assert.equal(result.signal, 'SIGTERM');
                assert.equal(stderr, '', 'Application stderr must remain empty');
            } finally {
                clearTimeout(guard);
            }
        }
        await portClosed();
        const integrity = spawnSync(process.execPath, ['check-database.cjs', database], {
            cwd: application, env, encoding: 'utf8', timeout: 10000
        });
        assert.ifError(integrity.error);
        assert.equal(integrity.status, 0, integrity.stdout + integrity.stderr);
        assert.equal(integrity.stderr, '');
        fs.renameSync(database, database + '.released');
        fs.renameSync(database + '.released', database);
        console.log('HTTP CRUD, process shutdown, closed port and SQLite integrity passed: ' + phase);
    }
}

check().then(() => {
    // Only remove the newly created directory directly inside the resolved temp directory.
    assert.equal(path.dirname(fs.realpathSync(temporary)), temporaryBase);
    assert.ok(path.basename(temporary).startsWith(pkg.name + '-package-'));
    fs.rmSync(temporary, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    console.log('Archive installation, documentation and consumer checks passed.');
}).catch(error => {
    console.error(error);
    console.error('Failed consumer project retained at ' + temporary);
    process.exitCode = 1;
});
