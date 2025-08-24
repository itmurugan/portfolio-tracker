exports.up = function(knex) {
  return knex.schema.createTable('portfolios', table => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.string('name').notNullable();
    table.text('description').nullable();
    table.string('currency', 3).defaultTo('USD');
    table.boolean('is_default').defaultTo(false);
    table.boolean('is_active').defaultTo(true);
    table.timestamps(true, true);
    
    table.index('user_id');
    table.unique(['user_id', 'name']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('portfolios');
};