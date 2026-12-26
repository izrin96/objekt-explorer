import {
  matchQuery,
  type Query,
  type QueryClient,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { rich } from "@/components/shared/rich-message";
import {
  AlertDialog,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { toastManager } from "@/components/ui/toast";
import { formatCount } from "@/lib/number";
import { client, orpc } from "@/lib/orpc";
import { refusalText } from "@/lib/refusal";
import { m } from "@/paraglide/messages";

import { RULE_KEYS } from "./queries";
import { useFocusAfterDone } from "./use-focus-after-done";
import { useRuleText } from "./words";

type Rule = Awaited<ReturnType<typeof client.list.rules>>[number];

const CHANGED_KEYS = [...RULE_KEYS, orpc.list.key()];
const ENTRIES = { queryKey: orpc.list.listEntries.key() };

const changesWithRules = (query: Query) =>
  CHANGED_KEYS.some((queryKey) => matchQuery({ queryKey }, query));

async function refreshObjektsBeforeRules(queryClient: QueryClient) {
  await queryClient.invalidateQueries(ENTRIES);
  await queryClient.invalidateQueries({
    predicate: (query) => changesWithRules(query) && !matchQuery(ENTRIES, query),
  });
}

export function ConfirmRule({
  slug,
  rule,
  action,
  onClose,
  focusAfterDone,
}: {
  slug: string;
  rule: Rule;
  action: "delete" | "detach" | null;
  onClose: () => void;
  focusAfterDone?: () => HTMLElement | null;
}) {
  const queryClient = useQueryClient();
  const { markDone, finalFocus } = useFocusAfterDone(action !== null, focusAfterDone);
  const ruleText = useRuleText();
  const run = useMutation({
    mutationFn: (kind: "delete" | "detach") =>
      kind === "delete"
        ? client.list.deleteRule({ slug, ruleId: rule.id })
        : client.list.detachRule({ slug, ruleId: rule.id }),
    onSuccess: async (_data, kind) => {
      markDone();
      onClose();
      toastManager.add({
        type: "success",
        title:
          kind === "delete"
            ? m.rule_deleted()
            : rule.canMatch === 1
              ? m.rule_detached_one()
              : m.rule_detached({ count: formatCount(rule.canMatch) }),
      });
      await (kind === "detach"
        ? refreshObjektsBeforeRules(queryClient)
        : queryClient.invalidateQueries({ predicate: changesWithRules }));
    },
    onError: (error, kind) => {
      toastManager.add({
        type: "error",
        title: kind === "delete" ? m.rule_delete_error() : m.rule_detach_error(),
        description: refusalText(error),
      });
    },
  });

  const ruleName = <span className="text-foreground">{ruleText(rule)}</span>;

  return (
    <AlertDialog open={action !== null} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogPopup className="max-w-sm" finalFocus={finalFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle className="font-display">
            {action === "detach" ? m.rule_detach_title() : m.rule_delete_title()}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {action === "detach"
              ? rich(
                  rule.canMatch === 1
                    ? m.rule_detach_desc_one
                    : (p) =>
                        m.rule_detach_desc({
                          ...p,
                          count: formatCount(rule.canMatch),
                        }),
                  { rule: ruleName },
                )
              : rich(m.rule_delete_desc, { rule: ruleName })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button variant="outline" onClick={onClose}>
            {m.common_modal_cancel()}
          </Button>
          <Button
            variant={action === "delete" ? "destructive" : "default"}
            loading={run.isPending}
            onClick={() => action && run.mutate(action)}
          >
            {action === "detach" ? m.rule_detach() : m.rule_delete()}
          </Button>
        </AlertDialogFooter>
      </AlertDialogPopup>
    </AlertDialog>
  );
}
