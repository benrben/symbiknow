import { useEffect, useRef, useState, type MouseEvent } from "react";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { Image as ImageIcon, MoreHorizontal, ArrowUp, ArrowDown, CheckSquare, Eye, ExternalLink, Download, FilePlus2, FolderInput, History, Trash2 } from "lucide-react";
import { DocumentIcon as FileText } from "../../../shared/components/KnowledgeIcons";
import {
  api,
  title,
  kind,
  formatLabel,
  fileUrl,
  downloadOriginal,
  type Doc,
} from "../../../shared/api/client";
import ContentCard from "./ContentCard";
import { AnswerMark } from "../../search/components/AnswerMark";
import "./file-list.css";
export type SelectionEvent = Pick<
  MouseEvent,
  "metaKey" | "ctrlKey" | "shiftKey"
>;
export default function FileList(p: {
  docs: Doc[];
  selectedIds: string[];
  onSelect: (d: Doc, e?: SelectionEvent) => void;
  onOpen: (d: Doc, origin?: HTMLElement) => void;
  onEvidence: (d: Doc) => void;
  onQuickLook?: (d: Doc) => void;
  search?: boolean;
  query?: string;
  evaluate?: boolean;
  layout: "list" | "grid";
  scope?: string;
  sort: string;
  descending: boolean;
  onSort: (s: string) => void;
  onMove: (d: Doc[]) => void;
  onUpdate: (d: Doc) => void;
  onVersions: (d: Doc) => void;
  onDelete: (d: Doc) => void;
}) {
  const [context, setContext] = useState("");
  const hoverRead = useRef<{ timer: ReturnType<typeof setTimeout>; controller: AbortController } | undefined>(undefined);
  const cancelHover = () => {
    if (!hoverRead.current) return;
    clearTimeout(hoverRead.current.timer);
    hoverRead.current.controller.abort();
    hoverRead.current = undefined;
  };
  useEffect(() => cancelHover, []);
  const actions = (d: Doc) => (
    <Menu.Root
      open={context === d.document_id}
      onOpenChange={(o) => setContext(o ? d.document_id : "")}
    >
      <Menu.Trigger asChild>
        <button
          className="icon row-menu"
          aria-label={"File actions for " + d.filename}
          title="File actions"
        >
          <MoreHorizontal size={16} />
        </button>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content className="menu" align="end">
          <Menu.Item onSelect={() => p.onOpen(d)}>
            <ExternalLink size={14} aria-hidden="true" /> Open
          </Menu.Item>
          <Menu.Item asChild>
            <a href={fileUrl(d, true)} onClick={e => { e.preventDefault(); void downloadOriginal(d); }}><Download size={14} aria-hidden="true" /> Download</a>
          </Menu.Item>
          <Menu.Separator className="menu-separator" />
          <Menu.Item onSelect={() => p.onUpdate(d)}><FilePlus2 size={14} aria-hidden="true" /> Update version…</Menu.Item>
          <Menu.Item onSelect={() => p.onMove([d])}>
            <FolderInput size={14} aria-hidden="true" /> Move to…
          </Menu.Item>
          <Menu.Item onSelect={() => p.onVersions(d)}><History size={14} aria-hidden="true" /> View versions</Menu.Item>
          <Menu.Separator className="menu-separator" />
          <Menu.Item className="menu-danger" onSelect={() => p.onDelete(d)}>
            <Trash2 size={14} aria-hidden="true" /> Delete document…
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
  const table = p.layout === "list";
  const folderLabel = (d: Doc) => {
    const path = d.folder || "";
    if (!path) return "Unfiled";
    if (p.scope && path.startsWith(p.scope + " / "))
      return path.slice(p.scope.length + 3).split(" / ")[0];
    if (path === p.scope) return "This folder";
    return path;
  };
  const searchStatus = (d: Doc) => {
    switch (d.status?.trim().toLowerCase()) {
      case "indexed": return "Search ready";
      case "pending":
      case "queued": return "Search queued";
      case "indexing":
      case "processing": return "Indexing";
      case "unsupported": return "Search unsupported";
      case "failed": return "Indexing failed";
      case "empty": return "No extracted text";
      case "disabled": return "Search disabled";
      case undefined:
      case "": return "Search status not reported";
      default: return "Search status unknown";
    }
  };
  const organizationStatus = (d: Doc) => {
    switch (d.organization_status) {
      case undefined:
      case "":
      case "evaluated": return "";
      case "not_evaluated": return "Not placed in a folder yet";
      default: return `Organization ${d.organization_status.replaceAll("_", " ")}`;
    }
  };
  const answers = (d: Doc) => p.search && p.evaluate && d.answer_check?.status === "answers" ? "Answers the question" : "";
  const fileButton = (d: Doc) => (
    <button
      className="file-select"
      aria-label={"Select " + d.filename}
      aria-description={["Original saved", searchStatus(d), organizationStatus(d), answers(d)].filter(Boolean).join(" · ")}
      title={d.filename}
      aria-pressed={p.selectedIds.includes(d.document_id)}
      onClick={(e) => p.onSelect(d, e)}
      onDoubleClick={(event) => p.onOpen(d, event.currentTarget)}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          p.onOpen(d, e.currentTarget);
        }
        if (e.key === " ") {
          e.preventDefault();
          p.onSelect(d);
          (p.onQuickLook || p.onOpen)(d);
        }
      }}
    >
      {!table ? null : p.selectedIds.includes(d.document_id) ? (
        <CheckSquare size={15} className="type-icon" />
      ) : kind(d) === "Image" ? (
        <ImageIcon size={15} className="type-icon image" />
      ) : (
        <FileText size={16} className={"type-icon " + kind(d).toLowerCase()} />
      )}
      <span className="file-description">
        <strong title={d.filename}>{table ? d.filename : title(d)}</strong>
      </span>
    </button>
  );
  const fileStatus = (d: Doc) => (
      <span className="file-description file-readiness-meta">
        <small className="file-readiness" data-state={searchStatus(d) === "Search ready" ? "ready" : "attention"} title={`Original saved · ${searchStatus(d)}`}>
          <span>Original saved</span>
          <span aria-hidden="true">·</span>
          <span>{searchStatus(d)}</span>
        </small>
        {organizationStatus(d) && <small className="file-organization-status" data-state="waiting">{organizationStatus(d)}</small>}
        {p.search && p.evaluate && <AnswerMark doc={d} onEvidence={() => p.onEvidence(d)} />}
      </span>
  );
  const date = (d: Doc) => (
    <time
      dateTime={d.created_at || undefined}
      title={
        d.created_at
          ? "Latest saved version: " + new Date(d.created_at).toLocaleString()
          : "Timestamp unavailable"
      }
    >
      {d.created_at
        ? new Date(d.created_at).toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
          })
        : "—"}
    </time>
  );
  const rowEvents = (d: Doc) => ({
    onPointerEnter: () => {
      cancelHover();
      const controller = new AbortController();
      // Moving through rows is not an intent to read every original. Keep one
      // short hover prefetch and share its request with an actual reader open.
      const timer = setTimeout(() => {
        void api("document?id=" + d.document_id + "&version=" + d.version + "&section=summary", undefined, controller.signal).catch(() => {});
      }, 200);
      hoverRead.current = { timer, controller };
    },
    onPointerLeave: cancelHover,
    onClick: (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest("button,a")) p.onSelect(d, e);
    },
    onDoubleClick: (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest("button,a")) p.onOpen(d);
    },
    onContextMenu: (e: MouseEvent) => {
      e.preventDefault();
      setContext(d.document_id);
    },
  });
  if (table)
    return (
      <table
        className={
          "file-list file-table " +
          (p.search ? "results-list search-table" : "")
        }
        aria-label={p.search ? "Search results" : "Files"}
      >
        <colgroup>
          <col className="name-column" />
          <col className="folder-column" />
          <col className="type-column" />
          <col className="version-column" />
          <col className="date-column" />
          <col className="actions-column" />
        </colgroup>
        <thead>
          <tr className="file-columns">
            {[
              ["filename", "Name"],
              ["folder", "Folder"],
              ["type", "Type"],
              ["version", "Version"],
              ["date", "Modified"],
            ].map(([field, name]) => {
              const sortable = ["filename", "type", "date"].includes(field);
              return (
                <th
                  key={field}
                  className={field + "-cell"}
                  scope="col"
                  aria-sort={
                    sortable
                      ? p.sort === field
                        ? p.descending
                          ? "descending"
                          : "ascending"
                        : "none"
                      : undefined
                  }
                >
                  {sortable ? (
                    <button
                      onClick={() => p.onSort(field)}
                      aria-label={"Sort by " + name}
                    >
                      {name}
                      {p.sort === field &&
                        (p.descending ? (
                          <ArrowDown size={12} />
                        ) : (
                          <ArrowUp size={12} />
                        ))}
                    </button>
                  ) : (
                    name
                  )}
                </th>
              );
            })}
            <th scope="col">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {p.docs.map((d) => (
            <tr
              key={d.document_id}
              data-document-id={d.document_id}
              style={{ contentVisibility: "auto", containIntrinsicSize: "auto 52px" }}
              className={
                "file-row " +
                (p.selectedIds.includes(d.document_id) ? "selected" : "")
              }
              aria-selected={p.selectedIds.includes(d.document_id)}
              {...rowEvents(d)}
            >
              <td>{fileButton(d)}{fileStatus(d)}{p.search && <div className="search-row-excerpt"><ContentCard doc={d} search evaluate={p.evaluate} query={p.query} compactPreview /></div>}</td>
              <td className="folder-cell">
                <span className="file-folder" title={d.folder}>
                  {folderLabel(d)}
                </span>
              </td>
              <td className="type-cell">
                {kind(d) === "Markdown" ? "MD" : kind(d)}
              </td>
              <td className="version-cell">{d.version}</td>
              <td className="date-cell">{date(d)}</td>
              <td className="actions-cell">
                <button className="row-open" aria-label={"Open " + d.filename} title="Open" onClick={(e) => p.onOpen(d, e.currentTarget)}>Open</button>
                {actions(d)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  return (
    <div
      className={"file-grid " + (p.search ? "results-list" : "")}
      aria-label={p.search ? "Search results" : "Files"}
    >
      {p.docs.map((d) => (
        <div
          key={d.document_id}
          data-document-id={d.document_id}
          style={{ contentVisibility: "auto", containIntrinsicSize: "auto 320px" }}
          className={
            "file-row grid-file " +
            (p.selectedIds.includes(d.document_id) ? "selected" : "")
          }
          {...rowEvents(d)}
        >
          {fileButton(d)}
          {fileStatus(d)}
          <>
            <ContentCard
              doc={d}
              search={!!p.search}
              evaluate={p.evaluate}
              query={p.query}
              compactPreview
            />
            <span className="file-card-meta">
              <span title={d.folder || "Unfiled"}>
                {formatLabel(d)} · {folderLabel(d)}
              </span>
              <span>{d.version}</span>
            </span>
          </>
          <button
            className="card-preview-action"
            aria-label={`Preview ${title(d)}`}
            onClick={(event) => p.onOpen(d, event.currentTarget)}
          >
            <Eye size={14} />
            Preview
          </button>
          {actions(d)}
        </div>
      ))}
    </div>
  );
}
