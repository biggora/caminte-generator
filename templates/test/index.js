/**
 *  Test runner
 *
 *  Created by caminte-generator
 *  App based on CaminteJS
 *  CaminteJS homepage http://www.camintejs.com
 **/

if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = 'test';
}

const fs = require('fs');
const path = require('path');
global.app = require('../app');

const onlyJs = function (file) {
  return /\.js$/.test(file);
};

/* start app */
const port = process.env.TEST_PORT || 3001;
app.listen(port);

/* units tests */
const unitsDir = path.join(__dirname, 'units');
if (fs.existsSync(unitsDir)) {
  const units = fs.readdirSync(unitsDir).filter(onlyJs);
  units.forEach(function (unit) {
    require('./units/' + unit);
  });
}

/* models tests */
const modelsDir = path.join(__dirname, 'models');
if (fs.existsSync(modelsDir)) {
  const models = fs.readdirSync(modelsDir).filter(onlyJs);
  models.forEach(function (model) {
    require('./models/' + model);
  });
}

/* routes tests */
const routesDir = path.join(__dirname, 'routes');
if (fs.existsSync(routesDir)) {
  const routes = fs.readdirSync(routesDir).filter(onlyJs);
  routes.forEach(function (route) {
    require('./routes/' + route);
  });
}
