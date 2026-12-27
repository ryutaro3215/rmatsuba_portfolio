export function getTechIconUrl(filename: string | undefined): string {
  if (!filename) return "";
  return `/tech/${filename}`;
}
