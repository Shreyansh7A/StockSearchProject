import { useState } from 'react';
import ChatInterface from './components/ChatInterface';
import StocksPanel from './components/StocksPanel';
import StockChart from './components/StockChart';
import SavedPage from './components/SavedPage';
import { useSavedStocks } from './hooks/useSavedStocks';

const WELCOME_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  content: "Hi! I'm your AI stock screener. Describe what you're looking for in plain English — I'll search across 470+ US stocks.\n\nTry: \"Find tech stocks that lost 30% from Jan 2025 to Jan 2026, but are up 10% since then.\"",
};

export default function App() {
  const [view, setView] = useState('screener'); // 'screener' | 'saved'
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [loading, setLoading] = useState(false);
  const [selectedStock, setSelectedStock] = useState(null);
  const [latestResult, setLatestResult] = useState(null);
  const [pinnedStocks, setPinnedStocks] = useState([]);

  const { saved, saveStock, unsaveStock, isSaved } = useSavedStocks();
  const savedSymbols = new Set(saved.map(s => s.symbol));

  const handleSave = (stock) => {
    if (isSaved(stock.symbol)) unsaveStock(stock.symbol);
    else saveStock(stock);
  };

  const handlePin = (stock) => {
    setPinnedStocks(prev => {
      if (prev.find(s => s.symbol === stock.symbol)) return prev;
      if (prev.length >= 4) return prev;
      return [...prev, stock];
    });
  };

  const handleUnpin = (symbol) => {
    setPinnedStocks(prev => prev.filter(s => s.symbol !== symbol));
  };

  const handleQuery = async (query) => {
    const userMsg = { id: Date.now(), role: 'user', content: query };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);
    setLatestResult(null);

    try {
      const res = await fetch('/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Request failed');

      const stockCount = data.stocks?.length ?? 0;
      let content = data.criteria?.summary || (
        stockCount > 0
          ? `Found ${stockCount} matching stock${stockCount !== 1 ? 's' : ''}.`
          : 'No stocks matched your criteria.'
      );
      if (stockCount > 0) {
        content += ` ${stockCount === 1 ? 'Result is' : 'Results are'} shown on the left — click any card to view the full chart.`;
      }

      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        role: 'assistant',
        content,
        criteria: data.criteria,
      }]);

      setLatestResult({ stocks: data.stocks ?? [], criteria: data.criteria });
    } catch (err) {
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        role: 'assistant',
        content: `Sorry, something went wrong: ${err.message}. Please try rephrasing your query.`,
      }]);
      setLatestResult({ stocks: [], criteria: null });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="logo">
          <span className="logo-text">StockSearch AI</span>
        </div>

        <nav className="app-nav">
          <button
            className={`nav-tab${view === 'screener' ? ' active' : ''}`}
            onClick={() => setView('screener')}
          >
            Screener
          </button>
          <button
            className={`nav-tab${view === 'saved' ? ' active' : ''}`}
            onClick={() => setView('saved')}
          >
            Saved
            {saved.length > 0 && (
              <span className="nav-badge">{saved.length}</span>
            )}
          </button>
        </nav>

        <span className="tagline">Natural language stock screening · 470+ US stocks</span>
      </header>

      {view === 'saved' ? (
        <div className="app-body">
          <SavedPage saved={saved} onUnsave={unsaveStock} />
        </div>
      ) : (
        <div className="app-body">
          <div className="stocks-panel">
            <StocksPanel
              stocks={latestResult?.stocks}
              criteria={latestResult?.criteria}
              loading={loading}
              pinnedStocks={pinnedStocks}
              onPin={handlePin}
              onUnpin={handleUnpin}
              savedSymbols={savedSymbols}
              onSave={handleSave}
              onStockSelect={setSelectedStock}
            />
          </div>

          <div className="chat-panel">
            <ChatInterface
              messages={messages}
              loading={loading}
              onQuery={handleQuery}
            />
          </div>
        </div>
      )}

      {selectedStock && (
        <StockChart
          stock={selectedStock}
          onClose={() => setSelectedStock(null)}
        />
      )}
    </div>
  );
}
