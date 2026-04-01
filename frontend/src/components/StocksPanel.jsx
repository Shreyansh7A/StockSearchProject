import StockCard from './StockCard';

function BookmarkIcon({ filled }) {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
    </svg>
  );
}

function PinnedCard({ stock, onUnpin, onSelect, saved, onSave }) {
  const formatChange = (change) => {
    if (change == null) return 'N/A';
    return `${change >= 0 ? '+' : ''}${change.toFixed(2)}%`;
  };

  const sectorShort = {
    'Technology': 'Tech',
    'Communication Services': 'Comms',
    'Consumer Cyclical': 'Cyclical',
    'Consumer Defensive': 'Defensive',
    'Healthcare': 'Health',
    'Financial Services': 'Finance',
    'Energy': 'Energy',
    'Industrials': 'Industrial',
    'Basic Materials': 'Materials',
    'Real Estate': 'RE',
    'Utilities': 'Utilities',
  }[stock.sector] || stock.sector;

  return (
    <div className="pinned-card" onClick={() => onSelect(stock)}>
      <div className="pinned-card-actions">
        <button
          className={`save-btn${saved ? ' saved' : ''}`}
          onClick={e => { e.stopPropagation(); onSave(); }}
          title={saved ? 'Remove from saved' : 'Save stock'}
          aria-label={saved ? 'Remove from saved' : 'Save stock'}
        >
          <BookmarkIcon filled={saved} />
        </button>
        <button
          className="pinned-card-remove"
          onClick={e => { e.stopPropagation(); onUnpin(stock.symbol); }}
          aria-label={`Unpin ${stock.symbol}`}
        >
          ✕
        </button>
      </div>

      <div className="pinned-card-top">
        <span className="pinned-card-symbol">{stock.symbol}</span>
        <span className="stock-sector-badge">{sectorShort}</span>
      </div>
      <div className="pinned-card-name">{stock.name}</div>

      <div className="pinned-card-perfs">
        {stock.performances.map((p, i) => (
          <div key={i} className="perf-row">
            <span className="perf-label">{p.label}</span>
            <span className={`perf-value ${p.change >= 0 ? 'positive' : 'negative'}`}>
              {formatChange(p.change)}
            </span>
          </div>
        ))}
      </div>

      <div className="pinned-card-footer">
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
        </svg>
        View chart
      </div>
    </div>
  );
}

export default function StocksPanel({
  stocks, criteria, loading,
  pinnedStocks, onPin, onUnpin,
  savedSymbols, onSave,
  onStockSelect,
}) {
  const pinnedSymbols = new Set(pinnedStocks.map(s => s.symbol));
  const atMax = pinnedStocks.length >= 4;

  const pinnedSection = pinnedStocks.length > 0 && (
    <div className="pinned-section">
      <div className="pinned-section-header">
        <span className="pinned-section-title">
          Pinned
          <span className="pinned-count">{pinnedStocks.length}/4</span>
        </span>
        <button className="pinned-clear-btn" onClick={() => pinnedStocks.forEach(s => onUnpin(s.symbol))}>
          Clear all
        </button>
      </div>
      <div className="pinned-grid">
        {pinnedStocks.map(stock => (
          <PinnedCard
            key={stock.symbol}
            stock={stock}
            onUnpin={onUnpin}
            onSelect={onStockSelect}
            saved={savedSymbols.has(stock.symbol)}
            onSave={() => onSave(stock)}
          />
        ))}
        {Array.from({ length: 4 - pinnedStocks.length }).map((_, i) => (
          <div key={`empty-${i}`} className="pinned-card-empty">
            <span>+</span>
            <span>Pin a stock</span>
          </div>
        ))}
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="stocks-panel-content">
        {pinnedSection}
        <div className="stocks-panel-empty" style={{ flex: 1 }}>
          <div className="stocks-panel-spinner">
            <div className="spinner large" />
            <div className="stocks-panel-spinner-text">Screening stocks…</div>
          </div>
        </div>
      </div>
    );
  }

  if (!stocks) {
    return (
      <div className="stocks-panel-content">
        {pinnedSection}
        <div className="stocks-panel-empty" style={{ flex: 1 }}>
          <div className="stocks-panel-placeholder">
            <div className="placeholder-icon">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
              </svg>
            </div>
            <div className="placeholder-title">Results will appear here</div>
            <div className="placeholder-sub">Ask a question in the chat to screen stocks by performance, sector, and date range.</div>
          </div>
        </div>
      </div>
    );
  }

  if (stocks.length === 0) {
    return (
      <div className="stocks-panel-content">
        {pinnedSection}
        <div className="stocks-panel-empty" style={{ flex: 1 }}>
          <div className="stocks-panel-placeholder">
            <div className="placeholder-icon" style={{ color: 'var(--yellow)' }}>
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
            </div>
            <div className="placeholder-title">No matches found</div>
            <div className="placeholder-sub">Try widening the performance thresholds or adjusting the date range.</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="stocks-panel-content">
      {pinnedSection}
      <div className="stocks-panel-results">
        <div className="stocks-panel-header">
          <div className="stocks-panel-meta">
            <span className="count">{stocks.length}</span>
            <span className="stocks-panel-meta-text">
              stock{stocks.length !== 1 ? 's' : ''} matched
              {criteria?.sectors?.length > 0 && ` · ${criteria.sectors.join(', ')}`}
            </span>
          </div>
          {criteria?.periods?.length > 0 && (
            <div className="stocks-panel-periods">
              {criteria.periods.map((p, i) => (
                <span key={i} className="criteria-pill">
                  {p.label}
                  {p.minChange > -999 ? ` ≥${p.minChange}%` : ''}
                  {p.minChange > -999 && p.maxChange < 999 ? ' –' : ''}
                  {p.maxChange < 999 ? ` ≤${p.maxChange}%` : ''}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="stocks-grid">
          {stocks.map((stock) => (
            <StockCard
              key={stock.symbol}
              stock={stock}
              pinned={pinnedSymbols.has(stock.symbol)}
              atMax={atMax}
              onPin={() => onPin(stock)}
              saved={savedSymbols.has(stock.symbol)}
              onSave={() => onSave(stock)}
              onClick={() => onStockSelect(stock)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
