import type { TradeView } from "@repo/api/schemas/offer";

import { SingleSelect } from "@/features/filters/single-select";
import { displayNickname } from "@/lib/address";
import { m } from "@/paraglide/messages";

import { useOfferActions } from "./actions";
import { type ReceiveOption, receiveAtValue } from "./receive-at";

export function ReceiveAtSelect({
  options,
  chosen,
  onChange,
}: {
  options: readonly ReceiveOption[];
  chosen: string | null;
  onChange: (address: string) => void;
}) {
  const shown = receiveAtValue(options, chosen);
  if (!shown) return null;
  return (
    <SingleSelect
      label={m.offer_receive_at()}
      options={options.map((option) => ({
        value: option.address,
        label: displayNickname(option.address, option.nickname),
      }))}
      value={shown.value}
      defaultValue={shown.start}
      showValue
      onChange={onChange}
      className="self-start"
    />
  );
}

export function TradeReceiveAt({ trade }: { trade: TradeView }) {
  const { setReceiveAt } = useOfferActions(trade.conversationId, () => "");
  return (
    <ReceiveAtSelect
      options={trade.receiveAt.options}
      chosen={setReceiveAt.isPending ? setReceiveAt.variables.address : trade.receiveAt.chosen}
      onChange={(address) => setReceiveAt.mutate({ tradeId: trade.id, address })}
    />
  );
}
