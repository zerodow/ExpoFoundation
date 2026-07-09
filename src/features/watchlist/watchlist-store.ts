import { create } from 'zustand';

/**
 * User's watchlist — UI state only (persistence arrives with user profiles).
 * Default list mirrors the liquid HOSE names the mock universe seeds.
 */
const DEFAULT_WATCHLIST = [
  'VIC', 'VHM', 'VNM', 'FPT', 'HPG', 'VCB', 'BID', 'CTG', 'TCB', 'MBB',
  'VPB', 'ACB', 'STB', 'HDB', 'SSI', 'VND', 'VCI', 'HCM', 'MSN', 'MWG',
  'PNJ', 'GAS', 'PLX', 'POW', 'REE', 'GMD', 'VJC', 'HVN', 'DGC', 'DPM',
];

interface WatchlistState {
  tickers: string[];
  add: (ticker: string) => void;
  remove: (ticker: string) => void;
}

export const useWatchlistStore = create<WatchlistState>((set) => ({
  tickers: DEFAULT_WATCHLIST,
  add: (ticker) =>
    set((state) =>
      state.tickers.includes(ticker) ? state : { tickers: [...state.tickers, ticker] },
    ),
  remove: (ticker) => set((state) => ({ tickers: state.tickers.filter((t) => t !== ticker) })),
}));
