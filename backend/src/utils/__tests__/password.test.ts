import { hashPassword, comparePassword } from "../password";

describe("password utils", () => {
  it("hashea una contraseña de forma diferente al texto original", async () => {
    const plainPassword = "miContraseña123";
    const hashed = await hashPassword(plainPassword);

    expect(hashed).not.toBe(plainPassword);
    expect(hashed.length).toBeGreaterThan(20);
  });

  it("valida correctamente una contraseña correcta contra su hash", async () => {
    const plainPassword = "miContraseña123";
    const hashed = await hashPassword(plainPassword);

    const isValid = await comparePassword(plainPassword, hashed);
    expect(isValid).toBe(true);
  });

  it("rechaza una contraseña incorrecta contra un hash existente", async () => {
    const plainPassword = "miContraseña123";
    const hashed = await hashPassword(plainPassword);

    const isValid = await comparePassword("contraseñaIncorrecta", hashed);
    expect(isValid).toBe(false);
  });
});