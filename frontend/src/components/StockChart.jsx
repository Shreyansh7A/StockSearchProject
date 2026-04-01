import { useState, useEffect, useMemo } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from 'recharts';

const API_BASE = '';

const RANGES = [
  { label: '1M', days: 30 },
  { label: '6M', days: 180 },
  { label: 'YTD', ytd: true },
  { label: '1Y', days: 365 },
  { label: '5Y', days: 5 * 365 },
];

function formatPrice(price) {
  if (!price) return 'N/A';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(price);
}

function formatLargeNum(n) {
  if (!n) return 'N/A';
  if (n >= 1e12) return `$${(n / 1e12).toFixed(2)}T`;
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  return `$${n}`;
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const price = payload[0]?.value;
  return (
    <div className="custom-tooltip">
      <div className="tt-date">{label}</div>
      <div className="tt-price">{formatPrice(price)}</div>
    </div>
  );
}

function getRangeWindow(rangeLabel) {
  const to = new Date();
  const config = RANGES.find(r => r.label === rangeLabel);
  if (!config) return { from: null, to };
  if (config.ytd) {
    return { from: new Date(to.getFullYear(), 0, 1), to };
  }
  return { from: new Date(to - config.days * 24 * 60 * 60 * 1000), to };
}

export default function StockChart({ stock, onClose }) {
  const [rawHistory, setRawHistory] = useState([]);
  const [quote, setQuote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [range, setRange] = useState('1Y');

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const to = new Date().toISOString().split('T')[0];
        const from = new Date(Date.now() - 5 * 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

        const [histRes, quoteRes] = await Promise.all([
          fetch(`${API_BASE}/api/stock/${stock.symbol}/history?from=${from}&to=${to}`),
          fetch(`${API_BASE}/api/stock/${stock.symbol}/quote`),
        ]);

        if (!histRes.ok) throw new Error('Failed to fetch history');
        const histData = await histRes.json();
        if (quoteRes.ok) {
          const quoteData = await quoteRes.json();
          if (!cancelled) setQuote(quoteData);
        }
        if (!cancelled) setRawHistory(histData);
      } catch (e) {
        if (!cancelled) setError(e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [stock.symbol]);

  // Handle ESC key
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  // Filter history to selected range and format dates for display
  const history = useMemo(() => {
    if (!rawHistory.length) return [];
    const { from } = getRangeWindow(range);
    return rawHistory
      .filter(d => !from || new Date(d.date + 'T00:00:00') >= from)
      .map(d => ({ ...d, date: formatDate(d.date) }));
  }, [rawHistory, range]);

  // Range % change (first → last point in view)
  const rangeChange = useMemo(() => {
    if (history.length < 2) return null;
    const start = history[0].close;
    const end = history[history.length - 1].close;
    if (!start || start <= 0) return null;
    return ((end - start) / start) * 100;
  }, [history]);

  const formatChange = (change) => {
    if (change === null || change === undefined) return 'N/A';
    return `${change >= 0 ? '+' : ''}${change.toFixed(2)}%`;
  };

  const prices = history.map(d => d.close).filter(Boolean);
  const minPrice = prices.length ? Math.min(...prices) * 0.95 : 0;
  const maxPrice = prices.length ? Math.max(...prices) * 1.05 : 100;

  // Reference lines for query periods (only show if they fall within the visible range)
  const { from: rangeFrom } = getRangeWindow(range);
  const periodLines = (stock.performances || []).flatMap(perf => [
    { date: formatDate(perf.from), rawDate: perf.from, label: 'Period start', color: '#3b82f6' },
    { date: formatDate(perf.to), rawDate: perf.to, label: 'Period end', color: '#6366f1' },
  ]).filter(pl => !rangeFrom || new Date(pl.rawDate + 'T00:00:00') >= rangeFrom);

  const currentPrice = quote?.currentPrice;
  const prevClose = quote?.previousClose;
  const dayChange = currentPrice && prevClose ? ((currentPrice - prevClose) / prevClose * 100) : null;

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        {/* Header */}
        <div className="modal-header">
          <div className="modal-stock-info">
            <div className="modal-symbol">{stock.symbol}</div>
            <div className="modal-name">{stock.name}</div>
            <div className="modal-sector">{stock.sector}</div>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>
        </div>

        {/* Stats row */}
        <div className="modal-stats">
          {currentPrice && (
            <div className="stat-item">
              <span className="stat-label">Current Price</span>
              <span className="stat-value">{formatPrice(currentPrice)}</span>
            </div>
          )}
          {dayChange !== null && (
            <div className="stat-item">
              <span className="stat-label">Day Change</span>
              <span className={`stat-value ${dayChange >= 0 ? 'positive' : 'negative'}`}>
                {formatChange(dayChange)}
              </span>
            </div>
          )}
          {quote?.fiftyTwoWeekHigh && (
            <div className="stat-item">
              <span className="stat-label">52W High</span>
              <span className="stat-value">{formatPrice(quote.fiftyTwoWeekHigh)}</span>
            </div>
          )}
          {quote?.fiftyTwoWeekLow && (
            <div className="stat-item">
              <span className="stat-label">52W Low</span>
              <span className="stat-value">{formatPrice(quote.fiftyTwoWeekLow)}</span>
            </div>
          )}
          {quote?.marketCap && (
            <div className="stat-item">
              <span className="stat-label">Market Cap</span>
              <span className="stat-value">{formatLargeNum(quote.marketCap)}</span>
            </div>
          )}
          {quote?.pe && (
            <div className="stat-item">
              <span className="stat-label">P/E Ratio</span>
              <span className="stat-value">{Number(quote.pe).toFixed(1)}</span>
            </div>
          )}
        </div>

        {/* Chart */}
        <div className="modal-chart-area">
          {/* Range selector + title row */}
          <div className="chart-header">
            <div className="chart-title-group">
              <span className="chart-title">Price History (Weekly)</span>
              {rangeChange !== null && !loading && (
                <span className={`range-change ${rangeChange >= 0 ? 'positive' : 'negative'}`}>
                  {formatChange(rangeChange)}
                </span>
              )}
            </div>
            <div className="range-selector">
              {RANGES.map(r => (
                <button
                  key={r.label}
                  className={`range-btn${range === r.label ? ' active' : ''}`}
                  onClick={() => setRange(r.label)}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {loading && (
            <div className="chart-loading">
              <div className="spinner" />
              Loading price history...
            </div>
          )}

          {error && !loading && (
            <div className="chart-error">
              <span>⚠️</span>
              <span>Could not load chart data</span>
            </div>
          )}

          {!loading && !error && history.length > 0 && (
            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={history} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2d45" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: '#64748b', fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                    interval="preserveStartEnd"
                    tickCount={8}
                  />
                  <YAxis
                    domain={[minPrice, maxPrice]}
                    tick={{ fill: '#64748b', fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={v => `$${v >= 1000 ? (v / 1000).toFixed(1) + 'k' : v.toFixed(0)}`}
                    width={60}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  {periodLines.map((pl, i) => (
                    <ReferenceLine
                      key={i}
                      x={pl.date}
                      stroke={pl.color}
                      strokeDasharray="4 3"
                      strokeWidth={1.5}
                      label={{ value: '', position: 'top' }}
                    />
                  ))}
                  <Area
                    type="monotone"
                    dataKey="close"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    fill="url(#priceGradient)"
                    dot={false}
                    activeDot={{ r: 4, fill: '#3b82f6', strokeWidth: 0 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Query period performances */}
          {stock.performances?.length > 0 && (
            <>
              <div className="chart-title" style={{ marginTop: 24 }}>Performance in Your Query Periods</div>
              <div className="modal-performances">
                {stock.performances.map((perf, i) => (
                  <div key={i} className="modal-perf-row">
                    <div>
                      <div className="modal-perf-label">{perf.label}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                        {perf.from} → {perf.to}
                      </div>
                    </div>
                    <span
                      className={`modal-perf-value ${
                        perf.change >= 0 ? 'positive perf-value' : 'negative perf-value'
                      }`}
                    >
                      {perf.change >= 0 ? '+' : ''}{perf.change?.toFixed(2)}%
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' });
}
