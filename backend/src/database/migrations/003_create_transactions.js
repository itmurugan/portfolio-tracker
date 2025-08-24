exports.up = function(knex) {
  return knex.schema.createTable('transactions', table => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('portfolio_id').notNullable().references('id').inTable('portfolios').onDelete('CASCADE');
    table.string('symbol').notNullable();
    table.enum('transaction_type', ['BUY', 'SELL']).notNullable();
    table.enum('asset_type', ['STOCK', 'ETF', 'CRYPTO', 'BOND', 'COMMODITY']).defaultTo('STOCK');
    table.decimal('quantity', 20, 8).notNullable();
    table.decimal('price', 20, 8).notNullable();
    table.decimal('fees', 20, 8).defaultTo(0);
    table.date('transaction_date').notNullable();
    table.text('notes').nullable();
    table.timestamps(true, true);
    
    table.index('portfolio_id');
    table.index('symbol');
    table.index('transaction_date');
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('transactions');
};