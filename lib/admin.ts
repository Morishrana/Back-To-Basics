export const ADMIN_NAME = "Morish Rana";
export const ADMIN_EMAIL = "ranamorish03@gmail.com";

export function isAdminEmail(email?: string | null) {
  return (email || "").trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();
}
