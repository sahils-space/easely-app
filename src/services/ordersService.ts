import {
  CustomerAccountVault,
  CustomerProfile,
  Order,
} from "@/types/store";

const VAULT_STORAGE_KEY = "easely_user_vault_v1";

export function normalizeEmail(email?: string): string {
  return (email || "").trim().toLowerCase();
}

export function buildCustomerUserId(email?: string, phone?: string): string {
  const cleanEmail = normalizeEmail(email);
  if (cleanEmail) return `user:${cleanEmail}`;
  const cleanPhone = (phone || "").trim();
  if (cleanPhone) return `phone:${cleanPhone}`;
  return `guest-${Date.now()}`;
}

export function getAccountVaultKey(
  customer: Pick<CustomerProfile, "isLoggedIn" | "email" | "id">
): string | null {
  if (!customer.isLoggedIn) return null;
  const cleanEmail = normalizeEmail(customer.email);
  if (cleanEmail) return cleanEmail;
  if (customer.id && !customer.id.startsWith("guest")) return customer.id;
  return null;
}

function readAllVaults(): Record<string, CustomerAccountVault> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(VAULT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, CustomerAccountVault>) : {};
  } catch {
    return {};
  }
}

export function getUserVault(accountKey: string | null): CustomerAccountVault | null {
  if (!accountKey) return null;
  const all = readAllVaults();
  return all[accountKey] ?? null;
}

export function saveUserVault(
  accountKey: string | null,
  vault: CustomerAccountVault
): void {
  if (typeof window === "undefined" || !accountKey) return;
  try {
    const all = readAllVaults();
    all[accountKey] = vault;
    localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Strictly returns ONLY orders belonging to the currently logged-in customer.
 * Returns [] when logged out so zero orders ever leak across sessions.
 */
export function getOrdersForUser(
  allOrders: Order[],
  user: Pick<CustomerProfile, "isLoggedIn" | "email" | "id">
): Order[] {
  if (!user.isLoggedIn) return [];
  const cleanEmail = normalizeEmail(user.email);
  const cleanId = (user.id || "").trim();

  return allOrders.filter((order) => {
    const orderEmail = normalizeEmail(order.customerEmail);
    if (cleanEmail && orderEmail) {
      return orderEmail === cleanEmail;
    }
    if (cleanEmail && order.customerId === `user:${cleanEmail}`) {
      return true;
    }
    if (cleanId && !cleanId.startsWith("guest")) {
      return (
        order.customerUserId === cleanId || order.customerId === cleanId
      );
    }
    return false;
  });
}

export function canViewOrder(
  order: Order | undefined,
  user: Pick<CustomerProfile, "isLoggedIn" | "email" | "id">
): boolean {
  if (!order) return false;
  if (getOrdersForUser([order], user).length > 0) return true;
  if (typeof window !== "undefined") {
    try {
      const recentId = sessionStorage.getItem("easely_last_placed_order");
      if (recentId && recentId === order.id) return true;
    } catch {
      // ignore storage errors
    }
  }
  return false;
}

export const ordersService = {
  normalizeEmail,
  buildCustomerUserId,
  getAccountVaultKey,
  getUserVault,
  saveUserVault,
  getOrdersForUser,
  canViewOrder,
};
