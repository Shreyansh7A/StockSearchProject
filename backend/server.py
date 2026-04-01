import os
import json
import re
import pandas as pd
from datetime import datetime, timedelta
from concurrent.futures import ThreadPoolExecutor, as_completed
from flask import Flask, request, jsonify
from flask_cors import CORS
from openai import OpenAI
import yfinance as yf
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), '.env'))

app = Flask(__name__)
CORS(app)

from stocks import STOCKS

client = OpenAI(api_key=os.environ.get('OPENAI_API_KEY'))


def parse_query(query):
    today = datetime.now().strftime('%Y-%m-%d')

    response = client.chat.completions.create(
        model='gpt-4o-mini',
        max_tokens=1024,
        messages=[{
            'role': 'user',
            'content': f'''You are a financial data parser. Parse this stock screening query and return ONLY valid JSON with no markdown or explanation.

Query: "{query}"
Today's date: {today}

Return exactly this JSON structure:
{{
  "sectors": [],
  "periods": [
    {{
      "label": "descriptive label for this period",
      "from": "YYYY-MM-DD",
      "to": "YYYY-MM-DD",
      "minChange": -999,
      "maxChange": 999
    }}
  ],
  "summary": "Brief natural language description of what the user is screening for"
}}

Rules:
- sectors: Array of sector names matching one of: Technology, Healthcare, Financial Services, Energy, Consumer Cyclical, Consumer Defensive, Industrials, Basic Materials, Real Estate, Utilities, Communication Services. Use empty array [] if no sector specified.
- Interpret "tech" → "Technology", "healthcare" → "Healthcare", "financials" or "banks" → "Financial Services", "energy" → "Energy", "biotech" → "Healthcare", "pharma" → "Healthcare", "retail" → "Consumer Cyclical", "defense" → "Industrials"
- For "lost X%" or "down X%" or "fell X%" → maxChange = -X (e.g., "lost 30%" means maxChange = -30, minChange = -999)
- For "up X%" or "gained X%" or "rose X%" → minChange = X (e.g., "up 10%" means minChange = 10, maxChange = 999)
- For "between X% and Y% loss" → minChange = -Y, maxChange = -X
- For date ranges: "since Jan 2025" = from 2025-01-01; "to Jan 2026" = to 2026-01-01; "march 2026" = to 2026-03-31
- If "since [date]" with no end = use today's date as end
- All dates must be YYYY-MM-DD format'''
        }]
    )

    text = response.choices[0].message.content.strip()
    cleaned = re.sub(r'^```json\s*', '', text, flags=re.IGNORECASE)
    cleaned = re.sub(r'```\s*$', '', cleaned).strip()
    return json.loads(cleaned)


def calculate_performance(symbol, period):
    from_date = datetime.strptime(period['from'], '%Y-%m-%d')
    to_date = datetime.strptime(period['to'], '%Y-%m-%d')

    buffered_from = from_date - timedelta(days=30)
    buffered_to = to_date + timedelta(days=60)

    ticker = yf.Ticker(symbol)
    data = ticker.history(
        start=buffered_from.strftime('%Y-%m-%d'),
        end=buffered_to.strftime('%Y-%m-%d'),
        interval='1d',
        auto_adjust=True,
    )

    if data is None or data.empty or len(data) < 2:
        return None

    # Normalize timezone-aware index
    if hasattr(data.index, 'tz') and data.index.tz is not None:
        data.index = data.index.tz_localize(None)

    # Find first data point on or after from_date
    start_mask = data.index >= pd.Timestamp(from_date)
    if start_mask.any():
        start_price = float(data.loc[start_mask, 'Close'].iloc[0])
    else:
        start_price = float(data['Close'].iloc[0])

    # Find last data point on or before to_date
    end_mask = data.index <= pd.Timestamp(to_date)
    if end_mask.any():
        end_price = float(data.loc[end_mask, 'Close'].iloc[-1])
    else:
        end_price = float(data['Close'].iloc[-1])

    if not start_price or not end_price or start_price <= 0:
        return None

    change = (end_price - start_price) / start_price * 100
    return round(change, 2)


def process_stock(stock, periods):
    try:
        performances = [calculate_performance(stock['symbol'], p) for p in periods]

        for i, period in enumerate(periods):
            perf = performances[i]
            if perf is None:
                return None
            if perf < period['minChange'] or perf > period['maxChange']:
                return None

        return {
            **stock,
            'performances': [
                {
                    'label': p['label'],
                    'from': p['from'],
                    'to': p['to'],
                    'change': performances[i],
                }
                for i, p in enumerate(periods)
            ],
        }
    except Exception as e:
        print(f'[Error] {stock["symbol"]}: {e}')
        return None


def filter_stocks(candidates, periods):
    results = []
    with ThreadPoolExecutor(max_workers=8) as executor:
        futures = {executor.submit(process_stock, stock, periods): stock for stock in candidates}
        for future in as_completed(futures):
            result = future.result()
            if result:
                results.append(result)
    return results


@app.post('/api/query')
def query():
    data = request.get_json()
    query_text = (data.get('query') or '').strip()

    if not query_text:
        return jsonify({'error': 'Query is required'}), 400

    print(f'\n[Query] {query_text}')

    try:
        criteria = parse_query(query_text)
        print(f'[Criteria] {json.dumps(criteria, indent=2)}')
    except Exception as e:
        print(f'[Parse error] {e}')
        return jsonify({'error': 'Failed to parse query. Please rephrase and try again.'}), 500

    if not criteria.get('periods'):
        return jsonify({'error': 'Could not extract time periods from your query.'}), 400

    candidates = STOCKS
    if criteria.get('sectors'):
        candidates = [
            s for s in STOCKS
            if any(
                sector.lower() in s['sector'].lower() or s['sector'].lower() in sector.lower()
                for sector in criteria['sectors']
            )
        ]
        print(f'[Filter] {len(candidates)} stocks in sectors: {", ".join(criteria["sectors"])}')
    else:
        print(f'[Filter] Scanning all {len(candidates)} stocks')

    if not candidates:
        return jsonify({'stocks': [], 'criteria': criteria, 'message': 'No stocks found in the specified sectors.'})

    print('[Performance] Fetching historical data...')
    stocks = filter_stocks(candidates, criteria['periods'])
    stocks.sort(key=lambda s: s['performances'][0]['change'] if s.get('performances') else 0)
    print(f'[Result] {len(stocks)} stocks matched')

    return jsonify({'stocks': stocks[:30], 'criteria': criteria})


@app.get('/api/stock/<symbol>/history')
def stock_history(symbol):
    two_years_ago = (datetime.now() - timedelta(days=730)).strftime('%Y-%m-%d')
    from_date = request.args.get('from', two_years_ago)
    to_date = request.args.get('to', datetime.now().strftime('%Y-%m-%d'))

    try:
        ticker = yf.Ticker(symbol)
        data = ticker.history(start=from_date, end=to_date, interval='1wk', auto_adjust=True)

        if data.empty:
            return jsonify([])

        if hasattr(data.index, 'tz') and data.index.tz is not None:
            data.index = data.index.tz_localize(None)

        formatted = []
        for date, row in data.iterrows():
            close = row.get('Close')
            if close is None or (hasattr(close, '__float__') and pd.isna(close)):
                continue
            formatted.append({
                'date': date.strftime('%Y-%m-%d'),
                'close': round(float(close), 2),
                'open': round(float(row['Open']), 2) if row.get('Open') is not None and not pd.isna(row['Open']) else None,
                'high': round(float(row['High']), 2) if row.get('High') is not None and not pd.isna(row['High']) else None,
                'low': round(float(row['Low']), 2) if row.get('Low') is not None and not pd.isna(row['Low']) else None,
                'volume': int(row['Volume']) if row.get('Volume') is not None and not pd.isna(row['Volume']) else 0,
            })

        return jsonify(formatted)
    except Exception as e:
        print(f'[History error] {symbol}: {e}')
        return jsonify({'error': 'Failed to fetch historical data'}), 500


@app.get('/api/stock/<symbol>/quote')
def stock_quote(symbol):
    try:
        ticker = yf.Ticker(symbol)
        info = ticker.info

        return jsonify({
            'currentPrice': info.get('currentPrice') or info.get('regularMarketPrice'),
            'previousClose': info.get('previousClose') or info.get('regularMarketPreviousClose'),
            'marketCap': info.get('marketCap'),
            'fiftyTwoWeekHigh': info.get('fiftyTwoWeekHigh'),
            'fiftyTwoWeekLow': info.get('fiftyTwoWeekLow'),
            'pe': info.get('trailingPE'),
            'volume': info.get('volume') or info.get('regularMarketVolume'),
        })
    except Exception as e:
        print(f'[Quote error] {symbol}: {e}')
        return jsonify({'error': 'Failed to fetch quote'}), 500


@app.get('/health')
def health():
    return jsonify({'status': 'ok'})


if __name__ == '__main__':
    port = int(os.environ.get('PORT', 3001))
    print(f'Stock Search API running on http://localhost:{port}')
    print(f'Stock universe: {len(STOCKS)} stocks')
    app.run(host='0.0.0.0', port=port, debug=False)
