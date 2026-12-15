export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://onziofutbol.com").replace(/\/$/, "");

export function isProductionDeployment(): boolean {
  return process.env.VERCEL_ENV === "production";
}
