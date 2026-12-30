import { INITIAL_ACCOUNTS } from "@/data/accounts";
import { COMPANIES } from "@/data/dummy-db";
import type { ConstructionCompany, UserAccount } from "@/types/buildlink";
import type { Language } from "./i18n";

export const APP_STORAGE_KEY = "buildlink_v2_waterproofing_v7";

export interface StoredWorkspace {
  language?: Language;
  accounts?: UserAccount[];
  activeAccountId?: string | null;
  companies?: ConstructionCompany[];
  [key: string]: unknown;
}

export function readStoredWorkspace(): StoredWorkspace {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(APP_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as StoredWorkspace;
    }
    return {};
  } catch {
    return {};
  }
}

export function writeStoredWorkspace(patch: Partial<StoredWorkspace>): void {
  if (typeof window === "undefined") return;
  try {
    const current = readStoredWorkspace();
    window.localStorage.setItem(
      APP_STORAGE_KEY,
      JSON.stringify({ ...current, ...patch })
    );
  } catch {
    // Ignore quota errors
  }
}

export function getStoredAccounts(): UserAccount[] {
  const stored = readStoredWorkspace();
  if (Array.isArray(stored.accounts) && stored.accounts.length > 0) {
    return stored.accounts;
  }
  return INITIAL_ACCOUNTS;
}

export function getStoredCompanies(): ConstructionCompany[] {
  const stored = readStoredWorkspace();
  if (Array.isArray(stored.companies) && stored.companies.length > 0) {
    return stored.companies;
  }
  return COMPANIES;
}

export function getStoredLanguage(): Language {
  const stored = readStoredWorkspace();
  if (stored.language === "si" || stored.language === "ta") {
    return stored.language;
  }
  return "en";
}

export function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.startsWith("94") && digits.length === 11) {
    return `0${digits.slice(2)}`;
  }
  return digits;
}

export function isEmailIdentifier(value: string): boolean {
  const trimmed = value.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export function isPhoneIdentifier(value: string): boolean {
  const digits = normalizePhone(value);
  return digits.length >= 9 && digits.length <= 15;
}

export function findAccountByIdentifier(
  accounts: UserAccount[],
  identifier: string
): UserAccount | undefined {
  const trimmed = identifier.trim();
  if (!trimmed) return undefined;
  const lower = trimmed.toLowerCase();
  const normPhone = normalizePhone(trimmed);

  return accounts.find((acc) => {
    if (acc.email && acc.email.toLowerCase() === lower) return true;
    if (
      normPhone.length >= 7 &&
      acc.phone &&
      normalizePhone(acc.phone) === normPhone
    ) {
      return true;
    }
    return false;
  });
}

export function isIdentifierTaken(
  accounts: UserAccount[],
  identifier: string
): boolean {
  return Boolean(findAccountByIdentifier(accounts, identifier));
}
