'use strict';

const assert = require('node:assert/strict');
const tools = require('../templates/js/lib/tools');

describe('Generated REST Boolean conversion', function () {
    it('preserves JSON booleans before persistence', function () {
        assert.strictEqual(tools.forDB(true, 'Boolean'), true);
        assert.strictEqual(tools.forDB(false, 'Boolean'), false);
    });

    it('preserves string and numeric Boolean input behavior', function () {
        for (const value of ['true', 'TRUE', '1', 1]) {
            assert.strictEqual(tools.forDB(value, 'Boolean'), true);
        }
        for (const value of ['false', '0', '', 0, null]) {
            assert.strictEqual(tools.forDB(value, 'Boolean'), false);
        }
    });
});
