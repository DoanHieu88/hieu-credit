import { Asset } from "../types";
import { ASSETS_KEY, readAssets } from "./assetStore";

/**
 * Lấy giá snapshot từ API công khai — đúng MỘT lần mỗi lần tải trang (F5).
 * - Crypto: Binance  /api/v3/ticker/price (giá theo USDT)
 * - Tỷ giá USD→VND: open.er-api.com (coi USDT ≈ USD)
 * - Chứng khoán VN: bảng giá VPS (lastPrice, đơn vị nghìn đồng). API không chính
 *   thức, không phải lúc nào cũng trả header CORS → lỗi thì giữ giá trị cũ
 */
export interface PriceSnapshot {
  at: string;
  usdVnd?: number;
  /** Giá USDT theo mã coin */
  crypto: Record<string, number>;
  /** Giá VNĐ theo mã cổ phiếu */
  stocks: Record<string, number>;
  /** Những nguồn / mã không lấy được */
  errors: string[];
}

export const PRICES_EVENT = "debtapp:prices-updated";
const USD_VND_KEY = "debtapp_usd_vnd";
const STABLECOINS = new Set(["USDT", "USDC", "FDUSD", "BUSD", "DAI"]);

async function getJson<T>(url: string): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

const uniqueSymbols = (assets: Asset[], source: Asset["priceSource"]) =>
  Array.from(
    new Set(
      assets
        .filter((a) => a.priceSource === source && a.symbol && a.quantity)
        .map((a) => a.symbol!.toUpperCase()),
    ),
  );

async function fetchSnapshot(assets: Asset[]): Promise<PriceSnapshot> {
  const snap: PriceSnapshot = { at: new Date().toISOString(), crypto: {}, stocks: {}, errors: [] };
  const coins = uniqueSymbols(assets, "binance");
  const stocks = uniqueSymbols(assets, "vnstock");
  const jobs: Promise<unknown>[] = [];

  if (coins.length) {
    jobs.push(
      getJson<{ rates: Record<string, number> }>("https://open.er-api.com/v6/latest/USD")
        .then((d) => {
          snap.usdVnd = d.rates.VND;
          localStorage.setItem(USD_VND_KEY, String(d.rates.VND));
        })
        .catch(() => {
          const saved = Number(localStorage.getItem(USD_VND_KEY));
          if (saved) snap.usdVnd = saved;
          else snap.errors.push("tỷ giá USD/VND");
        }),
    );
    coins.forEach((sym) => {
      if (STABLECOINS.has(sym)) {
        snap.crypto[sym] = 1;
        return;
      }
      jobs.push(
        getJson<{ price: string }>(`https://api.binance.com/api/v3/ticker/price?symbol=${sym}USDT`)
          .then((d) => {
            snap.crypto[sym] = Number(d.price);
          })
          .catch(() => snap.errors.push(sym)),
      );
    });
  }

  if (stocks.length) {
    jobs.push(
      getJson<{ sym: string; lastPrice: number; r: number }[]>(
        `https://bgapidatafeed.vps.com.vn/getliststockdata/${stocks.join(",")}`,
      )
        .then((rows) => {
          rows.forEach((r) => {
            // Chưa khớp lệnh trong phiên → dùng giá tham chiếu
            const p = Number(r.lastPrice) || Number(r.r);
            if (p) snap.stocks[r.sym.toUpperCase()] = p * 1000;
          });
          stocks.filter((s) => !(s in snap.stocks)).forEach((s) => snap.errors.push(s));
        })
        .catch(() => snap.errors.push("bảng giá chứng khoán")),
    );
  }

  await Promise.all(jobs);
  return snap;
}

/** Tính lại giá trị các tài sản có nguồn giá theo snapshot */
export function applyPrices(assets: Asset[], snap: PriceSnapshot): Asset[] {
  return assets.map((a) => {
    if (!a.symbol || !a.quantity) return a;
    const sym = a.symbol.toUpperCase();
    if (a.priceSource === "binance" && snap.usdVnd && sym in snap.crypto) {
      const price = snap.crypto[sym];
      return {
        ...a,
        lastPrice: price,
        priceAt: snap.at,
        value: Math.round(a.quantity * price * snap.usdVnd),
      };
    }
    if (a.priceSource === "vnstock" && sym in snap.stocks) {
      const price = snap.stocks[sym];
      return { ...a, lastPrice: price, priceAt: snap.at, value: Math.round(a.quantity * price) };
    }
    return a;
  });
}

let pending: Promise<PriceSnapshot> | null = null;
let latest: PriceSnapshot | null = null;

export const getLatestSnapshot = () => latest;

/**
 * Lấy giá một lần cho mỗi lần tải trang. Gọi lại (chuyển tab) chỉ trả về
 * kết quả đã có. Xong thì ghi vào localStorage và phát sự kiện PRICES_EVENT
 * để các trang đang mở cập nhật state.
 */
export function syncPricesOnce(): Promise<PriceSnapshot> {
  if (!pending) {
    pending = fetchSnapshot(readAssets()).then((snap) => {
      latest = snap;
      localStorage.setItem(ASSETS_KEY, JSON.stringify(applyPrices(readAssets(), snap)));
      window.dispatchEvent(new CustomEvent<PriceSnapshot>(PRICES_EVENT, { detail: snap }));
      return snap;
    });
  }
  return pending;
}
