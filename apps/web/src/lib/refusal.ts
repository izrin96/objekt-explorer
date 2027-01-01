import type { Refusal } from "@repo/api/lib/refuse";
import { ADMIN_REFUSALS } from "@repo/api/schemas/admin";
import { COMPARE_REFUSALS } from "@repo/api/schemas/compare";
import { COSMO_LINK_REFUSALS } from "@repo/api/schemas/cosmo-link";
import { COSMO_SESSION_REFUSALS } from "@repo/api/schemas/cosmo-session";
import { LIST_REFUSALS, LIST_SETS_MAX, WANT_COUNT_MAX } from "@repo/api/schemas/list";
import { OBJEKT_REFUSALS } from "@repo/api/schemas/objekts";
import { PROFILE_REFUSALS } from "@repo/api/schemas/profile";
import {
  TRADE_BUMP_REFUSALS,
  TRADE_MODE_REFUSALS,
  TRADE_POST_REFUSALS,
} from "@repo/api/schemas/trade";
import { DELETE_REFUSALS, type DeleteRefusal, USER_REFUSALS } from "@repo/api/schemas/user";

import { errorData, errorReason } from "@/lib/orpc-error";
import { formatTimestamp, relativeTime } from "@/lib/time";
import { m } from "@/paraglide/messages";

const REFUSALS: readonly string[] = [
  ...LIST_REFUSALS,
  ...TRADE_MODE_REFUSALS,
  ...TRADE_POST_REFUSALS,
  ...TRADE_BUMP_REFUSALS,
  ...COMPARE_REFUSALS,
  ...COSMO_LINK_REFUSALS,
  ...COSMO_SESSION_REFUSALS,
  ...PROFILE_REFUSALS,
  ...USER_REFUSALS,
  ...OBJEKT_REFUSALS,
  ...DELETE_REFUSALS,
  ...ADMIN_REFUSALS,
];

const isRefusal = (code: string | null): code is Refusal =>
  code !== null && REFUSALS.includes(code);

/** Whether `refusalText` has a worded message for this error, not just the unknown fallback. */
export const isRefusalError = (error: unknown) => isRefusal(errorReason(error).reason);

/** The user's-locale text for a refused oRPC call; never the server's `message`. */
export function refusalText(error: unknown) {
  const { reason } = errorReason(error);
  if (!isRefusal(reason)) return m.api_errors_unknown();
  switch (reason) {
    case "list_linked_not_found":
      return m.api_errors_list_linked_not_found();
    case "list_have_links_want":
      return m.api_errors_list_have_links_want();
    case "list_want_links_have":
      return m.api_errors_list_want_links_have();
    case "list_pair_buying_only":
      return m.api_errors_list_pair_buying_only();
    case "list_collections_required":
      return m.api_errors_list_collections_required();
    case "list_currency_required":
      return m.api_errors_list_currency_required();
    case "list_profile_required":
      return m.api_errors_list_profile_required();
    case "list_prices_sale_only":
      return m.api_errors_list_prices_sale_only();
    case "list_sale_links_sell_only":
      return m.api_errors_list_sale_links_sell_only();
    case "list_rule_not_want":
      return m.api_errors_list_rule_not_want();
    case "list_rule_nothing_to_match":
      return m.api_errors_list_rule_nothing_to_match();
    case "list_rule_limit":
      return m.api_errors_list_rule_limit();
    case "list_rule_no_collections":
      return m.api_errors_list_rule_no_collections();
    case "list_ratio_list_type":
      return m.api_errors_list_ratio_list_type();
    case "list_ratio_entry":
      return m.api_errors_list_ratio_entry();
    case "list_note_list_type":
      return m.api_errors_list_note_list_type();
    case "list_note_entry":
      return m.api_errors_list_note_entry();
    case "list_count_list_type":
      return m.api_errors_list_count_list_type();
    case "list_count_entry":
      return m.api_errors_list_count_entry();
    case "list_count_versions":
      return m.api_errors_list_count_versions({ max: WANT_COUNT_MAX });
    case "list_copy_same":
      return m.api_errors_list_copy_same();
    case "list_set_entries":
    case "list_set_changed":
      return m.list_set_refused_entries();
    case "list_set_list":
      return m.list_set_refused_list();
    case "list_set_many":
      return m.list_set_refused_many({ max: LIST_SETS_MAX });
    case "list_version":
      return m.api_errors_list_version();
    case "trade_mode_list_type":
      return m.api_errors_trade_mode_list_type();
    case "trade_mode_both_needs_pair":
      return m.api_errors_trade_mode_both_needs_pair();
    case "trade_mode_have_to_want":
      return m.api_errors_trade_mode_have_to_want();
    case "trade_mode_want_to_have":
      return m.api_errors_trade_mode_want_to_have();
    case "trade_post_list_in_post":
      return m.api_errors_trade_post_list_in_post();
    case "trade_post_list_paired":
      return m.api_errors_trade_post_list_paired();
    case "trade_post_needs_profile":
      return m.api_errors_trade_post_needs_profile();
    case "trade_post_wrong_type":
      return m.api_errors_trade_post_wrong_type();
    case "trade_post_empty":
      return m.api_errors_trade_post_empty();
    case "trade_post_not_post_only":
      return m.api_errors_trade_post_not_post_only();
    case "compare_source_list_not_found":
      return m.api_errors_compare_source_list_not_found();
    case "compare_target_profile_not_found":
      return m.api_errors_compare_target_profile_not_found();
    case "compare_target_list_not_found":
      return m.api_errors_compare_target_list_not_found();
    case "cosmo_link_already_linked_self":
      return m.api_errors_cosmo_link_already_linked_self();
    case "cosmo_link_already_linked_other":
      return m.api_errors_cosmo_link_already_linked_other();
    case "cosmo_link_rate_limit":
      return m.api_errors_cosmo_link_rate_limit();
    case "cosmo_link_verification_expired":
      return m.api_errors_cosmo_link_verification_expired();
    case "cosmo_link_profile_mismatch":
      return m.api_errors_cosmo_link_profile_mismatch();
    case "cosmo_link_code_not_found":
      return m.api_errors_cosmo_link_code_not_found();
    case "cosmo_link_address_restricted":
      return m.api_errors_cosmo_link_address_restricted();
    case "cosmo_link_cooldown": {
      const retryAt = retryAtOf(error);
      return retryAt
        ? m.api_errors_cosmo_link_cooldown_date({
            date: formatTimestamp(retryAt),
          })
        : m.api_errors_cosmo_link_cooldown();
    }
    case "cosmo_link_unlink_sanctioned":
      return m.api_errors_cosmo_link_unlink_sanctioned();
    case "cosmo_link_unlink_in_trade":
      return m.api_errors_cosmo_link_unlink_in_trade();
    case "cosmo_link_not_yours":
      return m.api_errors_cosmo_link_not_yours();
    case "profile_not_linked":
      return m.api_errors_profile_not_linked();
    case "profile_not_found":
      return m.api_errors_profile_not_found();
    case "user_query_too_long":
      return m.api_errors_user_query_too_long();
    case "cosmo_session_unavailable":
      return m.api_errors_cosmo_session_unavailable();
    case "cosmo_session_busy":
      return m.api_errors_cosmo_session_busy();
    case "cosmo_session_captcha":
      return m.api_errors_cosmo_session_captcha();
    case "cosmo_session_expired":
      return m.api_errors_cosmo_session_expired();
    case "cosmo_session_wrong_code":
      return m.api_errors_cosmo_session_wrong_code();
    case "cosmo_session_cosmo_error":
      return m.api_errors_cosmo_session_cosmo_error();
    case "cosmo_session_limit":
      return m.api_errors_cosmo_session_limit();
    case "cosmo_session_not_allowed":
      return m.api_errors_cosmo_session_not_allowed();
    case "cosmo_session_dead":
      return m.api_errors_cosmo_session_dead();
    case "cosmo_session_not_found":
      return m.api_errors_cosmo_session_not_found();
    case "user_rate_limit":
      return m.api_errors_user_rate_limit();
    case "user_not_linked_provider":
      return m.api_errors_user_not_linked_provider();
    case "trade_bump_too_soon": {
      const retryAt = retryAtOf(error);
      return retryAt
        ? m.trade_bump_too_soon({ time: relativeTime(retryAt.getTime(), Date.now(), "hour") })
        : m.trade_bump_error();
    }
    case "user_failed_get_info":
      return m.api_errors_user_failed_get_info({ provider: providerOf(error) });
    case "objekt_checkpoint_unavailable":
      return m.api_errors_objekt_checkpoint_unavailable();
    case "sanctioned":
    case "trade_in_progress":
    case "email_undeliverable":
    case "sign_in_again":
      return deleteRefusalText(reason);
    case "admin_collection_not_found":
      return m.api_errors_admin_collection_not_found();
    case "admin_banner_changed":
      return m.api_errors_admin_banner_changed();
    case "admin_staff_target":
      return m.api_errors_admin_staff_target();
  }
}

/** Also Better Auth's deletion refusals, whose `error.code` is the same code. */
export function deleteRefusalText(refusal: DeleteRefusal) {
  switch (refusal) {
    case "sanctioned":
      return m.auth_account_delete_sanctioned();
    case "trade_in_progress":
      return m.auth_account_delete_trade_in_progress();
    case "email_undeliverable":
      return m.auth_account_delete_email_undeliverable();
    case "sign_in_again":
      return m.auth_account_delete_sign_in_again_refused();
  }
}

/** Why a provider login wasn't linked, from the `?error=` Better Auth returns with; null when the user cancelled. */
export function linkErrorText(code: string) {
  switch (code) {
    case "access_denied":
      return null;
    case "account_already_linked_to_different_user":
      return m.auth_account_link_error_taken();
    case "unable_to_link_account":
      return m.auth_account_link_error_unverified();
    default:
      return m.auth_account_link_error();
  }
}

function providerOf(error: unknown) {
  const { provider } = errorData(error);
  return typeof provider === "string" ? provider : "";
}

function retryAtOf(error: unknown) {
  const { retryAt } = errorReason(error);
  const date = retryAt === null ? null : new Date(retryAt);
  return date && !Number.isNaN(date.getTime()) ? date : null;
}
