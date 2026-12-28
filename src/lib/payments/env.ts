/** Reads a server-side env var and treats placeholder values as unset. */
export function readEnv(name: string): string {
  const value = (process.env[name] || "").trim();
  if (!value) return "";
  if (/^(replace_with_|your_|change_me)/i.test(value)) return "";
  return value;
}
