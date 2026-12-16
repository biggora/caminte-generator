'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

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
    const { spawn } = require('node:child_process');
    const { once } = require('node:events');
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
    let output = '';
    const server = spawn(process.execPath, ['bin/www'], {
        cwd: application, env: { ...env, PORT: String(port), NODE_ENV: 'test',
            DB_DRIVER: 'sqlite3', DB_NAME: path.join(application, 'package.db') },
        stdio: ['ignore', 'pipe', 'pipe']
    });
    server.stdout.on('data', chunk => { output += chunk; });
    server.stderr.on('data', chunk => { output += chunk; });
    const stopped = once(server, 'exit');
    try {
        let healthy = false;
        for (let attempt = 0; attempt < 100; attempt++) {
            assert.equal(server.exitCode, null, 'Application exited: ' + output);
            try {
                const response = await fetch('http://127.0.0.1:' + port + '/health',
                    { signal: AbortSignal.timeout(2000) });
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
        assert.ok(healthy, 'Application did not become healthy: ' + output);
        const resource = 'http://127.0.0.1:' + port + '/api/users';
        const created = await fetch(resource, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: 'Ada', active: true }), signal: AbortSignal.timeout(5000)
        });
        assert.equal(created.status, 201);
        const user = await created.json();
        assert.ok(user.id);
        const response = await fetch(resource, { signal: AbortSignal.timeout(5000) });
        assert.equal(response.status, 200);
        const list = await response.json();
        assert.ok(list.items.some(item => item.name === 'Ada'));
    } finally {
        if (server.exitCode === null && server.signalCode === null) {
            server.kill();
        }
        await stopped;
    }
}

check().then(() => {
    // Only remove the newly created directory directly inside the resolved temp directory.
    assert.equal(path.dirname(fs.realpathSync(temporary)), temporaryBase);
    assert.ok(path.basename(temporary).startsWith(pkg.name + '-package-'));
    fs.rmSync(temporary, { recursive: true, force: true });
    console.log('Archive installation, documentation and consumer checks passed.');
}).catch(error => {
    console.error(error);
    console.error('Failed consumer project retained at ' + temporary);
    process.exitCode = 1;
});
