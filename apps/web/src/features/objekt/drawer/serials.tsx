import {
  ArrowClockwiseIcon,
  CaretLeftIcon,
  CaretLineLeftIcon,
  CaretLineRightIcon,
  CaretRightIcon,
} from "@phosphor-icons/react";
import type { CollectionMetadataOutput, SerialsOutput } from "@repo/api/schemas/collections";
import { OBJEKT_VERSIONS } from "@repo/lib/reprint";
import type { UseQueryResult } from "@tanstack/react-query";
import { type ReactNode, useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { NumberField, NumberFieldGroup, NumberFieldInput } from "@/components/ui/number-field";
import { Skeleton } from "@/components/ui/skeleton";
import { SingleSelect } from "@/features/filters/single-select";
import { versionOptions } from "@/features/filters/version-filter";
import { LoadError } from "@/features/trade/load-error";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import {
  fittingSerials,
  SERIAL_STATUSES,
  type SerialStatus,
  type SerialVersion,
  tallySerials,
} from "./serial-filters";
import { type Stat, StatRow } from "./stat-row";

const STATUS_LABEL: Record<SerialStatus, () => string> = {
  all: m.filter_all,
  transferable: m.objekt_transferable,
  untransferable: m.objekt_not_transferable,
  kept: m.objekt_non_spin,
  spun: m.objekt_event_spun,
};

export function SerialsPanel({
  serial,
  lists,
  versioned,
  metadata,
  physical,
  loading,
  failed,
  onRetry,
  onSerialChange,
  children,
}: {
  serial: number | null;
  lists: SerialsOutput;
  versioned: boolean;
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
  const [status, setStatus] = useState<SerialStatus>("all");
  const [version, setVersion] = useState<SerialVersion>("all");
  const tallies = useMemo(() => tallySerials(lists), [lists]);
  const byStatus = useMemo(() => {
    const entries = SERIAL_STATUSES.map(
      (value) => [value, fittingSerials(tallies, value, version)] as const,
    );
    return Object.fromEntries(entries) as Record<SerialStatus, number[]>;
  }, [tallies, version]);
  const fitting = byStatus[status];
  const emptyVersions = useMemo(
    () => OBJEKT_VERSIONS.filter((value) => fittingSerials(tallies, status, value).length === 0),
    [tallies, status],
  );
  const position = serial === null ? 0 : fitting.indexOf(serial) + 1;
  const unfiltered = status === "all" && version === "all";

  const updateSerial = (mode: "first" | "prev" | "next" | "last") => {
    if (fitting.length === 0) return;
    const current = serial ?? 0;
    if (mode === "first") return onSerialChange(fitting[0] ?? current);
    if (mode === "last") return onSerialChange(fitting[fitting.length - 1] ?? current);
    if (mode === "prev") {
      const found = fitting.findLast((value) => value < current);
      if (found !== undefined) return onSerialChange(found);
      if (unfiltered) onSerialChange(current > 1 ? current - 1 : 1);
      return;
    }
    const found = fitting.find((value) => value > current);
    if (found !== undefined) return onSerialChange(found);
    if (unfiltered) onSerialChange(current + 1);
  };

  const changeFilters = (nextStatus: SerialStatus, nextVersion: SerialVersion) => {
    setStatus(nextStatus);
    setVersion(nextVersion);
    const list = fittingSerials(tallies, nextStatus, nextVersion);
    if (serial !== null && list.includes(serial)) return;
    const target = list.find((value) => value > (serial ?? 0)) ?? list[0];
    if (target !== undefined) onSerialChange(target);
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

          <div className="flex flex-wrap items-center gap-1.5">
            <SingleSelect<SerialStatus>
              label={m.objekt_serial_status()}
              options={SERIAL_STATUSES.map((value) => {
                const name = STATUS_LABEL[value]();
                if (value === "all") return { value, label: name };
                const count = byStatus[value].length;
                return {
                  value,
                  label: `${name} (${formatCount(count)})`,
                  text: name,
                  disabled: count === 0 && status !== value,
                };
              })}
              value={status}
              defaultValue="all"
              onChange={(next) => changeFilters(next, version)}
            />
            {versioned && (
              <SingleSelect<SerialVersion>
                label={m.filter_version()}
                options={versionOptions().map((option) => ({
                  ...option,
                  disabled:
                    option.value !== version &&
                    emptyVersions.some((value) => value === option.value),
                }))}
                value={version}
                defaultValue="all"
                onChange={(next) => changeFilters(status, next)}
              />
            )}
            <p aria-live="polite" className="text-muted-foreground ms-auto text-xs tabular-nums">
              {position > 0
                ? m.offer_side_count({
                    count: formatCount(position),
                    max: formatCount(fitting.length),
                  })
                : fitting.length === 1
                  ? m.objekt_serial_count_one()
                  : m.objekt_serial_count({ count: formatCount(fitting.length) })}
            </p>
          </div>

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
