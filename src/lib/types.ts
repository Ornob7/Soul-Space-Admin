export type User = {
  id: string;
  username: string;
  role: string;
  permissions: string[];
};

export type Permission =
  | "view_dashboard"
  | "manage_users"
  | "manage_subscriptions"
  | "manage_content"
  | "view_sessions"
  | "view_reports"
  | "export_data"
  | "manage_permissions";