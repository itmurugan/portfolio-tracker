import db from '../database/db';

export const updateHoldings = async (
  portfolioId: string,
  symbol: string,
  assetType: string = 'STOCK'
) => {
  const upperSymbol = symbol.toUpperCase();

  // Get all transactions for this symbol in the portfolio
  const transactions = await db('transactions')
    .where({ 
      portfolio_id: portfolioId, 
      symbol: upperSymbol 
    })
    .orderBy('transaction_date', 'asc');

  if (transactions.length === 0) {
    // Delete holding if no transactions exist
    await db('holdings')
      .where({ portfolio_id: portfolioId, symbol: upperSymbol })
      .del();
    return;
  }

  // Calculate holdings
  let totalQuantity = 0;
  let totalCost = 0;
  let weightedCost = 0;

  for (const tx of transactions) {
    const quantity = parseFloat(tx.quantity);
    const price = parseFloat(tx.price);
    const fees = parseFloat(tx.fees || 0);

    if (tx.transaction_type === 'BUY') {
      totalQuantity += quantity;
      const cost = (quantity * price) + fees;
      totalCost += cost;
      weightedCost += cost;
    } else if (tx.transaction_type === 'SELL') {
      const sellRatio = Math.min(quantity / totalQuantity, 1);
      totalQuantity -= quantity;
      const costReduction = weightedCost * sellRatio;
      weightedCost -= costReduction;
      totalCost = weightedCost;
    }
  }

  if (totalQuantity <= 0) {
    // Delete holding if quantity is 0 or negative
    await db('holdings')
      .where({ portfolio_id: portfolioId, symbol: upperSymbol })
      .del();
  } else {
    const averageCost = totalCost / totalQuantity;

    // Upsert holding
    const existing = await db('holdings')
      .where({ portfolio_id: portfolioId, symbol: upperSymbol })
      .first();

    const holdingData = {
      portfolio_id: portfolioId,
      symbol: upperSymbol,
      asset_type: assetType,
      quantity: totalQuantity,
      average_cost: averageCost,
      total_cost: totalCost,
      updated_at: new Date()
    };

    if (existing) {
      await db('holdings')
        .where({ id: existing.id })
        .update(holdingData);
    } else {
      await db('holdings').insert(holdingData);
    }
  }
};