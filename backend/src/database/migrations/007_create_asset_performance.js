exports.up = function(knex) {
  return knex.schema.createTable('asset_performance', (table) => {
    table.increments('id').primary();
    table.uuid('portfolio_id').notNullable();
    table.string('symbol', 10).notNullable();
    table.date('date').notNullable();
    table.decimal('quantity', 15, 6).notNullable();
    table.decimal('avg_cost', 10, 2).notNullable();
    table.decimal('current_price', 10, 2).notNullable();
    table.decimal('market_value', 15, 2).notNullable();
    table.decimal('unrealized_gain', 15, 2);
    table.decimal('unrealized_gain_percent', 10, 2);
    table.timestamp('created_at').defaultTo(knex.fn.now());
    
    // Foreign key
    table.foreign('portfolio_id').references('id').inTable('portfolios').onDelete('CASCADE');
    
    // Composite unique index
    table.unique(['portfolio_id', 'symbol', 'date']);
    
    // Indexes
    table.index(['portfolio_id', 'date']);
    table.index(['symbol', 'date']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('asset_performance');
};