/**
 * Adapter registry for caminte-generator
 *
 * Maps supported caminte adapters to the npm driver package that the
 * modernized caminte ORM core loads for them, pinned to the same major
 * versions the core uses (see caminte package.json devDependencies).
 * A `null` package means the adapter needs no extra npm dependency.
 */

var ADAPTER_PACKAGES = {
    mysql: { npm: 'mysql2', version: '^3.26.6' },
    mariadb: { npm: 'mysql2', version: '^3.26.6' },
    postgres: { npm: 'pg', version: '^8.23.1' },
    sqlite3: { npm: 'sqlite3', version: '^6.0.1' },
    mongo: { npm: 'mongodb', version: '^7.10.0' },
    mongodb: { npm: 'mongodb', version: '^7.10.0' },
    mongoose: { npm: 'mongoose', version: '^9.13.4' },
    redis: { npm: 'redis', version: '^6.4.0' },
    neo4j: { npm: 'neo4j-driver', version: '^6.3.2' },
    nano: { npm: 'nano', version: '^10.1.4' },
    couchdb: { npm: 'nano', version: '^10.1.4' },
    arango: { npm: 'arangojs', version: '^10.7.0' },
    rethinkdb: { npm: 'rethinkdb', version: '^2.4.0' },
    firebird: { npm: 'node-firebird', version: '^2.27.1' },
    cassandra: { npm: 'cassandra-driver', version: '^4.10.0' },
    couchbase: { npm: 'couchbase', version: '^4.8.0' },
    tingodb: { npm: 'tingodb', version: '^0.6.1' },
    memory: null
};

/**
 * Check whether an adapter name is supported
 * @param {string} adapter - The adapter name
 * @returns {boolean}
 */
function isSupported(adapter) {
    return typeof adapter === 'string' &&
        Object.prototype.hasOwnProperty.call(ADAPTER_PACKAGES, adapter);
}

/**
 * Get the npm driver package info for an adapter
 * @param {string} adapter - The adapter name
 * @returns {Object|null|undefined} {npm, version}, null when no package is
 * needed, or undefined when the adapter is unknown
 */
function adapterPackage(adapter) {
    if (typeof adapter !== 'string') {
        return undefined;
    }
    return Object.prototype.hasOwnProperty.call(ADAPTER_PACKAGES, adapter)
        ? ADAPTER_PACKAGES[adapter]
        : undefined;
}

/**
 * List all supported adapter names
 * @returns {Array}
 */
function adapterNames() {
    return Object.keys(ADAPTER_PACKAGES);
}

module.exports = {
    ADAPTER_PACKAGES: ADAPTER_PACKAGES,
    isSupported: isSupported,
    adapterPackage: adapterPackage,
    adapterNames: adapterNames
};
