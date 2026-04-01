import StockChart from './StockChart';
import { useState } from 'react';

const SECTOR_SHORT = {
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
};

function formatChange(change) {
  if (change == null) return 'N/A';
  return `${change >= 0 ? '+' : ''}${change.toFixed(2)}%`;
}

function timeAgo(isoString) {
  const diff = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(isoString).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function SavedCard({ stock, onUnsave, onSelect }) {
  const sectorShort = SECTOR_SHORT[stock.sector] || stock.sector;

  return (
    <div className="saved-card" onClick={() => onSelect(stock)}>
      <div className="saved-card-header">
        <div className="saved-card-identity">
          <span className="stock-symbol">{stock.symbol}</span>
          <span className="stock-sector-badge">{sectorShort}</span>
        </div>
        <button
          className="save-btn saved"
          onClick={e => { e.stopPropagation(); onUnsave(stock.symbol); }}
          title="Remove from saved"
          aria-label="Remove from saved"
        >
          <BookmarkFilledIcon />
        </button>
      </div>

      <div className="stock-name">{stock.name}</div>

      <div className="stock-performances">
        {stock.performances?.map((perf, i) => (
          <div key={i} className="perf-row">
            <span className="perf-label">{perf.label}</span>
            <span className={`perf-value ${perf.change >= 0 ? 'positive' : 'negative'}`}>
              {formatChange(perf.change)}
            </span>
          </div>
        ))}
      </div>

      <div className="saved-card-footer">
        <span className="saved-card-time">Saved {timeAgo(stock.savedAt)}</span>
        <span className="saved-card-chart-link">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
          </svg>
          View chart
        </span>
      </div>
    </div>
  );
}

function BookmarkFilledIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
    </svg>
  );
}

export default function SavedPage({ saved, onUnsave }) {
  const [selectedStock, setSelectedStock] = useState(null);

  if (saved.length === 0) {
    return (
      <div className="saved-page-empty">
        <div className="stocks-panel-placeholder">
          <div className="placeholder-icon">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
              <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
            </svg>
          </div>
          <div className="placeholder-title">No saved stocks yet</div>
          <div className="placeholder-sub">
            Run a screen in the Screener tab and click the bookmark icon on any card to save it here.
          </div>
        </div>

        {selectedStock && (
          <StockChart stock={selectedStock} onClose={() => setSelectedStock(null)} />
        )}
      </div>
    );
  }

  return (
    <div className="saved-page">
      <div className="saved-page-header">
        <div className="saved-page-title">
          Saved Stocks
          <span className="pinned-count" style={{ marginLeft: 8 }}>{saved.length}</span>
        </div>
        <div className="saved-page-subtitle">Click any card to view the full price chart.</div>
      </div>

      <div className="saved-grid">
        {saved.map(stock => (
          <SavedCard
            key={stock.symbol}
            stock={stock}
            onUnsave={onUnsave}
            onSelect={setSelectedStock}
          />
        ))}
      </div>

      {selectedStock && (
        <StockChart stock={selectedStock} onClose={() => setSelectedStock(null)} />
      )}
    </div>
  );
}
