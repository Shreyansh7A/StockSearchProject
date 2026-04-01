# StockSearch AI

A natural language stock screener. Describe what you're looking for in plain English and it finds matching stocks across 470+ US equities.

**Example:** *"Find tech stocks that lost 30% from Jan 2025 to Jan 2026, but are up 10% since then."*

## How it works

1. Your query is parsed by GPT-4o-mini into structured criteria (sectors, date ranges, % change thresholds)
2. The backend fetches historical price data from Yahoo Finance for matching stocks
3. Results are returned with performance metrics and an interactive chart view

## Tech stack

- **Frontend:** React + Vite, Recharts
- **Backend:** Python, Flask, yfinance, OpenAI API

## Project structure

```
StockSearch/
├── frontend/
│   └── src/
│       ├── App.jsx
│       ├── components/
│       │   ├── ChatInterface.jsx
│       │   ├── StocksPanel.jsx
│       │   ├── StockCard.jsx
│       │   ├── StockChart.jsx
│       │   └── SavedPage.jsx
│       └── hooks/
│           └── useSavedStocks.js
└── backend/
    ├── server.py       # Flask API
    ├── stocks.py       # 500-stock universe
    └── requirements.txt
```

## Setup

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

Create a `.env` file in `backend/`:

```
OPENAI_API_KEY=your_api_key_here
```

Start the server:

```bash
python server.py
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The app runs at `http://localhost:5173`. The frontend proxies API requests to the Flask backend at `http://localhost:5000`.
