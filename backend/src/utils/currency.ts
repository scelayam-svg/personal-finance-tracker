const EXCHANGE_API_URL = "https://open.er-api.com/v6/latest/USD";
const CACHE_DURATION_MS = 60 * 60 * 1000; // 1 hora
const FALLBACK_USD_TO_CRC_RATE = 520; // valor de respaldo si la API falla

interface CachedRate {
  rate: number;
  fetchedAt: number;
}

let cachedRate: CachedRate | null = null;

async function fetchUsdToCrcRate(): Promise<number> {
  const response = await fetch(EXCHANGE_API_URL);

  if (!response.ok) {
    throw new Error("EXCHANGE_API_ERROR");
  }

  const data = (await response.json()) as { rates: Record<string, number> };
  const rate = data.rates?.CRC;

  if (!rate || typeof rate !== "number") {
    throw new Error("EXCHANGE_RATE_NOT_FOUND");
  }

  return rate;
}

export async function getUsdToCrcRate(): Promise<number> {
  const now = Date.now();

  if (cachedRate && now - cachedRate.fetchedAt < CACHE_DURATION_MS) {
    return cachedRate.rate;
  }

  try {
    const rate = await fetchUsdToCrcRate();
    cachedRate = { rate, fetchedAt: now };
    return rate;
  } catch (err) {
    console.error("Failed to fetch exchange rate, using fallback:", err);
    return cachedRate?.rate ?? FALLBACK_USD_TO_CRC_RATE;
  }
}

export async function convertToBaseCurrency(
  amount: number,
  fromCurrency: "CRC" | "USD"
): Promise<{ amountInBaseCurrency: number; exchangeRateUsed: number }> {
  // Moneda base del sistema: CRC
  if (fromCurrency === "CRC") {
    return { amountInBaseCurrency: amount, exchangeRateUsed: 1 };
  }

  const rate = await getUsdToCrcRate();
  return {
    amountInBaseCurrency: amount * rate,
    exchangeRateUsed: rate,
  };
}