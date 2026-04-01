import { useState, useEffect } from 'react';

const STORAGE_KEY = 'stocksearch_saved';

export function useSavedStocks() {
  const [saved, setSaved] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  }, [saved]);

  const saveStock = (stock) => {
    setSaved(prev => {
      if (prev.find(s => s.symbol === stock.symbol)) return prev;
      return [{ ...stock, savedAt: new Date().toISOString() }, ...prev];
    });
  };

  const unsaveStock = (symbol) => {
    setSaved(prev => prev.filter(s => s.symbol !== symbol));
  };

  const isSaved = (symbol) => saved.some(s => s.symbol === symbol);

  return { saved, saveStock, unsaveStock, isSaved };
}
