export function getIdParam(param: string | string[]): string {
  if (Array.isArray(param)) {
    throw new Error("INVALID_PARAM");
  }
  return param;
}