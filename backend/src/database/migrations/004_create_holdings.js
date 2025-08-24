exports.up = function(knex) {
  return knex.schema.createTable('holdings', table => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('portfolio_id').notNullable().references('id').inTable('portfolios').onDelete('CASCADE');
    table.string('symbol').notNullable();
    table.enum('asset_type', ['STOCK', 'ETF', 'CRYPTO', 'BOND', 'COMMODITY']).defaultTo('STOCK');
    table.decimal('quantity', 20, 8).notNullable();
    table.decimal('average_cost', 20, 8).notNullable();
    table.decimal('total_cost', 20, 8).notNullable();
    table.decimal('current_price', 20, 8).nullable();
    table.decimal('current_value', 20, 8).nullable();
    table.decimal('unrealized_gain_loss', 20, 8).nullable();
    table.decimal('unrealized_gain_loss_percent', 10, 4).nullable();
    table.timestamp('last_updated').defaultTo(knex.fn.now());
    table.timestamps(true, true);
    
    table.index('portfolio_id');
    table.index('symbol');
    table.unique(['portfolio_id', 'symbol']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('holdings');
};