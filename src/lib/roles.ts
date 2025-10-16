export type Role = "admin" | "supervisor" | "user" | "viewer";
export type Action =
  | "read" | "create" | "update" | "delete"
  | "post_movement" | "import_export"
  | "assign_task" | "optimize_route";

type Matrix = Partial<Record<Role, boolean>>;

// Kaynak bazlı izinler
export const PERMS: Record<string, Partial<Record<Action, Matrix>>> = {
  products: {
    create: { admin: true, supervisor: true },
    update: { admin: true, supervisor: true },
    delete: { admin: true },
    read:   { admin: true, supervisor: true, user: true, viewer: true },
  },
  importexport: {
    import_export: { admin: true },
    read:         { admin: true, supervisor: true },
  },
  picking_tasks: {
    assign_task:   { admin: true, supervisor: true },
    optimize_route:{ admin: true, supervisor: true },
    update:        { admin: true, user: true, supervisor: true }, // user: assigned ise UI’da ayrıca kontrol
    read:          { admin: true, supervisor: true, user: true, viewer: true },
  },
  stock_ledger: {
    post_movement: { admin: true, supervisor: true }, // prod'da CF tercih
    read:          { admin: true, supervisor: true, user: true, viewer: true },
  },
};

export function can(role: Role | undefined, resource: keyof typeof PERMS, action: Action): boolean {
  if (!role) return false;
  const m = PERMS[resource]?.[action];
  if (!m) return false;
  return !!(role && m[role]);
}
