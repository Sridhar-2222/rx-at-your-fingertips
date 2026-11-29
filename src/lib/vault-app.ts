// Bharose AI Store as its own app (owner, 28 Nov 2026: "make it a standalone separate app. Use my design" →
// "Lovable project without using credits"). The same code is published a second time as its own Lovable project
// (a remix, published at fingertip-vault.lovable.app). On that address the app IS the Vault: "/" opens /vault,
// the header says Bharose AI Store, the home-screen icon is the Vault's, and every page wears the owner's Bharose
// design (cream, navy, saffron — tokens copied from Pocketkeeper Insight Hub). It always talks to the SAME database
// as Rx Fingertip, so people sign in once and see the same things. On rx-fingertip.lovable.app nothing changes,
// except that the /vault pages also wear the Bharose design.

/** The published address(es) of the standalone Vault project. */
export const isVaultHost = (hostname: string | null | undefined): boolean =>
  !!hostname && /(^|[.-])fingertip-vault([.-]|$)/i.test(hostname);

export const vaultHostNow = (): boolean =>
  typeof window !== "undefined" && isVaultHost(window.location.hostname);

/** Rx Fingertip's own database (public address + publishable key, both already in every page the site serves). */
export const MAIN_SUPABASE = {
  url: "https://fsftbvchnifshndssowe.supabase.co",
  key: "sb_publishable_JqyG8yttNL0nOLEkOiH0Zw_68xKgW7C",
};

export const VAULT_THEME_CLASS = "fv-theme";
export const VAULT_MANIFEST_HREF = "/apps/vault.webmanifest";

/** Put the Bharose design on the whole page; returns the undo (kept on the Vault's own address). */
export function wearVaultTheme(): () => void {
  if (typeof document === "undefined") return () => {};
  const html = document.documentElement;
  html.classList.add(VAULT_THEME_CLASS);
  return () => { if (!vaultHostNow()) html.classList.remove(VAULT_THEME_CLASS); };
}
