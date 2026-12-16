// Names, aliases and drivers are a snapshot of caminte/lib/adapter-registry.json.
// See scripts/sync-adapters.js; no installed version of caminte is required.
var registry = require('./adapter-registry.json');
var versions = require('./driver-versions.json');
var names = Object.create(null);
var ADAPTER_PACKAGES = Object.create(null);

Object.keys(registry).forEach(function (name) {
    var entry = registry[name];
    [name].concat(entry.aliases).forEach(function (alias) { names[alias] = name; });
    if (name !== 'http') {
        var driver = entry.driver ? { npm: entry.driver, version: versions[entry.driver] } : null;
        [name].concat(entry.aliases).forEach(function (alias) { ADAPTER_PACKAGES[alias] = driver; });
    }
});

function canonicalName(adapter) {
    return typeof adapter === 'string' ? names[adapter.toLowerCase()] : undefined;
}

function isSupported(adapter) {
    var name = canonicalName(adapter);
    return name !== undefined && Object.hasOwn(ADAPTER_PACKAGES, name);
}

function adapterPackage(adapter) {
    var name = canonicalName(adapter);
    return name === undefined ? undefined : ADAPTER_PACKAGES[name];
}

function adapterNames() {
    return Object.keys(ADAPTER_PACKAGES);
}

function help() {
    var rows = Object.keys(registry).map(function (name) {
        var entry = registry[name];
        return '  ' + name + (entry.aliases.length ? ' (aliases: ' + entry.aliases.join(', ') + ')' : '') +
            ' -> ' + (name === 'http' ? 'browser-only; unavailable for Node scaffolding' :
                entry.driver || 'no extra driver');
    });

    return '\nAdapters (case-insensitive; generated configuration uses canonical names):\n' + rows.join('\n');
}

module.exports = {
    ADAPTER_PACKAGES: ADAPTER_PACKAGES,
    canonicalName: canonicalName,
    isSupported: isSupported,
    adapterPackage: adapterPackage,
    adapterNames: adapterNames,
    help: help
};
