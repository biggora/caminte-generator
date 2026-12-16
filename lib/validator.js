/**
 * Input validation module for caminte-generator
 * Prevents code injection and other security vulnerabilities
 */

var path = require('path');
var adapters = require('./adapters');

/**
 * SQL reserved keywords that should not be used as model/field names
 */
var SQL_RESERVED_KEYWORDS = [
    'SELECT', 'INSERT', 'UPDATE', 'DELETE', 'DROP', 'CREATE', 'ALTER',
    'TRUNCATE', 'UNION', 'JOIN', 'WHERE', 'ORDER', 'GROUP', 'HAVING',
    'LIMIT', 'OFFSET', 'AND', 'OR', 'NOT', 'NULL', 'TRUE', 'FALSE',
    'IN', 'BETWEEN', 'LIKE', 'EXISTS', 'DISTINCT', 'AS', 'FROM',
    'INNER', 'LEFT', 'RIGHT', 'FULL', 'OUTER', 'CROSS', 'NATURAL',
    'INDEX', 'TABLE', 'DATABASE', 'SCHEMA', 'VIEW', 'TRIGGER',
    'PROCEDURE', 'FUNCTION', 'PRIMARY', 'FOREIGN', 'KEY', 'REFERENCES',
    'UNIQUE', 'CONSTRAINT', 'DEFAULT', 'CHECK', 'CASCADE', 'RESTRICT',
    'SET', 'VALUES', 'INTO', 'GRANT', 'REVOKE', 'COMMIT', 'ROLLBACK',
    'TRANSACTION', 'BEGIN', 'END', 'IF', 'WHILE', 'CASE', 'THEN',
    'ELSE', 'WHEN', 'EXEC', 'EXECUTE', 'RETURN'
];

/**
 * Dangerous patterns that could indicate code injection attempts
 */
var DANGEROUS_PATTERNS = [
    /--/g,          // SQL comment
    /\/\*/g,        // Multi-line comment start
    /\*\//g,        // Multi-line comment end
    /;/g,           // Statement separator
    /'/g,           // Single quote
    /"/g,           // Double quote
    /\\/g,          // Backslash
    /\$\{/g,        // Template literal injection
    /<%/g,          // EJS template injection
    /%>/g,          // EJS template injection
    /\${/g,         // Template literal injection
    /\|\|/g,        // Shell command chaining
    /&&/g,          // Shell command chaining
    /`/g            // Backtick
];

/**
 * Validate a model name
 * @param {string} name - The model name to validate
 * @returns {Object} - {valid: boolean, error: string}
 */
function validateModelName(name) {
    if (!name || typeof name !== 'string') {
        return { valid: false, error: 'Model name must be a non-empty string' };
    }

    // Check length
    if (name.length > 64) {
        return { valid: false, error: 'Model name too long (max 64 characters)' };
    }

    // Check for SQL reserved keywords (case-insensitive)
    var upperName = name.toUpperCase();
    if (SQL_RESERVED_KEYWORDS.indexOf(upperName) !== -1) {
        return { valid: false, error: 'Model name cannot be a SQL reserved keyword' };
    }

    // Check for dangerous patterns
    for (var i = 0; i < DANGEROUS_PATTERNS.length; i++) {
        if (DANGEROUS_PATTERNS[i].test(name)) {
            return { valid: false, error: 'Model name contains dangerous characters' };
        }
    }

    // Check valid JavaScript identifier pattern
    if (!/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(name)) {
        return { valid: false, error: 'Model name must be a valid JavaScript identifier' };
    }

    return { valid: true };
}

/**
 * Validate a field name
 * @param {string} name - The field name to validate
 * @returns {Object} - {valid: boolean, error: string}
 */
function validateFieldName(name) {
    if (!name || typeof name !== 'string') {
        return { valid: false, error: 'Field name must be a non-empty string' };
    }

    // Check length
    if (name.length > 64) {
        return { valid: false, error: 'Field name too long (max 64 characters)' };
    }

    // Check for SQL reserved keywords (case-insensitive)
    var upperName = name.toUpperCase();
    if (SQL_RESERVED_KEYWORDS.indexOf(upperName) !== -1) {
        return { valid: false, error: 'Field name cannot be a SQL reserved keyword: ' + name };
    }

    // Check for dangerous patterns
    for (var i = 0; i < DANGEROUS_PATTERNS.length; i++) {
        if (DANGEROUS_PATTERNS[i].test(name)) {
            return { valid: false, error: 'Field name contains dangerous characters' };
        }
    }

    // Check valid JavaScript identifier pattern
    if (!/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(name)) {
        return { valid: false, error: 'Field name must be a valid JavaScript identifier: ' + name };
    }

    return { valid: true };
}

/**
 * Validate an application name
 * @param {string} name - The application name to validate
 * @returns {Object} - {valid: boolean, error: string}
 */
function validateApplicationName(name) {
    if (!name || typeof name !== 'string') {
        return { valid: false, error: 'Application name must be a non-empty string' };
    }

    // Check length
    if (name.length > 64) {
        return { valid: false, error: 'Application name too long (max 64 characters)' };
    }

    // Check for dangerous patterns
    for (var i = 0; i < DANGEROUS_PATTERNS.length; i++) {
        if (DANGEROUS_PATTERNS[i].test(name)) {
            return { valid: false, error: 'Application name contains dangerous characters' };
        }
    }

    // Check valid pattern (alphanumeric, hyphens, underscores)
    if (!/^[a-zA-Z0-9_-]+$/.test(name)) {
        return { valid: false, error: 'Application name can only contain letters, numbers, hyphens, and underscores' };
    }

    return { valid: true };
}

/**
 * Validate a file path to prevent directory traversal
 * @param {string} filePath - The file path to validate
 * @returns {Object} - {valid: boolean, error: string, sanitized: string}
 */
function validateFilePath(filePath) {
    if (!filePath || typeof filePath !== 'string') {
        return { valid: false, error: 'File path must be a non-empty string' };
    }

    // Check for directory traversal attempts
    if (filePath.indexOf('..') !== -1) {
        return { valid: false, error: 'File path cannot contain parent directory references (..)' };
    }

    // Check for dangerous patterns
    for (var i = 0; i < DANGEROUS_PATTERNS.length; i++) {
        if (DANGEROUS_PATTERNS[i].test(filePath)) {
            return { valid: false, error: 'File path contains dangerous characters' };
        }
    }

    // Normalize the path
    var normalized = path.normalize(filePath).replace(/^\.?\//, '');

    // Double-check normalization didn't introduce .. at the start
    if (normalized.indexOf('..') === 0) {
        return { valid: false, error: 'File path normalization failed' };
    }

    return { valid: true, sanitized: normalized };
}

/**
 * Validate and sanitize multiple field names
 * @param {Array} fieldNames - Array of field names
 * @returns {Object} - {valid: boolean, errors: Array, sanitized: Array}
 */
function validateFieldNames(fieldNames) {
    var errors = [];
    var sanitized = [];

    if (!Array.isArray(fieldNames)) {
        return { valid: false, errors: ['Field names must be an array'] };
    }

    for (var i = 0; i < fieldNames.length; i++) {
        var result = validateFieldName(fieldNames[i]);
        if (result.valid) {
            sanitized.push(fieldNames[i]);
        } else {
            errors.push('Field "' + fieldNames[i] + '": ' + result.error);
        }
    }

    return {
        valid: errors.length === 0,
        errors: errors,
        sanitized: sanitized
    };
}

/**
 * Validate an API url prefix (used as a path segment in generated routes)
 * @param {string} prefix - The API prefix to validate
 * @returns {Object} - {valid: boolean, error: string}
 */
function validatePrefix(prefix) {
    if (!prefix || typeof prefix !== 'string') {
        return { valid: false, error: 'API prefix must be a non-empty string' };
    }

    // Check length
    if (prefix.length > 32) {
        return { valid: false, error: 'API prefix too long (max 32 characters)' };
    }

    // Check for dangerous patterns
    for (var i = 0; i < DANGEROUS_PATTERNS.length; i++) {
        if (DANGEROUS_PATTERNS[i].test(prefix)) {
            return { valid: false, error: 'API prefix contains dangerous characters' };
        }
    }

    // Check valid URL path segment pattern (identifier-like)
    if (!/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(prefix)) {
        return { valid: false, error: 'API prefix must be a URL path segment starting with a letter (letters, numbers, hyphens, underscores)' };
    }

    return { valid: true };
}

/**
 * Validate a database adapter against the supported adapter registry
 * @param {string} adapter - The adapter name to validate
 * @returns {Object} - {valid: boolean, error: string}
 */
function validateAdapter(adapter) {
    if (!adapter || typeof adapter !== 'string') {
        return { valid: false, error: 'Adapter must be a non-empty string' };
    }

    if (adapters.canonicalName(adapter) === 'http') {
        return { valid: false, error: 'The http adapter is browser-only; choose a Node database adapter' };
    }

    if (!adapters.isSupported(adapter)) {
        return {
            valid: false,
            error: 'Unsupported adapter "' + adapter + '". Supported adapters: ' + adapters.adapterNames().join(', ')
        };
    }

    return { valid: true };
}

/**
 * Validate a destination path for generated output
 * Must be relative and must stay inside the current working directory
 * @param {string} destPath - The destination path to validate
 * @returns {Object} - {valid: boolean, error: string, sanitized: string}
 */
function validateDestinationPath(destPath) {
    if (!destPath || typeof destPath !== 'string') {
        return { valid: false, error: 'Destination path must be a non-empty string' };
    }

    // Reject absolute paths
    if (path.isAbsolute(destPath)) {
        return { valid: false, error: 'Destination path must be relative to the current working directory' };
    }

    // Reject parent directory references
    var segments = destPath.split(/[/\\]/);
    if (segments.indexOf('..') !== -1) {
        return { valid: false, error: 'Destination path cannot contain parent directory references (..)' };
    }

    // Ensure the resolved path stays inside the current working directory
    var resolved = path.resolve(destPath);
    var root = process.cwd();
    if (resolved !== root && resolved.indexOf(root + path.sep) !== 0) {
        return { valid: false, error: 'Destination path must stay inside the current working directory' };
    }

    return { valid: true, sanitized: path.normalize(destPath) };
}

// Export the validation functions
module.exports = {
    validateModelName: validateModelName,
    validateFieldName: validateFieldName,
    validateFilePath: validateFilePath,
    validateFieldNames: validateFieldNames,
    validateApplicationName: validateApplicationName,
    validatePrefix: validatePrefix,
    validateAdapter: validateAdapter,
    validateDestinationPath: validateDestinationPath,
    SQL_RESERVED_KEYWORDS: SQL_RESERVED_KEYWORDS
};
