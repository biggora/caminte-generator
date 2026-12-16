'use strict';

var path = require('path');
var fs = require('fs');
var os = require('os');
var http = require('http');
var net = require('net');
var cp = require('child_process');
var chai = require('chai');
var expect = chai.expect;

var validator = require('../lib/validator');
var adapters = require('../lib/adapters');

var GENERATOR_ROOT = path.resolve(__dirname, '..');
var TEMPLATES_DIR = path.join(GENERATOR_ROOT, 'templates');
var BIN_PATH = path.join(GENERATOR_ROOT, 'bin', 'cjs');

// ============================================================================
// 1. Validator Module
// ============================================================================

describe('Validator Module', function () {

  // --------------------------------------------------------------------------
  // validateModelName
  // --------------------------------------------------------------------------

  describe('validateModelName', function () {

    it('should accept a valid model name', function () {
      var result = validator.validateModelName('User');
      expect(result).to.deep.equal({ valid: true });
    });

    it('should accept names starting with underscore', function () {
      var result = validator.validateModelName('_PrivateModel');
      expect(result.valid).to.equal(true);
    });

    it('should accept names starting with dollar sign', function () {
      var result = validator.validateModelName('$Model');
      expect(result.valid).to.equal(true);
    });

    it('should accept names with digits', function () {
      var result = validator.validateModelName('Model2');
      expect(result.valid).to.equal(true);
    });

    it('should accept single character names', function () {
      var result = validator.validateModelName('A');
      expect(result.valid).to.equal(true);
    });

    it('should reject empty string', function () {
      var result = validator.validateModelName('');
      expect(result.valid).to.equal(false);
      expect(result.error).to.be.a('string');
    });

    it('should reject null', function () {
      var result = validator.validateModelName(null);
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('non-empty string');
    });

    it('should reject undefined', function () {
      var result = validator.validateModelName(undefined);
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('non-empty string');
    });

    it('should reject numeric input', function () {
      var result = validator.validateModelName(123);
      expect(result.valid).to.equal(false);
    });

    it('should reject names longer than 64 characters', function () {
      var longName = 'A'.repeat(65);
      var result = validator.validateModelName(longName);
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('too long');
    });

    it('should accept names exactly 64 characters', function () {
      var name = 'A'.repeat(64);
      var result = validator.validateModelName(name);
      expect(result.valid).to.equal(true);
    });

    it('should reject SQL reserved keyword SELECT', function () {
      var result = validator.validateModelName('SELECT');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('SQL reserved keyword');
    });

    it('should reject SQL reserved keywords case-insensitively', function () {
      var result = validator.validateModelName('select');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('SQL reserved keyword');
    });

    it('should reject SQL reserved keyword TABLE', function () {
      var result = validator.validateModelName('Table');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('SQL reserved keyword');
    });

    it('should reject SQL reserved keyword INSERT', function () {
      var result = validator.validateModelName('INSERT');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('SQL reserved keyword');
    });

    it('should reject names containing SQL comment syntax (--)', function () {
      var result = validator.validateModelName('User--drop');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('dangerous');
    });

    it('should reject names containing semicolons', function () {
      var result = validator.validateModelName('User;DROP');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('dangerous');
    });

    it('should reject names containing single quotes', function () {
      var result = validator.validateModelName("User'");
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('dangerous');
    });

    it('should reject names containing double quotes', function () {
      var result = validator.validateModelName('User"name');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('dangerous');
    });

    it('should reject names containing backticks', function () {
      var result = validator.validateModelName('User`name');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('dangerous');
    });

    it('should reject names containing template literal injection', function () {
      var result = validator.validateModelName('User${injection}');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('dangerous');
    });

    it('should reject names containing EJS injection (<%)', function () {
      var result = validator.validateModelName('User<%=code%>');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('dangerous');
    });

    it('should reject names containing shell chaining (&&)', function () {
      var result = validator.validateModelName('User&&rm');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('dangerous');
    });

    it('should reject names containing shell piping (||)', function () {
      var result = validator.validateModelName('User||cat');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('dangerous');
    });

    it('should reject names starting with a digit', function () {
      var result = validator.validateModelName('1User');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('valid JavaScript identifier');
    });

    it('should reject names containing spaces', function () {
      var result = validator.validateModelName('My Model');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('valid JavaScript identifier');
    });

    it('should reject names containing hyphens', function () {
      var result = validator.validateModelName('my-model');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('valid JavaScript identifier');
    });

    it('should reject names containing dots', function () {
      var result = validator.validateModelName('my.model');
      expect(result.valid).to.equal(false);
      // dots might match dangerous pattern (backslash) or fail identifier check
    });
  });

  // --------------------------------------------------------------------------
  // validateFieldName
  // --------------------------------------------------------------------------

  describe('validateFieldName', function () {

    it('should accept a valid field name', function () {
      var result = validator.validateFieldName('email');
      expect(result).to.deep.equal({ valid: true });
    });

    it('should accept names with underscores', function () {
      var result = validator.validateFieldName('first_name');
      expect(result.valid).to.equal(true);
    });

    it('should accept camelCase names', function () {
      var result = validator.validateFieldName('firstName');
      expect(result.valid).to.equal(true);
    });

    it('should accept names starting with dollar sign', function () {
      var result = validator.validateFieldName('$field');
      expect(result.valid).to.equal(true);
    });

    it('should reject empty string', function () {
      var result = validator.validateFieldName('');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('non-empty string');
    });

    it('should reject null', function () {
      var result = validator.validateFieldName(null);
      expect(result.valid).to.equal(false);
    });

    it('should reject undefined', function () {
      var result = validator.validateFieldName(undefined);
      expect(result.valid).to.equal(false);
    });

    it('should reject names longer than 64 characters', function () {
      var longName = 'f'.repeat(65);
      var result = validator.validateFieldName(longName);
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('too long');
    });

    it('should accept names exactly 64 characters', function () {
      var name = 'f'.repeat(64);
      var result = validator.validateFieldName(name);
      expect(result.valid).to.equal(true);
    });

    it('should reject SQL reserved keyword DROP', function () {
      var result = validator.validateFieldName('DROP');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('SQL reserved keyword');
    });

    it('should reject SQL reserved keyword WHERE (case-insensitive)', function () {
      var result = validator.validateFieldName('where');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('SQL reserved keyword');
    });

    it('should include the field name in error message for SQL keywords', function () {
      var result = validator.validateFieldName('SELECT');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('SELECT');
    });

    it('should reject names containing dangerous characters', function () {
      var result = validator.validateFieldName('field;drop');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('dangerous');
    });

    it('should reject names starting with a digit', function () {
      var result = validator.validateFieldName('1field');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('valid JavaScript identifier');
    });

    it('should include the field name in identifier error message', function () {
      var result = validator.validateFieldName('bad-field');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('bad-field');
    });

    it('should reject names with backslashes', function () {
      var result = validator.validateFieldName('field\\name');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('dangerous');
    });
  });

  // --------------------------------------------------------------------------
  // validateApplicationName
  // --------------------------------------------------------------------------

  describe('validateApplicationName', function () {

    it('should accept a valid application name', function () {
      var result = validator.validateApplicationName('MyApp');
      expect(result).to.deep.equal({ valid: true });
    });

    it('should accept names with hyphens', function () {
      var result = validator.validateApplicationName('my-app');
      expect(result.valid).to.equal(true);
    });

    it('should accept names with underscores', function () {
      var result = validator.validateApplicationName('my_app');
      expect(result.valid).to.equal(true);
    });

    it('should accept names with digits', function () {
      var result = validator.validateApplicationName('app2');
      expect(result.valid).to.equal(true);
    });

    it('should accept purely numeric names', function () {
      var result = validator.validateApplicationName('123');
      expect(result.valid).to.equal(true);
    });

    it('should reject empty string', function () {
      var result = validator.validateApplicationName('');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('non-empty string');
    });

    it('should reject null', function () {
      var result = validator.validateApplicationName(null);
      expect(result.valid).to.equal(false);
    });

    it('should reject undefined', function () {
      var result = validator.validateApplicationName(undefined);
      expect(result.valid).to.equal(false);
    });

    it('should reject names longer than 64 characters', function () {
      var longName = 'a'.repeat(65);
      var result = validator.validateApplicationName(longName);
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('too long');
    });

    it('should accept names exactly 64 characters', function () {
      var name = 'a'.repeat(64);
      var result = validator.validateApplicationName(name);
      expect(result.valid).to.equal(true);
    });

    it('should reject names containing semicolons', function () {
      var result = validator.validateApplicationName('app;rm');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('dangerous');
    });

    it('should reject names containing backticks', function () {
      var result = validator.validateApplicationName('app`cmd`');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('dangerous');
    });

    it('should reject names containing shell chaining (&&)', function () {
      var result = validator.validateApplicationName('app&&rm');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('dangerous');
    });

    it('should reject names containing spaces', function () {
      var result = validator.validateApplicationName('my app');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('letters, numbers, hyphens, and underscores');
    });

    it('should reject names containing dots', function () {
      var result = validator.validateApplicationName('my.app');
      expect(result.valid).to.equal(false);
    });

    it('should reject names containing forward slashes', function () {
      var result = validator.validateApplicationName('my/app');
      expect(result.valid).to.equal(false);
    });

    it('should not check SQL reserved keywords (unlike model names)', function () {
      // Application names allow SQL keywords since they are not used in queries
      var result = validator.validateApplicationName('SELECT');
      expect(result.valid).to.equal(true);
    });
  });

  // --------------------------------------------------------------------------
  // validateFilePath
  // --------------------------------------------------------------------------

  describe('validateFilePath', function () {

    it('should accept a valid relative file path', function () {
      var result = validator.validateFilePath('models/User.js');
      expect(result.valid).to.equal(true);
      expect(result.sanitized).to.be.a('string');
    });

    it('should accept a simple filename', function () {
      var result = validator.validateFilePath('User.js');
      expect(result.valid).to.equal(true);
    });

    it('should reject empty string', function () {
      var result = validator.validateFilePath('');
      expect(result.valid).to.equal(false);
    });

    it('should reject null', function () {
      var result = validator.validateFilePath(null);
      expect(result.valid).to.equal(false);
    });

    it('should reject paths with directory traversal (..)', function () {
      var result = validator.validateFilePath('../etc/passwd');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('..');
    });

    it('should reject paths with embedded directory traversal', function () {
      var result = validator.validateFilePath('models/../../etc/passwd');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('..');
    });

    it('should reject paths with dangerous characters', function () {
      var result = validator.validateFilePath('models/User;rm.js');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('dangerous');
    });
  });

  // --------------------------------------------------------------------------
  // validateFieldNames (batch validation)
  // --------------------------------------------------------------------------

  describe('validateFieldNames', function () {

    it('should accept an array of valid field names', function () {
      var result = validator.validateFieldNames(['name', 'email', 'age']);
      expect(result.valid).to.equal(true);
      expect(result.errors).to.have.length(0);
      expect(result.sanitized).to.deep.equal(['name', 'email', 'age']);
    });

    it('should reject non-array input', function () {
      var result = validator.validateFieldNames('not-an-array');
      expect(result.valid).to.equal(false);
      expect(result.errors).to.have.length(1);
      expect(result.errors[0]).to.include('array');
    });

    it('should collect errors for invalid names', function () {
      var result = validator.validateFieldNames(['name', 'SELECT', 'email']);
      expect(result.valid).to.equal(false);
      expect(result.errors).to.have.length(1);
      expect(result.sanitized).to.deep.equal(['name', 'email']);
    });

    it('should collect multiple errors', function () {
      var result = validator.validateFieldNames(['SELECT', 'DROP']);
      expect(result.valid).to.equal(false);
      expect(result.errors).to.have.length(2);
      expect(result.sanitized).to.have.length(0);
    });

    it('should handle empty array', function () {
      var result = validator.validateFieldNames([]);
      expect(result.valid).to.equal(true);
      expect(result.errors).to.have.length(0);
      expect(result.sanitized).to.have.length(0);
    });
  });

  // --------------------------------------------------------------------------
  // SQL_RESERVED_KEYWORDS export
  // --------------------------------------------------------------------------

  describe('SQL_RESERVED_KEYWORDS', function () {

    it('should be exported as an array', function () {
      expect(validator.SQL_RESERVED_KEYWORDS).to.be.an('array');
    });

    it('should contain common SQL keywords', function () {
      expect(validator.SQL_RESERVED_KEYWORDS).to.include('SELECT');
      expect(validator.SQL_RESERVED_KEYWORDS).to.include('INSERT');
      expect(validator.SQL_RESERVED_KEYWORDS).to.include('UPDATE');
      expect(validator.SQL_RESERVED_KEYWORDS).to.include('DELETE');
      expect(validator.SQL_RESERVED_KEYWORDS).to.include('DROP');
      expect(validator.SQL_RESERVED_KEYWORDS).to.include('CREATE');
      expect(validator.SQL_RESERVED_KEYWORDS).to.include('TABLE');
    });

    it('should store keywords in uppercase', function () {
      validator.SQL_RESERVED_KEYWORDS.forEach(function (keyword) {
        expect(keyword).to.equal(keyword.toUpperCase());
      });
    });
  });
});

// ============================================================================
// 2. Template Loading
// ============================================================================

describe('Template Files', function () {

  describe('JavaScript templates', function () {

    it('should have app.js template', function () {
      var filePath = path.join(TEMPLATES_DIR, 'js', 'app.js');
      expect(fs.existsSync(filePath)).to.equal(true);
    });

    it('should have www template', function () {
      var filePath = path.join(TEMPLATES_DIR, 'js', 'www');
      expect(fs.existsSync(filePath)).to.equal(true);
    });

    it('should have config.js template', function () {
      var filePath = path.join(TEMPLATES_DIR, 'js', 'config.js');
      expect(fs.existsSync(filePath)).to.equal(true);
    });

    it('should have .env.example template', function () {
      var filePath = path.join(TEMPLATES_DIR, 'js', '.env.example');
      expect(fs.existsSync(filePath)).to.equal(true);
    });
  });

  describe('Route templates', function () {

    it('should have index.js route template', function () {
      var filePath = path.join(TEMPLATES_DIR, 'js', 'routes', 'index.js');
      expect(fs.existsSync(filePath)).to.equal(true);
    });

    it('should have rest.js route template', function () {
      var filePath = path.join(TEMPLATES_DIR, 'js', 'routes', 'rest.js');
      expect(fs.existsSync(filePath)).to.equal(true);
    });
  });

  describe('Library templates', function () {

    it('should have inflection.js library', function () {
      var filePath = path.join(TEMPLATES_DIR, 'js', 'lib', 'inflection.js');
      expect(fs.existsSync(filePath)).to.equal(true);
    });

    it('should have tools.js library', function () {
      var filePath = path.join(TEMPLATES_DIR, 'js', 'lib', 'tools.js');
      expect(fs.existsSync(filePath)).to.equal(true);
    });

    it('should have xml.js library', function () {
      var filePath = path.join(TEMPLATES_DIR, 'js', 'lib', 'xml.js');
      expect(fs.existsSync(filePath)).to.equal(true);
    });
  });

  describe('Model templates', function () {

    it('should have JavaScript model template (Model.ejs)', function () {
      var filePath = path.join(TEMPLATES_DIR, 'model', 'Model.ejs');
      expect(fs.existsSync(filePath)).to.equal(true);
    });

    it('should have TypeScript model template (Model.ts.ejs)', function () {
      var filePath = path.join(TEMPLATES_DIR, 'model', 'Model.ts.ejs');
      expect(fs.existsSync(filePath)).to.equal(true);
    });

    it('should have model template with non-empty content', function () {
      var filePath = path.join(TEMPLATES_DIR, 'model', 'Model.ejs');
      var content = fs.readFileSync(filePath, 'utf-8');
      expect(content.length).to.be.greaterThan(0);
    });
  });

  describe('View templates', function () {

    it('should have EJS index template', function () {
      var filePath = path.join(TEMPLATES_DIR, 'ejs', 'index.ejs');
      expect(fs.existsSync(filePath)).to.equal(true);
    });

    it('should have EJS error template', function () {
      var filePath = path.join(TEMPLATES_DIR, 'ejs', 'error.ejs');
      expect(fs.existsSync(filePath)).to.equal(true);
    });

    it('should have Pug index template', function () {
      var filePath = path.join(TEMPLATES_DIR, 'pug', 'index.pug');
      expect(fs.existsSync(filePath)).to.equal(true);
    });

    it('should have Pug layout template', function () {
      var filePath = path.join(TEMPLATES_DIR, 'pug', 'layout.pug');
      expect(fs.existsSync(filePath)).to.equal(true);
    });

    it('should have Pug error template', function () {
      var filePath = path.join(TEMPLATES_DIR, 'pug', 'error.pug');
      expect(fs.existsSync(filePath)).to.equal(true);
    });

    it('should have Hogan index template', function () {
      var filePath = path.join(TEMPLATES_DIR, 'hogan', 'index.hjs');
      expect(fs.existsSync(filePath)).to.equal(true);
    });

    it('should have Hogan error template', function () {
      var filePath = path.join(TEMPLATES_DIR, 'hogan', 'error.hjs');
      expect(fs.existsSync(filePath)).to.equal(true);
    });
  });

  describe('CSS templates', function () {

    it('should have plain CSS template', function () {
      var filePath = path.join(TEMPLATES_DIR, 'css', 'style.css');
      expect(fs.existsSync(filePath)).to.equal(true);
    });

    it('should have LESS template', function () {
      var filePath = path.join(TEMPLATES_DIR, 'css', 'style.less');
      expect(fs.existsSync(filePath)).to.equal(true);
    });

    it('should have Stylus template', function () {
      var filePath = path.join(TEMPLATES_DIR, 'css', 'style.styl');
      expect(fs.existsSync(filePath)).to.equal(true);
    });

    it('should have SCSS (Compass) template', function () {
      var filePath = path.join(TEMPLATES_DIR, 'css', 'style.scss');
      expect(fs.existsSync(filePath)).to.equal(true);
    });
  });

  describe('Test templates', function () {

    it('should have route test template', function () {
      var filePath = path.join(TEMPLATES_DIR, 'test', 'route.ejs');
      expect(fs.existsSync(filePath)).to.equal(true);
    });

    it('should have model test template', function () {
      var filePath = path.join(TEMPLATES_DIR, 'test', 'model.ejs');
      expect(fs.existsSync(filePath)).to.equal(true);
    });

    it('should have unit test template', function () {
      var filePath = path.join(TEMPLATES_DIR, 'test', 'unit.ejs');
      expect(fs.existsSync(filePath)).to.equal(true);
    });

    it('should have test index.js', function () {
      var filePath = path.join(TEMPLATES_DIR, 'test', 'index.js');
      expect(fs.existsSync(filePath)).to.equal(true);
    });
  });

  describe('Docker templates', function () {

    it('should have Dockerfile template', function () {
      var filePath = path.join(TEMPLATES_DIR, 'docker', 'Dockerfile');
      expect(fs.existsSync(filePath)).to.equal(true);
    });

    it('should have docker-compose.yml template', function () {
      var filePath = path.join(TEMPLATES_DIR, 'docker', 'docker-compose.yml');
      expect(fs.existsSync(filePath)).to.equal(true);
    });

    it('should have .dockerignore template', function () {
      var filePath = path.join(TEMPLATES_DIR, 'docker', '.dockerignore');
      expect(fs.existsSync(filePath)).to.equal(true);
    });
  });

  describe('Dot-file templates', function () {

    it('should have .editorconfig template', function () {
      var filePath = path.join(TEMPLATES_DIR, 'js', '.editorconfig');
      expect(fs.existsSync(filePath)).to.equal(true);
    });

    it('should have .gitignore template', function () {
      // npm leaves a file named .gitignore out of the package; the template
      // is kept under another name and written as .gitignore
      var filePath = path.join(TEMPLATES_DIR, 'js', '_gitignore');
      expect(fs.existsSync(filePath)).to.equal(true);
    });

    it('should have .gitattributes template', function () {
      var filePath = path.join(TEMPLATES_DIR, 'js', '.gitattributes');
      expect(fs.existsSync(filePath)).to.equal(true);
    });

    it('keeps every template under a name that npm packs', function () {
      var dropped = [];
      (function walk(dir) {
        fs.readdirSync(dir).forEach(function (entry) {
          var full = path.join(dir, entry);
          if (fs.statSync(full).isDirectory()) {
            walk(full);
          } else if (entry === '.gitignore' || entry === '.npmignore') {
            dropped.push(path.relative(TEMPLATES_DIR, full));
          }
        });
      })(TEMPLATES_DIR);
      expect(dropped).to.deep.equal([]);
    });
  });

  describe('Favicon', function () {

    it('should have favicon.ico', function () {
      var filePath = path.join(TEMPLATES_DIR, 'favicon.ico');
      expect(fs.existsSync(filePath)).to.equal(true);
    });
  });
});

// ============================================================================
// 3. CLI Option Parsing (commander program definition)
// ============================================================================

describe('CLI Option Parsing', function () {

  var program;

  before(function () {
    // Re-require commander to inspect the program definition
    // We cannot require bin/cjs directly because it calls program.parse(process.argv)
    // and would attempt to actually execute CLI logic. Instead, we inspect commander
    // configuration by requiring a fresh commander instance and replaying options.
    var Command = require('commander').Command;
    program = new Command();
    program
      .version(require('../package.json').version)
      .usage('[options] [dir]')
      .option('-i, --init <appname>', 'create caminte application')
      .option('-g, --generate <modelname>', 'generate data model')
      .option('-s, --server', 'runs caminte server')
      .option('-a, --adapter <adapter>', 'database adapter (mysql|redis|mongodb|postgres|sqlite3|etc...)', 'sqlite3')
      .option('-p, --prefix <prefix>', 'api url prefix', 'api')
      .option('-P, --pug', 'add pug engine support (defaults to ejs)')
      .option('-j, --jade', 'add pug engine support (alias for --pug)')
      .option('-H, --hogan', 'add hogan.js engine support')
      .option('-c, --css <engine>', 'add css <engine> support (less|stylus|compass) (defaults to plain css)')
      .option('-T, --typescript', 'generate TypeScript project')
      .option('-D, --docker', 'add Docker support (Dockerfile, docker-compose.yml)')
      .option('-f, --force', 'force on non-empty directory');
  });

  describe('Option definitions', function () {

    it('should define --init option with short flag -i', function () {
      var opt = program.options.find(function (o) { return o.long === '--init'; });
      expect(opt).to.exist;
      expect(opt.short).to.equal('-i');
    });

    it('should define --generate option with short flag -g', function () {
      var opt = program.options.find(function (o) { return o.long === '--generate'; });
      expect(opt).to.exist;
      expect(opt.short).to.equal('-g');
    });

    it('should define --server option with short flag -s', function () {
      var opt = program.options.find(function (o) { return o.long === '--server'; });
      expect(opt).to.exist;
      expect(opt.short).to.equal('-s');
    });

    it('should define --adapter option with short flag -a', function () {
      var opt = program.options.find(function (o) { return o.long === '--adapter'; });
      expect(opt).to.exist;
      expect(opt.short).to.equal('-a');
    });

    it('should define --prefix option with short flag -p', function () {
      var opt = program.options.find(function (o) { return o.long === '--prefix'; });
      expect(opt).to.exist;
      expect(opt.short).to.equal('-p');
    });

    it('should define --pug option with short flag -P', function () {
      var opt = program.options.find(function (o) { return o.long === '--pug'; });
      expect(opt).to.exist;
      expect(opt.short).to.equal('-P');
    });

    it('should define --jade option with short flag -j', function () {
      var opt = program.options.find(function (o) { return o.long === '--jade'; });
      expect(opt).to.exist;
      expect(opt.short).to.equal('-j');
    });

    it('should define --hogan option with short flag -H', function () {
      var opt = program.options.find(function (o) { return o.long === '--hogan'; });
      expect(opt).to.exist;
      expect(opt.short).to.equal('-H');
    });

    it('should define --css option with short flag -c', function () {
      var opt = program.options.find(function (o) { return o.long === '--css'; });
      expect(opt).to.exist;
      expect(opt.short).to.equal('-c');
    });

    it('should define --typescript option with short flag -T', function () {
      var opt = program.options.find(function (o) { return o.long === '--typescript'; });
      expect(opt).to.exist;
      expect(opt.short).to.equal('-T');
    });

    it('should define --docker option with short flag -D', function () {
      var opt = program.options.find(function (o) { return o.long === '--docker'; });
      expect(opt).to.exist;
      expect(opt.short).to.equal('-D');
    });

    it('should define --force option with short flag -f', function () {
      var opt = program.options.find(function (o) { return o.long === '--force'; });
      expect(opt).to.exist;
      expect(opt.short).to.equal('-f');
    });

    it('should define exactly 13 options (12 custom + version)', function () {
      // 12 custom options + 1 --version added by program.version()
      expect(program.options).to.have.length(13);
    });
  });

  describe('Default values', function () {

    it('should default adapter to sqlite3', function () {
      program.parse(['node', 'cjs', '-i', 'TestApp'], { from: 'user' });
      expect(program.opts().adapter).to.equal('sqlite3');
    });

    it('should default prefix to api', function () {
      program.parse(['node', 'cjs', '-i', 'TestApp'], { from: 'user' });
      expect(program.opts().prefix).to.equal('api');
    });
  });

  describe('Option parsing', function () {

    it('should parse --adapter mysql', function () {
      var cmd = new (require('commander').Command)();
      cmd.option('-a, --adapter <adapter>', 'database adapter', 'sqlite3');
      cmd.parse(['node', 'cjs', '-a', 'mysql'], { from: 'user' });
      expect(cmd.opts().adapter).to.equal('mysql');
    });

    it('should parse --adapter mongodb', function () {
      var cmd = new (require('commander').Command)();
      cmd.option('-a, --adapter <adapter>', 'database adapter', 'sqlite3');
      cmd.parse(['node', 'cjs', '--adapter', 'mongodb'], { from: 'user' });
      expect(cmd.opts().adapter).to.equal('mongodb');
    });

    it('should parse --prefix v1', function () {
      var cmd = new (require('commander').Command)();
      cmd.option('-p, --prefix <prefix>', 'api url prefix', 'api');
      cmd.parse(['node', 'cjs', '-p', 'v1'], { from: 'user' });
      expect(cmd.opts().prefix).to.equal('v1');
    });

    it('should parse boolean flag --pug', function () {
      var cmd = new (require('commander').Command)();
      cmd.option('-P, --pug', 'add pug engine support');
      cmd.parse(['node', 'cjs', '--pug'], { from: 'user' });
      expect(cmd.opts().pug).to.equal(true);
    });

    it('should parse boolean flag --typescript', function () {
      var cmd = new (require('commander').Command)();
      cmd.option('-T, --typescript', 'generate TypeScript project');
      cmd.parse(['node', 'cjs', '-T'], { from: 'user' });
      expect(cmd.opts().typescript).to.equal(true);
    });

    it('should parse boolean flag --docker', function () {
      var cmd = new (require('commander').Command)();
      cmd.option('-D, --docker', 'add Docker support');
      cmd.parse(['node', 'cjs', '--docker'], { from: 'user' });
      expect(cmd.opts().docker).to.equal(true);
    });

    it('should parse boolean flag --force', function () {
      var cmd = new (require('commander').Command)();
      cmd.option('-f, --force', 'force on non-empty directory');
      cmd.parse(['node', 'cjs', '-f'], { from: 'user' });
      expect(cmd.opts().force).to.equal(true);
    });

    it('should parse --css less', function () {
      var cmd = new (require('commander').Command)();
      cmd.option('-c, --css <engine>', 'add css engine support');
      cmd.parse(['node', 'cjs', '-c', 'less'], { from: 'user' });
      expect(cmd.opts().css).to.equal('less');
    });

    it('should parse --init with application name', function () {
      var cmd = new (require('commander').Command)();
      cmd.option('-i, --init <appname>', 'create caminte application');
      cmd.parse(['node', 'cjs', '-i', 'MyProject'], { from: 'user' });
      expect(cmd.opts().init).to.equal('MyProject');
    });

    it('should parse --generate with model name', function () {
      var cmd = new (require('commander').Command)();
      cmd.option('-g, --generate <modelname>', 'generate data model');
      cmd.parse(['node', 'cjs', '-g', 'User'], { from: 'user' });
      expect(cmd.opts().generate).to.equal('User');
    });
  });

  describe('Package metadata', function () {

    var pkg;

    before(function () {
      pkg = require('../package.json');
    });

    it('should have a version defined', function () {
      expect(pkg.version).to.be.a('string');
      expect(pkg.version).to.match(/^\d+\.\d+\.\d+$/);
    });

    it('should have a name defined', function () {
      expect(pkg.name).to.equal('caminte-generator');
    });

    it('should specify node engine >= 18', function () {
      expect(pkg.engines).to.exist;
      expect(pkg.engines.node).to.include('18');
    });

    it('should have commander as a dependency', function () {
      expect(pkg.dependencies).to.have.property('commander');
    });

    it('should have bin entries defined', function () {
      expect(pkg.bin).to.have.property('cjs');
      expect(pkg.bin).to.have.property('cjs-rest');
    });

    it('should have a test script defined', function () {
      expect(pkg.scripts).to.have.property('test');
      expect(pkg.scripts.test).to.include('mocha');
    });
  });
});

// ============================================================================
// 4. Extended Validator Coverage (new validations)
// ============================================================================

describe('Extended Validator Coverage', function () {

  describe('validatePrefix', function () {

    it('should accept a simple prefix', function () {
      var result = validator.validatePrefix('api');
      expect(result).to.deep.equal({ valid: true });
    });

    it('should accept version-like prefixes', function () {
      expect(validator.validatePrefix('v1').valid).to.equal(true);
      expect(validator.validatePrefix('v2').valid).to.equal(true);
    });

    it('should accept prefixes with hyphens and underscores', function () {
      expect(validator.validatePrefix('api-v1').valid).to.equal(true);
      expect(validator.validatePrefix('rest_api').valid).to.equal(true);
    });

    it('should reject empty string', function () {
      var result = validator.validatePrefix('');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('non-empty string');
    });

    it('should reject null and undefined', function () {
      expect(validator.validatePrefix(null).valid).to.equal(false);
      expect(validator.validatePrefix(undefined).valid).to.equal(false);
    });

    it('should reject prefixes longer than 32 characters', function () {
      var result = validator.validatePrefix('a'.repeat(33));
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('too long');
    });

    it('should reject prefixes starting with a digit', function () {
      var result = validator.validatePrefix('1api');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('path segment');
    });

    it('should reject prefixes with slashes', function () {
      expect(validator.validatePrefix('api/v1').valid).to.equal(false);
    });

    it('should reject prefixes with parent directory references', function () {
      expect(validator.validatePrefix('..').valid).to.equal(false);
    });

    it('should reject prefixes with spaces', function () {
      expect(validator.validatePrefix('bad prefix').valid).to.equal(false);
    });

    it('should reject prefixes with dangerous characters', function () {
      expect(validator.validatePrefix('api;drop').valid).to.equal(false);
      expect(validator.validatePrefix("api'drop").valid).to.equal(false);
    });
  });

  describe('validateAdapter', function () {

    it('should accept all adapters from the registry', function () {
      adapters.adapterNames().forEach(function (name) {
        var result = validator.validateAdapter(name);
        expect(result.valid, name).to.equal(true);
      });
    });

    it('should accept the legacy mongo/mongodb/couchdb names', function () {
      expect(validator.validateAdapter('mongo').valid).to.equal(true);
      expect(validator.validateAdapter('mongodb').valid).to.equal(true);
      expect(validator.validateAdapter('couchdb').valid).to.equal(true);
      expect(validator.validateAdapter('mariadb').valid).to.equal(true);
    });

    it('should accept the memory adapter (no extra package)', function () {
      expect(validator.validateAdapter('memory').valid).to.equal(true);
      expect(adapters.adapterPackage('memory')).to.equal(null);
    });

    it('should reject unknown adapters', function () {
      var result = validator.validateAdapter('oracle');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('Unsupported adapter "oracle"');
      expect(result.error).to.include('sqlite3');
    });

    it('should reject empty string', function () {
      var result = validator.validateAdapter('');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('non-empty string');
    });

    it('should reject null and undefined', function () {
      expect(validator.validateAdapter(null).valid).to.equal(false);
      expect(validator.validateAdapter(undefined).valid).to.equal(false);
    });
  });

  describe('adapter registry (lib/adapters.js)', function () {

    it('should map adapters to the driver packages used by caminte core', function () {
      expect(adapters.adapterPackage('mysql')).to.deep.equal({ npm: 'mysql2', version: '^3.26.6' });
      expect(adapters.adapterPackage('mariadb')).to.deep.equal({ npm: 'mysql2', version: '^3.26.6' });
      expect(adapters.adapterPackage('postgres')).to.deep.equal({ npm: 'pg', version: '^8.23.1' });
      expect(adapters.adapterPackage('sqlite3')).to.deep.equal({ npm: 'sqlite3', version: '^6.0.1' });
      expect(adapters.adapterPackage('mongo')).to.deep.equal({ npm: 'mongodb', version: '^7.10.0' });
      expect(adapters.adapterPackage('mongodb')).to.deep.equal({ npm: 'mongodb', version: '^7.10.0' });
      expect(adapters.adapterPackage('mongoose')).to.deep.equal({ npm: 'mongoose', version: '^9.13.4' });
      expect(adapters.adapterPackage('redis')).to.deep.equal({ npm: 'redis', version: '^6.4.0' });
      expect(adapters.adapterPackage('neo4j')).to.deep.equal({ npm: 'neo4j-driver', version: '^6.3.2' });
      expect(adapters.adapterPackage('nano')).to.deep.equal({ npm: 'nano', version: '^10.1.4' });
      expect(adapters.adapterPackage('couchdb')).to.deep.equal({ npm: 'nano', version: '^10.1.4' });
      expect(adapters.adapterPackage('arango')).to.deep.equal({ npm: 'arangojs', version: '^10.7.0' });
      expect(adapters.adapterPackage('rethinkdb')).to.deep.equal({ npm: 'rethinkdb', version: '^2.4.0' });
      expect(adapters.adapterPackage('firebird')).to.deep.equal({ npm: 'node-firebird', version: '^2.27.1' });
      expect(adapters.adapterPackage('cassandra')).to.deep.equal({ npm: 'cassandra-driver', version: '^4.10.0' });
      expect(adapters.adapterPackage('couchbase')).to.deep.equal({ npm: 'couchbase', version: '^4.8.0' });
      expect(adapters.adapterPackage('tingodb')).to.deep.equal({ npm: 'tingodb', version: '^0.6.1' });
    });

    it('should return undefined for unknown adapters', function () {
      expect(adapters.adapterPackage('oracle')).to.equal(undefined);
      expect(adapters.isSupported('oracle')).to.equal(false);
    });
  });

  describe('validateDestinationPath', function () {

    it('should accept a simple relative path', function () {
      var result = validator.validateDestinationPath('./MyApp');
      expect(result.valid).to.equal(true);
      expect(result.sanitized).to.be.a('string');
    });

    it('should accept a nested relative path', function () {
      expect(validator.validateDestinationPath('./apps/MyApp').valid).to.equal(true);
    });

    it('should reject empty string', function () {
      var result = validator.validateDestinationPath('');
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('non-empty string');
    });

    it('should reject null and undefined', function () {
      expect(validator.validateDestinationPath(null).valid).to.equal(false);
      expect(validator.validateDestinationPath(undefined).valid).to.equal(false);
    });

    it('should reject absolute paths', function () {
      var absolute = path.resolve(os.tmpdir(), 'somewhere');
      var result = validator.validateDestinationPath(absolute);
      expect(result.valid).to.equal(false);
      expect(result.error).to.include('relative to the current working directory');
    });

    it('should reject parent directory references', function () {
      expect(validator.validateDestinationPath('../outside').valid).to.equal(false);
      expect(validator.validateDestinationPath('./a/../..').valid).to.equal(false);
    });

    it('should reject paths that resolve outside the current working directory', function () {
      // absolute and '..' cases are covered above; a plain relative path must resolve inside cwd
      var result = validator.validateDestinationPath('inside-cwd-check');
      expect(result.valid).to.equal(true);
      var resolved = path.resolve(result.sanitized);
      expect(resolved === path.resolve('./') || resolved.indexOf(path.resolve('./') + path.sep) === 0).to.equal(true);
    });
  });
});

// ============================================================================
// 5. Template Contents (fix-specific template assertions)
// ============================================================================

describe('Template Contents (fixes)', function () {

  describe('Express 5 compatibility', function () {

    it('should not use removed res[format](status, body) two-argument calls in rest.js', function () {
      var content = fs.readFileSync(path.join(TEMPLATES_DIR, 'js', 'routes', 'rest.js'), 'utf-8');
      expect(content).to.not.match(/res\[req\.format\.toString\(\)\]\(400,/);
      expect(content).to.not.match(/res\[req\.format\.toString\(\)\]\('"/);
      expect(content).to.include('res.status(400)');
    });

    it('should guard req.body reads in rest.js for Express 5 (req.body may be undefined)', function () {
      var content = fs.readFileSync(path.join(TEMPLATES_DIR, 'js', 'routes', 'rest.js'), 'utf-8');
      expect(content).to.include('(req.body || {})');
      expect(content).to.not.include('req.body.sort;');
      expect(content).to.not.include('req.body.search;');
    });

    it('should use path-to-regexp v8 route syntax in app.js', function () {
      var content = fs.readFileSync(path.join(TEMPLATES_DIR, 'js', 'app.js'), 'utf-8');
      expect(content).to.include('/:table{.:format}');
      expect(content).to.include('/:table/:id{.:format}');
      expect(content).to.not.include(':table.:format?');
    });

    it('should not pass err.code to res.status() in app.js', function () {
      var content = fs.readFileSync(path.join(TEMPLATES_DIR, 'js', 'app.js'), 'utf-8');
      expect(content).to.include('Number.isInteger(status)');
      expect(content).to.not.include('err.status || err.code || 500');
    });

    it('should not use removed req.accepted in app.js', function () {
      var content = fs.readFileSync(path.join(TEMPLATES_DIR, 'js', 'app.js'), 'utf-8');
      expect(content).to.include('req.accepts([');
      expect(content).to.not.include('req.accepted');
    });
  });

  describe('Docker templates', function () {

    it('should not use npm ci or the removed --only flag in the Dockerfile', function () {
      var content = fs.readFileSync(path.join(TEMPLATES_DIR, 'docker', 'Dockerfile'), 'utf-8');
      expect(content).to.not.include('npm ci');
      expect(content).to.not.include('--only=production');
      expect(content).to.include('npm install --omit=dev');
    });

    it('should include a HEALTHCHECK hitting /health in the Dockerfile', function () {
      var content = fs.readFileSync(path.join(TEMPLATES_DIR, 'docker', 'Dockerfile'), 'utf-8');
      expect(content).to.include('HEALTHCHECK');
      expect(content).to.include('/health');
    });

    it('should read .env in docker-compose.yml', function () {
      var content = fs.readFileSync(path.join(TEMPLATES_DIR, 'docker', 'docker-compose.yml'), 'utf-8');
      expect(content).to.include('env_file:');
      expect(content).to.include('- .env');
    });

    it('should expose db service placeholders for conditional rendering', function () {
      var content = fs.readFileSync(path.join(TEMPLATES_DIR, 'docker', 'docker-compose.yml'), 'utf-8');
      expect(content).to.include('{db_depends}');
      expect(content).to.include('{db_service}');
      expect(content).to.include('{volumes_section}');
    });

    it('should use a {db_host} placeholder in .env.example', function () {
      var content = fs.readFileSync(path.join(TEMPLATES_DIR, 'js', '.env.example'), 'utf-8');
      expect(content).to.include('DB_HOST={db_host}');
      expect(content).to.not.include('DB_HOST=127.0.0.1');
    });
  });

  describe('Leftover cleanup', function () {

    it('should have removed the orphaned jade templates', function () {
      expect(fs.existsSync(path.join(TEMPLATES_DIR, 'jade'))).to.equal(false);
    });

    it('should have removed the .jshintrc template', function () {
      expect(fs.existsSync(path.join(TEMPLATES_DIR, 'js', '.jshintrc'))).to.equal(false);
    });

    it('should have removed the underscore dependency', function () {
      var pkg = require('../package.json');
      expect(pkg.dependencies).to.not.have.property('underscore');
    });
  });
});

// ============================================================================
// 6. CLI End-to-End (bin/cjs)
// ============================================================================

describe('CLI End-to-End (bin/cjs)', function () {

  var tmpRoot;

  function runCli(args, cwd) {
    return cp.spawnSync(process.execPath, [BIN_PATH].concat(args), {
      cwd: cwd || tmpRoot,
      encoding: 'utf-8'
    });
  }

  function jsFiles(dir, base) {
    base = base || dir;
    var out = [];
    fs.readdirSync(dir).forEach(function (entry) {
      var full = path.join(dir, entry);
      if (entry === 'node_modules') {
        return;
      }
      var stat = fs.statSync(full);
      if (stat.isDirectory()) {
        out = out.concat(jsFiles(full, base));
      } else if (/\.js$/.test(entry)) {
        out.push(path.relative(base, full));
      }
    });
    return out;
  }

  function assertAllJsParse(appDir) {
    var failures = [];
    jsFiles(appDir).forEach(function (rel) {
      var check = cp.spawnSync(process.execPath, ['--check', path.join(appDir, rel)], { encoding: 'utf-8' });
      if (check.status !== 0) {
        failures.push(rel + ': ' + check.stderr);
      }
    });
    expect(failures, 'files failing node --check:\n' + failures.join('\n')).to.have.length(0);
  }

  function assertNoStarVersions(appDir) {
    var appPkg = JSON.parse(fs.readFileSync(path.join(appDir, 'package.json'), 'utf-8'));
    ['dependencies', 'devDependencies'].forEach(function (section) {
      Object.keys(appPkg[section] || {}).forEach(function (name) {
        expect(appPkg[section][name], section + '.' + name).to.not.equal('*');
        expect(appPkg[section][name], section + '.' + name).to.be.a('string');
      });
    });
    return appPkg;
  }

  function readGenerated(appDir, rel) {
    return fs.readFileSync(path.join(appDir, rel), 'utf-8');
  }

  before(function () {
    this.timeout(10000);
    tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cjs-e2e-'));
  });

  after(function () {
    this.timeout(60000);
    if (tmpRoot) {
      // retry removal: freshly killed processes can keep file handles
      // locked for a moment on Windows
      for (var attempt = 0; attempt < 3; attempt++) {
        try {
          fs.rmSync(tmpRoot, { recursive: true, force: true });
          break;
        } catch (err) {
          // best effort cleanup; fall through to the next attempt
        }
      }
    }
  });

  describe('help and version', function () {
    it('lists core names, aliases and drivers in help', function () {
      var res = runCli(['--help']);
      ['postgresql', 'arangodb', 'mysqldb', 'sqlite', 'couch', 'rethink', 'mysql2', 'riak-js'].forEach(function (name) {
        expect(res.stdout).to.include(name);
      });
      expect(res.stdout).to.match(/http.*browser/i);
    });

    [
      ['POSTGRESQL', 'postgres', 'pg', 5432, 'postgres:16-alpine'],
      ['ARANGODB', 'arango', 'arangojs', 8529, 'arangodb:3'],
      ['mysqldb', 'mysql', 'mysql2', 3306, 'mysql:8'],
      ['MARIADB', 'mysql', 'mysql2', 3306, 'mariadb:11'],
      ['SQLITE', 'sqlite3', 'sqlite3', 0, null],
      ['couch', 'nano', 'nano', 5984, 'couchdb:3'],
      ['rethink', 'rethinkdb', 'rethinkdb', 28015, 'rethinkdb:2'],
      ['riak', 'riak', 'riak-js', 8098, null],
      ['firebird', 'firebird', 'node-firebird', 3050, null],
      ['neo4j', 'neo4j', 'neo4j-driver', 7687, 'neo4j:5'],
      ['cassandra', 'cassandra', 'cassandra-driver', 9042, 'cassandra:4'],
      ['couchbase', 'couchbase', 'couchbase', 8091, null],
      ['memory', 'memory', null, 0, null]
    ].forEach(function (entry, i) {
      it('generates canonical configuration and Docker selection for ' + entry[0], function () {
        var name = 'registry-app-' + i;
        var res = runCli(['--init', name, '--adapter', entry[0], '--docker']);
        expect(res.status, res.stderr).to.equal(0);
        var dir = path.join(tmpRoot, name);
        var appPkg = assertNoStarVersions(dir);
        if (entry[2]) { expect(appPkg.dependencies[entry[2]]).to.be.a('string'); }
        expect(readGenerated(dir, '.env')).to.include('DB_DRIVER=' + entry[1]);
        expect(readGenerated(dir, '.env')).to.include('DB_PORT=' + entry[3]);
        expect(readGenerated(dir, 'config/index.js')).to.include("'" + entry[1] + "'");
        var compose = readGenerated(dir, 'docker-compose.yml');
        if (entry[4]) { expect(compose).to.include(entry[4]); }
        else { expect(compose).not.to.include('  db:'); }
        if (entry[1] === 'sqlite3') { expect(fs.existsSync(path.join(dir, 'dbs'))).to.equal(true); }
      });
    });

    it('rejects browser-only HTTP before creating an application', function () {
      var res = runCli(['--init', 'http-app', '--adapter', 'http']);
      expect(res.status).not.to.equal(0);
      expect(res.stderr).to.match(/browser/i);
      expect(fs.existsSync(path.join(tmpRoot, 'http-app'))).to.equal(false);
    });

    it('loads bin/cjs and shows help when called without arguments', function () {
      var res = runCli([]);
      expect(res.status).to.equal(0);
      expect(res.stdout).to.include('Usage:');
      expect(res.stdout).to.include('--init');
    });

    it('lists all supported short flags in help output', function () {
      var res = runCli(['--help']);
      expect(res.status).to.equal(0);
      ['-i,', '-g,', '-s,', '-a,', '-p,', '-P,', '-H,', '-c,', '-T,', '-D,', '-f,'].forEach(function (flag) {
        expect(res.stdout, 'missing flag ' + flag + ' in help').to.include(flag);
      });
    });

    it('hides the deprecated --jade alias from help', function () {
      var res = runCli(['--help']);
      expect(res.stdout).to.not.include('--jade');
    });

    it('prints the package version with -V', function () {
      var res = runCli(['-V']);
      expect(res.status).to.equal(0);
      expect(res.stdout.trim()).to.equal(require('../package.json').version);
    });
  });

  describe('application generation', function () {

    it('generates a default ejs app with -i and -a sqlite3', function () {
      var res = runCli(['-i', 'AppDefault', '-a', 'sqlite3']);
      expect(res.status, res.stderr).to.equal(0);

      var appDir = path.join(tmpRoot, 'AppDefault');
      [
        'app.js', 'package.json', 'bin/www', 'config/index.js',
        'routes/index.js', 'routes/rest.js',
        'lib/inflection.js', 'lib/tools.js', 'lib/xml.js',
        'views/index.ejs', 'views/error.ejs',
        'public/css/style.css', 'public/favicon.ico',
        '.env.example', '.env', 'models', 'test/index.js', 'uploads', 'dbs'
      ].forEach(function (rel) {
        expect(fs.existsSync(path.join(appDir, rel)), 'missing ' + rel).to.equal(true);
      });

      // no jshint config shipped into generated apps
      expect(fs.existsSync(path.join(appDir, '.jshintrc'))).to.equal(false);

      var appPkg = assertNoStarVersions(appDir);
      expect(appPkg.dependencies.express).to.equal('^5.0.1');
      expect(appPkg.dependencies.caminte).to.equal('^1.0.0');
      expect(appPkg.dependencies.sqlite3).to.equal('^6.0.1');
      expect(appPkg.devDependencies.chai).to.equal('^4.5.0');
      expect(appPkg.api).to.equal('api');

      var appJs = readGenerated(appDir, 'app.js');
      expect(appJs).to.include("app.set('view engine', 'ejs')");
      expect(appJs).to.include("'/api/:table{.:format}'");

      var envExample = readGenerated(appDir, '.env.example');
      expect(envExample).to.include('DB_DRIVER=sqlite3');
      expect(envExample).to.include('DB_HOST=127.0.0.1');

      assertAllJsParse(appDir);
    });

    it('generates a pug app with --pug', function () {
      var res = runCli(['-i', 'AppPug', '-a', 'sqlite3', '--pug']);
      expect(res.status, res.stderr).to.equal(0);

      var appDir = path.join(tmpRoot, 'AppPug');
      ['views/index.pug', 'views/layout.pug', 'views/error.pug'].forEach(function (rel) {
        expect(fs.existsSync(path.join(appDir, rel)), 'missing ' + rel).to.equal(true);
      });

      var appPkg = assertNoStarVersions(appDir);
      expect(appPkg.dependencies.pug).to.equal('^3.0.3');
      expect(readGenerated(appDir, 'app.js')).to.include("app.set('view engine', 'pug')");
      assertAllJsParse(appDir);
    });

    it('supports the deprecated -j/--jade alias by generating the pug app', function () {
      var res = runCli(['-i', 'AppJadeAlias', '-a', 'sqlite3', '-j']);
      expect(res.status, res.stderr).to.equal(0);

      var appDir = path.join(tmpRoot, 'AppJadeAlias');
      expect(fs.existsSync(path.join(appDir, 'views', 'index.pug'))).to.equal(true);
      expect(fs.existsSync(path.join(appDir, 'views', 'index.jade'))).to.equal(false);
    });

    it('generates less support with --css less', function () {
      var res = runCli(['-i', 'AppLess', '-a', 'sqlite3', '--css', 'less']);
      expect(res.status, res.stderr).to.equal(0);

      var appDir = path.join(tmpRoot, 'AppLess');
      expect(fs.existsSync(path.join(appDir, 'public', 'css', 'style.less'))).to.equal(true);
      expect(fs.existsSync(path.join(appDir, 'public', 'css', 'style.css'))).to.equal(false);

      var appPkg = assertNoStarVersions(appDir);
      expect(appPkg.dependencies['less-middleware']).to.equal('^3.0.0');
      assertAllJsParse(appDir);
    });

    it('generates docker support with -D for mysql (db service, DB_HOST=db)', function () {
      var res = runCli(['-i', 'AppDockerMysql', '-a', 'mysql', '-D']);
      expect(res.status, res.stderr).to.equal(0);

      var appDir = path.join(tmpRoot, 'AppDockerMysql');
      ['Dockerfile', 'docker-compose.yml', '.dockerignore', '.env.example', '.env'].forEach(function (rel) {
        expect(fs.existsSync(path.join(appDir, rel)), 'missing ' + rel).to.equal(true);
      });

      var dockerfile = readGenerated(appDir, 'Dockerfile');
      expect(dockerfile).to.include('HEALTHCHECK');
      expect(dockerfile).to.include('/health');
      expect(dockerfile).to.not.include('npm ci');
      expect(dockerfile).to.not.include('--only=production');

      var compose = readGenerated(appDir, 'docker-compose.yml');
      expect(compose).to.include('env_file:');
      expect(compose).to.include('- .env');
      expect(compose).to.include('depends_on:');
      expect(compose).to.include('image: mysql:8');
      expect(compose).to.not.include('alpine:3');

      expect(readGenerated(appDir, '.env.example')).to.include('DB_HOST=db');
      expect(readGenerated(appDir, '.env')).to.include('DB_HOST=db');
    });

    it('generates docker support with -D for sqlite3 without a dummy db service', function () {
      var res = runCli(['-i', 'AppDockerSqlite', '-a', 'sqlite3', '-D']);
      expect(res.status, res.stderr).to.equal(0);

      var appDir = path.join(tmpRoot, 'AppDockerSqlite');
      expect(fs.existsSync(path.join(appDir, 'Dockerfile'))).to.equal(true);
      expect(fs.existsSync(path.join(appDir, 'docker-compose.yml'))).to.equal(true);

      var compose = readGenerated(appDir, 'docker-compose.yml');
      expect(compose).to.include('env_file:');
      expect(compose).to.not.include('alpine');
      expect(compose).to.not.include('depends_on:');
      expect(compose).to.not.match(/^ {2}db:$/m);

      expect(readGenerated(appDir, '.env.example')).to.include('DB_HOST=127.0.0.1');
    });

    it('generates TypeScript model definitions with -T', function () {
      var appDir = path.join(tmpRoot, 'AppTs');
      var res = runCli(['-i', 'AppTs', '-T']);
      expect(res.status, res.stderr).to.equal(0);

      // tsconfig.json is a valid JSON document scoped to models
      var tsconfig = JSON.parse(readGenerated(appDir, 'tsconfig.json'));
      expect(tsconfig.compilerOptions.module).to.equal('commonjs');
      expect(tsconfig.compilerOptions.outDir).to.equal('models');
      expect(tsconfig.include).to.deep.equal(['models/**/*.ts']);

      var appPkg = assertNoStarVersions(appDir);
      expect(appPkg.devDependencies.typescript).to.be.a('string');
      expect(appPkg.scripts['build:models']).to.equal('tsc');

      // a generated model is emitted as .ts only
      var modelRes = runCli(['-T', '-g', 'User', 'name:string'], appDir);
      expect(modelRes.status, modelRes.stderr).to.equal(0);
      expect(fs.existsSync(path.join(appDir, 'models', 'User.ts'))).to.equal(true);
      expect(fs.existsSync(path.join(appDir, 'models', 'User.js'))).to.equal(false);
    });

    it('generates a model with -g including model and test files', function () {
      var appDir = path.join(tmpRoot, 'AppModel');
      var res = runCli(['-i', 'AppModel', '-a', 'sqlite3']);
      expect(res.status, res.stderr).to.equal(0);

      var modelRes = runCli(['-g', 'User', 'name:string', 'email:string', 'active:boolean'], appDir);
      expect(modelRes.status, modelRes.stderr).to.equal(0);

      [
        'models/User.js', 'test/models/UserModel.js',
        'test/routes/UserRoute.js', 'test/units/UserUnit.js'
      ].forEach(function (rel) {
        expect(fs.existsSync(path.join(appDir, rel)), 'missing ' + rel).to.equal(true);
      });

      var model = readGenerated(appDir, 'models/User.js');
      expect(model).to.include("schema.define('user'");
      expect(model).to.include('email : { type : String');

      assertAllJsParse(appDir);
    });

    it('writes a default a model can load: a word as a string, a number and a boolean as they are', function () {
      var appDir = path.join(tmpRoot, 'AppDefaults');
      var res = runCli(['-i', 'AppDefaults', '-a', 'sqlite3']);
      expect(res.status, res.stderr).to.equal(0);

      var modelRes = runCli(['-g', 'Task', 'name:string:todo', 'active:boolean:true',
        'views:int:0', 'rating:double:3.5'], appDir);
      expect(modelRes.status, modelRes.stderr).to.equal(0);

      var model = readGenerated(appDir, 'models/Task.js');
      // a bare `todo` was a ReferenceError on the first `new Task()`
      expect(model).to.include('name : { type : String, \'default\' : "todo" }');
      expect(model).to.include('active : { type : Boolean, \'default\' : true }');
      expect(model).to.include('views : { type : Number, \'default\' : 0 }');
      expect(model).to.include('rating : { type : Number, \'default\' : 3.5 }');

      assertAllJsParse(appDir);
    });
  });

  describe('validation wiring through the CLI', function () {

    it('rejects an unknown adapter with a clear error and non-zero exit', function () {
      var res = runCli(['-i', 'AppBadAdapter', '-a', 'oracle']);
      expect(res.status).to.not.equal(0);
      expect(res.stderr).to.include('Invalid adapter');
      expect(res.stderr).to.include('oracle');
      expect(fs.existsSync(path.join(tmpRoot, 'AppBadAdapter'))).to.equal(false);
    });

    it('rejects an invalid api prefix with a clear error and non-zero exit', function () {
      var res = runCli(['-i', 'AppBadPrefix', '-p', 'bad prefix']);
      expect(res.status).to.not.equal(0);
      expect(res.stderr).to.include('Invalid api prefix');
      expect(fs.existsSync(path.join(tmpRoot, 'AppBadPrefix'))).to.equal(false);
    });

    it('rejects application names escaping the working directory', function () {
      var res = runCli(['-i', '../cjs-e2e-escape']);
      expect(res.status).to.not.equal(0);
      expect(res.stderr).to.include('Invalid application name');
      expect(fs.existsSync(path.join(tmpRoot, '..', 'cjs-e2e-escape'))).to.equal(false);
    });

    it('rejects unknown adapters for -g as well', function () {
      var appDir = path.join(tmpRoot, 'AppModel');
      var res = runCli(['-a', 'nosql', '-g', 'Widget', 'name:string'], appDir);
      expect(res.status).to.not.equal(0);
      expect(res.stderr).to.include('Invalid adapter');
      expect(fs.existsSync(path.join(appDir, 'models', 'Widget.js'))).to.equal(false);
    });
  });

  describe('generated app boots under Express 5', function () {

    function getFreePort() {
      return new Promise(function (resolve, reject) {
        var server = net.createServer();
        server.listen(0, '127.0.0.1', function () {
          var port = server.address().port;
          server.close(function () {
            resolve(port);
          });
        });
        server.on('error', reject);
      });
    }

    function httpRequest(method, port, reqPath, body) {
      return new Promise(function (resolve, reject) {
        var payload = body ? JSON.stringify(body) : null;
        var req = http.request({
          host: '127.0.0.1',
          port: port,
          path: reqPath,
          method: method,
          headers: payload
            ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
            : {}
        }, function (res) {
          var data = '';
          res.on('data', function (chunk) { data += chunk; });
          res.on('end', function () {
            var parsed = null;
            try { parsed = JSON.parse(data); } catch (err) { /* not json */ }
            resolve({ statusCode: res.statusCode, body: parsed, raw: data });
          });
        });
        req.on('error', reject);
        req.setTimeout(3000, function () {
          req.destroy(new Error('request timeout'));
        });
        if (payload) {
          req.write(payload);
        }
        req.end();
      });
    }

    function killChild(child) {
      return new Promise(function (resolve) {
        child.once('exit', resolve);
        child.kill();
        setTimeout(resolve, 5000);
      });
    }

    it('installs dependencies and serves /health over HTTP (Express 5)', function () {
      this.timeout(420000);
      // caminte@0.4.1 on npm is the code of 2018 and calls util.isError, which
      // Node.js 24 does not have: the application it generates cannot start there
      // until the core is published again. CAMINTE_CORE names a checkout of the
      // core that the application gets instead (the continuous integration does that).
      if (!process.env.CAMINTE_CORE && Number(process.versions.node.split('.')[0]) >= 24) {
        this.skip('the published caminte 0.4.1 cannot run on Node.js 24; set CAMINTE_CORE to a checkout of the core');
      }

      // Scrub npm lifecycle env vars inherited from the outer `npm test` run:
      // npm_config_* leakage (e.g. npm_config_allow_scripts) makes the inner
      // npm reject the command with EALLOWSCRIPTS.
      var npmEnv = Object.assign({}, process.env);
      Object.keys(npmEnv).forEach(function (key) {
        if (/^npm_config_/i.test(key) || /^npm_lifecycle_/i.test(key) || /^npm_package_/i.test(key)) {
          delete npmEnv[key];
        }
      });

      var appDir = path.join(tmpRoot, 'BootApp');
      var gen = runCli(['-i', 'BootApp', '-a', 'sqlite3']);
      expect(gen.status, gen.stderr).to.equal(0);
      var modelGen = runCli(['-g', 'User', 'name:string', 'email:string', 'active:boolean'], appDir);
      expect(modelGen.status, modelGen.stderr).to.equal(0);

      // npm from the PATH, unless CAMINTE_NPM names the command to run
      function runNpm(args) {
        return cp.spawnSync((process.env.CAMINTE_NPM || 'npm') + ' ' + args, {
          cwd: appDir,
          encoding: 'utf-8',
          env: npmEnv,
          timeout: 360000,
          maxBuffer: 32 * 1024 * 1024,
          shell: true
        });
      }

      // Install the generated package exactly as prescribed
      var install = runNpm('install --ignore-scripts --no-audit --no-fund');
      expect(install.status, 'npm install failed:\n' + (install.stderr || install.stdout)).to.equal(0);

      // CAMINTE_CORE names a checkout of the core that replaces the published
      // package. It is packed and installed as the published package would be: a
      // link to the folder would bring the node_modules of that checkout into
      // the tree of the application.
      var core = process.env.CAMINTE_CORE && path.resolve(process.env.CAMINTE_CORE);
      if (core) {
        var pack = cp.spawnSync((process.env.CAMINTE_NPM || 'npm') + ' pack --ignore-scripts ' + JSON.stringify(core), {
          cwd: tmpRoot,
          encoding: 'utf-8',
          env: npmEnv,
          timeout: 120000,
          shell: true
        });
        expect(pack.status, 'npm pack of the core failed:\n' + (pack.stderr || pack.stdout)).to.equal(0);
        var corePkg = JSON.parse(fs.readFileSync(path.join(core, 'package.json'), 'utf8'));
        var tarball = path.join(tmpRoot, corePkg.name.replace('@', '').replace('/', '-') + '-' + corePkg.version + '.tgz');
        expect(fs.existsSync(tarball), 'npm pack did not write ' + tarball).to.equal(true);
        var swap = runNpm('install --no-save --ignore-scripts --no-audit --no-fund ' + JSON.stringify(tarball));
        expect(swap.status, 'npm install of the core failed:\n' + (swap.stderr || swap.stdout)).to.equal(0);
        // the application must really have that core, not the published one
        var installed = path.join(appDir, 'node_modules', 'caminte', 'lib', 'schema.js');
        expect(fs.readFileSync(installed, 'utf8')).to.equal(fs.readFileSync(path.join(core, 'lib', 'schema.js'), 'utf8'));
      }

      // --ignore-scripts skips the sqlite3 native prebuilt download, fetch it
      var rebuild = runNpm('rebuild sqlite3');
      expect(rebuild.status, 'npm rebuild sqlite3 failed:\n' + (rebuild.stderr || rebuild.stdout)).to.equal(0);

      return getFreePort().then(function (port) {
        var stdout = '';
        var stderr = '';
        var child = cp.spawn(process.execPath, ['bin/www'], {
          cwd: appDir,
          env: Object.assign({}, process.env, { PORT: String(port) }),
          stdio: ['ignore', 'pipe', 'pipe']
        });
        child.stdout.on('data', function (d) { stdout += d; });
        child.stderr.on('data', function (d) { stderr += d; });

        var exitedEarly = false;
        var exitError = null;
        child.once('exit', function (code) {
          exitedEarly = true;
          exitError = new Error('generated app exited early (code ' + code + '). stderr:\n' + stderr);
        });

        var deadline = Date.now() + 30000;
        function poll() {
          if (exitedEarly) {
            return Promise.reject(exitError);
          }
          return httpRequest('GET', port, '/health').catch(function () {
            return null;
          }).then(function (res) {
            if (res && res.statusCode === 200) {
              return res;
            }
            if (Date.now() > deadline) {
              throw new Error('generated app did not become healthy on /health. stderr:\n' + stderr);
            }
            return new Promise(function (r) { setTimeout(r, 300); }).then(poll);
          });
        }

        return poll().then(function (health) {
          expect(health.statusCode).to.equal(200);
          expect(health.body).to.be.an('object');
          expect(health.body.status).to.equal('ok');

          // prove the REST layer works under Express 5
          return httpRequest('POST', port, '/api/users', { name: 'alice', email: 'a@b.c', active: true });
        }).then(function (created) {
          expect(created.statusCode).to.equal(201);
          expect(created.body).to.have.property('id');

          return httpRequest('GET', port, '/api/users');
        }).then(function (list) {
          expect(list.statusCode).to.equal(200);
          expect(list.body).to.have.property('items');
          expect(list.body.items).to.be.an('array');

          return httpRequest('GET', port, '/api/users.json');
        }).then(function (suffixed) {
          expect(suffixed.statusCode).to.equal(200);

          return killChild(child);
        }).catch(function (err) {
          return killChild(child).then(function () {
            throw err;
          });
        });
      });
    });
  });
});
