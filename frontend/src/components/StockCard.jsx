function BookmarkIcon({ filled }) {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
    </svg>
  );
}

export default function StockCard({ stock, onClick, pinned, atMax, onPin, saved, onSave }) {
  const formatChange = (change) => {
    if (change === null || change === undefined) return 'N/A';
    return `${change >= 0 ? '+' : ''}${change.toFixed(2)}%`;
  };

  const getChangeClass = (change) => {
    if (change === null || change === undefined) return 'neutral';
    return change >= 0 ? 'positive' : 'negative';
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
    <div className="stock-card" onClick={onClick} title={`Click to view ${stock.symbol} chart`}>
      <div className="stock-card-header">
        <span className="stock-symbol">{stock.symbol}</span>
        <div className="stock-card-header-right">
          <span className="stock-sector-badge">{sectorShort}</span>

          {onPin && (
            <button
              className={`stock-pin-btn${pinned ? ' pinned' : ''}`}
              onClick={e => { e.stopPropagation(); if (!pinned && !atMax) onPin(); }}
              disabled={pinned || atMax}
              title={pinned ? 'Already pinned' : atMax ? 'Max 4 stocks pinned' : 'Pin to front view'}
              aria-label="Pin stock"
            >
              {pinned ? '✓' : '+'}
            </button>
          )}

          {onSave && (
            <button
              className={`save-btn${saved ? ' saved' : ''}`}
              onClick={e => { e.stopPropagation(); onSave(); }}
              title={saved ? 'Remove from saved' : 'Save stock'}
              aria-label={saved ? 'Remove from saved' : 'Save stock'}
            >
              <BookmarkIcon filled={saved} />
            </button>
          )}
        </div>
      </div>

      <div className="stock-name">{stock.name}</div>

      <div className="stock-performances">
        {stock.performances.map((perf, i) => (
          <div key={i} className="perf-row">
            <span className="perf-label">{perf.label}</span>
            <span className={`perf-value ${getChangeClass(perf.change)}`}>
              {formatChange(perf.change)}
            </span>
          </div>
        ))}
      </div>

      <div className="stock-card-footer">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
        </svg>
        View chart
      </div>
    </div>
  );
}
