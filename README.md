[![CI](https://github.com/biggora/caminte-generator/actions/workflows/ci.yml/badge.svg)](https://github.com/biggora/caminte-generator/actions/workflows/ci.yml)
[![NPM version](https://badge.fury.io/js/caminte-generator.svg)](https://www.npmjs.com/package/caminte-generator)
# CaminteJS application generator

Generate a complete Express 5 REST application using the
[CaminteJS ORM](https://github.com/biggora/caminte). The generated project
contains configuration, models, routes, views and tests. Use
[caminte-cli](https://github.com/biggora/caminte-cli)'s `caminte` command
instead when adding scaffolding to an existing project.

The generator accepts the core's Node adapters and aliases listed below.
Database features and migration behavior depend on the adapter.

### Usage examples

[caminte-examples](https://github.com/biggora/caminte-examples) provides runnable
applications and usage recipes for the CaminteJS ecosystem. The
[REST application recipe](https://github.com/biggora/caminte-examples/blob/main/docs/recipes/caminte-generator.md)
walks through `cjs-rest` initialization, dependency installation, model generation,
SQLite preparation and HTTP CRUD. The repository also contains an
[Express project notebook](https://github.com/biggora/caminte-examples/tree/main/examples/express-api)
whose models were scaffolded with this generator and extended with validation.

### Supported adapters:

The bundled `lib/adapter-registry.json` includes the core's `capabilities`
metadata for runtime, transactions, raw queries and migrations. See the
[core adapter guide](https://github.com/biggora/caminte/blob/master/docs/adapters.md#what-every-adapter-has)
for the field definitions. Metadata does not change generated application APIs.
| Canonical adapter | Aliases | npm driver |
|---|---|---|
| `memory` | | None |
| `mysql` | `mysqldb`, `mariadb` | `mysql2` |
| `postgres` | `postgresql` | `pg` |
| `sqlite3` (default) | `sqlite` | `sqlite3` |
| `firebird` | | `node-firebird` |
| `mongodb` | `mongo` | `mongodb` |
| `mongoose` | | `mongoose` |
| `redis` | | `redis` |
| `nano` | `couchdb`, `couch` | `nano` |
| `couchbase` | | `couchbase` |
| `rethinkdb` | `rethink` | `rethinkdb` |
| `neo4j` | | `neo4j-driver` |
| `arango` | `arangodb` | `arangojs` |
| `cassandra` | | `cassandra-driver` |
| `tingodb` | | `tingodb` |
| `riak` | | `riak-js` |

Names are case-insensitive. `--help` derives this list from a bundled snapshot
of the core registry. Generated `.env`, `.env.example` and configuration use
canonical names, so `POSTGRESQL` produces `postgres` and `arangodb` produces
`arango`, including when the installed core predates these aliases.
`mariadb` produces the `mysql` adapter with `mysql2` while retaining the
MariaDB image for `--docker`. `http` is browser-only and is rejected before
files are created. Riak scaffolding installs its driver but has no bundled
Docker service; configure its database separately.

<table>
    <tr>
      <td><img width="100" src="https://github.com/biggora/caminte/raw/master/media/memory.png"/></td>
      <td><img width="100" src="https://github.com/biggora/caminte/raw/master/media/mongodb.png"/></td>
      <td><img width="100" src="https://github.com/biggora/caminte/raw/master/media/mysql.png"/></td>
      <td><img width="100" src="https://github.com/biggora/caminte/raw/master/media/postgresql.png"/></td>
      <td><img width="100" src="https://github.com/biggora/caminte/raw/master/media/sqlite.png"/></td>
      <td><img width="100" src="https://github.com/biggora/caminte/raw/master/media/mariadb.png"/></td>
      <td><img width="100" src="https://github.com/biggora/caminte/raw/master/media/firebird.png"/></td>
    </tr>
    <tr>
      <td><img width="100" src="https://github.com/biggora/caminte/raw/master/media/couchdb.png"/></td>
      <td><img width="100" src="https://github.com/biggora/caminte/raw/master/media/rethinkdb.png"/></td>
      <td><img width="100" src="https://github.com/biggora/caminte/raw/master/media/redis.png"/></td>
      <td><img width="100" src="https://github.com/biggora/caminte/raw/master/media/tingodb.png"/></td>
      <td><img width="100" src="https://github.com/biggora/caminte/raw/master/media/neo4j.png"/></td>
      <td><img width="100" src="https://github.com/biggora/caminte/raw/master/media/arangodb.png"/></td>
      <td><img width="100" src="https://github.com/biggora/caminte/raw/master/media/cassandra.png"/></td>
    </tr>
</table>

## Installation

    $ npm install -g caminte-generator

Use `cjs-rest` in commands and automation. The legacy alias `cjs` remains
available, but is also registered by caminte-cli. Node.js 18 or newer is
declared by this package; generated dependencies and drivers may need newer Node.

## Quick Start

 Use `cjs-rest` to generate an application as shown below:

 Create the app:

    $ npm install -g caminte-generator
    $ cjs-rest -i test -a sqlite3
    $ cd test

 Install dependencies:

    $ npm install

 Set the database in `./.env`: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASS`
 and `DB_NAME` (the adapter is already the one `-a` chose). `./config/index.js`
 has the port of the server, `debug` and `autoupdate`: with `autoupdate` on,
 the server calls `schema.autoupdate()` when it starts, which creates the
 tables of the models and brings existing ones up to date.

 Create model:

    $ cjs-rest -g User name email password description:text created:date

 Run server:

    $ cjs-rest -s

which is `npm start` (`node ./bin/www`). `/health` answers
`{ status: 'ok', uptime, timestamp }`.

Initialization writes files but does not install dependencies. The default
SQLite adapter needs a working native `sqlite3` installation, not a database
server. Use a new directory; existing files can require confirmation, and
`--force` permits overwrites. There is no `--dry-run` option.

The generated configuration enables `autoupdate` by default. Review it before
pointing an application at an existing database; migration semantics differ
between adapters. `--typescript` generates TypeScript models, not an entirely
TypeScript application; run the generated `npm run build:models` before startup.

#### Calling a REST server with Command Line cURL

Every route answers JSON, or XML with a `.xml` suffix
(`/api/users.xml`) or an `Accept: application/xml` header.

 Create User:

    $ curl -X POST http://localhost:3000/api/users -i -H "Content-type: application/json" -d "{\"name\":\"Alex Gora\",\"created\":\"2014-01-01\"}"
    # or
    $ curl -X POST http://localhost:3000/api/users -i -d "name=Alex%20Gora&created=2014-01-01"

 Update User:

    $ curl -X PUT http://localhost:3000/api/users/1 -i -H "Content-type: application/json" -d "{\"pass\":\"6r87uyfGFTg\",\"email\":\"example@example.com\"}"
    # or
    $ curl -X PUT http://localhost:3000/api/users/1 -i -d "pass=6r87uyfGFTg&email=example@example.com"

 Get Users:

    $ curl -X GET "http://localhost:3000/api/users?skip=0&limit=10&sort=id:desc"

 Delete User:

    $ curl -X DELETE http://localhost:3000/api/users/1 -i

 Search:

    $ curl -X GET "http://localhost:3000/api/users?search=name:alex"

`search` is `field:value`, a regular expression on one field.

### Usage

    $ cjs-rest [options] [dir]

### Options

    -h, --help                  output usage information
    -V, --version               output the version number
    -i, --init <appname>        create caminte application
    -p, --prefix <prefix>       api url prefix (defaults to "api")
    -g, --generate <modelname>  generate data model
    -s, --server                runs caminte server
    -a, --adapter <adapter>     database adapter (see adapter list in --help) (defaults to "sqlite3")
    -P, --pug                   add pug engine support (defaults to ejs)
    -H, --hogan                 add hogan.js engine support
    -c, --css <engine>          add css <engine> support (less|stylus|compass) (defaults to plain css)
    -T, --typescript            generate TypeScript model definitions (compiled in place with "npm run build:models")
    -D, --docker                add Docker support (Dockerfile, docker-compose.yml)
    -f, --force                 force on non-empty directory

### Fields

`-g` takes the fields of the model as `name:type:default`; the type and
the default are optional.

| Type | The property gets |
|------|-------------------|
| `int`, `integer`, `double`, `number` | `Number` |
| `bool`, `boolean` | `Boolean` |
| `str`, `string` (the default) | `String` |
| `text` | `schema.Text` |
| `json` | `schema.JSON` |
| `date` | `Date` |

A type that is not in the table is not refused: the property is a
string, as with no type at all.

A default that is a number (`0`, `3.5`) or `true` / `false` is written as
it is; anything else is written as the string it is. Run `-g` inside the
application directory: the model goes to `models/`, and a route, a model
and a unit test go with it to `test/`.

The generated application also gets a `.env` file with the settings of the
chosen database, a `.gitignore`, a `.gitattributes`, an `.editorconfig`
and a `/health` route. With `--docker` there are a `Dockerfile` and a
`docker-compose.yml`, with a `db` service for every adapter that has an
official image (none for sqlite3, tingodb and memory). With `--typescript`
there is a `tsconfig.json` and the models are `models/*.ts`, compiled in
place by `npm run build:models`; the application itself stays JavaScript.
An unknown adapter or an api prefix that is not a plain path is refused.

### Examples

    # create new restful application
    $ cjs-rest -i Test -a mysql --pug

    # create model
    $ cjs-rest -g Post active:bool name:string desc:text created:date

    # the same application in Docker
    $ cjs-rest -i Test -a postgres -D
    $ cd Test
    $ docker compose up

### Routes

will provide the following routes:

    method        route                    action
    ------------------------------------------------------------
    GET           /api/:table                  index
    GET           /api/:table/:id              show
    POST          /api/:table                  create
    PUT           /api/:table/:id              update
    DELETE        /api/:table/:id              destroy
    DELETE        /api/:table                  destroyall

`index` reads `skip`, `limit`, `sort` (`field:direction`) and `search`
from the query string, and answers
`{ first_page, curent_page, total_pages, items_per_page, items_total,
items_start, items_end, items }` (in XML, the same under `root`). The
other query parameters are conditions on the properties of the model.

### Directory structure

On initialization directories tree generated, like that:

    .
    |-- bin
    |   `-- www                 # server entry point
    |-- config
    |   `-- index.js            # port, debug, autoupdate; reads .env
    |-- lib
    |   |-- inflection.js
    |   |-- tools.js
    |   `-- xml.js
    |-- models
    |   `-- User.js
    |-- routes
    |   |-- index.js            # the home page
    |   `-- rest.js             # the CRUD handlers
    |-- test
    |   |-- routes              # UserRoute.js
    |   |-- models              # UserModel.js
    |   `-- units               # UserUnit.js
    |-- views                   # ejs (pug or hogan with -P / -H)
    |-- public
    |   |-- css
    |   |-- js
    |   |-- img
    |   `-- favicon.ico
    |-- uploads                 # files sent to the server
    |-- .env, .env.example
    |-- .gitignore, .gitattributes, .editorconfig
    |-- app.js                  # Express configuration
    `-- package.json

With `-a sqlite3` there is a `dbs/` directory for the database file, with
`-a tingodb` a `dbt/` one.

## Contributing

The tests, lint, published/local core distinction and file map are in
[CONTRIBUTING.md](./CONTRIBUTING.md)
and [AGENTS.md](https://github.com/biggora/caminte-generator/blob/master/AGENTS.md); what changed is in
[CHANGELOG.md](./CHANGELOG.md).

## CaminteJS Ecosystem

- [caminte](https://github.com/biggora/caminte) - Core cross-database ORM for Node.js
- [caminte-cli](https://github.com/biggora/caminte-cli) - CLI scaffolding tool for models, routes, tests and OpenAPI
- [connect-caminte](https://github.com/biggora/connect-caminte) - Cross-db session store for Connect and Express

### Recommended extensions

- [TrinteJS](http://www.trintejs.com/) - JavaScript MVC Framework for Node.JS
- [2CO](https://github.com/biggora/2co) - Node.js adapter for 2checkout API payment gateway

## License

(The MIT License)

Copyright (c) 2014 Aleksej Gordejev &lt;aleksej@gordejev.lv&gt;

Permission is hereby granted, free of charge, to any person obtaining
a copy of this software and associated documentation files (the
"Software"), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to
the following conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE
LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION
WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## Resources

- Visit the [author website](http://www.gordejev.lv).
- Follow [@biggora](https://twitter.com/#!/biggora) on Twitter for updates.
- Report issues on the [github issues](https://github.com/biggora/caminte-generator/issues) page.
