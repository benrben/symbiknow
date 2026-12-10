import { createContext, useContext } from "react";

/** One rule line of a rules file, as the host's action receives it. */
export type BrainRule = {
  /** The sentence, without its date and without the machine marker after it. */
  text: string;
  /** "2026-11-28" when the line has one. */
  date?: string;
  /** Who wrote it, from the line's marker ("person", an agent's name); empty when unmarked. */
  by?: string;
  /** The job named in the marker; empty when none. */
  job?: string;
  /** The file the line is in. */
  document_id: string;
  version: string;
  filename: string;
  /** The folder that file sits in, as the brain stores it (not the host's label for it). */
  folder: string;
};

/** A button the host adds to each rule line (for example "Make it a Check"). */
export type RuleAction = { label: string; onSelect: (rule: BrainRule) => void };

/** What a host may change about how the screens show things. Every field is optional; a screen without a host shows the brain's own words and paths. */
export type HostOptions = {
  /** The label for a folder path such as "Organizations / solo / Factories / poems". Called for every folder shown. */
  pathLabels?: (folder: string) => string;
  /** Actions on each rule line; with at least one, rules files show their lines as a list with these actions. */
  ruleActions?: readonly RuleAction[];
  /** Which files are rules files. Default: a file named "preferences.md". */
  isRulesFile?: (doc: { filename: string; folder?: string }) => boolean;
  /** Show the simple home: search and recent notes grouped by one heading each; the rarer screens sit under "More". */
  simpleView?: boolean;
  /** The heading a recent note is grouped under; default is its own folder. */
  noteGroup?: (folder: string) => string;
};

export const SEPARATOR = " / ";
export const defaultIsRulesFile = (doc: { filename: string }) => doc.filename.toLowerCase() === "preferences.md";

export const HostContext = createContext<HostOptions>({});
export const useHost = () => useContext(HostContext);

/** The label to print for a folder path. Never throws and never returns nothing for a real folder. */
export function labelFor(host: HostOptions, folder: string): string {
  if (!folder || !host.pathLabels) return folder;
  try {
    const label = host.pathLabels(folder);
    return typeof label === "string" && label ? label : folder;
  } catch {
    return folder;
  }
}
/** The last part of the label for a folder path: the name a tree row or breadcrumb shows. */
export function nameFor(host: HostOptions, folder: string): string {
  // An empty last part (a label ending in " / ") would print nothing: keep the stored part then.
  return labelFor(host, folder).split(SEPARATOR).at(-1) || folder.split(SEPARATOR).at(-1) || "";
}

/**
 * One crumb per level of a folder path. Without `pathLabels` every level is a crumb, even when two levels share a name
 * ("Projects / Notes / Notes"). With it, a level whose FULL label equals the one above it (a host showing a prefix shorter)
 * becomes one crumb, the deepest.
 */
export function breadcrumbsFor(host: HostOptions, folder: string): { path: string; name: string }[] {
  const parts = folder ? folder.split(SEPARATOR) : [];
  const out: { path: string; name: string }[] = [];
  for (let i = 0; i < parts.length; i++) {
    const path = parts.slice(0, i + 1).join(SEPARATOR);
    const last = out[out.length - 1];
    if (host.pathLabels && last && labelFor(host, last.path) === labelFor(host, path)) out.pop();
    out.push({ path, name: nameFor(host, path) });
  }
  return out;
}

/** `label(path)` for the whole path, `name(path)` for its last part. Identity without a host. */
export function usePathLabels() {
  const host = useHost();
  return { label: (folder: string) => labelFor(host, folder), name: (folder: string) => nameFor(host, folder) };
}
