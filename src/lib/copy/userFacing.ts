/** Production copy — no Supabase, env, or migration jargon in the UI. */

export const MSG_SIGNIN_UNAVAILABLE =
  "Sign-in is temporarily unavailable. Please try again later or contact your administrator.";

export const MSG_INVALID_LOGIN =
  "Email or password is incorrect, or this account has not been created in Supabase yet. Ask your administrator to add the user (Authentication → Users) and link branch membership.";

export function userFacingSignInError(message: string): string {
  if (/invalid login credentials/i.test(message)) {
    return MSG_INVALID_LOGIN;
  }
  return userFacingError(message);
}

export const MSG_SERVICE_UNAVAILABLE =
  "We could not reach the server. Please check your connection and try again.";

export const MSG_LOAD_FAILED = "We couldn't load this information. Please try again.";

export const MSG_EMPTY_DIRECTORY = "No users found yet.";
export const MSG_EMPTY_BRANCHES = "No branches are set up yet.";
export const MSG_EMPTY_STOCK = "No inventory records yet.";
export const MSG_EMPTY_TABLE = "No records yet.";

/** Hide technical errors from operators (full text still shown in dev). */
export function userFacingError(message: string): string {
  if (import.meta.env.DEV) {
    return message;
  }
  if (
    /supabase|\.env|migration|bootstrap|npm run|db push|VITE_|gen types|RPC|owner_list_users|not configured|PGRST|does not exist/i.test(
      message,
    )
  ) {
    return MSG_LOAD_FAILED;
  }
  return message;
}