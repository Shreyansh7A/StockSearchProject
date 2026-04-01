import yfinance as yf
from datetime import datetime

def calculate_performance(symbol, start, end):
    print(f"\n[Calc] {symbol}")
    print(f"From: {start} To: {end}")

    data = yf.download(
        symbol,
        start=start,
        end=end,
        interval="1d",
        progress=False
    )

    if data is None or data.empty:
        print("[Error] No data returned")
        return None

    print(f"[Data Points] {len(data)}")

    # Use Adjusted Close if available
    if "Adj Close" in data.columns:
        prices = data["Adj Close"]
    else:
        prices = data["Close"]

    start_price = prices.iloc[0]
    end_price = prices.iloc[-1]

    print(f"[Prices] start={start_price}, end={end_price}")

    if start_price <= 0:
        print("[Error] Invalid start price")
        return None

    change = (end_price - start_price) / start_price * 100

    print(f"[Return] {change:.2f}%")
    return round(change, 2)


if __name__ == "__main__":
    # Change these if you want
    symbol = "AAPL"
    start_date = "2025-01-01"
    end_date = "2025-03-31"

    result = calculate_performance(symbol, start_date, end_date)

    print("\nFinal Result:", result)