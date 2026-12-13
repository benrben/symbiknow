// Test entry: renders the host-aware parts to static markup so a unit test can read what a person would see.
import { renderToStaticMarkup } from "react-dom/server";
import type { ReactNode } from "react";
import { HostContext, breadcrumbsFor, labelFor, nameFor, type HostOptions } from "../../shared/host";
import Sidebar from "../library/components/Sidebar";
import RecentNotes from "../library/components/RecentNotes";
import OrganizationPanel from "./OrganizationPanel";
import SectionNav from "./SectionNav";
import { RuleRows } from "../reader/components/RulesList";
import { parseRuleLines } from "../reader/rules";
import { groupNotes } from "../library/recentGroups";
import type { Doc } from "../../shared/api/client";
import { BRAIN_VIEWS } from "./types";

const wrap = (host: HostOptions, node: ReactNode) => renderToStaticMarkup(<HostContext.Provider value={host}>{node}</HostContext.Provider>);
const noop = () => undefined;

export { breadcrumbsFor, labelFor, nameFor, parseRuleLines, groupNotes, BRAIN_VIEWS };
export const sidebar = (host: HostOptions, folders: Record<string, number>, folder?: string) =>
  wrap(host, <Sidebar folders={folders} folder={folder} recent={false} total={3} status="Up to date" onChoose={noop} onDelete={noop} onEdit={noop} />);
export const organization = (host: HostOptions, folders: Record<string, number>) =>
  wrap(host, <OrganizationPanel folders={folders} total={3} onEdit={noop} onDelete={noop} onShow={noop} />);
export const nav = (host: HostOptions, view: "library" | "transfers", simple: boolean) =>
  wrap(host, <SectionNav view={view} onChange={noop} simple={simple} />);
export const recent = (host: HostOptions, docs: Doc[]) => wrap(host, <RecentNotes docs={docs} onOpen={noop} />);
export const rules = (host: HostOptions, doc: Doc, text: string) =>
  wrap(host, <RuleRows doc={doc} lines={parseRuleLines(text)} actions={host.ruleActions ?? []} />);
