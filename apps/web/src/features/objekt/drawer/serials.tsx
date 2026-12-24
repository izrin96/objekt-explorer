import {
  ArrowClockwiseIcon,
  CaretLeftIcon,
  CaretLineLeftIcon,
  CaretLineRightIcon,
  CaretRightIcon,
} from "@phosphor-icons/react";
import type { CollectionMetadataOutput } from "@repo/api/schemas/collections";
import type { UseQueryResult } from "@tanstack/react-query";
import { type ReactNode, useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { NumberField, NumberFieldGroup, NumberFieldInput } from "@/components/ui/number-field";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { LoadError } from "@/features/trade/load-error";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import { type Stat, StatRow } from "./stat-row";
import { keptSerials } from "./timeline-events";

const SCOPES = ["all", "spun", "kept"] as const;
type SerialScope = (typeof SCOPES)[number];

const isScope = (value: string): value is SerialScope => SCOPES.some((scope) => scope === value);

const SCOPE_LABEL: Record<SerialScope, () => string> = {
  all: m.filter_all,
  spun: m.objekt_event_spun,
  kept: m.objekt_non_spin,
};

export function SerialsPanel({
  serial,
  serials,
  spun,
  metadata,
  physical,
  loading,
  failed,
  onRetry,
  onSerialChange,
  children,
}: {
  serial: number | null;
  serials: number[];
  spun: number[];
  metadata: UseQueryResult<
    Pick<CollectionMetadataOutput, "total" | "spin" | "transferable" | "serialEstimate">
  >;
  physical: boolean;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  onSerialChange: (serial: number) => void;
  children: ReactNode;
}) {
  const [scope, setScope] = useState<SerialScope>("all");
  const kept = useMemo(() => keptSerials(serials, spun), [serials, spun]);

  const serialsIn = (target: SerialScope) =>
    target === "all" ? serials : target === "spun" ? spun : kept;
  const scoped = serialsIn(scope);

  const updateSerial = (mode: "first" | "prev" | "next" | "last") => {
    if (scoped.length === 0) return;
    const current = serial ?? 0;
    if (mode === "first") return onSerialChange(scoped[0] ?? current);
    if (mode === "last") return onSerialChange(scoped[scoped.length - 1] ?? current);
    if (mode === "prev") {
      const found = scoped.findLast((value) => value < current);
      if (found !== undefined) return onSerialChange(found);
      if (scope === "all") onSerialChange(current > 1 ? current - 1 : 1);
      return;
    }
    const found = scoped.find((value) => value > current);
    if (found !== undefined) return onSerialChange(found);
    if (scope === "all") onSerialChange(current + 1);
  };

  const changeScope = (next: SerialScope) => {
    setScope(next);
    const list = serialsIn(next);
    if (serial !== null && list.includes(serial)) return;
    const target = list.find((value) => value > (serial ?? 0)) ?? list[0];
    if (target !== undefined) onSerialChange(target);
  };

  const scopeEmpty: Record<SerialScope, boolean> = {
    all: serials.length === 0,
    spun: spun.length === 0,
    kept: kept.length === 0,
  };

  return (
    <div className="flex flex-col gap-3">
      <SerialStats metadata={metadata} physical={physical} />
      <div role="status" className="sr-only">
        {loading ? m.objekt_serials_loading() : null}
      </div>
      {loading ? (
        <>
          <Skeleton className="h-8 rounded-lg sm:h-7" />
          <Skeleton className="h-7 w-40 rounded-lg sm:h-6" />
          <Skeleton className="h-21 rounded-lg" />
        </>
      ) : failed ? (
        <>
          <LoadError bordered={false} onRetry={onRetry} />
          {serial === null ? null : children}
        </>
      ) : (
        <>
          <div className="flex items-center gap-1.5">
            <NumberField
              value={serial}
              onValueChange={(value) => onSerialChange(value ?? 0)}
              min={0}
              size="sm"
              className="min-w-0 grow"
            >
              <NumberFieldGroup>
                <NumberFieldInput
                  aria-label={m.objekt_serial_aria()}
                  className="text-left font-mono"
                  placeholder={m.objekt_serial()}
                />
              </NumberFieldGroup>
            </NumberField>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label={m.trade_view_serial_first_aria()}
              onClick={() => updateSerial("first")}
            >
              <CaretLineLeftIcon />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label={m.trade_view_serial_previous_aria()}
              onClick={() => updateSerial("prev")}
            >
              <CaretLeftIcon />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label={m.trade_view_serial_next_aria()}
              onClick={() => updateSerial("next")}
            >
              <CaretRightIcon />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label={m.trade_view_serial_last_aria()}
              onClick={() => updateSerial("last")}
            >
              <CaretLineRightIcon />
            </Button>
          </div>

          <ToggleGroup
            variant="outline"
            size="sm"
            aria-label={m.objekt_serial_scope_aria()}
            value={[scope]}
            onValueChange={([next]) => {
              if (next !== undefined && isScope(next)) changeScope(next);
            }}
          >
            {SCOPES.map((value) => (
              <ToggleGroupItem
                key={value}
                value={value}
                disabled={scopeEmpty[value] && scope !== value}
                className="text-muted-foreground data-pressed:text-foreground h-7 sm:h-6 sm:text-xs"
              >
                {SCOPE_LABEL[value]()}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>

          {children}
        </>
      )}
    </div>
  );
}

function SerialStats({
  metadata,
  physical,
}: {
  metadata: UseQueryResult<
    Pick<CollectionMetadataOutput, "total" | "spin" | "transferable" | "serialEstimate">
  >;
  physical: boolean;
}) {
  if (metadata.isError) {
    return (
      <div className="flex items-center gap-2 self-start">
        <Badge variant="error" size="sm">
          {m.objekt_error_fetching_metadata()}
        </Badge>
        <Button variant="ghost" size="xs" onClick={() => void metadata.refetch()}>
          <ArrowClockwiseIcon />
          {m.common_error_retry()}
        </Button>
      </div>
    );
  }

  const data = metadata.data;
  const serialEstimate = data ? serialEstimateText(data.serialEstimate) : null;
  const showEstimate = data ? serialEstimate !== null : physical;
  const stats: Stat[] = [
    {
      label: physical ? m.objekt_scanned_copies() : m.objekt_copies(),
      value: data ? formatCount(data.total) : null,
    },
    ...(showEstimate ? [{ label: m.objekt_max_serial_estimate(), value: serialEstimate }] : []),
    {
      label: m.objekt_event_spun(),
      value: data ? formatCount(data.spin) : null,
    },
    {
      label: m.objekt_non_spin(),
      value: data ? formatCount(data.total - data.spin) : null,
    },
    {
      label: m.objekt_transferable(),
      value: data
        ? data.total > 0
          ? `${((data.transferable / data.total) * 100).toFixed(2)}%`
          : "—"
        : null,
      detail: data ? formatCount(data.transferable) : undefined,
    },
  ];

  return (
    <StatRow
      stats={stats}
      className={
        showEstimate
          ? "grid-cols-3 sm:grid-cols-[repeat(4,minmax(0,1fr))_auto]"
          : "grid-cols-2 sm:grid-cols-[repeat(3,minmax(0,1fr))_auto]"
      }
    />
  );
}

function serialEstimateText(estimate: CollectionMetadataOutput["serialEstimate"]) {
  if (estimate === null) return null;
  if (estimate.max === null) return `≥ ${formatCount(estimate.min)}`;
  if (estimate.max === estimate.min) return `≈ ${formatCount(estimate.min)}`;
  return `${formatCount(estimate.min)}–${formatCount(estimate.max)}`;
}
