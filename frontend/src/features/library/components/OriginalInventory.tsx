import { useEffect, useState } from "react";
import { usePathLabels } from "../../../shared/host";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import {
  api,
  indexingLabel,
  waitForJob,
  type Doc,
  type Job,
  type InventoryPage as Page,
  type TaxonomyFacet as Facet,
  type TaxonomyPage as Taxonomy,
} from "../../../shared/api/client";
import "./audit-clarity.css";
import { useT, type WordKey } from "../../../shared/words";
import { usePortalContainer } from "../../../shared/root";

const dimensions = ["project", "folder", "topic", "status"] as const;
const names = {
  project: "projects",
  folder: "folders",
  topic: "topics",
  status: "statuses",
};

async function read<T>(path: string, signal: AbortSignal): Promise<T> {
  const reply = await api<T | Job<T>>(path, undefined, signal);
  return reply && typeof reply === "object" && "job_id" in reply
    ? await waitForJob(reply as Job<T>, signal)
    : (reply as T);
}

export default function OriginalInventory(p: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpen: (doc: Doc) => void;
}) {
  const t = useT();
  const paths = usePathLabels();
  const portalContainer = usePortalContainer();
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [cursor, setCursor] = useState<string>();
  const [page, setPage] = useState<Page>();
  const [facets, setFacets] = useState<Facet[]>([]);
  const [facetCursor, setFacetCursor] = useState<string>();
  const [nextFacet, setNextFacet] = useState<string>();
  const [error, setError] = useState("");
  const [taxonomyError, setTaxonomyError] = useState("");
  const [loading, setLoading] = useState(false);
  const [facetLoading, setFacetLoading] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!p.open) {
      setCursor(undefined);
      setFacetCursor(undefined);
      setNextFacet(undefined);
      setFacets([]);
      setPage(undefined);
    }
  }, [p.open]);
  useEffect(() => {
    if (!p.open) return;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setPage(undefined);
    const query = new URLSearchParams({ limit: "50", ...filters });
    if (cursor) query.set("cursor", cursor);
    read<Page>("catalog?" + query, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setPage(result);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [p.open, filters, cursor, retry]);
  useEffect(() => {
    if (!p.open) return;
    const controller = new AbortController();
    setTaxonomyError("");
    setFacetLoading(true);
    read<Taxonomy>(
      "taxonomy?limit=100" +
        (facetCursor ? "&cursor=" + encodeURIComponent(facetCursor) : ""),
      controller.signal,
    )
      .then((result) => {
        if (controller.signal.aborted) return;
        setFacets((old) =>
          facetCursor ? [...old, ...result.items] : result.items,
        );
        setNextFacet(result.next_cursor || undefined);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setTaxonomyError(e.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setFacetLoading(false);
      });
    return () => controller.abort();
  }, [p.open, facetCursor, retry]);
  function change(key: string, value: string) {
    setCursor(undefined);
    setFilters((old) => {
      const next = { ...old };
      if (value === "*") delete next[key];
      else next[key] = value;
      return next;
    });
  }
  function restart() {
    setCursor(undefined);
    setFacetCursor(undefined);
    setRetry((n) => n + 1);
  }
  return (
    <Dialog.Root open={p.open} onOpenChange={p.onOpenChange}>
      <Dialog.Portal container={portalContainer}>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className="reset-dialog original-inventory">
          <header>
            <div>
              <Dialog.Title>{t("originalInventory.browseAllOriginals")}</Dialog.Title>
              <Dialog.Description>
                {t("originalInventory.everySavedCurrentOriginalIncluding")}</Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button className="icon" aria-label={t("originalInventory.closeOriginalInventory")}>
                <X size={18} />
              </button>
            </Dialog.Close>
          </header>
          <p className="field-help">
            {t("originalInventory.projectIsOwnershipFolderIs")}</p>
          <div className="inventory-filters">
            {dimensions.map((dimension) => (
              <label key={dimension}>
                {dimension === "status"
                  ? t("originalInventory.searchStatus")
                  : t(("originalInventory.dimension." + dimension) as WordKey)}
                <select
                  aria-label={t("originalInventory.inventoryDimension", { name: t(("originalInventory.dimension." + dimension) as WordKey) })}
                  value={filters[dimension] ?? "*"}
                  onChange={(event) => change(dimension, event.target.value)}
                >
                  <option value="*">{t("originalInventory.allOfDimension", { name: t(("originalInventory.dimensionPlural." + dimension) as WordKey) })}</option>
                  {dimension === "folder" && <option value="">{t("originalInventory.unfiled")}</option>}
                  {facets
                    .filter(
                      (f) =>
                        f.dimension === names[dimension] &&
                        (dimension !== "folder" || f.id),
                    )
                    .map((f) => (
                      <option key={f.id} value={f.id}>
                        {(dimension === "folder" && f.id ? paths.label(f.id) : f.name) || t("originalInventory.unassigned")} ({f.count})
                      </option>
                    ))}
                </select>
              </label>
            ))}
          </div>
          {facetLoading && <p role="status">{t("originalInventory.loadingFilterChoices")}</p>}
          <p className="field-help">
            {t("originalInventory.filterCountsDescribeTheWhole")}</p>
          {nextFacet && (
            <button onClick={() => setFacetCursor(nextFacet)}>
              {t("originalInventory.loadMoreFilterChoices")}</button>
          )}
          {taxonomyError && (
            <p role="alert">
              {t("originalInventory.filterChoices")}{" "}{taxonomyError}{" "}
              <button onClick={restart}>{t("originalInventory.refreshChoices")}</button>
            </p>
          )}
          <div className="inventory-controls">
            <button
              onClick={() => {
                setFilters({});
                setCursor(undefined);
              }}
            >
              {t("originalInventory.clearInventoryFilters")}</button>
            <button onClick={restart}>{t("originalInventory.refreshInventory")}</button>
          </div>
          {loading && <p role="status">{t("originalInventory.loadingSavedOriginals")}</p>}
          {error && (
            <p role="alert">
              {error} <button onClick={restart}>{t("originalInventory.restartInventory")}</button>
            </p>
          )}
          {page && (
            <>
              <p role="status">
                {t(Object.keys(filters).length ? "originalInventory.summaryFiltered" : "originalInventory.summary", { total: page.total_originals ?? 0, shown: page.documents.length })}
              </p>
              {!page.documents.length && (
                <p>
                  {page.has_more
                    ? t("originalInventory.noMatchesInThisPart")
                    : t("originalInventory.noOriginalsMatchTheseFilters")}
                </p>
              )}
              <ul className="inventory-results">
                {page.documents.map((doc) => (
                  <li key={doc.document_id}>
                    <button
                      className="inventory-open"
                      title={doc.filename}
                      onClick={() => {
                        p.onOpenChange(false);
                        p.onOpen({ ...doc, status: doc.indexing_status });
                      }}
                    >
                      <strong>{doc.filename}</strong>
                      <span>
                        {doc.version},{" "}
                        {doc.indexing_status === "indexed" && !doc.searchable
                          ? t("originalInventory.storedCurrentVersionNotReady")
                          : indexingLabel(doc.indexing_status, t)}
                      </span>
                    </button>
                    <p className="inventory-meta">
                      <span>{t("originalInventory.project")}{" "}{doc.project?.name || t("originalInventory.unassigned")}</span>{" "}
                      <span>{t("originalInventory.folder")}{" "}{doc.folder ? paths.label(doc.folder) : t("originalInventory.unfiled")}</span>{" "}
                      <span>{t("originalInventory.topics")}{" "}{doc.topics.join(", ") || t("originalInventory.none")}</span>
                    </p>
                    {doc.indexing_error && <p>{doc.indexing_error}</p>}
                  </li>
                ))}
              </ul>
              <div className="inventory-controls">
                {cursor && (
                  <button onClick={() => setCursor(undefined)}>
                    {t("originalInventory.firstPage")}</button>
                )}
                {page.has_more && (
                  <button
                    onClick={() => setCursor(page.next_cursor || undefined)}
                  >
                    {t("originalInventory.nextOriginals")}</button>
                )}
              </div>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
