export type AuthAction =
  | "create"
  | "read"
  | "update"
  | "delete"
  | "restore"
  | "approve"
  | "reverse"
  | "export"
  | "manage"
  | (string & {});

export interface AuthorizationContext {
  userId: string;
  tenantId?: string;
  tenantStatus?: string;
  subscriptionStatus?: string;
  role: string;
  permissions?: readonly string[];
}

export interface AuthorizationRule<TResource = unknown> {
  action: AuthAction;
  resource: string;
  condition?: (
    context: AuthorizationContext,
    target?: TResource,
  ) => boolean | Promise<boolean>;
}
