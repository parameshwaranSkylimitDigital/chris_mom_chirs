const MEMBER_TOKEN_KEY = "chris_mom_member_session";
const ADMIN_TOKEN_KEY = "chris_mom_admin_session";

export function getMemberSessionToken(): string | null {
  return localStorage.getItem(MEMBER_TOKEN_KEY);
}

export function setMemberSessionToken(token: string): void {
  localStorage.setItem(MEMBER_TOKEN_KEY, token);
}

export function clearMemberSessionToken(): void {
  localStorage.removeItem(MEMBER_TOKEN_KEY);
}

export function getAdminSessionToken(): string | null {
  return localStorage.getItem(ADMIN_TOKEN_KEY);
}

export function setAdminSessionToken(token: string): void {
  localStorage.setItem(ADMIN_TOKEN_KEY, token);
}

export function clearAdminSessionToken(): void {
  localStorage.removeItem(ADMIN_TOKEN_KEY);
}
