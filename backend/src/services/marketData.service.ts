import axios from 'axios';

interface Quote {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  marketCap?: number;
  high?: number;
  low?: number;
  open?: number;
  previousClose?: number;
}

// Using Finnhub as primary API (more reliable free tier)
export const getQuote = async (symbol: string): Promise<Quote | null> => {
  try {
    const apiKey = process.env.FINNHUB_API_KEY;
    if (!apiKey) {
      console.error('Finnhub API key not configured');
      return null;
    }

    const response = await axios.get(
      `https://finnhub.io/api/v1/quote?symbol=${symbol.toUpperCase()}&token=${apiKey}`
    );

    const data = response.data;
    
    if (!data || data.c === 0) {
      // Try with Alpha Vantage as fallback
      return await getQuoteAlphaVantage(symbol);
    }

    return {
      symbol: symbol.toUpperCase(),
      price: data.c,
      change: data.d,
      changePercent: data.dp,
      volume: data.v || 0,
      high: data.h,
      low: data.l,
      open: data.o,
      previousClose: data.pc
    };
  } catch (error) {
    console.error('Finnhub API error:', error);
    // Try Alpha Vantage as fallback
    return await getQuoteAlphaVantage(symbol);
  }
};

const getQuoteAlphaVantage = async (symbol: string): Promise<Quote | null> => {
  try {
    const apiKey = process.env.ALPHA_VANTAGE_API_KEY;
    if (!apiKey) {
      console.error('Alpha Vantage API key not configured');
      return null;
    }

    const response = await axios.get(
      `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${symbol}&apikey=${apiKey}`
    );

    const quote = response.data['Global Quote'];
    
    if (!quote || !quote['05. price']) {
      return null;
    }

    return {
      symbol: quote['01. symbol'],
      price: parseFloat(quote['05. price']),
      change: parseFloat(quote['09. change']),
      changePercent: parseFloat(quote['10. change percent'].replace('%', '')),
      volume: parseInt(quote['06. volume']),
      high: parseFloat(quote['03. high']),
      low: parseFloat(quote['04. low']),
      open: parseFloat(quote['02. open']),
      previousClose: parseFloat(quote['08. previous close'])
    };
  } catch (error) {
    console.error('Alpha Vantage API error:', error);
    return null;
  }
};

export const getBatchQuotes = async (symbols: string[]): Promise<Map<string, Quote>> => {
  const quotes = new Map<string, Quote>();
  
  // Batch requests to avoid rate limiting
  const batchSize = 5;
  for (let i = 0; i < symbols.length; i += batchSize) {
    const batch = symbols.slice(i, i + batchSize);
    const batchQuotes = await Promise.all(
      batch.map(symbol => getQuote(symbol))
    );
    
    batchQuotes.forEach((quote, index) => {
      if (quote) {
        quotes.set(batch[index].toUpperCase(), quote);
      }
    });
    
    // Small delay to avoid rate limiting
    if (i + batchSize < symbols.length) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  
  return quotes;
};

export const getHistoricalData = async (
  symbol: string,
  interval: '1min' | '5min' | '15min' | '30min' | '60min' | 'daily' | 'weekly' | 'monthly' = 'daily'
) => {
  try {
    const apiKey = process.env.ALPHA_VANTAGE_API_KEY;
    if (!apiKey) {
      return null;
    }

    let functionName = 'TIME_SERIES_DAILY';
    if (interval === 'weekly') functionName = 'TIME_SERIES_WEEKLY';
    if (interval === 'monthly') functionName = 'TIME_SERIES_MONTHLY';
    if (['1min', '5min', '15min', '30min', '60min'].includes(interval)) {
      functionName = 'TIME_SERIES_INTRADAY';
    }

    const url = functionName === 'TIME_SERIES_INTRADAY'
      ? `https://www.alphavantage.co/query?function=${functionName}&symbol=${symbol}&interval=${interval}&apikey=${apiKey}`
      : `https://www.alphavantage.co/query?function=${functionName}&symbol=${symbol}&apikey=${apiKey}`;

    const response = await axios.get(url);
    
    const timeSeriesKey = Object.keys(response.data).find(key => key.includes('Time Series'));
    if (!timeSeriesKey) {
      return null;
    }

    const timeSeries = response.data[timeSeriesKey];
    const data = Object.entries(timeSeries).map(([date, values]: [string, any]) => ({
      date,
      open: parseFloat(values['1. open']),
      high: parseFloat(values['2. high']),
      low: parseFloat(values['3. low']),
      close: parseFloat(values['4. close']),
      volume: parseInt(values['5. volume'])
    }));

    return data;
  } catch (error) {
    console.error('Historical data error:', error);
    return null;
  }
};