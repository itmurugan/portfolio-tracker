exports.up = function(knex) {
  return knex.schema.createTable('price_history', (table) => {
    table.increments('id').primary();
    table.string('symbol', 10).notNullable();
    table.date('date').notNullable();
    table.decimal('price', 10, 2).notNullable();
    table.decimal('previous_close', 10, 2);
    table.decimal('change', 10, 2);
    table.decimal('change_percent', 10, 2);
    table.bigInteger('volume');
    table.bigInteger('market_cap');
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    // Composite unique index to prevent duplicate entries for same symbol and date
    table.unique(['symbol', 'date']);
    
    // Index for faster queries
    table.index(['symbol', 'date']);
    table.index('date');
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('price_history');
};