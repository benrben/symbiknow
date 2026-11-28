import { createElement } from "react";
import { Library, Inbox, FileText, GitBranch, Link2, Quote, Map, LayoutGrid, FolderTree, Layers, type LucideProps } from "lucide-react";

type IconProps = LucideProps & { size?: number };
const make = (Icon: typeof Library) => ({ size = 20, className = "", ...props }: IconProps) =>
  createElement(Icon, { size, className, "aria-hidden": true, ...props });

// The same names the original app's icon set exports, drawn with neutral stroke icons.
export const LibraryIcon = make(Library);
export const UnfiledIcon = make(Inbox);
export const DocumentIcon = make(FileText);
export const VersionsIcon = make(GitBranch);
export const ConnectionsIcon = make(Link2);
export const EvidenceIcon = make(Quote);
export const MapIcon = make(Map);
export const OverviewIcon = make(LayoutGrid);
export const OrganizeIcon = make(FolderTree);
export const CardsIcon = make(Layers);
export const ReviewIcon = make(FileText);
