import { DownloadSimpleIcon, UploadSimpleIcon } from "@phosphor-icons/react";
import type { PublicList } from "@repo/api/schemas/list";
import {
  IMPORT_ROWS_MAX,
  type ImportProblem,
  type ImportResult,
} from "@repo/api/schemas/list-import";
import { useMutation } from "@tanstack/react-query";
import { type ReactNode, useId, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { FileUpload, FileUploadDropzone, FileUploadTrigger } from "@/components/ui/file-upload";
import { Spinner } from "@/components/ui/spinner";
import { SerialNo } from "@/features/objekt/objekt-label";
import { LineVersion } from "@/features/objekt/price-lines";
import { downloadFile } from "@/lib/download";
import { formatCount } from "@/lib/number";
import { orpc } from "@/lib/orpc";
import { refusalText } from "@/lib/refusal";
import { m } from "@/paraglide/messages";

import { useImportEntries } from "../actions";
import { askText, entriesAsk } from "../list-price";
import { type FileProblemReason, importRows, type ImportRowsResult } from "./import-rows";
import { readImportFile } from "./read-file";
import { importInput, pinToPreview } from "./save-rows";
import { templateCsv } from "./template";

const READ_TYPES = ".csv,.xlsx";
const EXPLAINED_TYPES = ".xls";
const ROWS_SHOWN = 200;

type ImportTarget = Pick<PublicList, "slug" | "listType" | "isProfileBind" | "currency">;
type ParsedFile = Extract<ImportRowsResult, { ok: true }>;
type Preview = { name: string; file: ParsedFile; result: ImportResult };

const REFUSALS = {
  type: m.list_import_refused_type,
  xls: m.list_import_refused_xls,
  size: m.list_import_refused_size,
  encoding: m.list_import_refused_encoding,
  damaged: m.list_import_refused_damaged,
  no_columns: m.list_import_refused_columns,
  too_many_rows: () => m.list_import_refused_rows({ max: formatCount(IMPORT_ROWS_MAX) }),
  empty: m.list_import_refused_empty,
};

const PROBLEMS: Record<FileProblemReason | ImportProblem, () => string> = {
  no_objekt: m.list_import_problem_no_objekt,
  bad_token: m.list_import_problem_token,
  bad_serial: m.list_import_problem_serial,
  bad_price: m.list_import_problem_price,
  bad_qyop: m.list_import_problem_qyop,
  bad_note: m.list_import_problem_note,
  bad_ratio: m.list_import_problem_ratio,
  bad_version: m.list_import_problem_version,
  unknown: m.list_import_problem_unknown,
  not_held: m.list_import_problem_not_held,
  not_transferable: m.list_import_problem_not_transferable,
  same_copy: m.list_import_problem_same_copy,
  over_limit: m.list_import_problem_over_limit,
  one_version: m.list_import_problem_one_version,
};

const NOTHING: ImportResult = { added: 0, onListRows: [], problems: [], pins: [] };

export function ImportListDialog({
  list,
  open,
  onOpenChange,
}: {
  list: ImportTarget;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display">{m.list_import_title()}</DialogTitle>
          <DialogDescription>{m.list_import_description()}</DialogDescription>
        </DialogHeader>
        <ImportBody list={list} onDone={() => onOpenChange(false)} />
      </DialogPopup>
    </Dialog>
  );
}

export function ImportListButton({ list }: { list: ImportTarget }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        {m.list_import_action()}
      </Button>
      <ImportListDialog list={list} open={open} onOpenChange={setOpen} />
    </>
  );
}

function useImportPreview(list: ImportTarget) {
  const { mutateAsync } = useMutation(orpc.list.importPreview.mutationOptions());
  const [state, setState] = useState<{
    checking: boolean;
    refusal: string | null;
    preview: Preview | null;
  }>({ checking: false, refusal: null, preview: null });

  const refuse = (refusal: string) => setState({ checking: false, refusal, preview: null });

  const read = async (file: File) => {
    setState({ checking: true, refusal: null, preview: null });
    const cells = await readImportFile(file).catch(() => null);
    if (cells === null) return refuse(m.list_import_refused_open());
    if (!cells.ok) return refuse(REFUSALS[cells.reason]());
    const parsed = importRows(cells.cells, list);
    if (!parsed.ok) return refuse(REFUSALS[parsed.reason]());
    try {
      const result =
        parsed.rows.length === 0 ? NOTHING : await mutateAsync(importInput(list.slug, parsed.rows));
      setState({
        checking: false,
        refusal: null,
        preview: { name: file.name, file: parsed, result },
      });
    } catch (error) {
      refuse(refusalText(error));
    }
  };

  return { ...state, read, refuse };
}

function ImportBody({ list, onDone }: { list: ImportTarget; onDone: () => void }) {
  const { checking, refusal, preview, read, refuse } = useImportPreview(list);
  const save = useImportEntries();

  return (
    <>
      <DialogPanel>
        <FileUpload
          accept={`${READ_TYPES},${EXPLAINED_TYPES}`}
          disabled={checking || save.isPending}
          value={[]}
          onValueChange={([file]) => {
            if (file) void read(file);
          }}
          onFileReject={(_file, reason) => {
            if (reason === "type") refuse(m.list_import_refused_type());
          }}
        >
          {preview ? (
            <PreviewPanel
              preview={preview}
              currency={list.currency ?? ""}
              wantList={list.listType === "want"}
            />
          ) : (
            <PickPanel list={list} checking={checking} />
          )}
          {/* mounted empty so a refusal, once it arrives, is announced */}
          <p role="alert" className="text-destructive-foreground text-sm text-pretty empty:sr-only">
            {refusal}
          </p>
        </FileUpload>
      </DialogPanel>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" disabled={save.isPending} />}>
          {m.common_modal_cancel()}
        </DialogClose>
        <Button
          disabled={!preview || (preview.result.added === 0 && !preview.result.repriced?.length)}
          loading={save.isPending}
          onClick={() => {
            if (!preview) return;
            save.mutate(importInput(list.slug, pinToPreview(preview.file.rows, preview.result)), {
              onSuccess: onDone,
            });
          }}
        >
          {m.list_import_action()}
        </Button>
      </DialogFooter>
    </>
  );
}

function PickPanel({ list, checking }: { list: ImportTarget; checking: boolean }) {
  return (
    <>
      <FileUploadDropzone className="hover:bg-muted/50 rounded-lg py-6">
        <div className="bg-background flex size-9 items-center justify-center rounded-full border">
          {checking ? (
            <Spinner className="size-4" />
          ) : (
            <UploadSimpleIcon aria-hidden className="size-4 opacity-72" />
          )}
        </div>
        <p role="status" className="text-sm font-medium text-balance">
          {checking ? m.list_import_checking() : m.list_import_choose()}
        </p>
        <p className="text-muted-foreground text-xs text-pretty">
          {m.list_import_limits({ max: formatCount(IMPORT_ROWS_MAX) })}
        </p>
      </FileUploadDropzone>
      <p className="text-muted-foreground text-sm text-pretty">{m.list_import_help()}</p>
      <Button
        variant="outline"
        size="sm"
        className="self-start"
        onClick={() =>
          downloadFile(
            new File([templateCsv(list)], "list-import-template.csv", { type: "text/csv" }),
          )
        }
      >
        <DownloadSimpleIcon />
        {m.list_import_template()}
      </Button>
    </>
  );
}

const takeDropzoneFocus = (node: HTMLElement | null) => node?.focus();

function PreviewPanel({
  preview: { name, file, result },
  currency,
  wantList,
}: {
  preview: Preview;
  currency: string;
  wantList: boolean;
}) {
  const { repriced = [], overruled = [] } = result;
  const labelOf = (row: number) => file.labels.get(row);
  const versions = new Map(file.rows.map(({ row, version }) => [row, version ?? null]));
  const serialGiven = new Set(
    file.rows.flatMap((row) => (row.serial === undefined ? [] : row.row)),
  );
  const chosen = result.pins.filter(({ row }) => !serialGiven.has(row));
  const problems = [...file.problems, ...result.problems].toSorted((a, b) => a.row - b.row);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <span className="min-w-0 truncate text-sm">{name}</span>
        <FileUploadTrigger size="sm">{m.list_import_other_file()}</FileUploadTrigger>
      </div>
      <div className="flex flex-col gap-1 text-sm">
        <p ref={takeDropzoneFocus} tabIndex={-1} className="font-medium outline-none">
          {result.added === 0 && repriced.length === 0
            ? m.actions_add_to_list_nothing()
            : m.list_import_to_add({ count: formatCount(result.added) })}
        </p>
        <ul className="text-muted-foreground flex flex-col gap-1 empty:hidden">
          {result.onListRows.length > 0 ? (
            <li>{m.list_import_on_list({ count: formatCount(result.onListRows.length) })}</li>
          ) : null}
          {file.ruleRows > 0 ? (
            <li>{m.list_import_rules({ count: formatCount(file.ruleRows) })}</li>
          ) : null}
          {file.unusedColumns.length > 0 ? (
            <li>{m.list_import_unused({ columns: file.unusedColumns.join(", ") })}</li>
          ) : null}
        </ul>
      </div>
      {problems.length > 0 ? (
        <RowSection
          title={m.list_import_left_out({ count: formatCount(problems.length) })}
          rows={problems}
          labelOf={labelOf}
          detail={({ reason }) => PROBLEMS[reason]()}
        />
      ) : null}
      {repriced.length > 0 ? (
        <RowSection
          title={m.list_import_repriced({ count: formatCount(repriced.length) })}
          hint={m.list_import_repriced_hint()}
          rows={repriced}
          labelOf={labelOf}
          detail={(ask) => (
            <>
              <LineVersion version={versions.get(ask.row) ?? null} />{" "}
              {askText(entriesAsk([ask]), currency, false).text}
              {ask.note ? ` · ${ask.note}` : null}
            </>
          )}
        />
      ) : null}
      {overruled.length > 0 ? (
        <RowSection
          title={(wantList ? m.list_import_overruled_note : m.list_import_overruled)({
            count: formatCount(overruled.length),
          })}
          hint={wantList ? m.list_import_overruled_note_hint() : m.list_import_overruled_hint()}
          rows={overruled.map((row) => ({ row }))}
          labelOf={labelOf}
        />
      ) : null}
      {chosen.length > 0 ? (
        <RowSection
          title={m.list_import_chosen({ count: formatCount(chosen.length) })}
          hint={m.list_import_chosen_hint()}
          rows={chosen}
          labelOf={labelOf}
          detail={({ serial, serialEstimated, reprint }) =>
            serial === null ? (
              m.offer_serial_unnumbered()
            ) : (
              <SerialNo serial={serial} estimated={serialEstimated} reprint={reprint} />
            )
          }
        />
      ) : null}
    </div>
  );
}

function RowSection<Row extends { row: number }>({
  title,
  hint,
  rows,
  labelOf,
  detail,
}: {
  title: string;
  hint?: string;
  rows: Row[];
  labelOf: (row: number) => string | undefined;
  detail?: (row: Row) => ReactNode;
}) {
  const titleId = useId();
  const [shown, setShown] = useState(ROWS_SHOWN);

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-1.5">
      <h3 id={titleId} className="text-sm font-medium">
        {title}
      </h3>
      {hint ? <p className="text-muted-foreground text-xs text-pretty">{hint}</p> : null}
      <ul className="divide-y rounded-lg border text-sm">
        {rows.slice(0, shown).map((row) => (
          <li key={row.row} className="flex flex-wrap gap-x-3 px-3 py-2">
            <span className="text-muted-foreground tabular-nums">
              {m.list_import_row({ row: String(row.row) })}
            </span>
            <span className="min-w-32 flex-1 break-words">{labelOf(row.row)}</span>
            <span className="text-muted-foreground">{detail?.(row)}</span>
          </li>
        ))}
      </ul>
      {rows.length > shown ? (
        <Button
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => setShown(shown + ROWS_SHOWN)}
        >
          {m.list_import_show_more({ count: formatCount(rows.length - shown) })}
        </Button>
      ) : null}
    </section>
  );
}
