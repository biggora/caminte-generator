/**
 *  Application config
 *
 *  Created by create model script
 *  App based on CaminteJS
 *  CaminteJS homepage http://www.camintejs.com
 **/

module.exports = {
  port: parseInt(process.env.PORT, 10) || 3000,
  debug: process.env.DEBUG_MODE === 'true' || false,
  autoupdate: true,
  db: {
    production: {
      driver: process.env.DB_DRIVER || '{driver}',
      host: process.env.DB_HOST || '127.0.0.1',
      port: parseInt(process.env.DB_PORT, 10) || {port},
      username: process.env.DB_USER || '',
      password: process.env.DB_PASS || '',
      database: process.env.DB_NAME || '{database}'
    },
    development: {
      driver: process.env.DB_DRIVER || '{driver}',
      host: process.env.DB_HOST || '127.0.0.1',
      port: parseInt(process.env.DB_PORT, 10) || {port},
      username: process.env.DB_USER || '',
      password: process.env.DB_PASS || '',
      database: process.env.DB_NAME || '{database}_dev'
    },
    test: {
      driver: process.env.DB_DRIVER || '{driver}',
      host: process.env.DB_HOST || '127.0.0.1',
      port: parseInt(process.env.DB_PORT, 10) || {port},
      username: process.env.DB_USER || '',
      password: process.env.DB_PASS || '',
      database: process.env.DB_NAME || '{database}_test'
    }
  },
  parser: {
    encoding: 'utf-8',
    keepExtensions: true,
    uploadDir: __dirname + '/../uploads'
  }
};
