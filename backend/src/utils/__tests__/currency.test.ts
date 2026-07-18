import { convertToBaseCurrency } from "../currency";

describe("currency utils", () => {
  it("no aplica conversión cuando la moneda ya es CRC (moneda base)", async () => {
    const result = await convertToBaseCurrency(15000, "CRC");

    expect(result.amountInBaseCurrency).toBe(15000);
    expect(result.exchangeRateUsed).toBe(1);
  });

  it("convierte correctamente un monto en USD a CRC usando la tasa obtenida", async () => {
    const result = await convertToBaseCurrency(100, "USD");

    expect(result.exchangeRateUsed).toBeGreaterThan(0);
    expect(result.amountInBaseCurrency).toBe(100 * result.exchangeRateUsed);
  });
});