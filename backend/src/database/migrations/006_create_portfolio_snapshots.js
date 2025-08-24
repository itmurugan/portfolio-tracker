exports.up = function(knex) {
  return knex.schema.createTable('portfolio_snapshots', (table) => {
    table.increments('id').primary();
    table.uuid('portfolio_id').notNullable();
    table.date('date').notNullable();
    table.decimal('total_value', 15, 2).notNullable();
    table.decimal('daily_change', 15, 2);
    table.decimal('daily_change_percent', 10, 2);
    table.timestamp('created_at').defaultTo(knex.fn.now());
    
    // Foreign key
    table.foreign('portfolio_id').references('id').inTable('portfolios').onDelete('CASCADE');
    
    // Composite unique index
    table.unique(['portfolio_id', 'date']);
    
    // Indexes for faster queries
    table.index(['portfolio_id', 'date']);
    table.index('date');
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('portfolio_snapshots');
};