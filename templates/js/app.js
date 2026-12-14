/**
 *  Caminte Application
 *
 *  Created by create app script
 *  App based on CaminteJS
 *  CaminteJS homepage http://www.camintejs.com
 **/
if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = 'production';
}

require('dotenv').config();

const express = require('express');
const caminte = require('caminte');
const path = require('path');
const fs = require('fs');
const favicon = require('serve-favicon');
const logger = require('morgan');
const cookieParser = require('cookie-parser');
const multer = require('multer');
const config = require('./config');
const inflection = require('./lib/inflection');
const Tools = require('./lib/tools');
const XML = require('./lib/xml');
const db = config.db[process.env.NODE_ENV];
const modelsDir = path.join(__dirname, 'models');
const app = express();
app.models = {};

const upload = multer({
  dest: config.parser.uploadDir,
  limits: { fileSize: 10 * 1024 * 1024 }
});

/* Load models */
try {
  fs.readdir(modelsDir, function (err, files) {
    if (err) {
      console.error(err);
    }
    if (!files || files.length === 0) {
      if (config.debug) console.log('models files not found');
      app.emit('models_loaded');
    } else {
      const count = files.length;
      let loaded = 0;
      const Schema = caminte.Schema;
      const schema = new Schema(db.driver, db);
      files.forEach(function (file) {
        bootModel(app, schema, file);
        loaded++;
        if (loaded === count) {
          if ('function' === typeof schema.autoupdate && config.autoupdate) {
            schema.autoupdate(function (err) {
              if (config.debug) console.log('caminte autoupdate database!');
              if (err) {
                console.error(err);
              }
            });
          }
          app.emit('models_loaded');
          if (config.debug) console.log('caminte models loaded');
        }
      });
    }
  });
} catch (err) {
  console.error('Error: Models dir not found');
  process.exit(1);
}

/* Load routes */
const routes = require('./routes');
const rest = require('./routes/rest.js');

app.on('models_loaded', function () {
  // view engine setup
  app.set('views', path.join(__dirname, 'views'));
  app.set('view engine', '{views}');

  app.use(favicon(__dirname + '/public/favicon.ico'));
  if (process.env.NODE_ENV !== 'test') {
    app.use(logger('dev'));
  }
  app.use(XMLResponse);
  app.use(express.urlencoded({ extended: false }));
  app.use(express.json());
  app.use(cookieParser());{css}
  app.use(express.static(path.join(__dirname, 'public')));

  // health check
  app.get('/health', function (req, res) {
    res.json({
      status: 'ok',
      uptime: process.uptime(),
      timestamp: new Date().toISOString()
    });
  });

  // routes
  app.get('/', routes.index);
  app.get('/{prefix}/:table{.:format}', checkReqType, checkParams, rest.index);
  app.get('/{prefix}/:table/:id{.:format}', checkReqType, checkParams, rest.show);
  app.post('/{prefix}/:table{.:format}', checkReqType, checkParams, rest.create);
  app.put('/{prefix}/:table/:id{.:format}', checkReqType, checkParams, rest.update);
  app.delete('/{prefix}/:table/:id{.:format}', checkReqType, checkParams, rest.destroy);
  app.delete('/{prefix}/:table{.:format}', checkReqType, checkParams, rest.destroyall);

  // catch 404 and forward to error handler
  app.use(function (req, res, next) {
    const err = new Error('Not Found');
    err.status = 404;
    next(err);
  });

  // error handler
  app.use(function (err, req, res, next) {
    let status = err.status || err.code;
    if (!Number.isInteger(status) || status < 400 || status > 599) {
      status = 500;
    }
    const format = req.format || 'json';
    const payload = app.get('env') === 'development'
      ? { error: err.message, stack: err.stack }
      : { error: err.message };
    if (format === 'xml') {
      res.xml(status, payload);
    } else {
      res.status(status)[format](payload);
    }
  });

  app.emit('configured');
  if (config.debug) console.log('caminte application configured');
});

/**
 * Simplistic model support.
 *
 * @param {Object} app
 * @param {Object} schema
 * @param {String} file
 */
function bootModel(app, schema, file) {
  // Models are loaded from .js files; TypeScript model definitions
  // (generated with --typescript) must be compiled first: npm run build:models
  if (/\.js$/i.test(file)) {
    const name = file.replace(/\.js$/i, '');
    const modelDir = path.resolve(__dirname, 'models');
    app.models[name] = require(modelDir + '/' + name)(schema);
  }
}

/**
 * Extend response to send xml.
 *
 * @param {Object} req
 * @param {Object} res
 * @param {Function} next
 */
function XMLResponse(req, res, next) {
  res.setHeader('X-Powered-By', 'CaminteJS RestFul');
  res.xml = function (code, data, params) {
    if (typeof code === 'object') {
      params = data;
      data = code;
      code = 200;
    }
    const header = (params || {}).header ? params.header : 'application/xml';
    res.setHeader('Content-Type', header);
    res.status(code).send(XML(data, { xmlHeader: { standalone: true } }));
  };
  next();
}

/**
 * checkResType.
 *
 * @param {Object} req
 * @param {Object} res
 * @param {Function} next
 */
function checkReqType(req, res, next) {
  const format = (req.params.format || 'json').toString();
  if (req.params.format) {
    req.format = format;
  } else {
    req.format = req.accepts(['json', 'xml']) === 'xml' ? 'xml' : format;
  }
  if (req.format === 'json' || req.format === 'xml') {
    next();
  } else {
    res.status(404).send({ error: 'unsupported format' });
  }
}

/**
 * checkParams.
 *
 * @param {Object} req
 * @param {Object} res
 * @param {Function} next
 */
function checkParams(req, res, next) {
  const table = req.params.table;
  if (table) {
    const tableSingular = inflection.singularize(table.toLowerCase());
    const tableModel = inflection.capitalize(tableSingular);
    if (tableSingular !== table.toString() && req.app.models[tableModel]) {
      req.table = tableModel;
      req.model = req.app.models[tableModel];
      next();
    } else {
      res.status(404)[req.format]({ error: 'collection ' + req.params.table + ' undefined' });
    }
  } else {
    res.status(404)[req.format]({ error: 'first specify the collection' });
  }
}

module.exports = app;
