import knex from 'knex';

const environment = process.env.NODE_ENV || 'development';

const config = {
  client: 'postgresql',
  connection: process.env.DATABASE_URL || {
    host: 'localhost',
    port: 5432,
    database: 'portfolio_tracker',
    user: 'postgres'
  },
  pool: {
    min: 2,
    max: 10
  },
  migrations: {
    directory: './migrations',
    tableName: 'knex_migrations'
  }
};

const db = knex(config);

export default db;