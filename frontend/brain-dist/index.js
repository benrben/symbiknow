var Zl = (e) => {
  throw TypeError(e);
};
var ec = (e, t, n) => t.has(e) || Zl("Cannot " + n);
var dt = (e, t, n) => (ec(e, t, "read from private field"), n ? n.call(e) : t.get(e)), tc = (e, t, n) => t.has(e) ? Zl("Cannot add the same private member more than once") : t instanceof WeakSet ? t.add(e) : t.set(e, n), Ca = (e, t, n, r) => (ec(e, t, "write to private field"), r ? r.call(e, n) : t.set(e, n), n);
import { jsx as d, jsxs as b, Fragment as Ye } from "react/jsx-runtime";
import * as C from "react";
import { createContext as Xu, useContext as Yo, useMemo as Yr, createElement as Hi, useSyncExternalStore as _p, forwardRef as Qu, useId as sn, useState as F, useRef as ue, useEffect as Z, useLayoutEffect as Ep, useCallback as Vn, lazy as Ju, Suspense as Zu, Component as Tp, Children as Ap } from "react";
import * as Ks from "react-dom";
const ed = '(function(){"use strict";function H(e){return e instanceof Uint8Array||ArrayBuffer.isView(e)&&e.constructor.name==="Uint8Array"}function L(e,t,n=""){const s=H(e),i=e?.length;if(!s||t!==void 0){const r=n&&`"${n}" `,c="",a=s?`length=${i}`:`type=${typeof e}`;throw new Error(r+"expected Uint8Array"+c+", got "+a)}return e}function A(e,t=!0){if(e.destroyed)throw new Error("Hash instance has been destroyed");if(t&&e.finished)throw new Error("Hash#digest() has already been called")}function m(e,t){L(e,void 0,"digestInto() output");const n=t.outputLen;if(e.length<n)throw new Error(\'"digestInto() output" expected to be of length >=\'+n)}function g(...e){for(let t=0;t<e.length;t++)e[t].fill(0)}function y(e){return new DataView(e.buffer,e.byteOffset,e.byteLength)}function h(e,t){return e<<32-t|e>>>t}function U(e,t={}){const n=(i,f)=>e(f).update(i).digest(),s=e(void 0);return n.outputLen=s.outputLen,n.blockLen=s.blockLen,n.create=i=>e(i),Object.assign(n,t),Object.freeze(n)}const B=e=>({oid:Uint8Array.from([6,9,96,134,72,1,101,3,4,2,e])});function _(e,t,n){return e&t^~e&n}function I(e,t,n){return e&t^e&n^t&n}class S{blockLen;outputLen;padOffset;isLE;buffer;view;finished=!1;length=0;pos=0;destroyed=!1;constructor(t,n,s,i){this.blockLen=t,this.outputLen=n,this.padOffset=s,this.isLE=i,this.buffer=new Uint8Array(t),this.view=y(this.buffer)}update(t){A(this),L(t);const{view:n,buffer:s,blockLen:i}=this,f=t.length;for(let r=0;r<f;){const c=Math.min(i-this.pos,f-r);if(c===i){const a=y(t);for(;i<=f-r;r+=i)this.process(a,r);continue}s.set(t.subarray(r,r+c),this.pos),this.pos+=c,r+=c,this.pos===i&&(this.process(n,0),this.pos=0)}return this.length+=t.length,this.roundClean(),this}digestInto(t){A(this),m(t,this),this.finished=!0;const{buffer:n,view:s,blockLen:i,isLE:f}=this;let{pos:r}=this;n[r++]=128,g(this.buffer.subarray(r)),this.padOffset>i-r&&(this.process(s,0),r=0);for(let o=r;o<i;o++)n[o]=0;s.setBigUint64(i-8,BigInt(this.length*8),f),this.process(s,0);const c=y(t),a=this.outputLen;if(a%4)throw new Error("_sha2: outputLen must be aligned to 32bit");const x=a/4,d=this.get();if(x>d.length)throw new Error("_sha2: outputLen bigger than state");for(let o=0;o<x;o++)c.setUint32(4*o,d[o],f)}digest(){const{buffer:t,outputLen:n}=this;this.digestInto(t);const s=t.slice(0,n);return this.destroy(),s}_cloneInto(t){t||=new this.constructor,t.set(...this.get());const{blockLen:n,buffer:s,length:i,finished:f,destroyed:r,pos:c}=this;return t.destroyed=r,t.finished=f,t.length=i,t.pos=c,i%n&&t.buffer.set(s),t}clone(){return this._cloneInto()}}const u=Uint32Array.from([1779033703,3144134277,1013904242,2773480762,1359893119,2600822924,528734635,1541459225]),k=Uint32Array.from([1116352408,1899447441,3049323471,3921009573,961987163,1508970993,2453635748,2870763221,3624381080,310598401,607225278,1426881987,1925078388,2162078206,2614888103,3248222580,3835390401,4022224774,264347078,604807628,770255983,1249150122,1555081692,1996064986,2554220882,2821834349,2952996808,3210313671,3336571891,3584528711,113926993,338241895,666307205,773529912,1294757372,1396182291,1695183700,1986661051,2177026350,2456956037,2730485921,2820302411,3259730800,3345764771,3516065817,3600352804,4094571909,275423344,430227734,506948616,659060556,883997877,958139571,1322822218,1537002063,1747873779,1955562222,2024104815,2227730452,2361852424,2428436474,2756734187,3204031479,3329325298]),b=new Uint32Array(64);class C extends S{constructor(t){super(64,t,8,!1)}get(){const{A:t,B:n,C:s,D:i,E:f,F:r,G:c,H:a}=this;return[t,n,s,i,f,r,c,a]}set(t,n,s,i,f,r,c,a){this.A=t|0,this.B=n|0,this.C=s|0,this.D=i|0,this.E=f|0,this.F=r|0,this.G=c|0,this.H=a|0}process(t,n){for(let o=0;o<16;o++,n+=4)b[o]=t.getUint32(n,!1);for(let o=16;o<64;o++){const p=b[o-15],l=b[o-2],E=h(p,7)^h(p,18)^p>>>3,w=h(l,17)^h(l,19)^l>>>10;b[o]=w+b[o-7]+E+b[o-16]|0}let{A:s,B:i,C:f,D:r,E:c,F:a,G:x,H:d}=this;for(let o=0;o<64;o++){const p=h(c,6)^h(c,11)^h(c,25),l=d+p+_(c,a,x)+k[o]+b[o]|0,w=(h(s,2)^h(s,13)^h(s,22))+I(s,i,f)|0;d=x,x=a,a=c,c=r+l|0,r=f,f=i,i=s,s=l+w|0}s=s+this.A|0,i=i+this.B|0,f=f+this.C|0,r=r+this.D|0,c=c+this.E|0,a=a+this.F|0,x=x+this.G|0,d=d+this.H|0,this.set(s,i,f,r,c,a,x,d)}roundClean(){g(b)}destroy(){this.set(0,0,0,0,0,0,0,0),g(this.buffer)}}class D extends C{A=u[0]|0;B=u[1]|0;C=u[2]|0;D=u[3]|0;E=u[4]|0;F=u[5]|0;G=u[6]|0;H=u[7]|0;constructor(){super(32)}}const O=U(()=>new D,B(1));self.onmessage=async({data:e})=>{try{const t=O.create();for(let s=0;s<e.size;s+=1024*1024)t.update(new Uint8Array(await e.slice(s,s+1024*1024).arrayBuffer()));const n=Array.from(t.digest(),s=>s.toString(16).padStart(2,"0")).join("");self.postMessage({digest:n})}catch(t){self.postMessage({error:String(t)})}}})();\n', nc = typeof self < "u" && self.Blob && new Blob(["(self.URL || self.webkitURL).revokeObjectURL(self.location.href);", ed], { type: "text/javascript;charset=utf-8" });
function Np(e) {
  let t;
  try {
    if (t = nc && (self.URL || self.webkitURL).createObjectURL(nc), !t) throw "";
    const n = new Worker(t, {
      name: e?.name
    });
    return n.addEventListener("error", () => {
      (self.URL || self.webkitURL).revokeObjectURL(t);
    }), n;
  } catch {
    return new Worker(
      "data:text/javascript;charset=utf-8," + encodeURIComponent(ed),
      {
        name: e?.name
      }
    );
  }
}
const ti = {
  apiBase: "/brain-api",
  writeHeaders: {},
  storagePrefix: "brain.v1",
  // The worker travels inside the bundle, so it needs no file path from the host's bundler.
  createHashWorker: () => new Np()
}, ni = (e) => `${ti.apiBase}/${e}`;
function td(e) {
  return /^\/api\//.test(e) ? ni(e.slice(5)) : e;
}
function Pp(e) {
  ti.apiBase = e.replace(/\/+$/, "");
}
const Xs = Xu(null), Jn = () => Yo(Xs) ?? void 0;
function Dp(e) {
  const t = Yo(Xs) ?? document.documentElement, n = getComputedStyle(t);
  return Object.fromEntries(e.map((r) => [r, n.getPropertyValue(r).trim()]));
}
const Rp = {
  "answerMark.answersTheQuestion": "Answers the question",
  "answerMark.viewThePassageIn": "Answers the question: view the passage in {name}",
  "app.failed": "Something went wrong while showing this screen.",
  "app.retry": "Try again",
  "askAnswer.aFileInYourLibrary": "a file in your library",
  "askAnswer.answer": "Answer",
  "askAnswer.answerFound": "Answer found",
  "askAnswer.in": "In",
  "askAnswer.noPassageInTheFiles": "No passage in the files below states it. These are the closest files.",
  "askAnswer.notFoundInYourFiles": "Not found in your files",
  "askAnswer.openInReader": "Open in reader",
  "brainShell.askFindsTheBestPassages": "Ask finds the best passages and checks them on this computer. Open Evidence to read the passage.",
  "brainShell.askSemanticLocalCheck": "Ask · Semantic + local check",
  "brainShell.backToBrowsing": "Back to browsing",
  "brainShell.browse": "Browse",
  "brainShell.browseAllOriginals": "Browse all originals",
  "brainShell.cards": "Cards",
  "brainShell.clearFilters": "Clear filters",
  "brainShell.clearScope": "Clear scope",
  "brainShell.clearSelection": "Clear selection",
  "brainShell.clearTheGroupFilterTo": "Clear the group filter to see files in this scope.",
  "brainShell.comfortable": "Comfortable",
  "brainShell.compact": "Compact",
  "brainShell.currentSearchRequest": "Current search request:",
  "brainShell.dismissFolderNotice": "Dismiss folder notice",
  "brainShell.displayDensity": "Display density",
  "brainShell.downloadSelected": "Download selected",
  "brainShell.dropFilesToImport": "Drop files to import",
  "brainShell.fileLayout": "File layout",
  "brainShell.findingUsefulEvidence": "Finding useful evidence…",
  "brainShell.importDocumentsToKeepTheir": "Import documents to keep their originals, versions and useful connections.",
  "brainShell.importFiles": "Import files",
  "brainShell.library": "Library",
  "brainShell.libraryActions": "Library actions",
  "brainShell.list": "List",
  "brainShell.loadedFilesOnly": "Loaded files only",
  "brainShell.loadingReader": "Loading reader…",
  "brainShell.loadingYourLibrary": "Loading your library…",
  "brainShell.moveSelectedFiles": "Move selected files",
  "brainShell.moveTo": "Move to…",
  "brainShell.nextPage": "Next page",
  "brainShell.noFilesMatchTheseFilters": "No files match these filters",
  "brainShell.noStrongMatchForThis": "No strong match for this search. These are the closest files, but they may not be relevant. Try different words, or use Exact text.",
  "brainShell.preparing": "Preparing…",
  "brainShell.previousPage": "Previous page",
  "brainShell.refreshLibrary": "Refresh library",
  "brainShell.refreshingSearchResults": "Refreshing search results…",
  "brainShell.resizeInspector": "Resize inspector",
  "brainShell.resizeSidebar": "Resize sidebar",
  "brainShell.resultsAreRetrievedByMeaning": "Results are retrieved by meaning. Open Evidence to inspect matching passages; relevance is not a factual verification.",
  "brainShell.retry": "Retry",
  "brainShell.retrySearch": "Retry search",
  "brainShell.rowDensity": "Row density",
  "brainShell.searchAndAsk": "Search and ask",
  "brainShell.searchGrep": "Search · Grep",
  "brainShell.searchSemantic": "Search · Semantic",
  "brainShell.showRelatedFiles": "Show related files",
  "brainShell.skipToContent": "Skip to content",
  "brainShell.startTyping": "Start typing",
  "brainShell.theseFilesContainMatchingExtracted": "These files contain matching extracted lines. Open Evidence to inspect the source passages. Results are not checked answers.",
  "brainShell.thisFolderCouldNotBe": "This folder could not be loaded. Use Retry above.",
  "brainShell.thisFolderIsEmpty": "This folder is empty",
  "brainShell.typeWhatYouAreLooking": "Type what you are looking for above. Search finds passages by meaning or exact text; Ask answers a question and shows the passage it came from.",
  "brainShell.updateSelectedFile": "Update selected file",
  "brainShell.uploadFiles": "Upload files",
  "brainShell.yourKnowledgeInOnePlace": "Your knowledge, in one place",
  "changes.count": "{count, plural, one {# saved version} other {# saved versions}} since then",
  "changes.intro": "Every saved version since a moment, with the facts that changed: what it said, and what it says now.",
  "changes.lastDay": "Last 24 hours",
  "changes.lastMonth": "Last 30 days",
  "changes.lastWeek": "Last 7 days",
  "changes.loading": "Looking for changes…",
  "changes.noFactChanged": "No fact changed in this version.",
  "changes.notesCreated": "{count, plural, one {# note created} other {# notes created}}",
  "changes.retry": "Retry",
  "changes.since": "Changed since",
  "changes.title": "What changed",
  "client.fileTooLarge": "File exceeds {mib} MiB limit",
  "client.hashingFailed": "File hashing failed",
  "client.jobFailed": "Job failed",
  "client.originalNotReady": "Original preparation did not finish. Retry the preview or download the original.",
  "client.pageNumber": "Page {page}",
  "client.passage": "Passage",
  "client.previewUnavailable": "Preview unavailable",
  "client.requestFailed": "Request failed",
  "client.textTooLarge": "This text file is too large for an inline preview. Download the original to read it.",
  "client.tooManyReads": "Too many pending library reads; retry shortly",
  "client.uploadNoReceipt": "Upload finished without a stored receipt; retry to check the same upload.",
  "connectedWorkspace.doubleClickToRead": "Double-click to read",
  "connectedWorkspace.featuredFile": "Featured file",
  "connectedWorkspace.fileCount": "{count, plural, one {# file} other {# files}}",
  "connectedWorkspace.filesAbout": "Files about {group}",
  "connectedWorkspace.filesInThisSpace": "Files in this space",
  "connectedWorkspace.foldersInThisSpace": "Folders in this space",
  "connectedWorkspace.foldersThatKeepThingsTogether": "Folders that keep things together",
  "connectedWorkspace.fromYourLibrary": "From your library",
  "connectedWorkspace.hidePreview": "Hide preview",
  "connectedWorkspace.inFocus": "In focus",
  "connectedWorkspace.mapThisFile": "Map this file",
  "connectedWorkspace.openFile": "Open file",
  "connectedWorkspace.openTheConnectionsMapAround": "Open the connections map around this file",
  "connectedWorkspace.selectToExplore": "Select to explore",
  "connectedWorkspace.showPreview": "Show preview",
  "connectedWorkspace.unfiled": "Unfiled",
  "connectedWorkspace.yourFiles": "Your files",
  "connectedWorkspace.yourSpaces": "Your spaces",
  "contentCard.kindOpenOrDownload": "{kind} · Open or download",
  "contentCard.kindPreview": "{kind} preview",
  "contentCard.loadingPreview": "Loading preview…",
  "contentCard.page1": "Page 1",
  "contentCard.previewUnavailableOpenOrDownload": "Preview unavailable · Open or download",
  "contentCard.retrievedPassage": "Retrieved passage",
  "deleteDialog.cancel": "Cancel",
  "deleteDialog.confirmDocument": "Permanently delete “{name}” and all its versions, search entries and document links. This cannot be undone.",
  "deleteDialog.confirmFolder": "Remove “{name}” and its subfolders. Move {count} documents to Unfiled. Original files, version history and document links stay available.",
  "deleteDialog.deleteDocument": "Delete document?",
  "deleteDialog.deleteDocument2": "Delete document",
  "deleteDialog.deleting": "Deleting…",
  "deleteDialog.removeFolder": "Remove folder?",
  "deleteDialog.removeFolder2": "Remove folder",
  "documentInspector.aLinkedEndpointIsOutside": "A linked endpoint is outside the loaded files in this view. View connected file opens its saved version.",
  "documentInspector.additionalCheckedReference": "Additional checked reference",
  "documentInspector.and": "and",
  "documentInspector.answerCheckingUnavailable": " · Answer checking unavailable",
  "documentInspector.automaticProjectSuggestion": "Automatic project suggestion:",
  "documentInspector.backToCurrentVersion": "Back to current version",
  "documentInspector.backToLibrary": "Back to library",
  "documentInspector.bytes": "bytes",
  "documentInspector.chooseAVersionToPin": "Choose a version to pin preview and download.",
  "documentInspector.claimsUsedForThisConnection": "Claims used for this connection",
  "documentInspector.closeFilePreview": "Close file preview",
  "documentInspector.closeInspector": "Close inspector",
  "documentInspector.connections": "Connections",
  "documentInspector.current": " · Current",
  "documentInspector.currentLinksAreNotHistorical": "Current links are not historical evidence. Preview or download this saved version.",
  "documentInspector.currentOrganizationAndLinksAre": ". Current organization and links are shown only for the latest version.",
  "documentInspector.dataRowsUpTo6": "data rows, up to 6 columns",
  "documentInspector.deleteDocument": "Delete document…",
  "documentInspector.details": "Details",
  "documentInspector.document": "Document",
  "documentInspector.documentActions": "Document actions",
  "documentInspector.documentConnections": "Document connections",
  "documentInspector.documentDetailsUnavailable": "Document details unavailable:",
  "documentInspector.documentInspector": "Document inspector",
  "documentInspector.documentTabs": "Document tabs",
  "documentInspector.download": "Download",
  "documentInspector.downloadOriginal": "Download original",
  "documentInspector.downloadTheOriginalVersion": "Download the original {version}",
  "documentInspector.downloadVersion": "Download {version}",
  "documentInspector.effectiveProject": "Effective project:",
  "documentInspector.everySavedVersion": "Every saved version",
  "documentInspector.evidence": "Evidence",
  "documentInspector.expandReader": "Expand reader",
  "documentInspector.extractedContentPreviewDownloadFor": "Extracted content preview · download for original formatting",
  "documentInspector.fileDetails": "File details",
  "documentInspector.folder": "Folder",
  "documentInspector.historical": " · Historical",
  "documentInspector.historicalOriginal": "Historical original",
  "documentInspector.historicalVersion": "Historical version",
  "documentInspector.imageDescription": "Image description",
  "documentInspector.imagePreviewFailed": "Image preview failed.",
  "documentInspector.incoming": " · Incoming",
  "documentInspector.indexingRetryFailed": "Indexing retry failed:",
  "documentInspector.jumpToSection": "Jump to section…",
  "documentInspector.loadOlderVersions": "Load older versions",
  "documentInspector.loadingDocumentDetails": "Loading document details…",
  "documentInspector.loadingPreview": "Loading preview…",
  "documentInspector.loadingSupportingPassages": "Loading supporting passages…",
  "documentInspector.manualFolderPlacement": "Manual folder placement:",
  "documentInspector.metadataHistoryAndDownloadRemain": "Metadata, history and download remain available.",
  "documentInspector.moveTo": "Move to…",
  "documentInspector.noValidatedConnectionsForThis": "No validated connections for this version.",
  "documentInspector.noneRecorded": "None recorded",
  "documentInspector.notPlacedInAFolder": "Not placed in a folder yet",
  "documentInspector.olderVersions": "Older versions",
  "documentInspector.onThisPage": "On this page",
  "documentInspector.openFile": "Open file",
  "documentInspector.organization": "Organization",
  "documentInspector.organizationNotRecordedForThis": "Organization not recorded for this historical version",
  "documentInspector.original": "Original",
  "documentInspector.originalFilePreviewOfThe": "Original file preview of the selected saved version.",
  "documentInspector.originalFilename": "Original filename",
  "documentInspector.otherRetrievedPassages": "Other retrieved passages",
  "documentInspector.outgoing": " · Outgoing",
  "documentInspector.placedByYou": "Placed by you",
  "documentInspector.placedEarlier": "Placed earlier",
  "documentInspector.previewFirst": "Preview, first",
  "documentInspector.previewTheOriginalFile": "Preview the original file",
  "documentInspector.previewVersion": "Preview version",
  "documentInspector.processing": "Processing",
  "documentInspector.project": "Project",
  "documentInspector.projectCorrectionReason": "Project correction reason:",
  "documentInspector.projectScope": "Project scope:",
  "documentInspector.relatedDocuments": "Related documents",
  "documentInspector.relatedToTheQuestion": "Related to the question",
  "documentInspector.retrievedPassages": "Retrieved passages",
  "documentInspector.retrievedPassagesFromThisVersion": "Retrieved passages from this version.",
  "documentInspector.retryDetails": "Retry details",
  "documentInspector.retryIndexing": "Retry indexing",
  "documentInspector.retryingIndexing": "Retrying indexing…",
  "documentInspector.returnToOriginal": "Return to original",
  "documentInspector.saved": "Saved",
  "documentInspector.savedOn": "Saved {date}",
  "documentInspector.searchContext": "Search context",
  "documentInspector.searchEvidence": "Search evidence",
  "documentInspector.searchReturnedPassages": "Search returned {count, plural, one {# passage} other {# passages}} from this saved version. Open Evidence to inspect the matching text and its source location.",
  "documentInspector.section": "Section",
  "documentInspector.showFileList": "Show file list",
  "documentInspector.showTheFileListBeside": "Show the file list beside this document",
  "documentInspector.size": "Size",
  "documentInspector.sourceClaim": "Source claim",
  "documentInspector.sourcePassage": "Source passage",
  "documentInspector.targetClaim": "Target claim",
  "documentInspector.targetPassage": "Target passage",
  "documentInspector.textEvidence": "Text evidence",
  "documentInspector.theConnectionWasCheckedAgainst": "The connection was checked against these passages:",
  "documentInspector.theHighlightedPassageAnswersThe": "The highlighted passage answers the question.",
  "documentInspector.thesePassagesAreRelatedTo": "These passages are related to the question but do not answer it.",
  "documentInspector.thisFileHasTheAnswer": "This file has the answer",
  "documentInspector.thisFolderWasSetEarlier": "This folder was set earlier. No reason was recorded.",
  "documentInspector.thisFormatHasNoBrowser": "This format has no browser preview. Your original file is stored and available to download.",
  "documentInspector.topics": "Topics",
  "documentInspector.type": "Type",
  "documentInspector.unassigned": "Unassigned",
  "documentInspector.unfiled": "Unfiled",
  "documentInspector.unspecified": "Unspecified",
  "documentInspector.updateFile": "Update file…",
  "documentInspector.version": "Version",
  "documentInspector.versions": "Versions",
  "documentInspector.viewCompletePassage": "View complete passage",
  "documentInspector.viewConnectedFile": "View connected file",
  "documentInspector.viewEvidence": "View evidence",
  "documentInspector.viewVersions": "View versions",
  "documentInspector.whyLinked": "Why linked?",
  "documentInspector.whyThisFile": "Why this file? ·",
  "documentInspector.whyThisFolder": "Why this folder?",
  "documentInspector.whyThisResult": "Why this result?",
  "documentInspector.youPlacedThisFileIn": "You placed this file in its folder. Saving a new version keeps it there.",
  "documentNotes.applied": "Applied",
  "documentNotes.by": "by {name}",
  "documentNotes.cancel": "Cancel",
  "documentNotes.changedFile": "Changed file",
  "documentNotes.couldNotSave": "Could not save:",
  "documentNotes.hideClosed": "Hide {count, plural, one {# closed note} other {# closed notes}}",
  "documentNotes.leftBy": "Left by",
  "documentNotes.line": "Line",
  "documentNotes.lineDeleted": "Line deleted",
  "documentNotes.markApplied": "Mark applied",
  "documentNotes.noOpenNotesOnThis": "No open notes on this file.",
  "documentNotes.notNeeded": "Not needed",
  "documentNotes.notes": "Notes",
  "documentNotes.notesCouldNotBeLoaded": "Notes could not be loaded:",
  "documentNotes.retry": "Retry",
  "documentNotes.saveAsApplied": "Save as applied",
  "documentNotes.saveAsNotNeeded": "Save as not needed",
  "documentNotes.saving": "Saving…",
  "documentNotes.see": "See",
  "documentNotes.showClosed": "Show {count, plural, one {# closed note} other {# closed notes}}",
  "documentNotes.whatDidYouDo": "What did you do?",
  "documentNotes.whyIsItNotNeeded": "Why is it not needed?",
  "evidence.answersTheQuestion": "Answers the question",
  "evidence.retrievedPassage": "Retrieved passage",
  "factChanges.added": "Added",
  "factChanges.addedCount": "{count} added",
  "factChanges.couldNotLoadTheChanges": "Could not load the changes:",
  "factChanges.factsChanged": "{count, plural, one {# fact changed} other {# facts changed}}",
  "factChanges.loading": "Loading…",
  "factChanges.noFactsChanged": "No facts changed",
  "factChanges.removed": "Removed",
  "factChanges.removedCount": "{count} removed",
  "factChanges.rewordedKeptTheSameFact": "{count, plural, one {# reworded line kept the same fact} other {# reworded lines kept the same fact}}",
  "factChanges.showAll": "Show all",
  "factChanges.since": "Since",
  "factChanges.thePreviousVersion": "the previous version",
  "factChanges.whatChangedIn": "What changed in {version}",
  "fileList.actions": "Actions",
  "fileList.answersTheQuestion": "Answers the question",
  "fileList.deleteDocument": "Delete document…",
  "fileList.download": "Download",
  "fileList.fileActions": "File actions",
  "fileList.fileActionsFor": "File actions for {name}",
  "fileList.files": "Files",
  "fileList.folder": "Folder",
  "fileList.indexing": "Indexing",
  "fileList.indexingFailed": "Indexing failed",
  "fileList.latestSavedVersion": "Latest saved version: {time}",
  "fileList.md": "MD",
  "fileList.modified": "Modified",
  "fileList.moveTo": "Move to…",
  "fileList.name": "Name",
  "fileList.noExtractedText": "No extracted text",
  "fileList.notPlacedInAFolderYet": "Not placed in a folder yet",
  "fileList.open": "Open",
  "fileList.openFile": "Open {name}",
  "fileList.organizationStatus": "Organization {status}",
  "fileList.originalSaved": "Original saved",
  "fileList.preview": "Preview",
  "fileList.previewFile": "Preview {name}",
  "fileList.searchDisabled": "Search disabled",
  "fileList.searchQueued": "Search queued",
  "fileList.searchReady": "Search ready",
  "fileList.searchResults": "Search results",
  "fileList.searchStatusNotReported": "Search status not reported",
  "fileList.searchStatusUnknown": "Search status unknown",
  "fileList.searchUnsupported": "Search unsupported",
  "fileList.selectFile": "Select {name}",
  "fileList.sortBy": "Sort by {name}",
  "fileList.thisFolder": "This folder",
  "fileList.timestampUnavailable": "Timestamp unavailable",
  "fileList.type": "Type",
  "fileList.unfiled": "Unfiled",
  "fileList.updateVersion": "Update version…",
  "fileList.version": "Version",
  "fileList.viewVersions": "View versions",
  "focus.intro": "Describe what you are working on. The most related files and passages come back with the open notes on them.",
  "focus.leftBy": "Left by {name}",
  "focus.lineNumber": "Line {number}",
  "focus.notesCount": "{count, plural, one {# note} other {# notes}}",
  "focus.nothingFound": "Nothing in your files relates to “{task}”.",
  "focus.openFile": "Open {name}",
  "focus.openNotes": "Open notes",
  "focus.openNotesOnFile": "{count, plural, one {# open note} other {# open notes}} on this file",
  "focus.openPassage": "Open this passage in the reader",
  "focus.resultsFor": "{count, plural, one {# related file} other {# related files}} for “{task}”",
  "focus.retry": "Retry",
  "focus.run": "Find related",
  "focus.running": "Looking…",
  "focus.taskLabel": "What are you working on?",
  "focus.taskPlaceholder": "For example: change the port the backend listens on",
  "focus.title": "What is related to my task",
  "freshness.empty": "No notes here.",
  "freshness.filter": "Show notes that are",
  "freshness.intro": "Notes pinned to lines that may be out of date. Check each one, then say what you did or why it is not needed.",
  "freshness.retry": "Retry",
  "freshness.statusApplied": "Applied",
  "freshness.statusDeleted": "Line deleted",
  "freshness.statusOpen": "Open",
  "freshness.statusRejected": "Not needed",
  "freshness.title": "Freshness",
  "imageDescription.cancel": "Cancel",
  "imageDescription.changeDescription": "Change description",
  "imageDescription.couldNotSaveTheDescription": "Could not save the description:",
  "imageDescription.description": "Description",
  "imageDescription.imageDescription": "Image description",
  "imageDescription.saveAsNewVersion": "Save as new version",
  "imageDescription.saving": "Saving…",
  "imageDescription.thisImageIsStoredBut": "This image is stored but not searchable yet. Search reads text only, so describe what it shows and what it is for.",
  "imageDescription.thisVersionHasNoDescription": "This version has no description.",
  "imageDescription.whatDoesThisImageShow": "What does this image show, and what is it for?",
  "imagine.found": "{count, plural, one {# other line still states the old fact} other {# other lines still state the old fact}}",
  "imagine.intro": "Write the line as it is and as you plan to change it. You see every other current line that still states the old fact. Nothing is saved.",
  "imagine.lineNumber": "line {number}",
  "imagine.newLabel": "The line as you plan to change it",
  "imagine.none": "No other current line states the old fact.",
  "imagine.oldLabel": "The line as it is now",
  "imagine.run": "Check",
  "imagine.running": "Checking…",
  "imagine.stillStates": "Still states: {details}",
  "imagine.title": "Check a change before you make it",
  "imagine.useSelection": "Use the text I selected",
  "indexing.disabled": "Stored · Indexing disabled",
  "indexing.empty": "Stored · Empty / no extracted content",
  "indexing.failed": "Stored · Indexing failed",
  "indexing.inProgress": "Stored · Indexing in progress",
  "indexing.indexed": "Stored · Searchable",
  "indexing.needsDescription": "Stored · Needs a description to be searchable",
  "indexing.queued": "Stored · Indexing queued",
  "indexing.unknown": "Stored · Search status not reported",
  "indexing.unregistered": "Stored · Not yet registered for search",
  "indexing.unsupported": "Stored · Unsupported format · Download available",
  "kind.csv": "CSV",
  "kind.file": "File",
  "kind.html": "HTML",
  "kind.image": "Image",
  "kind.markdown": "Markdown",
  "kind.pdf": "PDF",
  "kind.text": "Text",
  "kind.word": "Word",
  "libraryNotes.closeNotes": "Close notes",
  "libraryNotes.file": "File",
  "libraryNotes.line": "Line",
  "libraryNotes.linesInYourFilesThat": "Lines in your files that someone should check. Your files change only when you edit them.",
  "libraryNotes.linesThatSomeoneShouldCheck": "Lines that someone should check",
  "libraryNotes.noOpenNotesANote": "No open notes. A note appears when a saved change may make a line in another file out of date.",
  "libraryNotes.notes": "Notes",
  "libraryNotes.openNotesCount": "{count} open notes",
  "libraryNotes.retry": "Retry",
  "markdown.renderingText": "Rendering text…",
  "markdownRenderer.documentTable": "Document table",
  "nav.changes": "What changed",
  "nav.focus": "Focus",
  "nav.freshness": "Freshness",
  "nav.label": "Screens",
  "nav.library": "Library",
  "nav.organization": "Organization",
  "nav.search": "Search and ask",
  "nav.transfers": "Transfers",
  "organization.actions": "Actions",
  "organization.caption": "Folders and their file counts",
  "organization.files": "Files",
  "organization.folder": "Folder",
  "organization.historyHint": "Open a file and its Details tab to see its history of moves and renames.",
  "organization.intro": "Where everything lives. Rename a folder, move it under another, or remove it; the files inside move to Unfiled and keep their history.",
  "organization.move": "Move to…",
  "organization.moveFolder": "Move folder {name}",
  "organization.noFolders": "No folders yet.",
  "organization.remove": "Remove",
  "organization.removeFolder": "Remove folder {name}",
  "organization.rename": "Rename",
  "organization.renameFolder": "Rename folder {name}",
  "organization.showAll": "Show all files",
  "organization.title": "Organization",
  "organization.totalFiles": "{count, plural, one {# file} other {# files}} in total.",
  "organization.unfiled": "Unfiled",
  "organization.unfiledHint": "Files not placed in a folder",
  "organizationDialog.cancel": "Cancel",
  "organizationDialog.destinationFolder": "Destination folder",
  "organizationDialog.emptyForLibraryRoot": "Empty for library root",
  "organizationDialog.emptyForUnfiled": "Empty for Unfiled",
  "organizationDialog.existingFolderOrNewPath": "Existing folder or new path",
  "organizationDialog.folderName": "Folder name",
  "organizationDialog.logicalFoldersOnlyOriginalFiles": "Logical folders only. Original files and version history stay intact.",
  "organizationDialog.move": "Move",
  "organizationDialog.moveToFolder": "Move to folder",
  "organizationDialog.name": "Name",
  "organizationDialog.rename": "Rename",
  "organizationDialog.renameFolder": "Rename folder",
  "organizationDialog.saving": "Saving…",
  "organizationDialog.separateFolderLevelsWith": "Separate folder levels with /.",
  "organizationHistory.connectedFile": "Connected file:",
  "organizationHistory.dateNotRecorded": "Date not recorded",
  "organizationHistory.firstHistoryPage": "First history page",
  "organizationHistory.loadingHistory": "Loading history…",
  "organizationHistory.nextHistoryPage": "Next history page",
  "organizationHistory.noSavedChangesWereReturned": "No saved changes were returned.",
  "organizationHistory.noTopics": "No topics",
  "organizationHistory.organizationAndConnectionHistory": "Organization and connection history",
  "organizationHistory.project": "Project:",
  "organizationHistory.reasonNotRecorded": "Reason not recorded",
  "organizationHistory.recordedChangesToThisFile": "Recorded changes to this file across versions. Older decisions may have no saved date or reviewer.",
  "organizationHistory.recordedValue": "Recorded value:",
  "organizationHistory.refreshOrganizationHistory": "Refresh organization history",
  "organizationHistory.reloadHistory": "Reload history",
  "organizationHistory.reviewerNotRecorded": "Reviewer not recorded",
  "organizationHistory.unassigned": "Unassigned",
  "organizationHistory.unfiled": "Unfiled",
  "organizationHistory.versionNotRecorded": "Version not recorded",
  "originalInventory.all": "All",
  "originalInventory.allOfDimension": "All {name}",
  "originalInventory.browseAllOriginals": "Browse all originals",
  "originalInventory.clearInventoryFilters": "Clear inventory filters",
  "originalInventory.closeOriginalInventory": "Close original inventory",
  "originalInventory.dimension.folder": "Folder",
  "originalInventory.dimension.project": "Project",
  "originalInventory.dimension.status": "Status",
  "originalInventory.dimension.topic": "Topic",
  "originalInventory.dimensionPlural.folder": "folders",
  "originalInventory.dimensionPlural.project": "projects",
  "originalInventory.dimensionPlural.status": "statuses",
  "originalInventory.dimensionPlural.topic": "topics",
  "originalInventory.everySavedCurrentOriginalIncluding": "Every saved current original, including files without searchable text.",
  "originalInventory.filterChoices": "Filter choices:",
  "originalInventory.filterCountsDescribeTheWhole": "Filter counts describe the whole library. Selected filters are combined.",
  "originalInventory.firstPage": "First page",
  "originalInventory.folder": "Folder:",
  "originalInventory.inventoryDimension": "Inventory {name}",
  "originalInventory.loadMoreFilterChoices": "Load more filter choices",
  "originalInventory.loadingFilterChoices": "Loading filter choices…",
  "originalInventory.loadingSavedOriginals": "Loading saved originals…",
  "originalInventory.nextOriginals": "Next originals",
  "originalInventory.noMatchesInThisPart": "No matches in this part of the inventory. Continue to the next page.",
  "originalInventory.noOriginalsMatchTheseFilters": "No originals match these filters on this page.",
  "originalInventory.none": "None",
  "originalInventory.project": "Project:",
  "originalInventory.projectIsOwnershipFolderIs": "Project is ownership. Folder is placement. Topics describe subjects. Connections record evidence between two versions. These are separate choices.",
  "originalInventory.refreshChoices": "Refresh choices",
  "originalInventory.refreshInventory": "Refresh inventory",
  "originalInventory.restartInventory": "Restart inventory",
  "originalInventory.searchStatus": "Search status",
  "originalInventory.storedCurrentVersionNotReady": "Stored · Current version not ready for search",
  "originalInventory.summary": "{total} originals saved in the library · {shown} on this page.",
  "originalInventory.summaryFiltered": "{total} originals saved in the library · {shown} on this page with these filters.",
  "originalInventory.topics": "Topics:",
  "originalInventory.unassigned": "Unassigned",
  "originalInventory.unfiled": "Unfiled",
  "pdfPreview.downloadPdf": "Download PDF",
  "pdfPreview.loadingPage": "Loading page",
  "pdfPreview.nextPdfPage": "Next PDF page",
  "pdfPreview.ofPages": "of {pages}",
  "pdfPreview.openOriginalPdf": "Open original PDF",
  "pdfPreview.page": "Page",
  "pdfPreview.pageOfFile": "Page {page} of {name}",
  "pdfPreview.pagePreviewUnavailable": "PDF page preview unavailable",
  "pdfPreview.pageUnavailable": "PDF page unavailable",
  "pdfPreview.pdfPagePreviewUnavailable": "PDF page preview unavailable.",
  "pdfPreview.previousPdfPage": "Previous PDF page",
  "preview.preparationNotFinished": "Preview preparation did not finish. Retry or download the original.",
  "preview.preparationUnavailable": "Preview preparation unavailable",
  "preview.unavailable": "Preview unavailable",
  "readerNavigator.fileSearchFiltersThisPage": "File search filters this page. Library search covers the entire folder.",
  "readerNavigator.filesUnavailable": "Files unavailable.",
  "readerNavigator.findAFile": "Find a file…",
  "readerNavigator.findAFileInReader": "Find a file in reader",
  "readerNavigator.loading": " · Loading…",
  "readerNavigator.matchesCount": "{count, plural, one {# match} other {# matches}}",
  "readerNavigator.nextFiles": "Next files",
  "readerNavigator.noMatchingLoadedFiles": "No matching loaded files.",
  "readerNavigator.previousFiles": "Previous files",
  "readerNavigator.rangeOfFiles": "{from}–{to} of {total} files",
  "readerNavigator.readFile": "Read {name}",
  "readerNavigator.readerFileNavigation": "Reader file navigation",
  "readerNavigator.retry": "Retry",
  "readerNavigator.searchResults": "Search results",
  "readerNavigator.unfiled": "Unfiled",
  "readerTools.backToTop": "Back to top",
  "readerTools.clearDocumentSearch": "Clear document search",
  "readerTools.findInDocument": "Find in document",
  "readerTools.findInDocument2": "Find in document…",
  "readerTools.nextTextMatch": "Next text match",
  "readerTools.noMatches": "No matches",
  "readerTools.previousTextMatch": "Previous text match",
  "readerTools.youWereTakenBackTo": "You were taken back to where you stopped reading",
  "searchBar.advancedGrep": "Advanced grep",
  "searchBar.advancedGrepSearchesExtractedText": 'Advanced grep searches extracted text in the current scope. Example: grep -in "cache" · Supports -i, -F, -E, -w, -x, -v, -n and -e. No file paths or shell operators.',
  "searchBar.allFiles": "All files",
  "searchBar.allGroups": "All groups",
  "searchBar.ask": "Ask",
  "searchBar.askAQuestionAboutYour": "Ask a question about your files…",
  "searchBar.askFindsTheBestPassages": "Ask finds the best passages by meaning and checks them on this computer. Nothing is sent anywhere. Switch to Search to change the mode.",
  "searchBar.askReadsTheBestMatching": "Ask reads the best matching files on this computer and shows the passage that answers your question, if there is one.",
  "searchBar.chooseWhereToSearchAnd": "Choose where to search and how to find relevant files. Use Browse all originals in Library actions to filter saved files by project or search status.",
  "searchBar.clearFilters": "Clear filters",
  "searchBar.clearFolderScope": "Clear folder scope: {folder}",
  "searchBar.clearGroupFilter": "Clear group filter: Group: {group}",
  "searchBar.clearSearch": "Clear search",
  "searchBar.closeSearchFilters": "Close search filters",
  "searchBar.currentSearchScope": "Current search scope",
  "searchBar.done": "Done",
  "searchBar.exactText": "Exact text",
  "searchBar.exactTextOptions": "Exact text options",
  "searchBar.filters": "Filters",
  "searchBar.findAnIdeaAFile": "Find an idea, a file, a connection…",
  "searchBar.findFolder": "Find folder…",
  "searchBar.folder": "Folder",
  "searchBar.grepInYourPattern": 'grep -in "your pattern"',
  "searchBar.group": "Group:",
  "searchBar.import": "Import",
  "searchBar.importFiles": "Import files",
  "searchBar.k": "⌘ K",
  "searchBar.matchCase": "Match case",
  "searchBar.noMatchingFolders": "No matching folders.",
  "searchBar.runSearch": "Run search",
  "searchBar.scopeAndFilters": "Search scope and filters",
  "searchBar.scopeAndFiltersCount": "Search scope and filters {count}",
  "searchBar.search": "Search",
  "searchBar.searchExactText": "Search exact text…",
  "searchBar.searchFilters": "Search filters",
  "searchBar.searchFindsPassagesByMeaning": "Search finds passages by meaning, exact text, or advanced grep. Ask finds passages by meaning and checks on this computer whether one of them answers your question.",
  "searchBar.searchFolder": "Search folder",
  "searchBar.searchIn": "Search in {folder}",
  "searchBar.searchMode": "Search mode",
  "searchBar.searchOrAsk": "Search or ask",
  "searchBar.searchYourKnowledge": "Search your knowledge",
  "searchBar.semantic": "Semantic",
  "searchBar.semanticLocalCheck": "Semantic + local check",
  "searchBar.topicGroup": "Topic group",
  "searchBar.topicsDescribeSubjectsAcrossFolders": "Topics describe subjects across folders. A folder is placement, not project ownership.",
  "searchBar.unfiled": "Unfiled",
  "searchBar.wholeWord": "Whole word",
  "searchPresentation.answerCheckingUnavailable": "Answer checking unavailable",
  "searchPresentation.answerCheckingUnavailableBody": "Answer checking is not available right now, so these files are not checked. This does not mean the answer is missing. Switch to Search to browse related files.",
  "searchPresentation.closeCall": "Close call: read the passage to be sure",
  "searchPresentation.fairlySure": "Fairly sure",
  "searchPresentation.noMatchingFiles": "No matching files",
  "searchPresentation.notFound": "Not found in your files",
  "searchPresentation.notFoundBody": "No file in this scope states it. Try different words or a wider scope.",
  "searchPresentation.tryDifferentWords": "Try different words, another mode, or a broader scope.",
  "searchPresentation.verySure": "Very sure",
  "shell.allFiles": "All files",
  "shell.answerCount": "{count} answer the question",
  "shell.archiveName": "Files.zip",
  "shell.connecting": "Connecting…",
  "shell.connectionLost": "Connection lost · Retry",
  "shell.fileCount": "{count, plural, one {# file} other {# files}}",
  "shell.folderGone": "The folder {folder} is no longer available. Showing {next}.",
  "shell.indexingDisabled": "Indexing is disabled. Stored files remain available in All files.",
  "shell.latestActivity": "Latest version activity",
  "shell.matchesRefreshing": "{count} loaded matches in {scope} · Refreshing…",
  "shell.needAttention": "Some files need attention",
  "shell.recent": "Recent",
  "shell.searchResults": "Search results",
  "shell.searchUnavailableIn": "Search unavailable in {scope}",
  "shell.searchingIn": "Searching in {scope}…",
  "shell.selectedCount": "{count} selected",
  "shell.showAllInScope": "Show all {total} files in this scope",
  "shell.showingMatches": "Showing {count} loaded matches in {scope}",
  "shell.showingOf": "Showing {shown} of {total} files",
  "shell.sortedMatches": "Sorted loaded matches",
  "shell.subfolderCount": "{count, plural, one {# subfolder} other {# subfolders}}",
  "shell.topicGroup": "topic {group}",
  "shell.totalInScope": "{total} files total in {scope}. Search returns a limited set of matching files.",
  "shell.unfiled": "Unfiled",
  "shell.yourKnowledge": "Your knowledge",
  "shell.yourLibrary": "Your library",
  "sidebar.allFiles": "All files",
  "sidebar.allFilesCount": "All files {count}",
  "sidebar.brandName": "Brain",
  "sidebar.collapseFolder": "Collapse {name}",
  "sidebar.expandFolder": "Expand {name}",
  "sidebar.filesCount": "{count, plural, one {# file} other {# files}}",
  "sidebar.findAFolder": "Find a folder",
  "sidebar.findAFolder2": "Find a folder…",
  "sidebar.firstFolders": "First folders",
  "sidebar.folderActionsFor": "Folder actions for {name}",
  "sidebar.folderCount": "{name} {count}",
  "sidebar.folders": "Folders",
  "sidebar.foldersToggleLibraryNavigation": "Folders — toggle library navigation",
  "sidebar.libraryNavigation": "Library navigation",
  "sidebar.localLibrary": "Local library",
  "sidebar.moveTo": "Move to…",
  "sidebar.nextFoldersAndGroups": "Next folders and groups",
  "sidebar.noMatchingFolders": "No matching folders.",
  "sidebar.recent": "Recent",
  "sidebar.removeFolder": "Remove folder…",
  "sidebar.rename": "Rename…",
  "sidebar.unfiled": "Unfiled",
  "sidebar.unfiledCount": "Unfiled {count}",
  "transferPanel.aNewCopyWasSaved": "A new copy was saved. Possible duplicates:",
  "transferPanel.dismiss": "Dismiss",
  "transferPanel.failed": "Failed",
  "transferPanel.fileImports": "File imports",
  "transferPanel.forExampleWhiteboardPhotoOf": "For example: Whiteboard photo of the release plan, used in the Friday review.",
  "transferPanel.imagesPngJpegWebpGif": "Images (PNG, JPEG, WebP, GIF, BMP, TIFF): search reads text only, so each image is uploaded with a short description of what it shows and what it is for. The description is what search finds.",
  "transferPanel.importFormatsSearchableOrStored": "Import formats · searchable or stored only",
  "transferPanel.importProgressFor": "Import progress for {name}",
  "transferPanel.mibPerFileImportCreates": "MiB per file. Import creates new files. To replace an existing file, use its Update version action; previous versions remain available.",
  "transferPanel.needsDescription": "Describe this image to upload it",
  "transferPanel.openExisting": "Open existing",
  "transferPanel.queued": "Queued",
  "transferPanel.retry": "Retry",
  "transferPanel.searchableAfterIndexingTxtPython": "Searchable after indexing: TXT, Python and shell text, Markdown (.md, .markdown), HTML (.html, .htm), CSV, Word (.docx), Excel (.xlsx), PDF and SVG text. Office extraction keeps document text and tables; spreadsheet formulas use saved calculated values. Scripts are read as text and never run. Scanned PDF pages are read with OCR.",
  "transferPanel.storedOnlyPowerpointOlderOffice": "Stored only: PowerPoint, older Office formats, and other unsupported formats. Their original bytes and versions are saved and downloadable; their contents are not searchable.",
  "transferPanel.upTo": "Up to",
  "transferPanel.updateVersion": "Update version",
  "transferPanel.updateVersionAddsTheseBytes": "Update version adds these bytes to the existing file. This imported copy is kept.",
  "transferPanel.uploadWithDescription": "Upload with description",
  "transferPanel.uploadingProgress": "Uploading {percent}% · {sent} / {total} bytes",
  "transferPanel.whatDoesThisImageShow": "What does this image show, and what is it for?",
  "transfers.archiveName": "Files.zip",
  "transfers.choose": "Choose files",
  "transfers.download": "Download as archive",
  "transfers.downloadHeading": "Download",
  "transfers.downloadStarted": "{count, plural, one {# file} other {# files}} in the archive.",
  "transfers.dropHint": "Drop files anywhere on this screen, or choose them.",
  "transfers.folderEmpty": "This folder has no files.",
  "transfers.folderLabel": "Folder to download",
  "transfers.importHeading": "Import",
  "transfers.intro": "Bring files in, and take a whole folder out as one archive.",
  "transfers.preparing": "Preparing…",
  "transfers.title": "Transfers",
  "transfers.unfiledOption": "Unfiled",
  "useTransfers.historicalVersion": "Stored · Historical version",
  "useTransfers.storedRefreshFailed": "File stored. Library refresh failed: {message}",
  "writtenBy.aPerson": "A person",
  "writtenBy.agent": "Agent",
  "writtenBy.factory": "Factory",
  "writtenBy.job": "Job",
  "writtenBy.person": "Person",
  "writtenBy.writer": "Written by",
  "writtenBy.writtenBy": "Written by {who}"
};
function Op(e, t) {
  try {
    return new Intl.PluralRules(e).select(t);
  } catch {
    return t === 1 ? "one" : "other";
  }
}
function nd(e, t = {}, n) {
  let r = "";
  for (let i = 0; i < e.length; i++) {
    const o = e[i];
    if (o !== "{") {
      r += o;
      continue;
    }
    let a = 1, s = i + 1;
    for (; s < e.length && a; )
      e[s] === "{" ? a++ : e[s] === "}" && a--, s++;
    if (a) {
      r += e.slice(i);
      break;
    }
    const l = e.slice(i + 1, s - 1), c = /^\s*([\w.]+)\s*,\s*plural\s*,([\s\S]*)$/.exec(l);
    if (c) {
      const f = Number(t[c[1]] ?? 0), u = {}, p = c[2];
      for (let m = 0; m < p.length; ) {
        const y = /\s*(=?\w+)\s*\{/.exec(p.slice(m));
        if (!y) break;
        const v = m + y[0].length;
        let g = 1, x = v;
        for (; x < p.length && g; )
          p[x] === "{" ? g++ : p[x] === "}" && g--, x++;
        u[y[1]] = p.slice(v, x - 1), m = x;
      }
      const h = u["=" + f] ?? u[Op(n, f)] ?? u.other ?? "";
      r += nd(h.replaceAll("#", String(f)), t, n);
    } else {
      const f = l.trim();
      r += f in t ? String(t[f]) : "{" + l + "}";
    }
    i = s - 1;
  }
  return r;
}
const Qs = Xu({ words: {}, brand: {} });
let rd = { words: {} };
function Fp(e) {
  const { words: t, locale: n, brandLogoSrc: r } = e, i = Yr(() => ({ words: t || {}, locale: n, brand: { logoSrc: r } }), [t, n, r]);
  return rd = i, Hi(Qs.Provider, { value: i }, e.children);
}
function id(e, t, n) {
  const r = e.words[t] ?? Rp[t];
  return n || r.includes("{") ? nd(r, n, e.locale) : r;
}
const xe = (e, t) => id(rd, e, t), Lp = xe, rc = {
  PDF: "kind.pdf",
  Image: "kind.image",
  Markdown: "kind.markdown",
  HTML: "kind.html",
  CSV: "kind.csv",
  Word: "kind.word",
  Text: "kind.text",
  File: "kind.file"
}, $i = (e, t) => rc[t] ? e(rc[t]) : t;
function ve() {
  const { words: e, locale: t } = Yo(Qs);
  return Yr(() => (n, r) => id({ words: e, locale: t }, n, r), [e, t]);
}
const Mp = () => Yo(Qs).brand;
function hr(e) {
  const t = {};
  for (const [n, r] of Object.entries(e)) {
    const i = n.split(" / ");
    for (let o = 1; o <= i.length; o++) {
      const a = i.slice(0, o).join(" / ");
      t[a] = (t[a] || 0) + r;
    }
  }
  return t;
}
function ic(e) {
  const t = [
    [e.source_document_id, e.source_version],
    [e.document_id, e.version]
  ];
  return ["related", "duplicate"].includes(e.relation) && t.sort(
    (n, r) => JSON.stringify(n).localeCompare(JSON.stringify(r))
  ), JSON.stringify([e.relation, t]);
}
function Do(e, t = xe) {
  const n = {
    indexed: "indexing.indexed",
    pending: "indexing.queued",
    queued: "indexing.queued",
    indexing: "indexing.inProgress",
    unregistered: "indexing.unregistered",
    empty: "indexing.empty",
    unsupported: "indexing.unsupported",
    failed: "indexing.failed",
    disabled: "indexing.disabled",
    needs_description: "indexing.needsDescription"
  }[e || ""] || "indexing.unknown";
  return t(n);
}
let kn = "", Js = 0;
const ss = /* @__PURE__ */ new Set();
function ri() {
  return _p(
    (e) => (ss.add(e), () => ss.delete(e)),
    () => kn
  );
}
const vn = /* @__PURE__ */ new Map(), Ei = /* @__PURE__ */ new Map();
let Li = 0;
const oc = 8 * 1024 * 1024, Vt = /* @__PURE__ */ new Map();
let Mi = 0;
const ac = 4 * 1024 * 1024;
function od(e) {
  const [t, n = ""] = e.split("?", 2);
  if (t !== "library") return;
  const r = new URLSearchParams(n);
  return r.sort(), JSON.stringify([kn, r.toString()]);
}
function zp(e) {
  const t = od(e), n = t && Vt.get(t);
  if (n)
    return Vt.delete(t), Vt.set(t, n), structuredClone(n.value);
}
function Bp(e, t) {
  if (!t.library_id || t.index_revision === void 0 || t.organization_revision === void 0 || t.manual_revision === void 0) return;
  const n = od(e);
  if (!n) return;
  const r = new TextEncoder().encode(JSON.stringify(t)).byteLength;
  if (r > ac / 4) return;
  const i = Vt.get(n);
  for (i && (Mi -= i.bytes), Vt.delete(n), Vt.set(n, { value: structuredClone(t), bytes: r }), Mi += r; Vt.size > 16 || Mi > ac; ) {
    const o = Vt.keys().next().value;
    Mi -= Vt.get(o).bytes, Vt.delete(o);
  }
}
function Kr(e = crypto.randomUUID()) {
  e !== kn && (kn = e, Js += 1, vn.clear(), Li = 0, Vt.clear(), Mi = 0, ss.forEach((t) => t()));
}
function Up(e, t) {
  const n = e;
  if (n?.library_id && n.index_revision !== void 0) {
    const r = JSON.stringify([
      n.library_id,
      n.index_revision,
      n.organization_revision,
      n.manual_revision
    ]);
    if (t !== Js && r !== kn)
      throw new DOMException("Library revision changed", "AbortError");
    Kr(r);
  }
}
function Ro(e, t) {
  return t ? t.aborted ? Promise.reject(new DOMException("Aborted", "AbortError")) : new Promise((n, r) => {
    const i = () => r(new DOMException("Aborted", "AbortError"));
    t.addEventListener("abort", i, { once: !0 }), e.then(n, r).finally(() => t.removeEventListener("abort", i));
  }) : e;
}
function sc(e, t) {
  return e.consumers++, Ro(e.promise, t).then((n) => structuredClone(n)).finally(() => {
    e.consumers--, !e.consumers && !e.settled && e.controller.abort();
  });
}
async function _n(e, t, n) {
  let r = 25;
  for (; ; ) {
    if (t?.aborted) throw new DOMException("Aborted", "AbortError");
    if (e.status === "completed" && e.result === void 0) {
      e = await Ee("job?id=" + encodeURIComponent(e.job_id), void 0, t);
      continue;
    }
    if (e.result && n?.(e.result), e.status === "completed") return e.result;
    if (e.status === "failed") throw new Error(e.error || xe("client.jobFailed"));
    await Ro(new Promise((i) => setTimeout(i, r)), t), r = Math.min(3e3, r * 2), e = await Ee("job?id=" + encodeURIComponent(e.job_id), void 0, t);
  }
}
function ls(e) {
  return Array.isArray(e) ? e.map(ls) : e && typeof e == "object" ? Object.fromEntries(Object.entries(e).sort(([t], [n]) => t.localeCompare(n)).map(([t, n]) => [t, ls(n)])) : e;
}
async function Ee(e, t, n) {
  if (n?.aborted) throw new DOMException("Aborted", "AbortError");
  const r = e.split("?")[0], i = t !== void 0, o = !i || ["search", "ask", "statuses"].includes(r), a = t?.files, s = i && !["search", "statuses", "bulk-download", "agent-models", "agent-sessions"].includes(r) && (r !== "upload" || !!a?.some((g) => g.total_size === void 0 || g.final === !0));
  s && Kr();
  const l = JSON.stringify([kn, e, ls(t)]), c = !i && /^(card|document)\?/.test(e), f = c && vn.get(l);
  if (f && f.until > Date.now()) return Ro(Promise.resolve(structuredClone(f.value)), n);
  const u = o && Ei.get(l);
  if (u && !u.controller.signal.aborted) return sc(u, n);
  if (o && Ei.size >= 128) throw new Error(xe("client.tooManyReads"));
  const p = kn, h = Js, m = new AbortController(), y = { controller: m, consumers: 0, settled: !1, promise: Promise.resolve() }, v = (async () => {
    const g = await fetch(ni(e), {
      signal: o ? m.signal : n,
      ...t ? {
        method: "POST",
        headers: { "Content-Type": "application/json", ...ti.writeHeaders },
        body: JSON.stringify(t)
      } : {}
    });
    if (!g.ok) {
      const w = await g.json().catch(() => ({ error: xe("client.requestFailed") }));
      throw new Error(w.error);
    }
    let x = await g.json();
    if (x?.job_id && r !== "job" && !["search", "ask"].includes(r) && (x = await _n(x, o ? m.signal : n)), o && m.signal.aborted)
      throw new DOMException("Aborted", "AbortError");
    if (c && p !== kn)
      throw new DOMException("Library revision changed", "AbortError");
    if (o && Up(x, h), !i && r === "library" && Bp(e, x), c && p === kn) {
      const w = new TextEncoder().encode(JSON.stringify(x)).byteLength;
      if (w <= oc / 4) {
        const k = vn.get(l);
        for (k && (Li -= k.bytes), vn.delete(l), vn.set(l, { value: x, bytes: w, until: Date.now() + 1e3 }), Li += w; vn.size > 128 || Li > oc; ) {
          const A = vn.keys().next().value;
          Li -= vn.get(A).bytes, vn.delete(A);
        }
      }
    }
    return x;
  })();
  if (o) {
    y.promise = v, Ei.set(l, y);
    const g = () => {
      y.settled = !0, Ei.get(l) === y && Ei.delete(l);
    };
    v.then(g, g);
  }
  return s && v.then(() => Kr(), () => Kr()), o ? sc(y, n) : Ro(v, n).then((g) => structuredClone(g));
}
const Oo = (e) => e.filename.replace(/\.[^.]+$/, ""), jp = (e) => e.filename.split(".").length > 1 ? e.filename.split(".").at(-1).toUpperCase().slice(0, 12) : Sn(e);
function Sn(e) {
  return e.mime_type === "application/pdf" ? "PDF" : e.mime_type.startsWith("image/") ? "Image" : /\.md$|markdown/.test(e.filename + " " + e.mime_type) ? "Markdown" : /html/.test(e.mime_type) ? "HTML" : /\.csv$/i.test(e.filename) || e.mime_type === "text/csv" ? "CSV" : /\.(docx?|odt|rtf)$/i.test(e.filename) ? "Word" : e.mime_type.startsWith("text/") ? "Text" : "File";
}
const En = (e, t = !1) => ni(`${t ? "download" : "original"}?id=${encodeURIComponent(e.document_id)}&version=${encodeURIComponent(e.version)}`), Hp = (e) => ni(`thumbnail?id=${encodeURIComponent(e.document_id)}&version=${encodeURIComponent(e.version)}`), $p = (e, t) => ni(`pdf-page?id=${encodeURIComponent(e.document_id)}&version=${encodeURIComponent(e.version)}&page=${t}`);
function ad(e) {
  const t = e.provenance.page ?? e.provenance.pages?.[0]?.page_no;
  return t ? xe("client.pageNumber", { page: t }) : e.provenance.headings?.join(" › ") || xe("client.passage");
}
function Wp(e) {
  return new Promise((t, n) => {
    const r = ti.createHashWorker();
    r.onmessage = ({ data: i }) => {
      r.terminate(), i.error ? n(new Error(i.error)) : t(i.digest);
    }, r.onerror = () => {
      r.terminate(), n(new Error(xe("client.hashingFailed")));
    }, r.postMessage(e);
  });
}
function cs(e, t) {
  if (Object.is(e, t)) return !0;
  if (!e || !t || typeof e != "object" || typeof t != "object") return !1;
  const n = Object.entries(e), r = Object.entries(t);
  return n.length === r.length && n.every(
    ([i, o]) => Object.prototype.hasOwnProperty.call(t, i) && cs(o, t[i])
  );
}
const Vp = /\.(png|jpe?g|webp|gif|bmp|tiff?)$/i;
function sd(e, t) {
  return t === "image/svg+xml" || /\.svg$/i.test(e) ? !1 : (t || "").startsWith("image/") || Vp.test(e);
}
const ld = 2e3;
function qp(e, t) {
  return Ee("describe", {
    document_id: e.document_id,
    expected_version: e.version,
    description: t,
    request_id: crypto.randomUUID()
  });
}
function Zs(e, t = "open", n) {
  const r = new URLSearchParams({ status: t, limit: "200" });
  return e && r.set("id", e), Ee("notes?" + r, void 0, n);
}
function Gp(e, t, n) {
  return Ee("check-note", { note_id: e, outcome: t, reason: n });
}
async function Yp(e, t, n = {}, r = { max_file_bytes: 268435456, max_chunk_bytes: 262144 }) {
  if (e.size > r.max_file_bytes)
    throw new Error(xe("client.fileTooLarge", { mib: r.max_file_bytes / 1048576 }));
  const i = await Wp(e), o = n.requestId || crypto.randomUUID();
  let a;
  for (let s = 0; s < e.size || s === 0; s += r.max_chunk_bytes) {
    const l = new Uint8Array(
      await e.slice(s, s + r.max_chunk_bytes).arrayBuffer()
    );
    let c = "";
    for (let h = 0; h < l.length; h += 8192)
      c += String.fromCharCode(...l.subarray(h, h + 8192));
    const f = {
      filename: e.name,
      mime_type: e.type || void 0,
      request_id: o,
      document_id: n.id,
      expected_version: n.expected,
      description: n.description || void 0,
      content_base64: btoa(c),
      offset: s,
      total_size: e.size,
      sha256: i,
      final: s + l.length === e.size
    };
    let u;
    for (let h = 0; h < 2; h++)
      try {
        u = await Ee("upload", { files: [f] });
        break;
      } catch (m) {
        if (h) throw m;
        await new Promise((y) => setTimeout(y, 300));
      }
    let p = u.files[0];
    if (p.job_id && (p = await _n(p)), p.error) throw new Error(p.error);
    if (p.stored && (a = p), t(
      Math.round((s + l.length) / Math.max(e.size, 1) * 100)
    ), !e.size) break;
  }
  if (!a) throw new Error(xe("client.uploadNoReceipt"));
  return a;
}
async function Kp(e, t) {
  await Ee("original-ready?id=" + encodeURIComponent(e.document_id) + "&version=" + encodeURIComponent(e.version), void 0, t);
}
async function Xp(e, t) {
  for (let r = 0; r < 2; r++) {
    const i = await fetch(En(e), { signal: t });
    if (i.status === 202) {
      await _n(await i.json(), t);
      continue;
    }
    if (!i.ok) {
      const c = await i.json().catch(() => ({}));
      throw new Error(c.error || xe("client.previewUnavailable"));
    }
    if (Number(i.headers.get("Content-Length")) > 2097152)
      throw await i.body?.cancel(), new Error(xe("client.textTooLarge"));
    const o = i.body?.getReader();
    if (!o) return "";
    const a = new TextDecoder(), s = [];
    let l = 0;
    try {
      for (; ; ) {
        const c = await o.read();
        if (c.done) return s.join("") + a.decode();
        if (l += c.value.byteLength, l > 2097152)
          throw await o.cancel(), new Error(xe("client.textTooLarge"));
        s.push(a.decode(c.value, { stream: !0 }));
      }
    } finally {
      o.releaseLock();
    }
  }
  throw new Error(xe("client.originalNotReady"));
}
async function Wi(e) {
  await Kp(e), window.location.assign(En(e, !0));
}
function cd(e) {
  const t = e?.written_by;
  if (!t || typeof t != "object") return;
  const n = t;
  return n.key || n.actor || n.factory || n.job || n.agent || n.person ? n : void 0;
}
const Qp = (e, t = 5, n) => Ee("focus?" + new URLSearchParams({ task: e, limit: String(t) }), void 0, n), Jp = (e, t = 50, n) => Ee("changed-since?" + new URLSearchParams({ since: e, limit: String(t) }), void 0, n);
const Zp = (e) => e.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase(), ud = (...e) => e.filter((t, n, r) => !!t && t.trim() !== "" && r.indexOf(t) === n).join(" ").trim();
var em = {
  xmlns: "http://www.w3.org/2000/svg",
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round"
};
const tm = Qu(
  ({
    color: e = "currentColor",
    size: t = 24,
    strokeWidth: n = 2,
    absoluteStrokeWidth: r,
    className: i = "",
    children: o,
    iconNode: a,
    ...s
  }, l) => Hi(
    "svg",
    {
      ref: l,
      ...em,
      width: t,
      height: t,
      stroke: e,
      strokeWidth: r ? Number(n) * 24 / Number(t) : n,
      className: ud("lucide", i),
      ...s
    },
    [
      ...a.map(([c, f]) => Hi(c, f)),
      ...Array.isArray(o) ? o : [o]
    ]
  )
);
const oe = (e, t) => {
  const n = Qu(
    ({ className: r, ...i }, o) => Hi(tm, {
      ref: o,
      iconNode: t,
      className: ud(`lucide-${Zp(e)}`, r),
      ...i
    })
  );
  return n.displayName = `${e}`, n;
};
const nm = oe("Archive", [
  ["rect", { width: "20", height: "5", x: "2", y: "3", rx: "1", key: "1wp1u1" }],
  ["path", { d: "M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8", key: "1s80jp" }],
  ["path", { d: "M10 12h4", key: "a56b0p" }]
]);
const rm = oe("ArrowDownToLine", [
  ["path", { d: "M12 17V3", key: "1cwfxf" }],
  ["path", { d: "m6 11 6 6 6-6", key: "12ii2o" }],
  ["path", { d: "M19 21H5", key: "150jfl" }]
]);
const im = oe("ArrowDown", [
  ["path", { d: "M12 5v14", key: "s699le" }],
  ["path", { d: "m19 12-7 7-7-7", key: "1idqje" }]
]);
const om = oe("ArrowLeft", [
  ["path", { d: "m12 19-7-7 7-7", key: "1l729n" }],
  ["path", { d: "M19 12H5", key: "x3x0zl" }]
]);
const am = oe("ArrowRight", [
  ["path", { d: "M5 12h14", key: "1ays0h" }],
  ["path", { d: "m12 5 7 7-7 7", key: "xquz4c" }]
]);
const lc = oe("ArrowUpRight", [
  ["path", { d: "M7 7h10v10", key: "1tivn9" }],
  ["path", { d: "M7 17 17 7", key: "1vkiza" }]
]);
const sm = oe("ArrowUp", [
  ["path", { d: "m5 12 7-7 7 7", key: "hav0vg" }],
  ["path", { d: "M12 19V5", key: "x0mq9r" }]
]);
const cc = oe("Bot", [
  ["path", { d: "M12 8V4H8", key: "hb8ula" }],
  ["rect", { width: "16", height: "12", x: "4", y: "8", rx: "2", key: "enze0r" }],
  ["path", { d: "M2 14h2", key: "vft8re" }],
  ["path", { d: "M20 14h2", key: "4cs60a" }],
  ["path", { d: "M15 13v2", key: "1xurst" }],
  ["path", { d: "M9 13v2", key: "rq6x2g" }]
]);
const lm = oe("Brain", [
  [
    "path",
    {
      d: "M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z",
      key: "l5xja"
    }
  ],
  [
    "path",
    {
      d: "M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z",
      key: "ep3f8r"
    }
  ],
  ["path", { d: "M15 13a4.5 4.5 0 0 1-3-4 4.5 4.5 0 0 1-3 4", key: "1p4c4q" }],
  ["path", { d: "M17.599 6.5a3 3 0 0 0 .399-1.375", key: "tmeiqw" }],
  ["path", { d: "M6.003 5.125A3 3 0 0 0 6.401 6.5", key: "105sqy" }],
  ["path", { d: "M3.477 10.896a4 4 0 0 1 .585-.396", key: "ql3yin" }],
  ["path", { d: "M19.938 10.5a4 4 0 0 1 .585.396", key: "1qfode" }],
  ["path", { d: "M6 18a4 4 0 0 1-1.967-.516", key: "2e4loj" }],
  ["path", { d: "M19.967 17.484A4 4 0 0 1 18 18", key: "159ez6" }]
]);
const us = oe("ChevronDown", [
  ["path", { d: "m6 9 6 6 6-6", key: "qrunsl" }]
]);
const cm = oe("ChevronLeft", [
  ["path", { d: "m15 18-6-6 6-6", key: "1wnfg3" }]
]);
const Ko = oe("ChevronRight", [
  ["path", { d: "m9 18 6-6-6-6", key: "mthhwq" }]
]);
const um = oe("ChevronUp", [["path", { d: "m18 15-6-6-6 6", key: "153udz" }]]);
const dd = oe("CircleCheck", [
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
  ["path", { d: "m9 12 2 2 4-4", key: "dzmm74" }]
]);
const dm = oe("CircleDashed", [
  ["path", { d: "M10.1 2.182a10 10 0 0 1 3.8 0", key: "5ilxe3" }],
  ["path", { d: "M13.9 21.818a10 10 0 0 1-3.8 0", key: "11zvb9" }],
  ["path", { d: "M17.609 3.721a10 10 0 0 1 2.69 2.7", key: "1iw5b2" }],
  ["path", { d: "M2.182 13.9a10 10 0 0 1 0-3.8", key: "c0bmvh" }],
  ["path", { d: "M20.279 17.609a10 10 0 0 1-2.7 2.69", key: "1ruxm7" }],
  ["path", { d: "M21.818 10.1a10 10 0 0 1 0 3.8", key: "qkgqxc" }],
  ["path", { d: "M3.721 6.391a10 10 0 0 1 2.7-2.69", key: "1mcia2" }],
  ["path", { d: "M6.391 20.279a10 10 0 0 1-2.69-2.7", key: "1fvljs" }]
]);
const fm = oe("CircleHelp", [
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
  ["path", { d: "M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3", key: "1u773s" }],
  ["path", { d: "M12 17h.01", key: "p32p05" }]
]);
const hm = oe("Clock3", [
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
  ["polyline", { points: "12 6 12 12 16.5 12", key: "1aq6pp" }]
]);
const fd = oe("Crosshair", [
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
  ["line", { x1: "22", x2: "18", y1: "12", y2: "12", key: "l9bcsi" }],
  ["line", { x1: "6", x2: "2", y1: "12", y2: "12", key: "13hhkx" }],
  ["line", { x1: "12", x2: "12", y1: "6", y2: "2", key: "10w3f3" }],
  ["line", { x1: "12", x2: "12", y1: "22", y2: "18", key: "15g9kq" }]
]);
const Fo = oe("Download", [
  ["path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4", key: "ih7n3h" }],
  ["polyline", { points: "7 10 12 15 17 10", key: "2ggqvy" }],
  ["line", { x1: "12", x2: "12", y1: "15", y2: "3", key: "1vk2je" }]
]);
const Xo = oe("Ellipsis", [
  ["circle", { cx: "12", cy: "12", r: "1", key: "41hilf" }],
  ["circle", { cx: "19", cy: "12", r: "1", key: "1wjl8i" }],
  ["circle", { cx: "5", cy: "12", r: "1", key: "1pcz8c" }]
]);
const el = oe("ExternalLink", [
  ["path", { d: "M15 3h6v6", key: "1q9fwt" }],
  ["path", { d: "M10 14 21 3", key: "gplh6r" }],
  ["path", { d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6", key: "a6xqqp" }]
]);
const pm = oe("Eye", [
  [
    "path",
    {
      d: "M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0",
      key: "1nclc0"
    }
  ],
  ["circle", { cx: "12", cy: "12", r: "3", key: "1v7zrd" }]
]);
const mm = oe("Factory", [
  [
    "path",
    {
      d: "M2 20a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8l-7 5V8l-7 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z",
      key: "159hny"
    }
  ],
  ["path", { d: "M17 18h1", key: "uldtlt" }],
  ["path", { d: "M12 18h1", key: "s9uhes" }],
  ["path", { d: "M7 18h1", key: "1neino" }]
]);
const hd = oe("FilePlus2", [
  ["path", { d: "M4 22h14a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v4", key: "1pf5j1" }],
  ["path", { d: "M14 2v4a2 2 0 0 0 2 2h4", key: "tnqrlb" }],
  ["path", { d: "M3 15h6", key: "4e2qda" }],
  ["path", { d: "M6 12v6", key: "1u72j0" }]
]);
const gm = oe("FileText", [
  ["path", { d: "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z", key: "1rqfz7" }],
  ["path", { d: "M14 2v4a2 2 0 0 0 2 2h4", key: "tnqrlb" }],
  ["path", { d: "M10 9H8", key: "b1mrlr" }],
  ["path", { d: "M16 13H8", key: "t4e002" }],
  ["path", { d: "M16 17H8", key: "z1uh3a" }]
]);
const Qo = oe("FolderInput", [
  [
    "path",
    {
      d: "M2 9V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-1",
      key: "fm4g5t"
    }
  ],
  ["path", { d: "M2 13h10", key: "pgb2dq" }],
  ["path", { d: "m9 16 3-3-3-3", key: "6m91ic" }]
]);
const pd = oe("FolderTree", [
  [
    "path",
    {
      d: "M20 10a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-2.5a1 1 0 0 1-.8-.4l-.9-1.2A1 1 0 0 0 15 3h-2a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1Z",
      key: "hod4my"
    }
  ],
  [
    "path",
    {
      d: "M20 21a1 1 0 0 0 1-1v-3a1 1 0 0 0-1-1h-2.9a1 1 0 0 1-.88-.55l-.42-.85a1 1 0 0 0-.92-.6H13a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1Z",
      key: "w4yl2u"
    }
  ],
  ["path", { d: "M3 5a2 2 0 0 0 2 2h3", key: "f2jnh7" }],
  ["path", { d: "M3 3v13a2 2 0 0 0 2 2h3", key: "k8epm1" }]
]);
const Lo = oe("Folder", [
  [
    "path",
    {
      d: "M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z",
      key: "1kt360"
    }
  ]
]);
const ym = oe("GitBranch", [
  ["line", { x1: "6", x2: "6", y1: "3", y2: "15", key: "17qcm7" }],
  ["circle", { cx: "18", cy: "6", r: "3", key: "1h7g24" }],
  ["circle", { cx: "6", cy: "18", r: "3", key: "fqmcym" }],
  ["path", { d: "M18 9a9 9 0 0 1-9 9", key: "n2h4wq" }]
]);
const vm = oe("HardDrive", [
  ["line", { x1: "22", x2: "2", y1: "12", y2: "12", key: "1y58io" }],
  [
    "path",
    {
      d: "M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z",
      key: "oot6mr"
    }
  ],
  ["line", { x1: "6", x2: "6.01", y1: "16", y2: "16", key: "sgf278" }],
  ["line", { x1: "10", x2: "10.01", y1: "16", y2: "16", key: "1l4acy" }]
]);
const Jo = oe("History", [
  ["path", { d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8", key: "1357e3" }],
  ["path", { d: "M3 3v5h5", key: "1xhq8a" }],
  ["path", { d: "M12 7v5l4 2", key: "1fdv2h" }]
]);
const md = oe("Image", [
  ["rect", { width: "18", height: "18", x: "3", y: "3", rx: "2", ry: "2", key: "1m3agn" }],
  ["circle", { cx: "9", cy: "9", r: "2", key: "af1f0g" }],
  ["path", { d: "m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21", key: "1xmnt7" }]
]);
const bm = oe("Inbox", [
  ["polyline", { points: "22 12 16 12 14 15 10 15 8 12 2 12", key: "o97t9d" }],
  [
    "path",
    {
      d: "M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z",
      key: "oot6mr"
    }
  ]
]);
const wm = oe("Info", [
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
  ["path", { d: "M12 16v-4", key: "1dtifu" }],
  ["path", { d: "M12 8h.01", key: "e9boi3" }]
]);
oe("Layers", [
  [
    "path",
    {
      d: "M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z",
      key: "zw3jo"
    }
  ],
  [
    "path",
    {
      d: "M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12",
      key: "1wduqc"
    }
  ],
  [
    "path",
    {
      d: "M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17",
      key: "kqbvx6"
    }
  ]
]);
oe("LayoutGrid", [
  ["rect", { width: "7", height: "7", x: "3", y: "3", rx: "1", key: "1g98yp" }],
  ["rect", { width: "7", height: "7", x: "14", y: "3", rx: "1", key: "6d4xhi" }],
  ["rect", { width: "7", height: "7", x: "14", y: "14", rx: "1", key: "nxv5o0" }],
  ["rect", { width: "7", height: "7", x: "3", y: "14", rx: "1", key: "1bb6yr" }]
]);
const gd = oe("Library", [
  ["path", { d: "m16 6 4 14", key: "ji33uf" }],
  ["path", { d: "M12 6v14", key: "1n7gus" }],
  ["path", { d: "M8 8v12", key: "1gg7y9" }],
  ["path", { d: "M4 4v16", key: "6qkkli" }]
]);
const xm = oe("Link2", [
  ["path", { d: "M9 17H7A5 5 0 0 1 7 7h2", key: "8i5ue5" }],
  ["path", { d: "M15 7h2a5 5 0 1 1 0 10h-2", key: "1b9ql8" }],
  ["line", { x1: "8", x2: "16", y1: "12", y2: "12", key: "1jonct" }]
]);
oe("Map", [
  [
    "path",
    {
      d: "M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z",
      key: "169xi5"
    }
  ],
  ["path", { d: "M15 5.764v15", key: "1pn4in" }],
  ["path", { d: "M9 3.236v15", key: "1uimfh" }]
]);
const km = oe("Maximize2", [
  ["polyline", { points: "15 3 21 3 21 9", key: "mznyad" }],
  ["polyline", { points: "9 21 3 21 3 15", key: "1avn1i" }],
  ["line", { x1: "21", x2: "14", y1: "3", y2: "10", key: "ota7mn" }],
  ["line", { x1: "3", x2: "10", y1: "21", y2: "14", key: "1atl0r" }]
]);
const Sm = oe("Minimize2", [
  ["polyline", { points: "4 14 10 14 10 20", key: "11kfnr" }],
  ["polyline", { points: "20 10 14 10 14 4", key: "rlmsce" }],
  ["line", { x1: "14", x2: "21", y1: "10", y2: "3", key: "o5lafz" }],
  ["line", { x1: "3", x2: "10", y1: "21", y2: "14", key: "1atl0r" }]
]);
const Cm = oe("Network", [
  ["rect", { x: "16", y: "16", width: "6", height: "6", rx: "1", key: "4q2zg0" }],
  ["rect", { x: "2", y: "16", width: "6", height: "6", rx: "1", key: "8cvhb9" }],
  ["rect", { x: "9", y: "2", width: "6", height: "6", rx: "1", key: "1egb70" }],
  ["path", { d: "M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3", key: "1jsf9p" }],
  ["path", { d: "M12 12V8", key: "2874zd" }]
]);
const tl = oe("NotebookPen", [
  ["path", { d: "M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4", key: "re6nr2" }],
  ["path", { d: "M2 6h4", key: "aawbzj" }],
  ["path", { d: "M2 10h4", key: "l0bgd4" }],
  ["path", { d: "M2 14h4", key: "1gsvsf" }],
  ["path", { d: "M2 18h4", key: "1bu2t1" }],
  [
    "path",
    {
      d: "M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z",
      key: "pqwjuv"
    }
  ]
]);
const yd = oe("Pencil", [
  [
    "path",
    {
      d: "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",
      key: "1a8usu"
    }
  ],
  ["path", { d: "m15 5 4 4", key: "1mk7zo" }]
]);
const Im = oe("Quote", [
  [
    "path",
    {
      d: "M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z",
      key: "rib7q0"
    }
  ],
  [
    "path",
    {
      d: "M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z",
      key: "1ymkrd"
    }
  ]
]);
const _m = oe("RefreshCw", [
  ["path", { d: "M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8", key: "v9h5vc" }],
  ["path", { d: "M21 3v5h-5", key: "1q7to0" }],
  ["path", { d: "M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16", key: "3uifl3" }],
  ["path", { d: "M8 16H3v5", key: "1cv678" }]
]);
const ii = oe("Search", [
  ["circle", { cx: "11", cy: "11", r: "8", key: "4ej97u" }],
  ["path", { d: "m21 21-4.3-4.3", key: "1qie3q" }]
]);
const Em = oe("SlidersHorizontal", [
  ["line", { x1: "21", x2: "14", y1: "4", y2: "4", key: "obuewd" }],
  ["line", { x1: "10", x2: "3", y1: "4", y2: "4", key: "1q6298" }],
  ["line", { x1: "21", x2: "12", y1: "12", y2: "12", key: "1iu8h1" }],
  ["line", { x1: "8", x2: "3", y1: "12", y2: "12", key: "ntss68" }],
  ["line", { x1: "21", x2: "16", y1: "20", y2: "20", key: "14d8ph" }],
  ["line", { x1: "12", x2: "3", y1: "20", y2: "20", key: "m0wm8r" }],
  ["line", { x1: "14", x2: "14", y1: "2", y2: "6", key: "14e1ph" }],
  ["line", { x1: "8", x2: "8", y1: "10", y2: "14", key: "1i6ji0" }],
  ["line", { x1: "16", x2: "16", y1: "18", y2: "22", key: "1lctlv" }]
]);
const Tm = oe("Sparkles", [
  [
    "path",
    {
      d: "M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z",
      key: "4pj2yx"
    }
  ],
  ["path", { d: "M20 3v4", key: "1olli1" }],
  ["path", { d: "M22 5h-4", key: "1gvqau" }],
  ["path", { d: "M4 17v2", key: "vumght" }],
  ["path", { d: "M5 18H3", key: "zchphs" }]
]);
const Am = oe("SquareCheckBig", [
  ["path", { d: "M21 10.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12.5", key: "1uzm8b" }],
  ["path", { d: "m9 11 3 3L22 4", key: "1pflzl" }]
]);
const Zo = oe("Trash2", [
  ["path", { d: "M3 6h18", key: "d0wm0j" }],
  ["path", { d: "M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6", key: "4alrt4" }],
  ["path", { d: "M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2", key: "v07s0e" }],
  ["line", { x1: "10", x2: "10", y1: "11", y2: "17", key: "1uufr5" }],
  ["line", { x1: "14", x2: "14", y1: "11", y2: "17", key: "xtxkd" }]
]);
const mr = oe("Upload", [
  ["path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4", key: "ih7n3h" }],
  ["polyline", { points: "17 8 12 3 7 8", key: "t8dd8p" }],
  ["line", { x1: "12", x2: "12", y1: "3", y2: "15", key: "widbto" }]
]);
const uc = oe("User", [
  ["path", { d: "M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2", key: "975kel" }],
  ["circle", { cx: "12", cy: "7", r: "4", key: "17ys0d" }]
]);
const Nm = oe("Workflow", [
  ["rect", { width: "8", height: "8", x: "3", y: "3", rx: "2", key: "by2w9f" }],
  ["path", { d: "M7 11v4a2 2 0 0 0 2 2h4", key: "xkn7yn" }],
  ["rect", { width: "8", height: "8", x: "13", y: "13", rx: "2", key: "1cgmvn" }]
]);
const nn = oe("X", [
  ["path", { d: "M18 6 6 18", key: "1bl5f8" }],
  ["path", { d: "m6 6 12 12", key: "d8bk6v" }]
]);
function ei({ record: e, value: t }) {
  const n = ve(), r = t ?? cd(e);
  if (!r) return null;
  const i = r.person === !0 ? n("writtenBy.aPerson") : typeof r.person == "string" && r.person ? r.person : "", o = [];
  if (r.factory && o.push({ icon: mm, label: n("writtenBy.factory"), name: r.factory }), r.job && o.push({ icon: Nm, label: n("writtenBy.job"), name: r.job }), r.agent && o.push({ icon: cc, label: n("writtenBy.agent"), name: r.agent }), i && o.push({ icon: uc, label: n("writtenBy.person"), name: i }), !o.length) {
    const s = r.actor || r.key || "";
    o.push({ icon: s === "person" ? uc : cc, label: n("writtenBy.writer"), name: s === "person" ? n("writtenBy.aPerson") : s });
  }
  const a = o.map((s) => `${s.label}: ${s.name}`).join(" · ");
  return /* @__PURE__ */ d("span", { className: "written-by", title: n("writtenBy.writtenBy", { who: a }), children: o.map(({ icon: s, label: l, name: c }) => /* @__PURE__ */ b("span", { className: "written-by-part", children: [
    /* @__PURE__ */ d(s, { size: 12, "aria-hidden": "true" }),
    /* @__PURE__ */ b("span", { className: "sr-only", children: [
      l,
      ": "
    ] }),
    c
  ] }, l + c)) });
}
const Pm = 6;
function Dm({ onOpen: e, initialTask: t = "" }) {
  const n = ve(), r = sn(), [i, o] = F(t), [a, s] = F(""), [l, c] = F(), [f, u] = F(!1), [p, h] = F(""), m = ue(void 0);
  Z(() => () => m.current?.abort(), []);
  async function y(v) {
    const g = v.trim();
    if (!g) return;
    m.current?.abort();
    const x = m.current = new AbortController();
    u(!0), h(""), s(g);
    try {
      const w = await Qp(g, Pm, x.signal);
      x.signal.aborted || c(w);
    } catch (w) {
      w.name !== "AbortError" && h(w.message);
    } finally {
      x.signal.aborted || u(!1);
    }
  }
  return Z(() => {
    t.trim() && y(t);
  }, []), /* @__PURE__ */ b("section", { className: "brain-panel focus-panel", "aria-labelledby": r + "-title", children: [
    /* @__PURE__ */ b("header", { className: "brain-panel-heading", children: [
      /* @__PURE__ */ d(fd, { size: 20, "aria-hidden": "true" }),
      /* @__PURE__ */ b("div", { children: [
        /* @__PURE__ */ d("h2", { id: r + "-title", children: n("focus.title") }),
        /* @__PURE__ */ d("p", { className: "secondary", children: n("focus.intro") })
      ] })
    ] }),
    /* @__PURE__ */ b(
      "form",
      {
        className: "brain-form",
        onSubmit: (v) => {
          v.preventDefault(), y(i);
        },
        children: [
          /* @__PURE__ */ d("label", { htmlFor: r + "-task", children: n("focus.taskLabel") }),
          /* @__PURE__ */ b("div", { className: "brain-form-row", children: [
            /* @__PURE__ */ d(
              "textarea",
              {
                id: r + "-task",
                rows: 2,
                value: i,
                maxLength: 1e3,
                placeholder: n("focus.taskPlaceholder"),
                onChange: (v) => o(v.target.value),
                onKeyDown: (v) => {
                  v.key === "Enter" && (v.metaKey || v.ctrlKey) && (v.preventDefault(), y(i));
                }
              }
            ),
            /* @__PURE__ */ b("button", { type: "submit", className: "primary", disabled: f || !i.trim(), children: [
              /* @__PURE__ */ d(ii, { size: 15, "aria-hidden": "true" }),
              " ",
              n(f ? "focus.running" : "focus.run")
            ] })
          ] })
        ]
      }
    ),
    p && /* @__PURE__ */ b("p", { className: "notice error", role: "alert", children: [
      p,
      " ",
      /* @__PURE__ */ d("button", { onClick: () => {
        y(a || i);
      }, children: n("focus.retry") })
    ] }),
    l && !p && /* @__PURE__ */ b("div", { "aria-live": "polite", children: [
      /* @__PURE__ */ d("p", { className: "secondary", role: "status", children: l.documents.length ? n("focus.resultsFor", { count: l.documents.length, task: l.task }) : n("focus.nothingFound", { task: l.task }) }),
      /* @__PURE__ */ d("ol", { className: "focus-results", children: l.documents.map((v) => /* @__PURE__ */ b("li", { className: "focus-result", children: [
        /* @__PURE__ */ b("div", { className: "focus-result-head", children: [
          /* @__PURE__ */ d(
            "button",
            {
              type: "button",
              className: "link-button",
              onClick: () => e(v, v.passages[0]?.evidence_id),
              title: n("focus.openFile", { name: v.filename }),
              children: v.filename
            }
          ),
          /* @__PURE__ */ d("small", { children: v.version }),
          /* @__PURE__ */ d(ei, { record: v }),
          v.open_notes.length > 0 && /* @__PURE__ */ d("span", { className: "status-pill", title: n("focus.openNotesOnFile", { count: v.open_notes.length }), children: n("focus.notesCount", { count: v.open_notes.length }) })
        ] }),
        v.passages.map((g) => /* @__PURE__ */ d("blockquote", { className: "focus-passage", children: /* @__PURE__ */ d("button", { type: "button", onClick: () => e(v, g.evidence_id), title: n("focus.openPassage"), children: g.text.length > 320 ? g.text.slice(0, 320) + "…" : g.text }) }, g.evidence_id)),
        v.open_notes.length > 0 && /* @__PURE__ */ d("ul", { className: "focus-notes", "aria-label": n("focus.openNotes"), children: v.open_notes.map((g) => /* @__PURE__ */ b("li", { "data-kind": g.kind, children: [
          /* @__PURE__ */ d("small", { children: n("focus.lineNumber", { number: g.line_number }) }),
          /* @__PURE__ */ d("span", { children: g.message }),
          /* @__PURE__ */ d(ei, { record: g }),
          !cd(g) && g.kind === "agent" && g.author && /* @__PURE__ */ d("small", { children: n("focus.leftBy", { name: g.author }) })
        ] }, g.id)) })
      ] }, v.document_id)) })
    ] })
  ] });
}
const ho = 36e5, Ia = (e) => new Date(e - new Date(e).getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
function Rm({ onOpen: e }) {
  const t = ve(), n = sn(), [r, i] = F(() => Ia(Date.now() - 168 * ho)), [o, a] = F(), [s, l] = F(""), [c, f] = F(!1), [u, p] = F(0);
  Z(() => {
    const m = new Date(r);
    if (Number.isNaN(m.getTime())) return;
    const y = new AbortController();
    return f(!0), l(""), Jp(m.toISOString(), 100, y.signal).then((v) => {
      y.signal.aborted || a(v);
    }).catch((v) => {
      v.name !== "AbortError" && l(v.message);
    }).finally(() => {
      y.signal.aborted || f(!1);
    }), () => y.abort();
  }, [r, u]);
  const h = [
    [t("changes.lastDay"), 24 * ho],
    [t("changes.lastWeek"), 168 * ho],
    [t("changes.lastMonth"), 720 * ho]
  ];
  return /* @__PURE__ */ b("section", { className: "brain-panel changes-panel", "aria-labelledby": n + "-title", children: [
    /* @__PURE__ */ b("header", { className: "brain-panel-heading", children: [
      /* @__PURE__ */ d(Jo, { size: 20, "aria-hidden": "true" }),
      /* @__PURE__ */ b("div", { children: [
        /* @__PURE__ */ d("h2", { id: n + "-title", children: t("changes.title") }),
        /* @__PURE__ */ d("p", { className: "secondary", children: t("changes.intro") })
      ] })
    ] }),
    /* @__PURE__ */ b("div", { className: "brain-form changes-controls", children: [
      /* @__PURE__ */ d("label", { htmlFor: n + "-since", children: t("changes.since") }),
      /* @__PURE__ */ b("div", { className: "brain-form-row", children: [
        /* @__PURE__ */ d("input", { id: n + "-since", type: "datetime-local", value: r, max: Ia(Date.now()), onChange: (m) => m.target.value && i(m.target.value) }),
        h.map(([m, y]) => /* @__PURE__ */ d("button", { type: "button", onClick: () => i(Ia(Date.now() - y)), children: m }, m))
      ] })
    ] }),
    s && /* @__PURE__ */ b("p", { className: "notice error", role: "alert", children: [
      s,
      " ",
      /* @__PURE__ */ d("button", { onClick: () => p((m) => m + 1), children: t("changes.retry") })
    ] }),
    c && !o && /* @__PURE__ */ d("p", { className: "loading", role: "status", children: t("changes.loading") }),
    o && !s && /* @__PURE__ */ b("div", { "aria-live": "polite", children: [
      /* @__PURE__ */ d("p", { className: "secondary", role: "status", children: t("changes.count", { count: o.count }) }),
      /* @__PURE__ */ d("ol", { className: "changes-list", children: o.versions.map((m) => /* @__PURE__ */ b("li", { className: "changes-version", children: [
        /* @__PURE__ */ b("div", { className: "focus-result-head", children: [
          /* @__PURE__ */ d("button", { type: "button", className: "link-button", onClick: () => e(m), children: m.filename || m.document_id }),
          /* @__PURE__ */ d("small", { children: m.previous ? `${m.previous} → ${m.version}` : m.version }),
          /* @__PURE__ */ d(ei, { record: m }),
          m.notes_created > 0 && /* @__PURE__ */ d("span", { className: "status-pill", children: t("changes.notesCreated", { count: m.notes_created }) })
        ] }),
        m.changed.length > 0 ? /* @__PURE__ */ d("ul", { className: "changes-facts", children: m.changed.map((y, v) => /* @__PURE__ */ b("li", { children: [
          /* @__PURE__ */ d("del", { children: y.old }),
          /* @__PURE__ */ d("span", { "aria-hidden": "true", children: " → " }),
          /* @__PURE__ */ d("ins", { children: y.new })
        ] }, v)) }) : /* @__PURE__ */ d("p", { className: "secondary", children: t("changes.noFactChanged") })
      ] }, m.document_id + m.version)) })
    ] })
  ] });
}
function Om(e) {
  const { document_id: t, version: n, filename: r } = e.proof;
  if (!(!t || !n))
    return { document_id: t, version: n, filename: r || xe("documentNotes.changedFile"), mime_type: "text/plain" };
}
const dc = {
  applied: "documentNotes.applied",
  rejected: "documentNotes.notNeeded",
  orphan: "documentNotes.lineDeleted"
};
function vd({ note: e }) {
  const t = ve();
  return /* @__PURE__ */ b("blockquote", { className: "note-line", children: [
    /* @__PURE__ */ b("small", { children: [
      t("documentNotes.line"),
      " ",
      e.line_number
    ] }),
    e.line
  ] });
}
function bd({
  note: e,
  onChecked: t,
  onOpenFile: n
}) {
  const r = ve(), [i, o] = F(), [a, s] = F(""), [l, c] = F(!1), [f, u] = F(""), p = sn(), h = e.proof, m = Om(e);
  async function y() {
    if (!(!i || l || !a.trim())) {
      c(!0), u("");
      try {
        await Gp(e.id, i, a.trim()), o(void 0), s(""), t();
      } catch (v) {
        u(v.message);
      } finally {
        c(!1);
      }
    }
  }
  return /* @__PURE__ */ b("li", { className: "note", "data-kind": e.kind, children: [
    /* @__PURE__ */ d("p", { className: "note-message", children: e.message }),
    /* @__PURE__ */ d(vd, { note: e }),
    e.kind === "may_be_outdated" && m && /* @__PURE__ */ b("p", { className: "note-proof", children: [
      h.old && h.new && /* @__PURE__ */ b("span", { children: [
        /* @__PURE__ */ d("del", { children: h.old }),
        /* @__PURE__ */ d("span", { "aria-hidden": "true", children: " → " }),
        /* @__PURE__ */ d("ins", { children: h.new })
      ] }),
      /* @__PURE__ */ b("button", { type: "button", className: "link-button", onClick: () => n(m), children: [
        r("documentNotes.see"),
        " ",
        m.filename,
        " ",
        m.version
      ] })
    ] }),
    e.kind === "agent" && /* @__PURE__ */ b("small", { className: "note-author", children: [
      r("documentNotes.leftBy"),
      " ",
      e.author
    ] }),
    /* @__PURE__ */ d(ei, { record: e }),
    i ? /* @__PURE__ */ b(
      "form",
      {
        className: "note-check",
        onSubmit: (v) => {
          v.preventDefault(), y();
        },
        children: [
          /* @__PURE__ */ d("label", { htmlFor: p, children: r(i === "applied" ? "documentNotes.whatDidYouDo" : "documentNotes.whyIsItNotNeeded") }),
          /* @__PURE__ */ d(
            "textarea",
            {
              id: p,
              rows: 2,
              value: a,
              required: !0,
              onChange: (v) => s(v.target.value)
            }
          ),
          f && /* @__PURE__ */ b("p", { role: "alert", children: [
            r("documentNotes.couldNotSave"),
            " ",
            f
          ] }),
          /* @__PURE__ */ b("div", { className: "note-actions", children: [
            /* @__PURE__ */ d("button", { type: "submit", className: "primary", disabled: l || !a.trim(), children: r(l ? "documentNotes.saving" : i === "applied" ? "documentNotes.saveAsApplied" : "documentNotes.saveAsNotNeeded") }),
            /* @__PURE__ */ d("button", { type: "button", disabled: l, onClick: () => o(void 0), children: r("documentNotes.cancel") })
          ] })
        ]
      }
    ) : /* @__PURE__ */ b("div", { className: "note-actions", children: [
      /* @__PURE__ */ d("button", { type: "button", onClick: () => o("applied"), children: r("documentNotes.markApplied") }),
      /* @__PURE__ */ d("button", { type: "button", onClick: () => o("rejected"), children: r("documentNotes.notNeeded") })
    ] })
  ] });
}
function Fm(e) {
  const t = ve(), n = ri(), [r, i] = F([]), [o, a] = F(""), [s, l] = F(""), [c, f] = F(!1), [u, p] = F(0), h = e.doc.document_id;
  Z(() => {
    const g = new AbortController();
    return a(""), Zs(h, "all", g.signal).then((x) => {
      g.signal.aborted || (i(x.notes ?? []), l(h));
    }).catch((x) => {
      x.name !== "AbortError" && a(x.message);
    }), () => g.abort();
  }, [h, n, u]), Z(() => f(!1), [h]);
  const m = s === h ? r : [], y = m.filter((g) => g.status === "open"), v = m.filter((g) => g.status !== "open");
  return !o && !m.length ? null : /* @__PURE__ */ b("section", { className: "notes", "aria-label": t("documentNotes.notes"), children: [
    /* @__PURE__ */ b("h3", { children: [
      t("documentNotes.notes"),
      y.length > 0 && /* @__PURE__ */ d("span", { className: "notes-count", children: y.length })
    ] }),
    o && /* @__PURE__ */ b("p", { role: "alert", children: [
      t("documentNotes.notesCouldNotBeLoaded"),
      " ",
      o,
      " ",
      /* @__PURE__ */ d("button", { type: "button", onClick: () => p((g) => g + 1), children: t("documentNotes.retry") })
    ] }),
    !o && !y.length && /* @__PURE__ */ d("p", { className: "secondary", children: t("documentNotes.noOpenNotesOnThis") }),
    y.length > 0 && /* @__PURE__ */ d("ul", { className: "note-list", children: y.map((g) => /* @__PURE__ */ d(
      bd,
      {
        note: g,
        onChecked: () => p((x) => x + 1),
        onOpenFile: e.onOpenFile
      },
      g.id
    )) }),
    v.length > 0 && /* @__PURE__ */ b(Ye, { children: [
      /* @__PURE__ */ d(
        "button",
        {
          type: "button",
          className: "link-button",
          "aria-expanded": c,
          onClick: () => f((g) => !g),
          children: c ? t("documentNotes.hideClosed", { count: v.length }) : t("documentNotes.showClosed", { count: v.length })
        }
      ),
      c && /* @__PURE__ */ d("ul", { className: "note-list note-closed", children: v.map((g) => /* @__PURE__ */ b("li", { className: "note", children: [
        /* @__PURE__ */ b("p", { className: "note-message", children: [
          /* @__PURE__ */ d("strong", { children: dc[g.status] ? t(dc[g.status]) : g.status }),
          g.resolved_by ? " " + t("documentNotes.by", { name: g.resolved_by }) : "",
          g.reason ? `: ${g.reason}` : ""
        ] }),
        /* @__PURE__ */ d(ei, { record: g }),
        /* @__PURE__ */ d(vd, { note: g })
      ] }, g.id)) })
    ] })
  ] });
}
const Lm = [
  { value: "open", label: "freshness.statusOpen" },
  { value: "applied", label: "freshness.statusApplied" },
  { value: "rejected", label: "freshness.statusRejected" },
  { value: "orphan", label: "freshness.statusDeleted" }
];
function Mm({ onOpen: e }) {
  const t = ve(), n = sn(), r = ri(), [i, o] = F("open"), [a, s] = F([]), [l, c] = F(""), [f, u] = F(""), [p, h] = F(0);
  Z(() => {
    const v = new AbortController();
    return u(""), Zs(void 0, i, v.signal).then((g) => {
      v.signal.aborted || (s(g.notes ?? []), c(i));
    }).catch((g) => {
      g.name !== "AbortError" && u(g.message);
    }), () => v.abort();
  }, [i, r, p]);
  const m = /* @__PURE__ */ new Map();
  for (const v of l === i ? a : []) m.set(v.document_id, [...m.get(v.document_id) || [], v]);
  const y = (v) => ({ document_id: v.document_id, version: v.version, filename: v.filename || xe("libraryNotes.file"), mime_type: v.mime_type || "text/plain" });
  return /* @__PURE__ */ b("section", { className: "brain-panel freshness-panel", "aria-labelledby": n + "-title", children: [
    /* @__PURE__ */ b("header", { className: "brain-panel-heading", children: [
      /* @__PURE__ */ d(tl, { size: 20, "aria-hidden": "true" }),
      /* @__PURE__ */ b("div", { children: [
        /* @__PURE__ */ d("h2", { id: n + "-title", children: t("freshness.title") }),
        /* @__PURE__ */ d("p", { className: "secondary", children: t("freshness.intro") })
      ] })
    ] }),
    /* @__PURE__ */ d("div", { className: "brain-segments", role: "group", "aria-label": t("freshness.filter"), children: Lm.map((v) => /* @__PURE__ */ d("button", { type: "button", "aria-pressed": i === v.value, onClick: () => o(v.value), children: t(v.label) }, v.value)) }),
    f && /* @__PURE__ */ b("p", { className: "notice error", role: "alert", children: [
      f,
      " ",
      /* @__PURE__ */ d("button", { onClick: () => h((v) => v + 1), children: t("freshness.retry") })
    ] }),
    !f && l === i && !a.length && /* @__PURE__ */ d("p", { className: "secondary", role: "status", children: t("freshness.empty") }),
    [...m].map(([v, g]) => {
      const x = y(g[0]);
      return /* @__PURE__ */ b("section", { className: "note-group", "aria-label": x.filename, children: [
        /* @__PURE__ */ d("h3", { children: /* @__PURE__ */ d("button", { type: "button", className: "link-button", onClick: () => e(x), children: x.filename }) }),
        /* @__PURE__ */ d("ul", { className: "note-list", children: g.map(
          (w) => w.status === "open" ? /* @__PURE__ */ d(bd, { note: w, onChecked: () => h((k) => k + 1), onOpenFile: (k) => e(k) }, w.id) : /* @__PURE__ */ b("li", { className: "note", "data-kind": w.kind, children: [
            /* @__PURE__ */ b("p", { className: "note-message", children: [
              /* @__PURE__ */ d("strong", { children: t(w.status === "applied" ? "documentNotes.applied" : w.status === "rejected" ? "documentNotes.notNeeded" : "documentNotes.lineDeleted") }),
              w.resolved_by ? " " + t("documentNotes.by", { name: w.resolved_by }) : "",
              w.reason ? `: ${w.reason}` : ""
            ] }),
            /* @__PURE__ */ b("blockquote", { className: "note-line", children: [
              /* @__PURE__ */ b("small", { children: [
                t("documentNotes.line"),
                " ",
                w.line_number
              ] }),
              w.line
            ] }),
            /* @__PURE__ */ d(ei, { record: w })
          ] }, w.id)
        ) })
      ] }, v);
    })
  ] });
}
function zm(e) {
  const t = ve(), n = sn(), r = hr(e.folders), i = Object.keys(r).sort((a, s) => a.localeCompare(s)), o = r[""] || 0;
  return /* @__PURE__ */ b("section", { className: "brain-panel organization-panel", "aria-labelledby": n + "-title", children: [
    /* @__PURE__ */ b("header", { className: "brain-panel-heading", children: [
      /* @__PURE__ */ d(pd, { size: 20, "aria-hidden": "true" }),
      /* @__PURE__ */ b("div", { children: [
        /* @__PURE__ */ d("h2", { id: n + "-title", children: t("organization.title") }),
        /* @__PURE__ */ d("p", { className: "secondary", children: t("organization.intro") })
      ] })
    ] }),
    /* @__PURE__ */ b("table", { className: "brain-table", children: [
      /* @__PURE__ */ d("caption", { className: "sr-only", children: t("organization.caption") }),
      /* @__PURE__ */ d("thead", { children: /* @__PURE__ */ b("tr", { children: [
        /* @__PURE__ */ d("th", { scope: "col", children: t("organization.folder") }),
        /* @__PURE__ */ d("th", { scope: "col", children: t("organization.files") }),
        /* @__PURE__ */ d("th", { scope: "col", children: /* @__PURE__ */ d("span", { className: "sr-only", children: t("organization.actions") }) })
      ] }) }),
      /* @__PURE__ */ b("tbody", { children: [
        i.filter((a) => a !== "").map((a) => {
          const s = a.split(" / ").length - 1;
          return /* @__PURE__ */ b("tr", { children: [
            /* @__PURE__ */ d("th", { scope: "row", style: { paddingInlineStart: `calc(${s} * var(--space-md))` }, children: /* @__PURE__ */ d("button", { type: "button", className: "link-button", onClick: () => e.onShow(a), title: a, children: a.split(" / ").at(-1) }) }),
            /* @__PURE__ */ d("td", { children: r[a] }),
            /* @__PURE__ */ b("td", { className: "brain-table-actions", children: [
              /* @__PURE__ */ b("button", { type: "button", onClick: () => e.onEdit("rename-folder", a), "aria-label": t("organization.renameFolder", { name: a }), children: [
                /* @__PURE__ */ d(yd, { size: 14, "aria-hidden": "true" }),
                " ",
                t("organization.rename")
              ] }),
              /* @__PURE__ */ b("button", { type: "button", onClick: () => e.onEdit("move-folder", a), "aria-label": t("organization.moveFolder", { name: a }), children: [
                /* @__PURE__ */ d(Qo, { size: 14, "aria-hidden": "true" }),
                " ",
                t("organization.move")
              ] }),
              /* @__PURE__ */ b("button", { type: "button", className: "menu-danger", onClick: () => e.onDelete(a, r[a]), "aria-label": t("organization.removeFolder", { name: a }), children: [
                /* @__PURE__ */ d(Zo, { size: 14, "aria-hidden": "true" }),
                " ",
                t("organization.remove")
              ] })
            ] })
          ] }, a);
        }),
        /* @__PURE__ */ b("tr", { children: [
          /* @__PURE__ */ d("th", { scope: "row", children: /* @__PURE__ */ d("button", { type: "button", className: "link-button", onClick: () => e.onShow(""), children: t("organization.unfiled") }) }),
          /* @__PURE__ */ d("td", { children: o }),
          /* @__PURE__ */ d("td", { className: "brain-table-actions", children: /* @__PURE__ */ d("span", { className: "secondary", children: t("organization.unfiledHint") }) })
        ] })
      ] })
    ] }),
    !i.filter((a) => a !== "").length && /* @__PURE__ */ d("p", { className: "secondary", children: t("organization.noFolders") }),
    /* @__PURE__ */ b("p", { className: "secondary", children: [
      t("organization.totalFiles", { count: e.total }),
      " ",
      /* @__PURE__ */ b("button", { type: "button", className: "link-button", onClick: () => e.onShow(void 0), children: [
        t("organization.showAll"),
        " ",
        /* @__PURE__ */ d(am, { size: 13, "aria-hidden": "true" })
      ] })
    ] }),
    /* @__PURE__ */ d("p", { className: "secondary", children: t("organization.historyHint") })
  ] });
}
const ds = "Describe this image to upload it";
function Bm(e) {
  const [t, n] = F([]), r = ue(e);
  r.current = e;
  const i = ue(Promise.resolve()), o = ue(/* @__PURE__ */ new Set()), a = (m, y) => n((v) => v.map((g) => g.id === m ? { ...g, ...y } : g));
  async function s(m) {
    a(m.id, { error: void 0, actionError: void 0, state: "Uploading" });
    let y;
    try {
      y = await Yp(
        m.file,
        (v) => a(m.id, { percent: v }),
        { requestId: m.id, ...m.options, description: m.description },
        r.current.limits
      );
    } catch (v) {
      a(m.id, { state: "Failed", error: v.message });
      return;
    }
    a(m.id, { document: y, percent: 100, state: Do(y.status) });
    try {
      await r.current.onStored(y, !!m.options);
    } catch (v) {
      a(m.id, { actionError: xe("useTransfers.storedRefreshFailed", { message: v.message }) });
    }
  }
  function l(m) {
    i.current = i.current.then(async () => {
      for (const y of m) await s(y);
    });
  }
  function c(m, y) {
    const v = m.map((g) => ({
      file: g,
      id: crypto.randomUUID(),
      percent: 0,
      state: sd(g.name, g.type) ? ds : "Queued",
      options: y ? { id: y.document_id, expected: y.version } : void 0
    }));
    n((g) => [...g, ...v]), l(v.filter((g) => g.state === "Queued"));
  }
  function f(m, y) {
    const v = y.trim();
    v && (a(m.id, { description: v, state: "Queued" }), l([{ ...m, description: v }]));
  }
  function u(m) {
    a(m.id, { state: "Queued", error: void 0 }), l([m]);
  }
  async function p(m, y, v) {
    if (!o.current.has(m.id)) {
      o.current.add(m.id), a(m.id, { actionBusy: !0, actionError: void 0 });
      try {
        Kr();
        const { document: g } = await Ee(
          `document?id=${encodeURIComponent(y.document_id)}&section=summary`
        );
        v ? c([m.file], g) : r.current.onOpen(g);
      } catch (g) {
        a(m.id, { actionError: g.message });
      } finally {
        o.current.delete(m.id), a(m.id, { actionBusy: !1 });
      }
    }
  }
  const h = t.filter((m) => m.document && !m.error && !m.historical && !["indexed", "empty", "unsupported", "failed", "disabled", "needs_description"].includes(m.document.status || "")).map((m) => m.id).join(",");
  return Z(() => {
    if (!h) return;
    const m = new AbortController(), y = t.filter((w) => h.split(",").includes(w.id));
    let v = !1;
    const g = async () => {
      if (!(v || document.hidden)) {
        v = !0;
        try {
          const w = await Ee("statuses", {
            document_ids: y.map((k) => k.document.document_id)
          }, m.signal);
          m.signal.aborted || n((k) => k.map((A) => {
            const I = A.document && w.documents[A.document.document_id];
            return I ? {
              ...A,
              document: { ...A.document, status: I.status },
              historical: I.version !== A.document.version,
              state: I.version === A.document.version ? Do(I.status) : xe("useTransfers.historicalVersion")
            } : A;
          }));
        } catch {
        } finally {
          v = !1;
        }
      }
    };
    g();
    const x = setInterval(() => {
      g();
    }, 4e3);
    return () => {
      m.abort(), clearInterval(x);
    };
  }, [h]), {
    transfers: t,
    addFiles: c,
    retry: u,
    describe: f,
    forgetDocument: (m) => n((y) => y.filter((v) => v.document?.document_id !== m).map((v) => v.document ? { ...v, document: {
      ...v.document,
      warnings: v.document.warnings?.filter((g) => g.document_id !== m)
    } } : v)),
    dismiss: (m) => n((y) => y.filter((v) => v.id !== m)),
    openExisting: (m, y) => p(m, y, !1),
    updateExisting: (m, y) => p(m, y, !0)
  };
}
function Um({ item: e, describe: t }) {
  const n = ve(), [r, i] = F(""), o = sn();
  return /* @__PURE__ */ b("form", { className: "transfer-describe", onSubmit: (a) => {
    a.preventDefault(), t(e, r);
  }, children: [
    /* @__PURE__ */ d("label", { htmlFor: o, children: n("transferPanel.whatDoesThisImageShow") }),
    /* @__PURE__ */ d(
      "textarea",
      {
        id: o,
        value: r,
        maxLength: ld,
        rows: 2,
        required: !0,
        placeholder: n("transferPanel.forExampleWhiteboardPhotoOf"),
        onChange: (a) => i(a.target.value)
      }
    ),
    /* @__PURE__ */ d("button", { type: "submit", disabled: !r.trim(), children: n("transferPanel.uploadWithDescription") })
  ] });
}
function jm({ maxFileBytes: e }) {
  const t = ve();
  return /* @__PURE__ */ b("details", { className: "import-formats", children: [
    /* @__PURE__ */ d("summary", { children: t("transferPanel.importFormatsSearchableOrStored") }),
    /* @__PURE__ */ d("p", { children: t("transferPanel.searchableAfterIndexingTxtPython") }),
    /* @__PURE__ */ d("p", { children: t("transferPanel.storedOnlyPowerpointOlderOffice") }),
    /* @__PURE__ */ d("p", { children: t("transferPanel.imagesPngJpegWebpGif") }),
    /* @__PURE__ */ b("p", { children: [
      t("transferPanel.upTo"),
      " ",
      Math.round(e / 1048576),
      " ",
      t("transferPanel.mibPerFileImportCreates")
    ] })
  ] });
}
function wd({ transfers: e, retry: t, describe: n, dismiss: r, openExisting: i, updateExisting: o }) {
  const a = ve(), s = (l) => l === "Queued" ? a("transferPanel.queued") : l === "Failed" ? a("transferPanel.failed") : l === ds ? a("transferPanel.needsDescription") : l;
  return e.length ? /* @__PURE__ */ d("section", { className: "transfers", "aria-label": a("transferPanel.fileImports"), "aria-live": "polite", children: e.map((l) => {
    const c = ["Uploading", "Queued"].includes(l.state);
    return /* @__PURE__ */ b("div", { className: "transfer-receipt", children: [
      /* @__PURE__ */ b("div", { className: "transfer-summary", children: [
        /* @__PURE__ */ d(mr, { size: 14, "aria-hidden": "true" }),
        /* @__PURE__ */ d("strong", { title: l.file.name, children: l.file.name }),
        /* @__PURE__ */ d("span", { children: l.state === "Uploading" ? a("transferPanel.uploadingProgress", { percent: l.percent, sent: Math.round(l.file.size * l.percent / 100).toLocaleString(), total: l.file.size.toLocaleString() }) : s(l.state) }),
        c && /* @__PURE__ */ d("progress", { "aria-label": a("transferPanel.importProgressFor", { name: l.file.name }), max: 100, value: l.percent }),
        l.error && /* @__PURE__ */ b(Ye, { children: [
          /* @__PURE__ */ d("span", { className: "error", children: l.error }),
          /* @__PURE__ */ d("button", { onClick: () => t(l), children: a("transferPanel.retry") })
        ] }),
        !c && /* @__PURE__ */ d("button", { disabled: l.actionBusy, onClick: () => r(l.id), children: a("transferPanel.dismiss") })
      ] }),
      l.document?.warnings?.length ? /* @__PURE__ */ b("div", { className: "transfer-warnings", children: [
        /* @__PURE__ */ d("p", { children: a("transferPanel.aNewCopyWasSaved") }),
        l.document.warnings.map((f) => /* @__PURE__ */ b("div", { className: "transfer-warning", children: [
          /* @__PURE__ */ b("span", { children: [
            f.filename,
            " · ",
            f.version,
            " · ",
            f.reason
          ] }),
          /* @__PURE__ */ d("code", { children: f.document_id }),
          /* @__PURE__ */ d("button", { disabled: l.actionBusy, onClick: () => {
            i(l, f);
          }, children: a("transferPanel.openExisting") }),
          /* @__PURE__ */ d("button", { disabled: l.actionBusy, onClick: () => {
            o(l, f);
          }, children: a("transferPanel.updateVersion") })
        ] }, `${f.document_id}:${f.version}`)),
        /* @__PURE__ */ d("p", { children: a("transferPanel.updateVersionAddsTheseBytes") })
      ] }) : null,
      l.state === ds && /* @__PURE__ */ d(Um, { item: l, describe: n }),
      l.actionError && /* @__PURE__ */ d("p", { className: "error", children: l.actionError })
    ] }, l.id);
  }) }) : null;
}
function Hm(e) {
  const t = ve(), n = sn(), [r, i] = F(""), [o, a] = F(!1), [s, l] = F(""), [c, f] = F(""), u = ue(!1);
  async function p() {
    if (!u.current) {
      u.current = !0, a(!0), f(""), l("");
      try {
        const h = [];
        let m;
        do {
          const x = new URLSearchParams({ limit: "60", folder: r });
          m && x.set("cursor", m);
          const w = await Ee("library?" + x);
          h.push(...w.documents.map((k) => ({ document_id: k.document_id, version: k.version }))), m = w.has_more && w.next_cursor || void 0;
        } while (m && h.length < 500);
        if (!h.length) {
          l(t("transfers.folderEmpty"));
          return;
        }
        const y = await Ee("bulk-download", { prepare: !0, documents: h }), v = y.job_id ? await _n(y) : y, g = document.createElement("a");
        g.href = td(v.url), g.download = t("transfers.archiveName"), g.click(), l(t("transfers.downloadStarted", { count: h.length }));
      } catch (h) {
        f(h.message);
      } finally {
        u.current = !1, a(!1);
      }
    }
  }
  return /* @__PURE__ */ b("section", { className: "brain-panel transfers-panel", "aria-labelledby": n + "-title", children: [
    /* @__PURE__ */ b("header", { className: "brain-panel-heading", children: [
      /* @__PURE__ */ d(mr, { size: 20, "aria-hidden": "true" }),
      /* @__PURE__ */ b("div", { children: [
        /* @__PURE__ */ d("h2", { id: n + "-title", children: t("transfers.title") }),
        /* @__PURE__ */ d("p", { className: "secondary", children: t("transfers.intro") })
      ] })
    ] }),
    /* @__PURE__ */ d("h3", { children: t("transfers.importHeading") }),
    /* @__PURE__ */ b("div", { className: "brain-dropzone", children: [
      /* @__PURE__ */ d("p", { children: t("transfers.dropHint") }),
      /* @__PURE__ */ b("button", { type: "button", className: "primary", onClick: e.onPick, children: [
        /* @__PURE__ */ d(mr, { size: 15, "aria-hidden": "true" }),
        " ",
        t("transfers.choose")
      ] })
    ] }),
    /* @__PURE__ */ d(jm, { maxFileBytes: e.maxFileBytes }),
    /* @__PURE__ */ d(wd, { ...e.transfers }),
    /* @__PURE__ */ d("h3", { children: t("transfers.downloadHeading") }),
    /* @__PURE__ */ b("div", { className: "brain-form", children: [
      /* @__PURE__ */ d("label", { htmlFor: n + "-folder", children: t("transfers.folderLabel") }),
      /* @__PURE__ */ b("div", { className: "brain-form-row", children: [
        /* @__PURE__ */ b("select", { id: n + "-folder", value: r, onChange: (h) => i(h.target.value), children: [
          /* @__PURE__ */ d("option", { value: "", children: t("transfers.unfiledOption") }),
          e.folders.map((h) => /* @__PURE__ */ d("option", { value: h, children: h }, h))
        ] }),
        /* @__PURE__ */ b("button", { type: "button", disabled: o, onClick: () => {
          p();
        }, children: [
          /* @__PURE__ */ d(rm, { size: 15, "aria-hidden": "true" }),
          " ",
          t(o ? "transfers.preparing" : "transfers.download")
        ] })
      ] })
    ] }),
    s && /* @__PURE__ */ d("p", { className: "secondary", role: "status", children: s }),
    c && /* @__PURE__ */ d("p", { className: "notice error", role: "alert", children: c })
  ] });
}
const $m = [
  { view: "library", label: "nav.library", icon: gd },
  { view: "search", label: "nav.search", icon: ii },
  { view: "focus", label: "nav.focus", icon: fd },
  { view: "changes", label: "nav.changes", icon: Jo },
  { view: "freshness", label: "nav.freshness", icon: tl },
  { view: "organization", label: "nav.organization", icon: pd },
  { view: "transfers", label: "nav.transfers", icon: mr }
];
function Wm({ view: e, onChange: t, badge: n }) {
  const r = ve();
  return /* @__PURE__ */ d("nav", { className: "brain-nav", "aria-label": r("nav.label"), children: $m.map(({ view: i, label: o, icon: a }) => /* @__PURE__ */ b("button", { type: "button", "aria-current": e === i ? "page" : void 0, onClick: () => t(i), children: [
    /* @__PURE__ */ d(a, { size: 15, "aria-hidden": "true" }),
    /* @__PURE__ */ d("span", { children: r(o) }),
    !!n?.[i] && /* @__PURE__ */ d("span", { className: "status-pill", children: n[i] })
  ] }, i)) });
}
var Vm = Object.defineProperty, oi = (e, t) => Vm(e, "name", { value: t, configurable: !0 }), xd = !!(typeof window < "u" && window.document && window.document.createElement);
function ke(e, t, { checkForDefaultPrevented: n = !0 } = {}) {
  return /* @__PURE__ */ oi(function(i) {
    if (e?.(i), n === !1 || !i || !i.defaultPrevented)
      return t?.(i);
  }, "handleEvent");
}
oi(ke, "composeEventHandlers");
function qm(e) {
  if (!xd)
    throw new Error("Cannot access window outside of the DOM");
  return e?.ownerDocument?.defaultView ?? window;
}
oi(qm, "getOwnerWindow");
function fs(e) {
  if (!xd)
    throw new Error("Cannot access document outside of the DOM");
  return e?.ownerDocument ?? document;
}
oi(fs, "getOwnerDocument");
function kd(e, t = !1) {
  const { activeElement: n } = fs(e);
  if (!n?.nodeName)
    return null;
  if (Sd(n) && n.contentDocument)
    return kd(n.contentDocument.body, t);
  if (t) {
    const r = n.getAttribute("aria-activedescendant");
    if (r) {
      const i = fs(n).getElementById(r);
      if (i)
        return i;
    }
  }
  return n;
}
oi(kd, "getActiveElement");
function Sd(e) {
  return e.tagName === "IFRAME";
}
oi(Sd, "isFrame");
var Gm = Object.defineProperty, nl = (e, t) => Gm(e, "name", { value: t, configurable: !0 });
function hs(e, t) {
  if (typeof e == "function")
    return e(t);
  e != null && (e.current = t);
}
nl(hs, "setRef");
function Cd(...e) {
  return (t) => {
    let n = !1;
    const r = e.map((i) => {
      const o = hs(i, t);
      return !n && typeof o == "function" && (n = !0), o;
    });
    if (n)
      return () => {
        for (let i = 0; i < r.length; i++) {
          const o = r[i];
          typeof o == "function" ? o() : hs(e[i], null);
        }
      };
  };
}
nl(Cd, "composeRefs");
function Xe(...e) {
  return C.useCallback(Cd(...e), e);
}
nl(Xe, "useComposedRefs");
var Ym = Object.defineProperty, Bt = (e, t) => Ym(e, "name", { value: t, configurable: !0 });
// @__NO_SIDE_EFFECTS__
function Km(e, t) {
  const n = C.createContext(t);
  n.displayName = e + "Context";
  const r = /* @__PURE__ */ Bt((o) => {
    const { children: a, ...s } = o, l = C.useMemo(() => s, Object.values(s));
    return /* @__PURE__ */ d(n.Provider, { value: l, children: a });
  }, "Provider");
  r.displayName = e + "Provider";
  function i(o, a = {}) {
    const { optional: s = !1 } = a, l = C.useContext(n);
    if (l) return l;
    if (t !== void 0) return t;
    if (!s)
      throw new Error(`\`${o}\` must be used within \`${e}\``);
  }
  return Bt(i, "useContext"), [r, i];
}
Bt(Km, "createContext");
// @__NO_SIDE_EFFECTS__
function Pn(e, t = []) {
  let n = [];
  function r(o, a) {
    const s = C.createContext(a);
    s.displayName = o + "Context";
    const l = n.length;
    n = [...n, a];
    const c = /* @__PURE__ */ Bt((u) => {
      const { scope: p, children: h, ...m } = u, y = p?.[e]?.[l] || s, v = C.useMemo(() => m, Object.values(m));
      return /* @__PURE__ */ d(y.Provider, { value: v, children: h });
    }, "Provider");
    c.displayName = o + "Provider";
    function f(u, p, h = {}) {
      const { optional: m = !1 } = h, y = p?.[e]?.[l] || s, v = C.useContext(y);
      if (v) return v;
      if (a !== void 0) return a;
      if (!m)
        throw new Error(`\`${u}\` must be used within \`${o}\``);
    }
    return Bt(f, "useContext"), [c, f];
  }
  Bt(r, "createContext");
  const i = /* @__PURE__ */ Bt(() => {
    const o = n.map((a) => C.createContext(a));
    return /* @__PURE__ */ Bt(function(s) {
      const l = s?.[e] || o;
      return C.useMemo(
        () => ({ [`__scope${e}`]: { ...s, [e]: l } }),
        [s, l]
      );
    }, "useScope");
  }, "createScope");
  return i.scopeName = e, [r, Id(i, ...t)];
}
Bt(Pn, "createContextScope");
function Id(...e) {
  const t = e[0];
  if (e.length === 1) return t;
  const n = /* @__PURE__ */ Bt(() => {
    const r = e.map((i) => ({
      useScope: i(),
      scopeName: i.scopeName
    }));
    return /* @__PURE__ */ Bt(function(o) {
      const a = r.reduce((s, { useScope: l, scopeName: c }) => {
        const u = l(o)[`__scope${c}`];
        return { ...s, ...u };
      }, {});
      return C.useMemo(() => ({ [`__scope${t.scopeName}`]: a }), [a]);
    }, "useComposedScopes");
  }, "createScope");
  return n.scopeName = t.scopeName, n;
}
Bt(Id, "composeContextScopes");
var Ot = globalThis?.document ? C.useLayoutEffect : () => {
}, Xm = Object.defineProperty, Qm = (e, t) => Xm(e, "name", { value: t, configurable: !0 }), fc = C[" useEffectEvent ".trim().toString()], hc = C[" useInsertionEffect ".trim().toString()];
function _d(e) {
  if (typeof fc == "function")
    return fc(e);
  const t = C.useRef(() => {
    throw new Error("Cannot call an event handler while rendering.");
  });
  return typeof hc == "function" ? hc(() => {
    t.current = e;
  }) : Ot(() => {
    t.current = e;
  }), C.useMemo(() => ((...n) => t.current?.(...n)), []);
}
Qm(_d, "useEffectEvent");
var Jm = Object.defineProperty, Xi = (e, t) => Jm(e, "name", { value: t, configurable: !0 }), Zm = C[" useInsertionEffect ".trim().toString()] || Ot;
function Qi({
  prop: e,
  defaultProp: t,
  onChange: n = /* @__PURE__ */ Xi(() => {
  }, "onChange"),
  caller: r
}) {
  const [i, o, a] = Ed({
    defaultProp: t,
    onChange: n
  }), s = e !== void 0, l = s ? e : i, c = C.useCallback(
    (f) => {
      if (s) {
        const u = Td(f) ? f(e) : f;
        u !== e && a.current?.(u);
      } else
        o(f);
    },
    [s, e, o, a]
  );
  return [l, c];
}
Xi(Qi, "useControllableState");
function Ed({
  defaultProp: e,
  onChange: t
}) {
  const [n, r] = C.useState(e), i = C.useRef(n), o = C.useRef(t);
  return Zm(() => {
    o.current = t;
  }, [t]), C.useEffect(() => {
    i.current !== n && (o.current?.(n), i.current = n);
  }, [n, i]), [n, r, o];
}
Xi(Ed, "useUncontrolledState");
function Td(e) {
  return typeof e == "function";
}
Xi(Td, "isFunction");
var pc = /* @__PURE__ */ Symbol("RADIX:SYNC_STATE");
function eg(e, t, n, r) {
  const { prop: i, defaultProp: o, onChange: a, caller: s } = t, l = i !== void 0, c = _d(a), f = [{ ...n, state: o }];
  r && f.push(r);
  const [u, p] = C.useReducer(
    (v, g) => {
      if (g.type === pc)
        return { ...v, state: g.state };
      const x = e(v, g);
      return l && !Object.is(x.state, v.state) && c(x.state), x;
    },
    ...f
  ), h = u.state, m = C.useRef(h);
  C.useEffect(() => {
    m.current !== h && (m.current = h, l || c(h));
  }, [h, m, l]);
  const y = C.useMemo(() => i !== void 0 ? { ...u, state: i } : u, [u, i]);
  return C.useEffect(() => {
    l && !Object.is(i, u.state) && p({ type: pc, state: i });
  }, [i, u.state, l]), [y, p];
}
Xi(eg, "useControllableStateReducer");
var tg = Object.defineProperty, Ut = (e, t) => tg(e, "name", { value: t, configurable: !0 });
// @__NO_SIDE_EFFECTS__
function Kn(e) {
  const t = C.forwardRef((n, r) => {
    let { children: i, ...o } = n, a = null, s = !1;
    const l = [];
    ps(i) && typeof po == "function" && (i = po(i._payload)), C.Children.forEach(i, (p) => {
      if (Dd(p)) {
        s = !0;
        const h = p;
        let m = "child" in h.props ? h.props.child : h.props.children;
        ps(m) && typeof po == "function" && (m = po(m._payload)), a = rg(h, m), l.push(a?.props?.children);
      } else
        l.push(p);
    }), a ? a = C.cloneElement(a, void 0, l) : (
      // A `Slottable` was found but it didn't resolve to a single element (e.g.
      // it wrapped multiple elements, text, or a render-prop `child` that
      // wasn't an element). Don't fall back to treating the `Slottable` wrapper
      // itself as the slot target — throw a descriptive error below instead.
      !s && C.Children.count(i) === 1 && C.isValidElement(i) && (a = i)
    );
    const c = a ? Pd(a) : void 0, f = Xe(r, c);
    if (!a) {
      if (i || i === 0)
        throw new Error(
          s ? ag(e) : og(e)
        );
      return i;
    }
    const u = Nd(o, a.props ?? {});
    return a.type !== C.Fragment && (u.ref = r ? f : c), C.cloneElement(a, u);
  });
  return t.displayName = `${e}.Slot`, t;
}
Ut(Kn, "createSlot");
var Ad = /* @__PURE__ */ Symbol.for("radix.slottable");
// @__NO_SIDE_EFFECTS__
function ng(e) {
  const t = /* @__PURE__ */ Ut((n) => "child" in n ? n.children(n.child) : n.children, "Slottable");
  return t.displayName = `${e}.Slottable`, t.__radixId = Ad, t;
}
Ut(ng, "createSlottable");
var rg = /* @__PURE__ */ Ut((e, t) => {
  if ("child" in e.props) {
    const n = e.props.child;
    return C.isValidElement(n) ? C.cloneElement(n, void 0, e.props.children(n.props.children)) : null;
  }
  return C.isValidElement(t) ? t : null;
}, "getSlottableElementFromSlottable");
function Nd(e, t) {
  const n = { ...t };
  for (const r in t) {
    const i = e[r], o = t[r];
    /^on[A-Z]/.test(r) ? i && o ? n[r] = (...s) => {
      const l = o(...s);
      return i(...s), l;
    } : i && (n[r] = i) : r === "style" ? n[r] = { ...i, ...o } : r === "className" ? n[r] = [i, o].filter(Boolean).join(" ") : r === "aria-describedby" && (n[r] = Od(o, i));
  }
  return { ...e, ...n };
}
Ut(Nd, "mergeProps");
function Pd(e) {
  let t = Object.getOwnPropertyDescriptor(e.props, "ref")?.get, n = t && "isReactWarning" in t && t.isReactWarning;
  return n ? e.ref : (t = Object.getOwnPropertyDescriptor(e, "ref")?.get, n = t && "isReactWarning" in t && t.isReactWarning, n ? e.props.ref : e.props.ref || e.ref);
}
Ut(Pd, "getElementRef");
function Dd(e) {
  return C.isValidElement(e) && typeof e.type == "function" && "__radixId" in e.type && e.type.__radixId === Ad;
}
Ut(Dd, "isSlottable");
var ig = /* @__PURE__ */ Symbol.for("react.lazy");
function ps(e) {
  return e != null && typeof e == "object" && "$$typeof" in e && e.$$typeof === ig && "_payload" in e && Rd(e._payload);
}
Ut(ps, "isLazyComponent");
function Rd(e) {
  return typeof e == "object" && e !== null && "then" in e;
}
Ut(Rd, "isPromiseLike");
function Od(...e) {
  const t = /* @__PURE__ */ new Set();
  for (const n of e)
    if (typeof n == "string")
      for (const r of String(n).trim().split(/\s+/))
        r && t.add(r);
  return t.size > 0 ? Array.from(t).join(" ") : void 0;
}
Ut(Od, "concatAriaDescribedby");
var og = /* @__PURE__ */ Ut((e) => `${e} failed to slot onto its children. Expected a single React element child or \`Slottable\`.`, "createSlotError"), ag = /* @__PURE__ */ Ut((e) => `${e} failed to slot onto its \`Slottable\`. Expected \`Slottable\` to receive a single React element child.`, "createSlottableError"), po = C[" use ".trim().toString()], sg = Object.defineProperty, lg = (e, t) => sg(e, "name", { value: t, configurable: !0 }), cg = [
  "a",
  "button",
  "div",
  "form",
  "h2",
  "h3",
  "img",
  "input",
  "label",
  "li",
  "nav",
  "ol",
  "p",
  "select",
  "span",
  "svg",
  "ul"
], Je = cg.reduce((e, t) => {
  const n = /* @__PURE__ */ Kn(`Primitive.${t}`), r = C.forwardRef((i, o) => {
    const { asChild: a, ...s } = i, l = a ? n : t;
    return typeof window < "u" && (window[/* @__PURE__ */ Symbol.for("radix-ui")] = !0), /* @__PURE__ */ d(l, { ...s, ref: o });
  });
  return r.displayName = `Primitive.${t}`, { ...e, [t]: r };
}, {});
function rl(e, t) {
  e && Ks.flushSync(() => e.dispatchEvent(t));
}
lg(rl, "dispatchDiscreteCustomEvent");
var ug = Object.defineProperty, ot = (e, t) => ug(e, "name", { value: t, configurable: !0 });
// @__NO_SIDE_EFFECTS__
function il(e) {
  const t = e + "CollectionProvider", [n, r] = /* @__PURE__ */ Pn(t), [i, o] = n(
    t,
    { collectionRef: { current: null }, itemMap: /* @__PURE__ */ new Map() }
  ), a = /* @__PURE__ */ ot((y) => {
    const { scope: v, children: g } = y, x = C.useRef(null), w = C.useRef(/* @__PURE__ */ new Map()).current;
    return /* @__PURE__ */ d(i, { scope: v, itemMap: w, collectionRef: x, children: g });
  }, "CollectionProvider");
  a.displayName = t;
  const s = e + "CollectionSlot", l = /* @__PURE__ */ Kn(s), c = C.forwardRef(
    (y, v) => {
      const { scope: g, children: x } = y, w = o(s, g), k = Xe(v, w.collectionRef);
      return /* @__PURE__ */ d(l, { ref: k, children: x });
    }
  );
  c.displayName = s;
  const f = e + "CollectionItemSlot", u = "data-radix-collection-item", p = /* @__PURE__ */ Kn(f), h = C.forwardRef(
    (y, v) => {
      const { scope: g, children: x, ...w } = y, k = C.useRef(null), A = Xe(v, k), I = o(f, g);
      return C.useEffect(() => (I.itemMap.set(k, { ref: k, ...w }), () => {
        I.itemMap.delete(k);
      })), /* @__PURE__ */ d(p, { [u]: "", ref: A, children: x });
    }
  );
  h.displayName = f;
  function m(y) {
    const v = o(e + "CollectionConsumer", y);
    return C.useCallback(() => {
      const x = v.collectionRef.current;
      if (!x) return [];
      const w = Array.from(x.querySelectorAll(`[${u}]`));
      return Array.from(v.itemMap.values()).sort(
        (I, D) => w.indexOf(I.ref.current) - w.indexOf(D.ref.current)
      );
    }, [v.collectionRef, v.itemMap]);
  }
  return ot(m, "useCollection"), [
    { Provider: a, Slot: c, ItemSlot: h },
    m,
    r
  ];
}
ot(il, "createCollection");
var mc = /* @__PURE__ */ new WeakMap(), qe, Rt, _a = (Rt = class extends Map {
  constructor(n) {
    super(n);
    tc(this, qe);
    Ca(this, qe, [...super.keys()]), mc.set(this, !0);
  }
  set(n, r) {
    return mc.get(this) && (this.has(n) ? dt(this, qe)[dt(this, qe).indexOf(n)] = n : dt(this, qe).push(n)), super.set(n, r), this;
  }
  insert(n, r, i) {
    const o = this.has(r), a = dt(this, qe).length, s = ol(n);
    let l = s >= 0 ? s : a + s;
    const c = l < 0 || l >= a ? -1 : l;
    if (c === this.size || o && c === this.size - 1 || c === -1)
      return this.set(r, i), this;
    const f = this.size + (o ? 0 : 1);
    s < 0 && l++;
    const u = [...dt(this, qe)];
    let p, h = !1;
    for (let m = l; m < f; m++)
      if (l === m) {
        let y = u[m];
        u[m] === r && (y = u[m + 1]), o && this.delete(r), p = this.get(y), this.set(r, i);
      } else {
        !h && u[m - 1] === r && (h = !0);
        const y = u[h ? m : m - 1], v = p;
        p = this.get(y), this.delete(y), this.set(y, v);
      }
    return this;
  }
  with(n, r, i) {
    const o = new Rt(this);
    return o.insert(n, r, i), o;
  }
  before(n) {
    const r = dt(this, qe).indexOf(n) - 1;
    if (!(r < 0))
      return this.entryAt(r);
  }
  /**
   * Sets a new key-value pair at the position before the given key.
   */
  setBefore(n, r, i) {
    const o = dt(this, qe).indexOf(n);
    return o === -1 ? this : this.insert(o, r, i);
  }
  after(n) {
    let r = dt(this, qe).indexOf(n);
    if (r = r === -1 || r === this.size - 1 ? -1 : r + 1, r !== -1)
      return this.entryAt(r);
  }
  /**
   * Sets a new key-value pair at the position after the given key.
   */
  setAfter(n, r, i) {
    const o = dt(this, qe).indexOf(n);
    return o === -1 ? this : this.insert(o + 1, r, i);
  }
  first() {
    return this.entryAt(0);
  }
  last() {
    return this.entryAt(-1);
  }
  clear() {
    return Ca(this, qe, []), super.clear();
  }
  delete(n) {
    const r = super.delete(n);
    return r && dt(this, qe).splice(dt(this, qe).indexOf(n), 1), r;
  }
  deleteAt(n) {
    const r = this.keyAt(n);
    return r !== void 0 ? this.delete(r) : !1;
  }
  at(n) {
    const r = Eo(dt(this, qe), n);
    if (r !== void 0)
      return this.get(r);
  }
  entryAt(n) {
    const r = Eo(dt(this, qe), n);
    if (r !== void 0)
      return [r, this.get(r)];
  }
  indexOf(n) {
    return dt(this, qe).indexOf(n);
  }
  keyAt(n) {
    return Eo(dt(this, qe), n);
  }
  from(n, r) {
    const i = this.indexOf(n);
    if (i === -1)
      return;
    let o = i + r;
    return o < 0 && (o = 0), o >= this.size && (o = this.size - 1), this.at(o);
  }
  keyFrom(n, r) {
    const i = this.indexOf(n);
    if (i === -1)
      return;
    let o = i + r;
    return o < 0 && (o = 0), o >= this.size && (o = this.size - 1), this.keyAt(o);
  }
  find(n, r) {
    let i = 0;
    for (const o of this) {
      if (Reflect.apply(n, r, [o, i, this]))
        return o;
      i++;
    }
  }
  findIndex(n, r) {
    let i = 0;
    for (const o of this) {
      if (Reflect.apply(n, r, [o, i, this]))
        return i;
      i++;
    }
    return -1;
  }
  filter(n, r) {
    const i = [];
    let o = 0;
    for (const a of this)
      Reflect.apply(n, r, [a, o, this]) && i.push(a), o++;
    return new Rt(i);
  }
  map(n, r) {
    const i = [];
    let o = 0;
    for (const a of this)
      i.push([a[0], Reflect.apply(n, r, [a, o, this])]), o++;
    return new Rt(i);
  }
  reduce(...n) {
    const [r, i] = n;
    let o = 0, a = i ?? this.at(0);
    for (const s of this)
      o === 0 && n.length === 1 ? a = s : a = Reflect.apply(r, this, [a, s, o, this]), o++;
    return a;
  }
  reduceRight(...n) {
    const [r, i] = n;
    let o = i ?? this.at(-1);
    for (let a = this.size - 1; a >= 0; a--) {
      const s = this.at(a);
      a === this.size - 1 && n.length === 1 ? o = s : o = Reflect.apply(r, this, [o, s, a, this]);
    }
    return o;
  }
  toSorted(n) {
    const r = [...this.entries()].sort(n);
    return new Rt(r);
  }
  toReversed() {
    const n = new Rt();
    for (let r = this.size - 1; r >= 0; r--) {
      const i = this.keyAt(r), o = this.get(i);
      n.set(i, o);
    }
    return n;
  }
  toSpliced(...n) {
    const r = [...this.entries()];
    return r.splice(...n), new Rt(r);
  }
  slice(n, r) {
    const i = new Rt();
    let o = this.size - 1;
    if (n === void 0)
      return i;
    n < 0 && (n = n + this.size), r !== void 0 && r > 0 && (o = r - 1);
    for (let a = n; a <= o; a++) {
      const s = this.keyAt(a), l = this.get(s);
      i.set(s, l);
    }
    return i;
  }
  every(n, r) {
    let i = 0;
    for (const o of this) {
      if (!Reflect.apply(n, r, [o, i, this]))
        return !1;
      i++;
    }
    return !0;
  }
  some(n, r) {
    let i = 0;
    for (const o of this) {
      if (Reflect.apply(n, r, [o, i, this]))
        return !0;
      i++;
    }
    return !1;
  }
}, qe = new WeakMap(), ot(Rt, "OrderedDict"), Rt);
function Eo(e, t) {
  if ("at" in Array.prototype)
    return Array.prototype.at.call(e, t);
  const n = Fd(e, t);
  return n === -1 ? void 0 : e[n];
}
ot(Eo, "at");
function Fd(e, t) {
  const n = e.length, r = ol(t), i = r >= 0 ? r : n + r;
  return i < 0 || i >= n ? -1 : i;
}
ot(Fd, "toSafeIndex");
function ol(e) {
  return e !== e || e === 0 ? 0 : Math.trunc(e);
}
ot(ol, "toSafeInteger");
// @__NO_SIDE_EFFECTS__
function dg(e) {
  const t = e + "CollectionProvider", [n, r] = /* @__PURE__ */ Pn(t), [i, o] = n(
    t,
    {
      collectionElement: null,
      collectionRef: { current: null },
      collectionRefObject: { current: null },
      itemMap: new _a(),
      setItemMap: /* @__PURE__ */ ot(() => {
      }, "setItemMap")
    }
  ), a = /* @__PURE__ */ ot(({ state: w, ...k }) => w ? /* @__PURE__ */ d(l, { ...k, state: w }) : /* @__PURE__ */ d(s, { ...k }), "CollectionProvider");
  a.displayName = t;
  const s = /* @__PURE__ */ ot((w) => {
    const k = v();
    return /* @__PURE__ */ d(l, { ...w, state: k });
  }, "CollectionInit");
  s.displayName = t + "Init";
  const l = /* @__PURE__ */ ot((w) => {
    const { scope: k, children: A, state: I } = w, D = C.useRef(null), [L, B] = C.useState(
      null
    ), N = Xe(D, B), [P, M] = I;
    return C.useEffect(() => {
      if (!L) return;
      const W = zd(() => {
      });
      return W.observe(L, {
        childList: !0,
        subtree: !0
      }), () => {
        W.disconnect();
      };
    }, [L]), /* @__PURE__ */ d(
      i,
      {
        scope: k,
        itemMap: P,
        setItemMap: M,
        collectionRef: N,
        collectionRefObject: D,
        collectionElement: L,
        children: A
      }
    );
  }, "CollectionProviderImpl");
  l.displayName = t + "Impl";
  const c = e + "CollectionSlot", f = /* @__PURE__ */ Kn(c), u = C.forwardRef(
    (w, k) => {
      const { scope: A, children: I } = w, D = o(c, A), L = Xe(k, D.collectionRef);
      return /* @__PURE__ */ d(f, { ref: L, children: I });
    }
  );
  u.displayName = c;
  const p = e + "CollectionItemSlot", h = "data-radix-collection-item", m = /* @__PURE__ */ Kn(p), y = C.forwardRef(
    (w, k) => {
      const { scope: A, children: I, ...D } = w, L = C.useRef(null), [B, N] = C.useState(null), P = Xe(k, L, N), M = o(p, A), { setItemMap: W } = M, $ = C.useRef(D);
      Ld($.current, D) || ($.current = D);
      const U = $.current;
      return C.useEffect(() => {
        const X = U;
        return W((J) => B ? J.has(B) ? J.set(B, { ...X, element: B }).toSorted(ms) : (J.set(B, { ...X, element: B }), J.toSorted(ms)) : J), () => {
          W((J) => !B || !J.has(B) ? J : (J.delete(B), new _a(J)));
        };
      }, [B, U, W]), /* @__PURE__ */ d(m, { [h]: "", ref: P, children: I });
    }
  );
  y.displayName = p;
  function v() {
    return C.useState(new _a());
  }
  ot(v, "useInitCollection");
  function g(w) {
    const { itemMap: k } = o(e + "CollectionConsumer", w);
    return k;
  }
  return ot(g, "useCollection"), [
    { Provider: a, Slot: u, ItemSlot: y },
    {
      createCollectionScope: r,
      useCollection: g,
      useInitCollection: v
    }
  ];
}
ot(dg, "createCollection");
function Ld(e, t) {
  if (e === t) return !0;
  if (typeof e != "object" || typeof t != "object" || e == null || t == null) return !1;
  const n = Object.keys(e), r = Object.keys(t);
  if (n.length !== r.length) return !1;
  for (const i of n)
    if (!Object.prototype.hasOwnProperty.call(t, i) || e[i] !== t[i]) return !1;
  return !0;
}
ot(Ld, "shallowEqual");
function Md(e, t) {
  return !!(t.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_PRECEDING);
}
ot(Md, "isElementPreceding");
function ms(e, t) {
  return !e[1].element || !t[1].element ? 0 : Md(e[1].element, t[1].element) ? -1 : 1;
}
ot(ms, "sortByDocumentPosition");
function zd(e) {
  return new MutationObserver((n) => {
    for (const r of n)
      if (r.type === "childList") {
        e();
        return;
      }
  });
}
ot(zd, "getChildListObserver");
var fg = Object.defineProperty, hg = (e, t) => fg(e, "name", { value: t, configurable: !0 }), pg = {
  LTR: "ltr"
}, mg = C.createContext(void 0);
function ea(e) {
  const t = C.useContext(mg);
  return e || t || pg.LTR;
}
hg(ea, "useDirection");
var gg = Object.defineProperty, yg = (e, t) => gg(e, "name", { value: t, configurable: !0 });
function Tn(e) {
  const t = C.useRef(e);
  return C.useEffect(() => {
    t.current = e;
  }), C.useMemo(() => ((...n) => t.current?.(...n)), []);
}
yg(Tn, "useCallbackRef");
var vg = Object.defineProperty, it = (e, t) => vg(e, "name", { value: t, configurable: !0 }), gs = "dismissableLayer.update", bg = "dismissableLayer.pointerDownOutside", wg = "dismissableLayer.focusOutside", gc, Bd = C.createContext({
  layers: /* @__PURE__ */ new Set(),
  layersWithOutsidePointerEventsDisabled: /* @__PURE__ */ new Set(),
  branches: /* @__PURE__ */ new Set(),
  // Outside elements that belong to a layer's own dismiss affordance (eg, a
  // dialog overlay). Pressing them should dismiss the layer regardless of
  // whether or not they stop propagation.
  //
  // See https://github.com/radix-ui/primitives/issues/3346
  dismissableSurfaces: /* @__PURE__ */ new Set()
}), Ud = /* @__PURE__ */ C.forwardRef(
  // blank line to reduce diff noise
  /* @__PURE__ */ it(function(t, n) {
    const {
      disableOutsidePointerEvents: r = !1,
      deferPointerDownOutside: i = !1,
      onEscapeKeyDown: o,
      onPointerDownOutside: a,
      onFocusOutside: s,
      onInteractOutside: l,
      onDismiss: c,
      ...f
    } = t, u = C.useContext(Bd), [p, h] = C.useState(null), m = p?.ownerDocument ?? globalThis?.document, [, y] = C.useState({}), v = Xe(n, h), g = Array.from(u.layers), [x] = [
      ...u.layersWithOutsidePointerEventsDisabled
    ].slice(-1), w = x ? g.indexOf(x) : -1, k = p ? g.indexOf(p) : -1, A = u.layersWithOutsidePointerEventsDisabled.size > 0, I = k >= w, D = C.useRef(!1), L = Hd(
      (M) => {
        a?.(M), l?.(M), M.defaultPrevented || c?.();
      },
      {
        ownerDocument: m,
        deferPointerDownOutside: i,
        isDeferredPointerDownOutsideRef: D,
        dismissableSurfaces: u.dismissableSurfaces,
        shouldHandlePointerDownOutside: C.useCallback(
          (M) => {
            if (!(M instanceof Node))
              return !1;
            const W = [...u.branches].some(
              ($) => $.contains(M)
            );
            return I && !W;
          },
          [u.branches, I]
        )
      }
    ), B = $d((M) => {
      if (i && D.current)
        return;
      const W = M.target;
      [...u.branches].some((U) => U.contains(W)) || (s?.(M), l?.(M), M.defaultPrevented || c?.());
    }, m), N = p ? k === g.length - 1 : !1, P = Tn((M) => {
      M.key === "Escape" && (o?.(M), !M.defaultPrevented && c && (M.preventDefault(), c()));
    });
    return C.useEffect(() => {
      if (N)
        return m.addEventListener("keydown", P, { capture: !0 }), () => m.removeEventListener("keydown", P, { capture: !0 });
    }, [m, N, P]), C.useEffect(() => {
      if (p)
        return r && (u.layersWithOutsidePointerEventsDisabled.size === 0 && (gc = m.body.style.pointerEvents, m.body.style.pointerEvents = "none"), u.layersWithOutsidePointerEventsDisabled.add(p)), u.layers.add(p), ys(), () => {
          r && (u.layersWithOutsidePointerEventsDisabled.delete(p), u.layersWithOutsidePointerEventsDisabled.size === 0 && (m.body.style.pointerEvents = gc));
        };
    }, [p, m, r, u]), C.useEffect(() => () => {
      p && (u.layers.delete(p), u.layersWithOutsidePointerEventsDisabled.delete(p), ys());
    }, [p, u]), C.useEffect(() => {
      const M = /* @__PURE__ */ it(() => y({}), "handleUpdate");
      return document.addEventListener(gs, M), () => document.removeEventListener(gs, M);
    }, []), /* @__PURE__ */ d(
      Je.div,
      {
        ...f,
        ref: v,
        style: {
          pointerEvents: A ? I ? "auto" : "none" : void 0,
          ...t.style
        },
        onFocusCapture: ke(t.onFocusCapture, B.onFocusCapture),
        onBlurCapture: ke(t.onBlurCapture, B.onBlurCapture),
        onPointerDownCapture: ke(
          t.onPointerDownCapture,
          L.onPointerDownCapture
        )
      }
    );
  }, "DismissableLayer")
);
function jd() {
  const e = C.useContext(Bd), [t, n] = C.useState(null);
  return C.useEffect(() => {
    if (t)
      return e.dismissableSurfaces.add(t), () => {
        e.dismissableSurfaces.delete(t);
      };
  }, [t, e.dismissableSurfaces]), n;
}
it(jd, "useDismissableLayerSurface");
var xg = /* @__PURE__ */ it(() => !0, "IS_TRUE");
function Hd(e, t) {
  const {
    ownerDocument: n = globalThis?.document,
    deferPointerDownOutside: r = !1,
    isDeferredPointerDownOutsideRef: i,
    dismissableSurfaces: o,
    shouldHandlePointerDownOutside: a = xg
  } = t, s = Tn(e), l = C.useRef(!1), c = C.useRef(!1), f = C.useRef(/* @__PURE__ */ new Map()), u = C.useRef(() => {
  });
  return C.useEffect(() => {
    function p() {
      c.current = !1, i.current = !1, f.current.clear();
    }
    it(p, "resetOutsideInteraction");
    function h() {
      return Array.from(f.current.values()).some(Boolean);
    }
    it(h, "isOutsideInteractionIntercepted");
    function m(w) {
      if (!c.current)
        return;
      const k = w.target;
      k instanceof Node && [...o].some((I) => I.contains(k)) || f.current.set(w.type, !0), w.type === "click" && window.setTimeout(() => {
        c.current && u.current();
      }, 0);
    }
    it(m, "handleInteractionCapture");
    function y(w) {
      c.current && f.current.set(w.type, !1);
    }
    it(y, "handleInteractionBubble");
    const v = /* @__PURE__ */ it((w) => {
      if (w.target && !l.current) {
        let k = function() {
          n.removeEventListener("click", u.current);
          const I = h();
          p(), I || al(
            bg,
            s,
            A,
            { discrete: !0 }
          );
        };
        if (it(k, "handleAndDispatchPointerDownOutsideEvent"), !a(w.target)) {
          n.removeEventListener("click", u.current), p(), l.current = !1;
          return;
        }
        const A = { originalEvent: w };
        c.current = !0, i.current = r && w.button === 0, f.current.clear(), !r || w.button !== 0 ? k() : (n.removeEventListener("click", u.current), u.current = k, n.addEventListener("click", u.current, { once: !0 }));
      } else
        n.removeEventListener("click", u.current), p();
      l.current = !1;
    }, "handlePointerDown"), g = [
      "pointerup",
      "mousedown",
      "mouseup",
      "touchstart",
      "touchend",
      "click"
    ];
    for (const w of g)
      n.addEventListener(w, m, !0), n.addEventListener(w, y);
    const x = window.setTimeout(() => {
      n.addEventListener("pointerdown", v);
    }, 0);
    return () => {
      window.clearTimeout(x), n.removeEventListener("pointerdown", v), n.removeEventListener("click", u.current);
      for (const w of g)
        n.removeEventListener(w, m, !0), n.removeEventListener(w, y);
    };
  }, [
    n,
    s,
    r,
    i,
    o,
    a
  ]), {
    // ensures we check React component tree (not just DOM tree)
    onPointerDownCapture: /* @__PURE__ */ it(() => l.current = !0, "onPointerDownCapture")
  };
}
it(Hd, "usePointerDownOutside");
function $d(e, t = globalThis?.document) {
  const n = Tn(e), r = C.useRef(!1);
  return C.useEffect(() => {
    const i = /* @__PURE__ */ it((o) => {
      o.target && !r.current && al(wg, n, { originalEvent: o }, {
        discrete: !1
      });
    }, "handleFocus");
    return t.addEventListener("focusin", i), () => t.removeEventListener("focusin", i);
  }, [t, n]), {
    onFocusCapture: /* @__PURE__ */ it(() => r.current = !0, "onFocusCapture"),
    onBlurCapture: /* @__PURE__ */ it(() => r.current = !1, "onBlurCapture")
  };
}
it($d, "useFocusOutside");
function ys() {
  const e = new CustomEvent(gs);
  document.dispatchEvent(e);
}
it(ys, "dispatchUpdate");
function al(e, t, n, { discrete: r }) {
  const i = n.originalEvent.target, o = new CustomEvent(e, { bubbles: !1, cancelable: !0, detail: n });
  t && i.addEventListener(e, t, { once: !0 }), r ? rl(i, o) : i.dispatchEvent(o);
}
it(al, "handleAndDispatchCustomEvent");
var kg = Object.defineProperty, sl = (e, t) => kg(e, "name", { value: t, configurable: !0 }), mo = 0, zr = null;
function Sg(e) {
  return ta(), e.children;
}
sl(Sg, "FocusGuards");
function ta() {
  C.useEffect(() => {
    zr || (zr = { start: vs(), end: vs() });
    const { start: e, end: t } = zr;
    return document.body.firstElementChild !== e && document.body.insertAdjacentElement("afterbegin", e), document.body.lastElementChild !== t && document.body.insertAdjacentElement("beforeend", t), mo++, () => {
      mo === 1 && (zr?.start.remove(), zr?.end.remove(), zr = null), mo = Math.max(0, mo - 1);
    };
  }, []);
}
sl(ta, "useFocusGuards");
function vs() {
  const e = document.createElement("span");
  return e.setAttribute("data-radix-focus-guard", ""), e.tabIndex = 0, e.style.outline = "none", e.style.opacity = "0", e.style.position = "fixed", e.style.pointerEvents = "none", e;
}
sl(vs, "createFocusGuard");
var Cg = Object.defineProperty, Ke = (e, t) => Cg(e, "name", { value: t, configurable: !0 }), Ea = "focusScope.autoFocusOnMount", Ta = "focusScope.autoFocusOnUnmount", yc = { bubbles: !1, cancelable: !0 }, Wd = /* @__PURE__ */ C.forwardRef(
  /* @__PURE__ */ Ke(function(t, n) {
    const {
      loop: r = !1,
      trapped: i = !1,
      branches: o,
      onMountAutoFocus: a,
      onUnmountAutoFocus: s,
      ...l
    } = t, [c, f] = C.useState(null), u = Tn(a), p = Tn(s), h = C.useRef(null), m = Xe(n, f), y = C.useRef(o);
    C.useEffect(() => {
      y.current = o;
    });
    const v = C.useCallback(
      (w) => w ? c?.contains(w) ? !0 : !!y.current?.some((k) => k.contains(w)) : !1,
      [c]
    ), g = C.useRef({
      paused: !1,
      pause() {
        this.paused = !0;
      },
      resume() {
        this.paused = !1;
      }
    }).current;
    C.useEffect(() => {
      if (i) {
        let w = function(D) {
          if (g.paused || !c) return;
          const L = D.target;
          v(L) ? h.current = L : bn(h.current, { select: !0 });
        }, k = function(D) {
          if (g.paused || !c) return;
          const L = D.relatedTarget;
          L !== null && (v(L) || bn(h.current, { select: !0 }));
        }, A = function(D) {
          if (document.activeElement === document.body)
            for (const B of D)
              B.removedNodes.length > 0 && bn(c);
        };
        Ke(w, "handleFocusIn"), Ke(k, "handleFocusOut"), Ke(A, "handleMutations"), document.addEventListener("focusin", w), document.addEventListener("focusout", k);
        const I = new MutationObserver(A);
        return c && I.observe(c, { childList: !0, subtree: !0 }), () => {
          document.removeEventListener("focusin", w), document.removeEventListener("focusout", k), I.disconnect();
        };
      }
    }, [i, c, g.paused, v]), C.useEffect(() => {
      if (c) {
        vc.add(g);
        const w = document.activeElement;
        if (!c.contains(w)) {
          const A = new CustomEvent(Ea, yc);
          c.addEventListener(Ea, u), c.dispatchEvent(A), A.defaultPrevented || (Gd(Jd(ul(c)), { select: !0 }), document.activeElement === w && bn(c));
        }
        return () => {
          c.removeEventListener(Ea, u), setTimeout(() => {
            const A = new CustomEvent(Ta, yc);
            c.addEventListener(Ta, p), c.dispatchEvent(A), A.defaultPrevented || bn(w ?? document.body, { select: !0 }), c.removeEventListener(Ta, p), vc.remove(g);
          }, 0);
        };
      }
    }, [c, u, p, g]);
    const x = C.useCallback(
      (w) => {
        if (!r && !i || g.paused) return;
        const k = w.key === "Tab" && !w.altKey && !w.ctrlKey && !w.metaKey, A = document.activeElement;
        if (k && A) {
          const I = w.currentTarget, [D, L] = Yd(I);
          D && L ? !w.shiftKey && A === L ? (w.preventDefault(), r && bn(D, { select: !0 })) : w.shiftKey && A === D && (w.preventDefault(), r && bn(L, { select: !0 })) : A === I && w.preventDefault();
        }
      },
      [r, i, g.paused]
    );
    return /* @__PURE__ */ d(Je.div, { tabIndex: -1, ...l, ref: m, onKeyDown: x });
  }, "FocusScope")
), Vd = C.createContext(null);
function ll({ registry: e, children: t }) {
  return e ? /* @__PURE__ */ d(Vd.Provider, { value: e, children: t }) : t;
}
Ke(ll, "FocusScopeBranchProvider");
function cl() {
  const [e, t] = C.useState([]), n = C.useMemo(
    () => ({
      add: /* @__PURE__ */ Ke((r) => t((i) => i.includes(r) ? i : [...i, r]), "add"),
      remove: /* @__PURE__ */ Ke((r) => t((i) => i.filter((o) => o !== r)), "remove")
    }),
    []
  );
  return { nodes: e, registry: n };
}
Ke(cl, "useFocusScopeBranchRegistry");
function qd(e) {
  const t = C.useContext(Vd);
  C.useEffect(() => {
    if (!(!e || !t))
      return t.add(e), () => t.remove(e);
  }, [e, t]);
}
Ke(qd, "useFocusScopeBranch");
function Gd(e, { select: t = !1 } = {}) {
  const n = document.activeElement;
  for (const r of e)
    if (bn(r, { select: t }), document.activeElement !== n) return;
}
Ke(Gd, "focusFirst");
function Yd(e) {
  const t = ul(e), n = bs(t, e), r = bs(t.reverse(), e);
  return [n, r];
}
Ke(Yd, "getTabbableEdges");
function ul(e) {
  const t = [], n = document.createTreeWalker(e, NodeFilter.SHOW_ELEMENT, {
    acceptNode: /* @__PURE__ */ Ke((r) => {
      const i = r.tagName === "INPUT" && r.type === "hidden";
      return r.disabled || r.hidden || i ? NodeFilter.FILTER_SKIP : r.tabIndex >= 0 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
    }, "acceptNode")
  });
  for (; n.nextNode(); ) t.push(n.currentNode);
  return t;
}
Ke(ul, "getTabbableCandidates");
function bs(e, t) {
  const n = typeof t.checkVisibility == "function" && t.checkVisibility({ checkVisibilityCSS: !0 });
  for (const r of e)
    if (!(n ? !r.checkVisibility({ checkVisibilityCSS: !0 }) : Kd(r, { upTo: t })))
      return r;
}
Ke(bs, "findVisible");
function Kd(e, { upTo: t }) {
  if (getComputedStyle(e).visibility === "hidden") return !0;
  for (; e; ) {
    if (t !== void 0 && e === t) return !1;
    if (getComputedStyle(e).display === "none") return !0;
    e = e.parentElement;
  }
  return !1;
}
Ke(Kd, "isHidden");
function Xd(e) {
  return e instanceof HTMLInputElement && "select" in e;
}
Ke(Xd, "isSelectableInput");
function bn(e, { select: t = !1 } = {}) {
  if (e && e.focus) {
    const n = document.activeElement;
    e.focus({ preventScroll: !0 }), e !== n && Xd(e) && t && e.select();
  }
}
Ke(bn, "focus");
var vc = Qd();
function Qd() {
  let e = [];
  return {
    add(t) {
      const n = e[0];
      t !== n && n?.pause(), e = ws(e, t), e.unshift(t);
    },
    remove(t) {
      e = ws(e, t), e[0]?.resume();
    }
  };
}
Ke(Qd, "createFocusScopesStack");
function ws(e, t) {
  const n = [...e], r = n.indexOf(t);
  return r !== -1 && n.splice(r, 1), n;
}
Ke(ws, "arrayRemove");
function Jd(e) {
  return e.filter((t) => t.tagName !== "A");
}
Ke(Jd, "removeLinks");
var Ig = Object.defineProperty, _g = (e, t) => Ig(e, "name", { value: t, configurable: !0 }), Eg = C[" useId ".trim().toString()] || (() => {
}), Tg = 0;
function qn(e) {
  const [t, n] = C.useState(Eg());
  return Ot(() => {
    e || n((r) => r ?? String(Tg++));
  }, [e]), e || (t ? `radix-${t}` : "");
}
_g(qn, "useId");
const Ag = ["top", "right", "bottom", "left"], Xn = Math.min, Cn = Math.max, Mo = Math.round, go = Math.floor, In = (e) => ({
  x: e,
  y: e
}), Ng = {
  left: "right",
  right: "left",
  bottom: "top",
  top: "bottom"
};
function Zd(e, t, n) {
  return Cn(e, Xn(t, n));
}
function An(e, t) {
  return typeof e == "function" ? e(t) : e;
}
function Qn(e) {
  return e.split("-")[0];
}
function ai(e) {
  return e.split("-")[1];
}
function dl(e) {
  return e === "x" ? "y" : "x";
}
function fl(e) {
  return e === "y" ? "height" : "width";
}
function rn(e) {
  const t = e[0];
  return t === "t" || t === "b" ? "y" : "x";
}
function hl(e) {
  return dl(rn(e));
}
function Pg(e, t, n) {
  n === void 0 && (n = !1);
  const r = ai(e), i = hl(e), o = fl(i);
  let a = i === "x" ? r === (n ? "end" : "start") ? "right" : "left" : r === "start" ? "bottom" : "top";
  return t.reference[o] > t.floating[o] && (a = zo(a)), [a, zo(a)];
}
function Dg(e) {
  const t = zo(e);
  return [xs(e), t, xs(t)];
}
function xs(e) {
  return e.includes("start") ? e.replace("start", "end") : e.replace("end", "start");
}
const bc = ["left", "right"], wc = ["right", "left"], Rg = ["top", "bottom"], Og = ["bottom", "top"];
function Fg(e, t, n) {
  switch (e) {
    case "top":
    case "bottom":
      return n ? t ? wc : bc : t ? bc : wc;
    case "left":
    case "right":
      return t ? Rg : Og;
    default:
      return [];
  }
}
function Lg(e, t, n, r) {
  const i = ai(e);
  let o = Fg(Qn(e), n === "start", r);
  return i && (o = o.map((a) => a + "-" + i), t && (o = o.concat(o.map(xs)))), o;
}
function zo(e) {
  const t = Qn(e);
  return Ng[t] + e.slice(t.length);
}
function Mg(e) {
  var t, n, r, i;
  return {
    top: (t = e.top) != null ? t : 0,
    right: (n = e.right) != null ? n : 0,
    bottom: (r = e.bottom) != null ? r : 0,
    left: (i = e.left) != null ? i : 0
  };
}
function ef(e) {
  return typeof e != "number" ? Mg(e) : {
    top: e,
    right: e,
    bottom: e,
    left: e
  };
}
function Bo(e) {
  const {
    x: t,
    y: n,
    width: r,
    height: i
  } = e;
  return {
    width: r,
    height: i,
    top: n,
    left: t,
    right: t + r,
    bottom: n + i,
    x: t,
    y: n
  };
}
function xc(e, t, n) {
  let {
    reference: r,
    floating: i
  } = e;
  const o = rn(t), a = hl(t), s = fl(a), l = Qn(t), c = o === "y", f = r.x + r.width / 2 - i.width / 2, u = r.y + r.height / 2 - i.height / 2, p = r[s] / 2 - i[s] / 2;
  let h;
  switch (l) {
    case "top":
      h = {
        x: f,
        y: r.y - i.height
      };
      break;
    case "bottom":
      h = {
        x: f,
        y: r.y + r.height
      };
      break;
    case "right":
      h = {
        x: r.x + r.width,
        y: u
      };
      break;
    case "left":
      h = {
        x: r.x - i.width,
        y: u
      };
      break;
    default:
      h = {
        x: r.x,
        y: r.y
      };
  }
  const m = ai(t);
  return m && (h[a] += p * (m === "end" ? 1 : -1) * (n && c ? -1 : 1)), h;
}
async function zg(e, t) {
  var n;
  t === void 0 && (t = {});
  const {
    x: r,
    y: i,
    platform: o,
    rects: a,
    elements: s,
    strategy: l
  } = e, {
    boundary: c = "clippingAncestors",
    rootBoundary: f = "viewport",
    elementContext: u = "floating",
    altBoundary: p = !1,
    padding: h = 0
  } = An(t, e), m = ef(h), v = s[p ? u === "floating" ? "reference" : "floating" : u], g = Bo(await o.getClippingRect({
    element: (n = await (o.isElement == null ? void 0 : o.isElement(v))) == null || n ? v : v.contextElement || await (o.getDocumentElement == null ? void 0 : o.getDocumentElement(s.floating)),
    boundary: c,
    rootBoundary: f,
    strategy: l
  })), x = u === "floating" ? {
    x: r,
    y: i,
    width: a.floating.width,
    height: a.floating.height
  } : a.reference, w = await (o.getOffsetParent == null ? void 0 : o.getOffsetParent(s.floating)), k = await (o.isElement == null ? void 0 : o.isElement(w)) && await (o.getScale == null ? void 0 : o.getScale(w)) || {
    x: 1,
    y: 1
  }, A = Bo(o.convertOffsetParentRelativeRectToViewportRelativeRect ? await o.convertOffsetParentRelativeRectToViewportRelativeRect({
    elements: s,
    rect: x,
    offsetParent: w,
    strategy: l
  }) : x);
  return {
    top: (g.top - A.top + m.top) / k.y,
    bottom: (A.bottom - g.bottom + m.bottom) / k.y,
    left: (g.left - A.left + m.left) / k.x,
    right: (A.right - g.right + m.right) / k.x
  };
}
const Bg = 50, Ug = async (e, t, n) => {
  const {
    placement: r = "bottom",
    strategy: i = "absolute",
    middleware: o = [],
    platform: a
  } = n, s = a.detectOverflow ? a : {
    ...a,
    detectOverflow: zg
  }, l = await (a.isRTL == null ? void 0 : a.isRTL(t));
  let c = await a.getElementRects({
    reference: e,
    floating: t,
    strategy: i
  }), {
    x: f,
    y: u
  } = xc(c, r, l), p = r, h = 0;
  const m = {};
  for (let y = 0; y < o.length; y++) {
    const v = o[y];
    if (!v)
      continue;
    const {
      name: g,
      fn: x
    } = v, {
      x: w,
      y: k,
      data: A,
      reset: I
    } = await x({
      x: f,
      y: u,
      initialPlacement: r,
      placement: p,
      strategy: i,
      middlewareData: m,
      rects: c,
      platform: s,
      elements: {
        reference: e,
        floating: t
      }
    });
    f = w ?? f, u = k ?? u, m[g] = {
      ...m[g],
      ...A
    }, I && h < Bg && (h++, typeof I == "object" && (I.placement && (p = I.placement), I.rects && (c = I.rects === !0 ? await a.getElementRects({
      reference: e,
      floating: t,
      strategy: i
    }) : I.rects), {
      x: f,
      y: u
    } = xc(c, p, l)), y = -1);
  }
  return {
    x: f,
    y: u,
    placement: p,
    strategy: i,
    middlewareData: m
  };
}, jg = (e) => ({
  name: "arrow",
  options: e,
  async fn(t) {
    const {
      x: n,
      y: r,
      placement: i,
      rects: o,
      platform: a,
      elements: s,
      middlewareData: l
    } = t, {
      element: c,
      padding: f = 0
    } = An(e, t) || {};
    if (c == null)
      return {};
    const u = ef(f), p = {
      x: n,
      y: r
    }, h = hl(i), m = fl(h), y = await a.getDimensions(c), v = h === "y", g = v ? "top" : "left", x = v ? "bottom" : "right", w = v ? "clientHeight" : "clientWidth", k = o.reference[m] + o.reference[h] - p[h] - o.floating[m], A = p[h] - o.reference[h], I = await (a.getOffsetParent == null ? void 0 : a.getOffsetParent(c));
    let D = I ? I[w] : 0;
    (!D || !await (a.isElement == null ? void 0 : a.isElement(I))) && (D = s.floating[w] || o.floating[m]);
    const L = k / 2 - A / 2, B = D / 2 - y[m] / 2 - 1, N = Xn(u[g], B), P = Xn(u[x], B), M = D - y[m] - P, W = D / 2 - y[m] / 2 + L, $ = Zd(N, W, M), U = !l.arrow && ai(i) != null && W !== $ && o.reference[m] / 2 - (W < N ? N : P) - y[m] / 2 < 0, X = U ? W < N ? W - N : W - M : 0;
    return {
      [h]: p[h] + X,
      data: {
        [h]: $,
        centerOffset: W - $ - X,
        ...U && {
          alignmentOffset: X
        }
      },
      reset: U
    };
  }
}), Hg = function(e) {
  return e === void 0 && (e = {}), {
    name: "flip",
    options: e,
    async fn(t) {
      var n, r;
      const {
        placement: i,
        middlewareData: o,
        rects: a,
        initialPlacement: s,
        platform: l,
        elements: c
      } = t, {
        mainAxis: f = !0,
        crossAxis: u = !0,
        fallbackPlacements: p,
        fallbackStrategy: h = "bestFit",
        fallbackAxisSideDirection: m = "none",
        flipAlignment: y = !0,
        ...v
      } = An(e, t);
      if ((n = o.arrow) != null && n.alignmentOffset)
        return {};
      const g = Qn(i), x = rn(s), w = Qn(s) === s, k = await (l.isRTL == null ? void 0 : l.isRTL(c.floating)), A = p || (w || !y ? [zo(s)] : Dg(s)), I = m !== "none";
      !p && I && A.push(...Lg(s, y, m, k));
      const D = [s, ...A], L = await l.detectOverflow(t, v), B = [];
      let N = ((r = o.flip) == null ? void 0 : r.overflows) || [];
      if (f && B.push(L[g]), u) {
        const $ = Pg(i, a, k);
        B.push(L[$[0]], L[$[1]]);
      }
      if (N = [...N, {
        placement: i,
        overflows: B
      }], !B.every(($) => $ <= 0)) {
        var P, M;
        const $ = (((P = o.flip) == null ? void 0 : P.index) || 0) + 1, U = D[$];
        if (U && (!(u === "alignment" ? x !== rn(U) : !1) || // We leave the current main axis only if every placement on that axis
        // overflows the main axis.
        N.every((te) => rn(te.placement) === x ? te.overflows[0] > 0 : !0)))
          return {
            data: {
              index: $,
              overflows: N
            },
            reset: {
              placement: U
            }
          };
        let X = (M = N.filter((J) => J.overflows[0] <= 0).sort((J, te) => J.overflows[1] - te.overflows[1])[0]) == null ? void 0 : M.placement;
        if (!X)
          switch (h) {
            case "bestFit": {
              var W;
              const J = (W = N.filter((te) => {
                if (I) {
                  const he = rn(te.placement);
                  return he === x || // Create a bias to the `y` side axis due to horizontal
                  // reading directions favoring greater width.
                  he === "y";
                }
                return !0;
              }).map((te) => [te.placement, te.overflows.filter((he) => he > 0).reduce((he, E) => he + E, 0)]).sort((te, he) => te[1] - he[1])[0]) == null ? void 0 : W[0];
              J && (X = J);
              break;
            }
            case "initialPlacement":
              X = s;
              break;
          }
        if (i !== X)
          return {
            reset: {
              placement: X
            }
          };
      }
      return {};
    }
  };
};
function kc(e, t) {
  return {
    top: e.top - t.height,
    right: e.right - t.width,
    bottom: e.bottom - t.height,
    left: e.left - t.width
  };
}
function Sc(e) {
  return Ag.some((t) => e[t] >= 0);
}
const $g = function(e) {
  return e === void 0 && (e = {}), {
    name: "hide",
    options: e,
    async fn(t) {
      const {
        rects: n,
        platform: r
      } = t, {
        strategy: i = "referenceHidden",
        ...o
      } = An(e, t);
      switch (i) {
        case "referenceHidden": {
          const a = await r.detectOverflow(t, {
            ...o,
            elementContext: "reference"
          }), s = kc(a, n.reference);
          return {
            data: {
              referenceHiddenOffsets: s,
              referenceHidden: Sc(s)
            }
          };
        }
        case "escaped": {
          const a = await r.detectOverflow(t, {
            ...o,
            altBoundary: !0
          }), s = kc(a, n.floating);
          return {
            data: {
              escapedOffsets: s,
              escaped: Sc(s)
            }
          };
        }
        default:
          return {};
      }
    }
  };
}, tf = /* @__PURE__ */ new Set(["left", "top"]);
async function Wg(e, t) {
  const {
    placement: n,
    platform: r,
    elements: i
  } = e, o = await (r.isRTL == null ? void 0 : r.isRTL(i.floating)), a = Qn(n), s = ai(n), l = rn(n) === "y", c = tf.has(a) ? -1 : 1, f = o && l ? -1 : 1, u = An(t, e);
  let {
    mainAxis: p,
    crossAxis: h,
    alignmentAxis: m
  } = typeof u == "number" ? {
    mainAxis: u,
    crossAxis: 0,
    alignmentAxis: null
  } : {
    mainAxis: u.mainAxis || 0,
    crossAxis: u.crossAxis || 0,
    alignmentAxis: u.alignmentAxis
  };
  return s && typeof m == "number" && (h = s === "end" ? m * -1 : m), l ? {
    x: h * f,
    y: p * c
  } : {
    x: p * c,
    y: h * f
  };
}
const Vg = function(e) {
  return e === void 0 && (e = 0), {
    name: "offset",
    options: e,
    async fn(t) {
      var n, r;
      const {
        x: i,
        y: o,
        placement: a,
        middlewareData: s
      } = t, l = await Wg(t, e);
      return a === ((n = s.offset) == null ? void 0 : n.placement) && (r = s.arrow) != null && r.alignmentOffset ? {} : {
        x: i + l.x,
        y: o + l.y,
        data: {
          ...l,
          placement: a
        }
      };
    }
  };
}, qg = function(e) {
  return e === void 0 && (e = {}), {
    name: "shift",
    options: e,
    async fn(t) {
      const {
        x: n,
        y: r,
        placement: i,
        platform: o
      } = t, {
        mainAxis: a = !0,
        crossAxis: s = !1,
        limiter: l = {
          fn: (x) => {
            let {
              x: w,
              y: k
            } = x;
            return {
              x: w,
              y: k
            };
          }
        },
        ...c
      } = An(e, t), f = {
        x: n,
        y: r
      }, u = await o.detectOverflow(t, c), p = rn(i), h = dl(p);
      let m = f[h], y = f[p];
      const v = (x, w) => Zd(w + u[x === "y" ? "top" : "left"], w, w - u[x === "y" ? "bottom" : "right"]);
      a && (m = v(h, m)), s && (y = v(p, y));
      const g = l.fn({
        ...t,
        [h]: m,
        [p]: y
      });
      return {
        ...g,
        data: {
          x: g.x - n,
          y: g.y - r,
          enabled: {
            [h]: a,
            [p]: s
          }
        }
      };
    }
  };
}, Gg = function(e) {
  return e === void 0 && (e = {}), {
    options: e,
    fn(t) {
      var n, r;
      const {
        x: i,
        y: o,
        placement: a,
        rects: s,
        middlewareData: l
      } = t, {
        offset: c = 0,
        mainAxis: f = !0,
        crossAxis: u = !0
      } = An(e, t), p = {
        x: i,
        y: o
      }, h = rn(a), m = dl(h);
      let y = p[m], v = p[h];
      const g = An(c, t), x = typeof g == "number" ? {
        mainAxis: g,
        crossAxis: 0
      } : {
        mainAxis: (n = g.mainAxis) != null ? n : 0,
        crossAxis: (r = g.crossAxis) != null ? r : 0
      };
      if (f) {
        const A = m === "y" ? "height" : "width", I = s.reference[m] - s.floating[A] + x.mainAxis, D = s.reference[m] + s.reference[A] - x.mainAxis;
        y < I ? y = I : y > D && (y = D);
      }
      if (u) {
        var w, k;
        const A = m === "y" ? "width" : "height", I = tf.has(Qn(a)), D = s.reference[h] - s.floating[A] + (I && ((w = l.offset) == null ? void 0 : w[h]) || 0) + (I ? 0 : x.crossAxis), L = s.reference[h] + s.reference[A] + (I ? 0 : ((k = l.offset) == null ? void 0 : k[h]) || 0) - (I ? x.crossAxis : 0);
        v < D ? v = D : v > L && (v = L);
      }
      return {
        [m]: y,
        [h]: v
      };
    }
  };
}, Yg = function(e) {
  return e === void 0 && (e = {}), {
    name: "size",
    options: e,
    async fn(t) {
      const {
        placement: n,
        rects: r,
        platform: i,
        elements: o
      } = t, {
        apply: a = () => {
        },
        ...s
      } = An(e, t), l = await i.detectOverflow(t, s), c = Qn(n), f = ai(n), u = rn(n) === "y", {
        width: p,
        height: h
      } = r.floating;
      let m, y;
      c === "top" || c === "bottom" ? (m = c, y = f === (await (i.isRTL == null ? void 0 : i.isRTL(o.floating)) ? "start" : "end") ? "left" : "right") : (y = c, m = f === "end" ? "top" : "bottom");
      const v = h - l.top - l.bottom, g = p - l.left - l.right, x = Xn(h - l[m], v), w = Xn(p - l[y], g), k = t.middlewareData.shift, A = !k;
      let I = x, D = w;
      k != null && k.enabled.x && (D = g), k != null && k.enabled.y && (I = v), A && !f && (u ? D = p - 2 * Cn(l.left, l.right) : I = h - 2 * Cn(l.top, l.bottom)), await a({
        ...t,
        availableWidth: D,
        availableHeight: I
      });
      const L = await i.getDimensions(o.floating);
      return p !== L.width || h !== L.height ? {
        reset: {
          rects: !0
        }
      } : {};
    }
  };
};
function na() {
  return typeof window < "u";
}
function si(e) {
  return nf(e) ? (e.nodeName || "").toLowerCase() : "#document";
}
function kt(e) {
  var t;
  return (e == null || (t = e.ownerDocument) == null ? void 0 : t.defaultView) || window;
}
function Dn(e) {
  var t;
  return (t = (nf(e) ? e.ownerDocument : e.document) || window.document) == null ? void 0 : t.documentElement;
}
function nf(e) {
  return na() ? e instanceof Node || e instanceof kt(e).Node : !1;
}
function on(e) {
  return na() ? e instanceof Element || e instanceof kt(e).Element : !1;
}
function Zn(e) {
  return na() ? e instanceof HTMLElement || e instanceof kt(e).HTMLElement : !1;
}
function Cc(e) {
  return !na() || typeof ShadowRoot > "u" ? !1 : e instanceof ShadowRoot || e instanceof kt(e).ShadowRoot;
}
function ra(e) {
  const {
    overflow: t,
    overflowX: n,
    overflowY: r,
    display: i
  } = an(e);
  return /auto|scroll|overlay|hidden|clip/.test(t + r + n) && i !== "inline" && i !== "contents";
}
function Kg(e) {
  return /^(table|td|th)$/.test(si(e));
}
function ia(e) {
  try {
    if (e.matches(":popover-open"))
      return !0;
  } catch {
  }
  try {
    return e.matches(":modal");
  } catch {
    return !1;
  }
}
const Xg = /transform|translate|scale|rotate|perspective|filter/, Qg = /paint|layout|strict|content/, cr = (e) => !!e && e !== "none";
let Aa;
function pl(e) {
  const t = on(e) ? an(e) : e;
  return cr(t.transform) || cr(t.translate) || cr(t.scale) || cr(t.rotate) || cr(t.perspective) || !ml() && (cr(t.backdropFilter) || cr(t.filter)) || Xg.test(t.willChange || "") || Qg.test(t.contain || "");
}
function Jg(e) {
  let t = gr(e);
  for (; Zn(t) && !Vi(t); ) {
    if (pl(t))
      return t;
    if (ia(t))
      return null;
    t = gr(t);
  }
  return null;
}
function ml() {
  return Aa == null && (Aa = typeof CSS < "u" && CSS.supports && CSS.supports("-webkit-backdrop-filter", "none")), Aa;
}
function Vi(e) {
  return /^(html|body|#document)$/.test(si(e));
}
function an(e) {
  return kt(e).getComputedStyle(e);
}
function oa(e) {
  return on(e) ? {
    scrollLeft: e.scrollLeft,
    scrollTop: e.scrollTop
  } : {
    scrollLeft: e.scrollX,
    scrollTop: e.scrollY
  };
}
function gr(e) {
  if (si(e) === "html")
    return e;
  const t = (
    // Step into the shadow DOM of the parent of a slotted node.
    e.assignedSlot || // DOM Element detected.
    e.parentNode || // ShadowRoot detected.
    Cc(e) && e.host || // Fallback.
    Dn(e)
  );
  return Cc(t) ? t.host : t;
}
function rf(e) {
  const t = gr(e);
  return Vi(t) ? (e.ownerDocument || e).body : Zn(t) && ra(t) ? t : rf(t);
}
function qi(e, t, n) {
  var r;
  t === void 0 && (t = []), n === void 0 && (n = !0);
  const i = rf(e), o = i === ((r = e.ownerDocument) == null ? void 0 : r.body), a = kt(i);
  if (o) {
    const s = ks(a);
    return t.concat(a, a.visualViewport || [], ra(i) ? i : [], s && n ? qi(s) : []);
  } else
    return t.concat(i, qi(i, [], n));
}
function ks(e) {
  return e.parent && Object.getPrototypeOf(e.parent) ? e.frameElement : null;
}
function of(e) {
  const t = an(e);
  let n = parseFloat(t.width) || 0, r = parseFloat(t.height) || 0;
  const i = Zn(e), o = i ? e.offsetWidth : n, a = i ? e.offsetHeight : r, s = Mo(n) !== o || Mo(r) !== a;
  return s && (n = o, r = a), {
    width: n,
    height: r,
    $: s
  };
}
function gl(e) {
  return on(e) ? e : e.contextElement;
}
function Xr(e) {
  const t = gl(e);
  if (!Zn(t))
    return In(1);
  const n = t.getBoundingClientRect(), {
    width: r,
    height: i,
    $: o
  } = of(t);
  let a = (o ? Mo(n.width) : n.width) / r, s = (o ? Mo(n.height) : n.height) / i;
  return (!a || !Number.isFinite(a)) && (a = 1), (!s || !Number.isFinite(s)) && (s = 1), {
    x: a,
    y: s
  };
}
const Zg = /* @__PURE__ */ In(0);
function af(e) {
  const t = kt(e);
  return !ml() || !t.visualViewport ? Zg : {
    x: t.visualViewport.offsetLeft,
    y: t.visualViewport.offsetTop
  };
}
function ey(e, t, n) {
  return t === void 0 && (t = !1), !!n && t && n === kt(e);
}
function yr(e, t, n, r) {
  t === void 0 && (t = !1), n === void 0 && (n = !1);
  const i = e.getBoundingClientRect(), o = gl(e);
  let a = In(1);
  t && (r ? on(r) && (a = Xr(r)) : a = Xr(e));
  const s = ey(o, n, r) ? af(o) : In(0);
  let l = (i.left + s.x) / a.x, c = (i.top + s.y) / a.y, f = i.width / a.x, u = i.height / a.y;
  if (o && r) {
    const p = kt(o), h = on(r) ? kt(r) : r;
    let m = p, y = ks(m);
    for (; y && h !== m; ) {
      const v = Xr(y), g = y.getBoundingClientRect(), x = an(y), w = g.left + (y.clientLeft + parseFloat(x.paddingLeft)) * v.x, k = g.top + (y.clientTop + parseFloat(x.paddingTop)) * v.y;
      l *= v.x, c *= v.y, f *= v.x, u *= v.y, l += w, c += k, m = kt(y), y = ks(m);
    }
  }
  return Bo({
    width: f,
    height: u,
    x: l,
    y: c
  });
}
function aa(e, t) {
  const n = oa(e).scrollLeft;
  return t ? t.left + n : yr(Dn(e)).left + n;
}
function sf(e, t) {
  const n = e.getBoundingClientRect(), r = n.left + t.scrollLeft - aa(e, n), i = n.top + t.scrollTop;
  return {
    x: r,
    y: i
  };
}
function ty(e) {
  let {
    elements: t,
    rect: n,
    offsetParent: r,
    strategy: i
  } = e;
  const o = i === "fixed", a = Dn(r), s = t ? ia(t.floating) : !1;
  if (r === a || s && o)
    return n;
  let l = {
    scrollLeft: 0,
    scrollTop: 0
  }, c = In(1);
  const f = In(0), u = Zn(r);
  if ((u || !o) && ((si(r) !== "body" || ra(a)) && (l = oa(r)), u)) {
    const h = yr(r);
    c = Xr(r), f.x = h.x + r.clientLeft, f.y = h.y + r.clientTop;
  }
  const p = a && !u && !o ? sf(a, l) : In(0);
  return {
    width: n.width * c.x,
    height: n.height * c.y,
    x: n.x * c.x - l.scrollLeft * c.x + f.x + p.x,
    y: n.y * c.y - l.scrollTop * c.y + f.y + p.y
  };
}
function ny(e) {
  return e.getClientRects ? Array.from(e.getClientRects()) : [];
}
function ry(e) {
  const t = oa(e), n = e.ownerDocument.body, r = Cn(e.scrollWidth, e.clientWidth, n.scrollWidth, n.clientWidth), i = Cn(e.scrollHeight, e.clientHeight, n.scrollHeight, n.clientHeight);
  let o = -t.scrollLeft + aa(e);
  const a = -t.scrollTop;
  return an(n).direction === "rtl" && (o += Cn(e.clientWidth, n.clientWidth) - r), {
    width: r,
    height: i,
    x: o,
    y: a
  };
}
const iy = 25;
function oy(e, t, n) {
  n === void 0 && (n = "viewport");
  const r = n === "layoutViewport", i = kt(e), o = Dn(e), a = i.visualViewport;
  let s = o.clientWidth, l = o.clientHeight, c = 0, f = 0;
  if (a) {
    const p = !ml() || t === "fixed";
    r ? p || (c = -a.offsetLeft, f = -a.offsetTop) : (s = a.width, l = a.height, p && (c = a.offsetLeft, f = a.offsetTop));
  }
  if (aa(o) <= 0) {
    const p = o.ownerDocument, h = p.body, m = getComputedStyle(h), y = p.compatMode === "CSS1Compat" && parseFloat(m.marginLeft) + parseFloat(m.marginRight) || 0, v = Math.abs(o.clientWidth - h.clientWidth - y), g = getComputedStyle(o).scrollbarGutter === "stable both-edges" ? v / 2 : v;
    g <= iy && (s -= g);
  }
  return {
    width: s,
    height: l,
    x: c,
    y: f
  };
}
function ay(e, t) {
  const n = yr(e, !0, t === "fixed"), r = n.top + e.clientTop, i = n.left + e.clientLeft, o = Xr(e), a = e.clientWidth * o.x, s = e.clientHeight * o.y, l = i * o.x, c = r * o.y;
  return {
    width: a,
    height: s,
    x: l,
    y: c
  };
}
function Ic(e, t, n) {
  let r;
  if (t === "viewport" || t === "layoutViewport")
    r = oy(e, n, t);
  else if (t === "document")
    r = ry(Dn(e));
  else if (on(t))
    r = ay(t, n);
  else {
    const i = af(e);
    r = {
      x: t.x - i.x,
      y: t.y - i.y,
      width: t.width,
      height: t.height
    };
  }
  return Bo(r);
}
function sy(e, t) {
  const n = t.get(e);
  if (n)
    return n;
  let r = qi(e, [], !1).filter((s) => on(s) && si(s) !== "body"), i = null;
  const o = an(e).position === "fixed";
  let a = o ? gr(e) : e;
  for (; on(a) && !Vi(a); ) {
    const s = an(a), l = pl(a), c = i ? i.position : o ? "fixed" : "";
    !l && (c === "fixed" || c === "absolute" && s.position === "static") ? r = r.filter((u) => u !== a) : i = s, a = gr(a);
  }
  return t.set(e, r), r;
}
function ly(e) {
  let {
    element: t,
    boundary: n,
    rootBoundary: r,
    strategy: i
  } = e;
  const a = [...n === "clippingAncestors" ? ia(t) ? [] : sy(t, this._c) : [].concat(n), r], s = Ic(t, a[0], i);
  let l = s.top, c = s.right, f = s.bottom, u = s.left;
  for (let p = 1; p < a.length; p++) {
    const h = Ic(t, a[p], i);
    l = Cn(h.top, l), c = Xn(h.right, c), f = Xn(h.bottom, f), u = Cn(h.left, u);
  }
  return {
    width: c - u,
    height: f - l,
    x: u,
    y: l
  };
}
function cy(e) {
  const {
    width: t,
    height: n
  } = of(e);
  return {
    width: t,
    height: n
  };
}
function uy(e, t, n) {
  const r = Zn(t), i = Dn(t), o = n === "fixed", a = yr(e, !0, o, t);
  let s = {
    scrollLeft: 0,
    scrollTop: 0
  };
  const l = In(0);
  if ((r || !o) && ((si(t) !== "body" || ra(i)) && (s = oa(t)), r)) {
    const p = yr(t, !0, o, t);
    l.x = p.x + t.clientLeft, l.y = p.y + t.clientTop;
  }
  !r && i && (l.x = aa(i));
  const c = i && !r && !o ? sf(i, s) : In(0), f = a.left + s.scrollLeft - l.x - c.x, u = a.top + s.scrollTop - l.y - c.y;
  return {
    x: f,
    y: u,
    width: a.width,
    height: a.height
  };
}
function Na(e) {
  return an(e).position === "static";
}
function _c(e, t) {
  if (!Zn(e) || an(e).position === "fixed")
    return null;
  if (t)
    return t(e);
  let n = e.offsetParent;
  return Dn(e) === n && (n = n.ownerDocument.body), n;
}
function lf(e, t) {
  const n = kt(e);
  if (ia(e))
    return n;
  if (!Zn(e)) {
    let i = gr(e);
    for (; i && !Vi(i); ) {
      if (on(i) && !Na(i))
        return i;
      i = gr(i);
    }
    return n;
  }
  let r = _c(e, t);
  for (; r && Kg(r) && Na(r); )
    r = _c(r, t);
  return r && Vi(r) && Na(r) && !pl(r) ? n : r || Jg(e) || n;
}
const dy = async function(e) {
  const t = this.getOffsetParent || lf, n = this.getDimensions, r = await n(e.floating);
  return {
    reference: uy(e.reference, await t(e.floating), e.strategy),
    floating: {
      x: 0,
      y: 0,
      width: r.width,
      height: r.height
    }
  };
};
function fy(e) {
  return an(e).direction === "rtl";
}
const hy = {
  convertOffsetParentRelativeRectToViewportRelativeRect: ty,
  getDocumentElement: Dn,
  getClippingRect: ly,
  getOffsetParent: lf,
  getElementRects: dy,
  getClientRects: ny,
  getDimensions: cy,
  getScale: Xr,
  isElement: on,
  isRTL: fy
};
function cf(e, t) {
  return e.x === t.x && e.y === t.y && e.width === t.width && e.height === t.height;
}
function py(e, t, n) {
  let r = null, i;
  const o = Dn(e);
  function a() {
    var f;
    clearTimeout(i), (f = r) == null || f.disconnect(), r = null;
  }
  function s(f, u) {
    f === void 0 && (f = !1), u === void 0 && (u = 1), a();
    const p = e.getBoundingClientRect(), {
      left: h,
      top: m,
      width: y,
      height: v
    } = p;
    if (f || t(), !y || !v)
      return;
    const g = go(m), x = go(o.clientWidth - (h + y)), w = go(o.clientHeight - (m + v)), k = go(h), I = {
      rootMargin: -g + "px " + -x + "px " + -w + "px " + -k + "px",
      threshold: Cn(0, Xn(1, u)) || 1
    };
    let D = !0;
    function L(B) {
      const N = B[0].intersectionRatio;
      if (!cf(p, e.getBoundingClientRect()))
        return s();
      if (N !== u) {
        if (!D)
          return s();
        N ? s(!1, N) : i = setTimeout(() => {
          s(!1, 1e-7);
        }, 1e3);
      }
      D = !1;
    }
    try {
      r = new IntersectionObserver(L, {
        ...I,
        // Handle <iframe>s
        root: o.ownerDocument
      });
    } catch {
      r = new IntersectionObserver(L, I);
    }
    r.observe(e);
  }
  const l = kt(e), c = () => s(n);
  return l.addEventListener("resize", c), s(!0), () => {
    l.removeEventListener("resize", c), a();
  };
}
function my(e, t, n, r) {
  r === void 0 && (r = {});
  const {
    ancestorScroll: i = !0,
    ancestorResize: o = !0,
    elementResize: a = typeof ResizeObserver == "function",
    layoutShift: s = typeof IntersectionObserver == "function",
    animationFrame: l = !1
  } = r, c = gl(e), f = i || o ? [...c ? qi(c) : [], ...t ? qi(t) : []] : [];
  f.forEach((g) => {
    i && g.addEventListener("scroll", n), o && g.addEventListener("resize", n);
  });
  const u = c && s ? py(c, n, o) : null;
  let p = -1, h = null;
  a && (h = new ResizeObserver((g) => {
    let [x] = g;
    x && x.target === c && h && t && (h.unobserve(t), cancelAnimationFrame(p), p = requestAnimationFrame(() => {
      var w;
      (w = h) == null || w.observe(t);
    })), n();
  }), c && !l && h.observe(c), t && h.observe(t));
  let m, y = l ? yr(e) : null;
  l && v();
  function v() {
    const g = yr(e);
    y && !cf(y, g) && n(), y = g, m = requestAnimationFrame(v);
  }
  return n(), () => {
    var g;
    f.forEach((x) => {
      i && x.removeEventListener("scroll", n), o && x.removeEventListener("resize", n);
    }), u?.(), (g = h) == null || g.disconnect(), h = null, l && cancelAnimationFrame(m);
  };
}
const gy = Vg, yy = qg, vy = Hg, by = Yg, wy = $g, Ec = jg, xy = Gg, ky = (e, t, n) => {
  const r = /* @__PURE__ */ new Map(), i = n ?? {}, o = {
    ...hy,
    ...i.platform,
    _c: r
  };
  return Ug(e, t, {
    ...i,
    platform: o
  });
};
var Sy = typeof document < "u", Cy = function() {
}, To = Sy ? Ep : Cy;
function Uo(e, t) {
  if (e === t)
    return !0;
  if (typeof e != typeof t)
    return !1;
  if (typeof e == "function" && e.toString() === t.toString())
    return !0;
  let n, r, i;
  if (e && t && typeof e == "object") {
    if (Array.isArray(e)) {
      if (n = e.length, n !== t.length) return !1;
      for (r = n; r-- !== 0; )
        if (!Uo(e[r], t[r]))
          return !1;
      return !0;
    }
    if (i = Object.keys(e), n = i.length, n !== Object.keys(t).length)
      return !1;
    for (r = n; r-- !== 0; )
      if (!{}.hasOwnProperty.call(t, i[r]))
        return !1;
    for (r = n; r-- !== 0; ) {
      const o = i[r];
      if (!(o === "_owner" && e.$$typeof) && !Uo(e[o], t[o]))
        return !1;
    }
    return !0;
  }
  return e !== e && t !== t;
}
function uf(e) {
  return typeof window > "u" ? 1 : (e.ownerDocument.defaultView || window).devicePixelRatio || 1;
}
function Tc(e, t) {
  const n = uf(e);
  return Math.round(t * n) / n;
}
function Pa(e) {
  const t = C.useRef(e);
  return To(() => {
    t.current = e;
  }), t;
}
function Iy(e) {
  e === void 0 && (e = {});
  const {
    placement: t = "bottom",
    strategy: n = "absolute",
    middleware: r = [],
    platform: i,
    elements: {
      reference: o,
      floating: a
    } = {},
    transform: s = !0,
    whileElementsMounted: l,
    open: c
  } = e, [f, u] = C.useState({
    x: 0,
    y: 0,
    strategy: n,
    placement: t,
    middlewareData: {},
    isPositioned: !1
  }), [p, h] = C.useState(r);
  Uo(p, r) || h(r);
  const [m, y] = C.useState(null), [v, g] = C.useState(null), x = C.useCallback((te) => {
    te !== I.current && (I.current = te, y(te));
  }, []), w = C.useCallback((te) => {
    te !== D.current && (D.current = te, g(te));
  }, []), k = o || m, A = a || v, I = C.useRef(null), D = C.useRef(null), L = C.useRef(f), B = l != null, N = Pa(l), P = Pa(i), M = Pa(c), W = C.useCallback(() => {
    if (!I.current || !D.current)
      return;
    const te = {
      placement: t,
      strategy: n,
      middleware: p
    };
    P.current && (te.platform = P.current), ky(I.current, D.current, te).then((he) => {
      const E = {
        ...he,
        // The floating element's position may be recomputed while it's closed
        // but still mounted (such as when transitioning out). To ensure
        // `isPositioned` will be `false` initially on the next open, avoid
        // setting it to `true` when `open === false` (must be specified).
        isPositioned: M.current !== !1
      };
      $.current && !Uo(L.current, E) && (L.current = E, Ks.flushSync(() => {
        u(E);
      }));
    });
  }, [p, t, n, P, M]);
  To(() => {
    c === !1 && L.current.isPositioned && (L.current.isPositioned = !1, u((te) => ({
      ...te,
      isPositioned: !1
    })));
  }, [c]);
  const $ = C.useRef(!1);
  To(() => ($.current = !0, () => {
    $.current = !1;
  }), []), To(() => {
    if (k && (I.current = k), A && (D.current = A), k && A) {
      if (N.current)
        return N.current(k, A, W);
      W();
    }
  }, [k, A, W, N, B]);
  const U = C.useMemo(() => ({
    reference: I,
    floating: D,
    setReference: x,
    setFloating: w
  }), [x, w]), X = C.useMemo(() => ({
    reference: k,
    floating: A
  }), [k, A]), J = C.useMemo(() => {
    const te = {
      position: n,
      left: 0,
      top: 0
    };
    if (!X.floating)
      return te;
    const he = Tc(X.floating, f.x), E = Tc(X.floating, f.y);
    return s ? {
      ...te,
      transform: "translate(" + he + "px, " + E + "px)",
      ...uf(X.floating) >= 1.5 && {
        willChange: "transform"
      }
    } : {
      position: n,
      left: he,
      top: E
    };
  }, [n, s, X.floating, f.x, f.y]);
  return C.useMemo(() => ({
    ...f,
    update: W,
    refs: U,
    elements: X,
    floatingStyles: J
  }), [f, W, U, X, J]);
}
const _y = (e) => {
  function t(n) {
    return {}.hasOwnProperty.call(n, "current");
  }
  return {
    name: "arrow",
    options: e,
    fn(n) {
      const {
        element: r,
        padding: i
      } = typeof e == "function" ? e(n) : e;
      return r && t(r) ? r.current != null ? Ec({
        element: r.current,
        padding: i
      }).fn(n) : {} : r ? Ec({
        element: r,
        padding: i
      }).fn(n) : {};
    }
  };
}, Ey = (e, t) => {
  const n = gy(e);
  return {
    name: n.name,
    fn: n.fn,
    options: [e, t]
  };
}, Ty = (e, t) => {
  const n = yy(e);
  return {
    name: n.name,
    fn: n.fn,
    options: [e, t]
  };
}, Ay = (e, t) => ({
  fn: xy(e).fn,
  options: [e, t]
}), Ny = (e, t) => {
  const n = vy(e);
  return {
    name: n.name,
    fn: n.fn,
    options: [e, t]
  };
}, Py = (e, t) => {
  const n = by(e);
  return {
    name: n.name,
    fn: n.fn,
    options: [e, t]
  };
}, Dy = (e, t) => {
  const n = wy(e);
  return {
    name: n.name,
    fn: n.fn,
    options: [e, t]
  };
}, Ry = (e, t) => {
  const n = _y(e);
  return {
    name: n.name,
    fn: n.fn,
    options: [e, t]
  };
};
var Oy = Object.defineProperty, Fy = (e, t) => Oy(e, "name", { value: t, configurable: !0 });
function df(e) {
  const [t, n] = C.useState(void 0);
  return Ot(() => {
    if (e) {
      n({ width: e.offsetWidth, height: e.offsetHeight });
      let r = 0;
      const i = new ResizeObserver((o) => {
        if (!Array.isArray(o) || !o.length)
          return;
        const a = o[0];
        window.cancelAnimationFrame(r), r = window.requestAnimationFrame(() => {
          let s, l;
          if ("borderBoxSize" in a) {
            const c = a.borderBoxSize, f = Array.isArray(c) ? c[0] : c;
            s = f.inlineSize, l = f.blockSize;
          } else
            s = e.offsetWidth, l = e.offsetHeight;
          n({ width: s, height: l });
        });
      });
      return i.observe(e, { box: "border-box" }), () => {
        window.cancelAnimationFrame(r), i.unobserve(e);
      };
    } else
      n(void 0);
  }, [e]), t;
}
Fy(df, "useSize");
var Ly = Object.defineProperty, Gn = (e, t) => Ly(e, "name", { value: t, configurable: !0 }), Ac = {
  Partial: "partial"
}, Nc = {
  Optimized: "optimized",
  Always: "always"
}, ff = "Popper", [hf, pf] = /* @__PURE__ */ Pn(ff), [My, mf] = hf(ff), zy = /* @__PURE__ */ Gn((e) => {
  const { __scopePopper: t, children: n } = e, [r, i] = C.useState(null), [o, a] = C.useState(void 0);
  return /* @__PURE__ */ d(
    My,
    {
      scope: t,
      anchor: r,
      onAnchorChange: i,
      placementState: o,
      setPlacementState: a,
      children: n
    }
  );
}, "Popper"), By = "PopperAnchor", Uy = /* @__PURE__ */ C.forwardRef(
  /* @__PURE__ */ Gn(function(t, n) {
    const { __scopePopper: r, virtualRef: i, ...o } = t, a = mf(By, r), s = C.useRef(null), l = a.onAnchorChange, c = C.useCallback(
      (y) => {
        s.current = y, y && l(y);
      },
      [l]
    ), f = Xe(n, c), u = C.useRef(null);
    C.useEffect(() => {
      if (!i)
        return;
      const y = u.current;
      u.current = i.current, y !== u.current && l(u.current);
    });
    const p = a.placementState && sa(a.placementState), h = p?.[0], m = p?.[1];
    return i ? null : /* @__PURE__ */ d(
      Je.div,
      {
        "data-radix-popper-side": h,
        "data-radix-popper-align": m,
        ...o,
        ref: f
      }
    );
  }, "PopperAnchor")
), gf = "PopperContent", [jy, VI] = hf(gf), Hy = /* @__PURE__ */ C.forwardRef(
  /* @__PURE__ */ Gn(function(t, n) {
    const {
      __scopePopper: r,
      side: i = "bottom",
      sideOffset: o = 0,
      align: a = "center",
      alignOffset: s = 0,
      arrowPadding: l = 0,
      avoidCollisions: c = !0,
      collisionBoundary: f = [],
      collisionPadding: u = 0,
      sticky: p = Ac.Partial,
      hideWhenDetached: h = !1,
      updatePositionStrategy: m = Nc.Optimized,
      onPlaced: y,
      ...v
    } = t, g = mf(gf, r), [x, w] = C.useState(null), k = Xe(n, w), [A, I] = C.useState(null), D = df(A), L = D?.width ?? 0, B = D?.height ?? 0, N = i + (a !== "center" ? "-" + a : ""), P = typeof u == "number" ? u : { top: 0, right: 0, bottom: 0, left: 0, ...u }, M = Array.isArray(f) ? f : [f], W = M.length > 0, $ = {
      padding: P,
      boundary: M.filter(yf),
      // with `strategy: 'fixed'`, this is the only way to get it to respect boundaries
      altBoundary: W
    }, { refs: U, floatingStyles: X, placement: J, isPositioned: te, middlewareData: he } = Iy({
      // default to `fixed` strategy so users don't have to pick and we also avoid focus scroll issues
      strategy: "fixed",
      placement: N,
      whileElementsMounted: /* @__PURE__ */ Gn((...Fe) => my(...Fe, {
        animationFrame: m === Nc.Always
      }), "whileElementsMounted"),
      elements: {
        reference: g.anchor
      },
      middleware: [
        Ey({ mainAxis: o + B, alignmentAxis: s }),
        c && Ty({
          mainAxis: !0,
          crossAxis: !1,
          limiter: p === Ac.Partial ? Ay() : void 0,
          ...$
        }),
        c && Ny({ ...$ }),
        Py({
          ...$,
          apply: /* @__PURE__ */ Gn(({ elements: Fe, rects: Le, availableWidth: O, availableHeight: ne }) => {
            const { width: Se, height: ae } = Le.reference, Pe = Fe.floating.style;
            Pe.setProperty("--radix-popper-available-width", `${O}px`), Pe.setProperty("--radix-popper-available-height", `${ne}px`), Pe.setProperty("--radix-popper-anchor-width", `${Se}px`), Pe.setProperty("--radix-popper-anchor-height", `${ae}px`);
          }, "apply")
        }),
        A && Ry({ element: A, padding: l }),
        $y({ arrowWidth: L, arrowHeight: B }),
        h && Dy({
          strategy: "referenceHidden",
          ...$,
          // `hide` detects whether the anchor (reference) is clipped, so when
          // no explicit `collisionBoundary` is set we fall back to Floating
          // UI's default clipping ancestors (e.g. a scrollable menu). This
          // lets an occluded submenu hide once its anchor scrolls out of view
          // (#3237). The collision/size middlewares deliberately keep the
          // viewport-based default to avoid clamping content rendered inside
          // transformed or overflow-clipping portal containers.
          boundary: W ? $.boundary : void 0
        })
      ]
    }), E = g.setPlacementState;
    Ot(() => (E(J), () => {
      E(void 0);
    }), [J, E]);
    const [ze, Q] = sa(J), T = Tn(y);
    Ot(() => {
      te && T?.();
    }, [te, T]);
    const ee = he.arrow?.x, Be = he.arrow?.y, K = he.arrow?.centerOffset !== 0, [He, de] = C.useState();
    return Ot(() => {
      x && de(window.getComputedStyle(x).zIndex);
    }, [x]), /* @__PURE__ */ d(
      "div",
      {
        ref: U.setFloating,
        "data-radix-popper-content-wrapper": "",
        style: {
          ...X,
          transform: te ? X.transform : "translate(0, -200%)",
          // keep off the page when measuring
          minWidth: "max-content",
          zIndex: He,
          "--radix-popper-transform-origin": [
            he.transformOrigin?.x,
            he.transformOrigin?.y
          ].join(" "),
          // hide the content if using the hide middleware and should be hidden
          // set visibility to hidden and disable pointer events so the UI behaves
          // as if the PopperContent isn't there at all
          ...he.hide?.referenceHidden && {
            visibility: "hidden",
            pointerEvents: "none"
          }
        },
        dir: t.dir,
        children: /* @__PURE__ */ d(
          jy,
          {
            scope: r,
            placedSide: ze,
            placedAlign: Q,
            onArrowChange: I,
            arrowX: ee,
            arrowY: Be,
            shouldHideArrow: K,
            children: /* @__PURE__ */ d(
              Je.div,
              {
                "data-side": ze,
                "data-align": Q,
                ...v,
                ref: k,
                style: {
                  ...v.style,
                  // if the PopperContent hasn't been placed yet (not all
                  // measurements done) we prevent animations so that users'
                  // animations don't kick in too early from the wrong sides.
                  animation: te ? v.style?.animation : "none"
                }
              }
            )
          }
        )
      }
    );
  }, "PopperContent")
);
function yf(e) {
  return e !== null;
}
Gn(yf, "isNotNull");
var $y = /* @__PURE__ */ Gn((e) => ({
  name: "transformOrigin",
  options: e,
  fn(t) {
    const { placement: n, rects: r, middlewareData: i } = t, a = i.arrow?.centerOffset !== 0, s = a ? 0 : e.arrowWidth, l = a ? 0 : e.arrowHeight, [c, f] = sa(n), u = { start: "0%", center: "50%", end: "100%" }[f], p = (i.arrow?.x ?? 0) + s / 2, h = (i.arrow?.y ?? 0) + l / 2;
    let m = "", y = "";
    return c === "bottom" ? (m = a ? u : `${p}px`, y = `${-l}px`) : c === "top" ? (m = a ? u : `${p}px`, y = `${r.floating.height + l}px`) : c === "right" ? (m = `${-l}px`, y = a ? u : `${h}px`) : c === "left" && (m = `${r.floating.width + l}px`, y = a ? u : `${h}px`), { data: { x: m, y } };
  }
}), "transformOrigin");
function sa(e) {
  const [t, n = "center"] = e.split("-");
  return [t, n];
}
Gn(sa, "getSideAndAlignFromPlacement");
var Wy = Object.defineProperty, Vy = (e, t) => Wy(e, "name", { value: t, configurable: !0 }), vf = /* @__PURE__ */ C.forwardRef(
  /* @__PURE__ */ Vy(function(t, n) {
    const { container: r, ...i } = t, [o, a] = C.useState(!1);
    Ot(() => a(!0), []);
    const s = r || o && globalThis?.document?.body;
    return s ? Ks.createPortal(/* @__PURE__ */ d(Je.div, { ...i, ref: n }), s) : null;
  }, "Portal")
), qy = Object.defineProperty, Nn = (e, t) => qy(e, "name", { value: t, configurable: !0 });
function bf(e, t) {
  return C.useReducer((n, r) => t[n][r] ?? n, e);
}
Nn(bf, "useStateMachine");
var li = /* @__PURE__ */ Nn((e) => {
  const { present: t, children: n } = e, r = wf(t), i = typeof n == "function" ? n({ present: r.isPresent }) : C.Children.only(n), o = xf(r.ref, kf(i));
  return typeof n == "function" || r.isPresent ? C.cloneElement(i, { ref: o }) : null;
}, "Presence");
function wf(e) {
  const [t, n] = C.useState(), r = C.useRef(null), i = C.useRef(e), o = C.useRef("none"), a = C.useRef(void 0), s = e ? "mounted" : "unmounted", [l, c] = bf(s, {
    mounted: {
      UNMOUNT: "unmounted",
      ANIMATION_OUT: "unmountSuspended"
    },
    unmountSuspended: {
      MOUNT: "mounted",
      ANIMATION_END: "unmounted"
    },
    unmounted: {
      MOUNT: "mounted"
    }
  });
  return C.useEffect(() => {
    l === "mounted" ? (o.current = a.current ?? Wr(r.current), a.current = void 0) : o.current = "none";
  }, [l]), Ot(() => {
    const f = r.current, u = i.current;
    if (u !== e) {
      const h = o.current, m = Wr(f);
      e ? (a.current = m, c("MOUNT")) : m === "none" || f?.display === "none" ? c("UNMOUNT") : c(u && h !== m ? "ANIMATION_OUT" : "UNMOUNT"), i.current = e;
    }
  }, [e, c]), Ot(() => {
    if (t) {
      let f;
      const u = t.ownerDocument.defaultView ?? window, p = /* @__PURE__ */ Nn((m) => {
        const v = Wr(r.current).includes(CSS.escape(m.animationName));
        if (m.target === t && v && (c("ANIMATION_END"), !i.current)) {
          const g = t.style.animationFillMode;
          t.style.animationFillMode = "forwards", f = u.setTimeout(() => {
            t.style.animationFillMode === "forwards" && (t.style.animationFillMode = g);
          });
        }
      }, "handleAnimationEnd"), h = /* @__PURE__ */ Nn((m) => {
        m.target === t && (o.current = Wr(r.current));
      }, "handleAnimationStart");
      return t.addEventListener("animationstart", h), t.addEventListener("animationcancel", p), t.addEventListener("animationend", p), () => {
        u.clearTimeout(f), t.removeEventListener("animationstart", h), t.removeEventListener("animationcancel", p), t.removeEventListener("animationend", p);
      };
    } else
      c("ANIMATION_END");
  }, [t, c]), {
    isPresent: ["mounted", "unmountSuspended"].includes(l),
    ref: C.useCallback((f) => {
      if (f) {
        const u = getComputedStyle(f);
        r.current = u, a.current = Wr(u);
      } else
        r.current = null;
      n(f);
    }, [])
  };
}
Nn(wf, "usePresence");
function Ss(e, t) {
  if (typeof e == "function")
    return e(t);
  e != null && (e.current = t);
}
Nn(Ss, "setRef");
function xf(...e) {
  const t = C.useRef(e);
  return t.current = e, C.useCallback((n) => {
    const r = t.current;
    let i = !1;
    const o = r.map((a) => {
      const s = Ss(a, n);
      return !i && typeof s == "function" && (i = !0), s;
    });
    if (i)
      return () => {
        for (let a = 0; a < o.length; a++) {
          const s = o[a];
          typeof s == "function" ? s() : Ss(r[a], null);
        }
      };
  }, []);
}
Nn(xf, "useStableComposedRefs");
function Wr(e) {
  return e?.animationName || "none";
}
Nn(Wr, "getAnimationName");
function kf(e) {
  let t = Object.getOwnPropertyDescriptor(e.props, "ref")?.get, n = t && "isReactWarning" in t && t.isReactWarning;
  return n ? e.ref : (t = Object.getOwnPropertyDescriptor(e, "ref")?.get, n = t && "isReactWarning" in t && t.isReactWarning, n ? e.props.ref : e.props.ref || e.ref);
}
Nn(kf, "getElementRef");
var Gy = Object.defineProperty, yl = (e, t) => Gy(e, "name", { value: t, configurable: !0 }), Da = !1;
function Sf() {
  const [e, t] = C.useState(Da);
  return C.useEffect(() => {
    Da || (Da = !0, t(!0));
  }, []), e;
}
yl(Sf, "useIsHydrated");
var Cf = C[" useSyncExternalStore ".trim().toString()];
function If() {
  return () => {
  };
}
yl(If, "subscribe");
function _f() {
  return Cf(
    If,
    () => !0,
    () => !1
  );
}
yl(_f, "useIsHydratedModern");
var Yy = typeof Cf == "function" ? _f : Sf, Ky = Object.defineProperty, br = (e, t) => Ky(e, "name", { value: t, configurable: !0 }), Ra = "rovingFocusGroup.onEntryFocus", Xy = { bubbles: !1, cancelable: !0 }, la = "RovingFocusGroup", [Cs, Ef, Qy] = /* @__PURE__ */ il(la), [Jy, ca] = /* @__PURE__ */ Pn(
  la,
  [Qy]
), Pc = {
  Vertical: "vertical",
  Horizontal: "horizontal"
}, Zy = {
  RTL: "rtl"
}, [ev, tv] = Jy(la), Tf = /* @__PURE__ */ C.forwardRef(
  // blank line to reduce diff noise
  /* @__PURE__ */ br(function(t, n) {
    return /* @__PURE__ */ d(Cs.Provider, { scope: t.__scopeRovingFocusGroup, children: /* @__PURE__ */ d(Cs.Slot, { scope: t.__scopeRovingFocusGroup, children: /* @__PURE__ */ d(nv, { ...t, ref: n }) }) });
  }, "RovingFocusGroup")
), nv = /* @__PURE__ */ C.forwardRef(/* @__PURE__ */ br(function(t, n) {
  const {
    __scopeRovingFocusGroup: r,
    orientation: i,
    loop: o = !1,
    dir: a,
    currentTabStopId: s,
    defaultCurrentTabStopId: l,
    onCurrentTabStopIdChange: c,
    onEntryFocus: f,
    preventScrollOnEntryFocus: u = !1,
    ...p
  } = t, h = C.useRef(null), m = Xe(n, h), y = ea(a), [v, g] = Qi({
    prop: s,
    defaultProp: l ?? null,
    onChange: c,
    caller: la
  }), [x, w] = C.useState(!1), k = Tn(f), A = Ef(r), I = C.useRef(!1), [D, L] = C.useState(0);
  return C.useEffect(() => {
    const B = h.current;
    if (B)
      return B.addEventListener(Ra, k), () => B.removeEventListener(Ra, k);
  }, [k]), /* @__PURE__ */ d(
    ev,
    {
      scope: r,
      orientation: i,
      dir: y,
      loop: o,
      currentTabStopId: v,
      onItemFocus: C.useCallback(
        (B) => g(B),
        [g]
      ),
      onItemShiftTab: C.useCallback(() => w(!0), []),
      onFocusableItemAdd: C.useCallback(
        () => L((B) => B + 1),
        []
      ),
      onFocusableItemRemove: C.useCallback(
        () => L((B) => B - 1),
        []
      ),
      children: /* @__PURE__ */ d(
        Je.div,
        {
          tabIndex: x || D === 0 ? -1 : 0,
          "data-orientation": i,
          ...p,
          ref: m,
          style: { outline: "none", ...t.style },
          onMouseDown: ke(t.onMouseDown, () => {
            I.current = !0;
          }),
          onFocus: ke(t.onFocus, (B) => {
            const N = !I.current;
            if (B.target === B.currentTarget && N && !x) {
              const P = new CustomEvent(Ra, Xy);
              if (B.currentTarget.dispatchEvent(P), !P.defaultPrevented) {
                const M = A().filter((J) => J.focusable), W = M.find((J) => J.active), $ = M.find((J) => J.id === v), X = [W, $, ...M].filter(
                  Boolean
                ).map((J) => J.ref.current);
                vl(X, u);
              }
            }
            I.current = !1;
          }),
          onBlur: ke(t.onBlur, () => w(!1))
        }
      )
    }
  );
}, "RovingFocusGroupImpl")), rv = "RovingFocusGroupItem", Af = /* @__PURE__ */ C.forwardRef(
  // blank line to reduce diff noise
  /* @__PURE__ */ br(function(t, n) {
    const {
      __scopeRovingFocusGroup: r,
      focusable: i = !0,
      active: o = !1,
      tabStopId: a,
      children: s,
      ...l
    } = t, c = qn(), f = a || c, u = tv(rv, r), p = u.currentTabStopId === f, h = Ef(r), { onFocusableItemAdd: m, onFocusableItemRemove: y, currentTabStopId: v } = u, g = Yy();
    return Ot(() => {
      if (!(!g || !i))
        return m(), () => y();
    }, [g, i, m, y]), C.useEffect(() => {
      if (!(g || !i))
        return m(), () => y();
    }, [g, i, m, y]), /* @__PURE__ */ d(
      Cs.ItemSlot,
      {
        scope: r,
        id: f,
        focusable: i,
        active: o,
        children: /* @__PURE__ */ d(
          Je.span,
          {
            tabIndex: p ? 0 : -1,
            "data-orientation": u.orientation,
            ...l,
            ref: n,
            onMouseDown: ke(t.onMouseDown, (x) => {
              i ? u.onItemFocus(f) : x.preventDefault();
            }),
            onFocus: ke(t.onFocus, () => u.onItemFocus(f)),
            onKeyDown: ke(t.onKeyDown, (x) => {
              if (x.key === "Tab" && x.shiftKey) {
                u.onItemShiftTab();
                return;
              }
              if (x.target !== x.currentTarget) return;
              const w = Pf(x, u.orientation, u.dir);
              if (w !== void 0) {
                if (x.metaKey || x.ctrlKey || x.altKey || x.shiftKey) return;
                x.preventDefault();
                let A = h().filter((I) => I.focusable).map((I) => I.ref.current);
                if (w === "last") A.reverse();
                else if (w === "prev" || w === "next") {
                  w === "prev" && A.reverse();
                  const I = A.indexOf(x.currentTarget);
                  A = u.loop ? Df(A, I + 1) : A.slice(I + 1);
                }
                setTimeout(() => vl(A));
              }
            }),
            children: typeof s == "function" ? s({ isCurrentTabStop: p, hasTabStop: v != null }) : s
          }
        )
      }
    );
  }, "RovingFocusGroupItem")
), iv = {
  ArrowLeft: "prev",
  ArrowUp: "prev",
  ArrowRight: "next",
  ArrowDown: "next",
  PageUp: "first",
  Home: "first",
  PageDown: "last",
  End: "last"
};
function Nf(e, t) {
  return t !== Zy.RTL ? e : e === "ArrowLeft" ? "ArrowRight" : e === "ArrowRight" ? "ArrowLeft" : e;
}
br(Nf, "getDirectionAwareKey");
function Pf(e, t, n) {
  const r = Nf(e.key, n);
  if (!(t === Pc.Vertical && ["ArrowLeft", "ArrowRight"].includes(r)) && !(t === Pc.Horizontal && ["ArrowUp", "ArrowDown"].includes(r)))
    return iv[r];
}
br(Pf, "getFocusIntent");
function vl(e, t = !1) {
  const n = document.activeElement;
  for (const r of e)
    if (r === n || (r.focus({ preventScroll: t }), document.activeElement !== n)) return;
}
br(vl, "focusFirst");
function Df(e, t) {
  return e.map((n, r) => e[(t + r) % e.length]);
}
br(Df, "wrapArray");
var ov = function(e) {
  if (typeof document > "u")
    return null;
  var t = Array.isArray(e) ? e[0] : e;
  return t.ownerDocument.body;
}, Br = /* @__PURE__ */ new WeakMap(), yo = /* @__PURE__ */ new WeakMap(), vo = {}, Oa = 0, Rf = function(e) {
  return e && (e.host || Rf(e.parentNode));
}, av = function(e, t) {
  return t.map(function(n) {
    if (e.contains(n))
      return n;
    var r = Rf(n);
    return r && e.contains(r) ? r : (console.error("aria-hidden", n, "in not contained inside", e, ". Doing nothing"), null);
  }).filter(function(n) {
    return !!n;
  });
}, sv = function(e, t, n, r) {
  var i = av(t, Array.isArray(e) ? e : [e]);
  vo[n] || (vo[n] = /* @__PURE__ */ new WeakMap());
  var o = vo[n], a = [], s = /* @__PURE__ */ new Set(), l = new Set(i), c = function(u) {
    !u || s.has(u) || (s.add(u), c(u.parentNode));
  };
  i.forEach(c);
  var f = function(u) {
    !u || l.has(u) || Array.prototype.forEach.call(u.children, function(p) {
      if (s.has(p))
        f(p);
      else
        try {
          var h = p.getAttribute(r), m = h !== null && h !== "false", y = (Br.get(p) || 0) + 1, v = (o.get(p) || 0) + 1;
          Br.set(p, y), o.set(p, v), a.push(p), y === 1 && m && yo.set(p, !0), v === 1 && p.setAttribute(n, "true"), m || p.setAttribute(r, "true");
        } catch (g) {
          console.error("aria-hidden: cannot operate on ", p, g);
        }
    });
  };
  return f(t), s.clear(), Oa++, function() {
    a.forEach(function(u) {
      var p = Br.get(u) - 1, h = o.get(u) - 1;
      Br.set(u, p), o.set(u, h), p || (yo.has(u) || u.removeAttribute(r), yo.delete(u)), h || u.removeAttribute(n);
    }), Oa--, Oa || (Br = /* @__PURE__ */ new WeakMap(), Br = /* @__PURE__ */ new WeakMap(), yo = /* @__PURE__ */ new WeakMap(), vo = {});
  };
}, Of = function(e, t, n) {
  n === void 0 && (n = "data-aria-hidden");
  var r = Array.from(Array.isArray(e) ? e : [e]), i = ov(e);
  return i ? (r.push.apply(r, Array.from(i.querySelectorAll("[aria-live], script"))), sv(r, i, n, "aria-hidden")) : function() {
    return null;
  };
}, tn = function() {
  return tn = Object.assign || function(t) {
    for (var n, r = 1, i = arguments.length; r < i; r++) {
      n = arguments[r];
      for (var o in n) Object.prototype.hasOwnProperty.call(n, o) && (t[o] = n[o]);
    }
    return t;
  }, tn.apply(this, arguments);
};
function Ff(e, t) {
  var n = {};
  for (var r in e) Object.prototype.hasOwnProperty.call(e, r) && t.indexOf(r) < 0 && (n[r] = e[r]);
  if (e != null && typeof Object.getOwnPropertySymbols == "function")
    for (var i = 0, r = Object.getOwnPropertySymbols(e); i < r.length; i++)
      t.indexOf(r[i]) < 0 && Object.prototype.propertyIsEnumerable.call(e, r[i]) && (n[r[i]] = e[r[i]]);
  return n;
}
function lv(e, t, n) {
  if (n || arguments.length === 2) for (var r = 0, i = t.length, o; r < i; r++)
    (o || !(r in t)) && (o || (o = Array.prototype.slice.call(t, 0, r)), o[r] = t[r]);
  return e.concat(o || Array.prototype.slice.call(t));
}
var Ao = "right-scroll-bar-position", No = "width-before-scroll-bar", cv = "with-scroll-bars-hidden", uv = "--removed-body-scroll-bar-size";
function Fa(e, t) {
  return typeof e == "function" ? e(t) : e && (e.current = t), e;
}
function dv(e, t) {
  var n = F(function() {
    return {
      // value
      value: e,
      // last callback
      callback: t,
      // "memoized" public interface
      facade: {
        get current() {
          return n.value;
        },
        set current(r) {
          var i = n.value;
          i !== r && (n.value = r, n.callback(r, i));
        }
      }
    };
  })[0];
  return n.callback = t, n.facade;
}
var fv = typeof window < "u" ? C.useLayoutEffect : C.useEffect, Dc = /* @__PURE__ */ new WeakMap();
function hv(e, t) {
  var n = dv(null, function(r) {
    return e.forEach(function(i) {
      return Fa(i, r);
    });
  });
  return fv(function() {
    var r = Dc.get(n);
    if (r) {
      var i = new Set(r), o = new Set(e), a = n.current;
      i.forEach(function(s) {
        o.has(s) || Fa(s, null);
      }), o.forEach(function(s) {
        i.has(s) || Fa(s, a);
      });
    }
    Dc.set(n, e);
  }, [e]), n;
}
function pv(e) {
  return e;
}
function mv(e, t) {
  t === void 0 && (t = pv);
  var n = [], r = !1, i = {
    read: function() {
      if (r)
        throw new Error("Sidecar: could not `read` from an `assigned` medium. `read` could be used only with `useMedium`.");
      return n.length ? n[n.length - 1] : e;
    },
    useMedium: function(o) {
      var a = t(o, r);
      return n.push(a), function() {
        n = n.filter(function(s) {
          return s !== a;
        });
      };
    },
    assignSyncMedium: function(o) {
      for (r = !0; n.length; ) {
        var a = n;
        n = [], a.forEach(o);
      }
      n = {
        push: function(s) {
          return o(s);
        },
        filter: function() {
          return n;
        }
      };
    },
    assignMedium: function(o) {
      r = !0;
      var a = [];
      if (n.length) {
        var s = n;
        n = [], s.forEach(o), a = n;
      }
      var l = function() {
        var f = a;
        a = [], f.forEach(o);
      }, c = function() {
        return Promise.resolve().then(l);
      };
      c(), n = {
        push: function(f) {
          a.push(f), c();
        },
        filter: function(f) {
          return a = a.filter(f), n;
        }
      };
    }
  };
  return i;
}
function gv(e) {
  e === void 0 && (e = {});
  var t = mv(null);
  return t.options = tn({ async: !0, ssr: !1 }, e), t;
}
var Lf = function(e) {
  var t = e.sideCar, n = Ff(e, ["sideCar"]);
  if (!t)
    throw new Error("Sidecar: please provide `sideCar` property to import the right car");
  var r = t.read();
  if (!r)
    throw new Error("Sidecar medium not found");
  return C.createElement(r, tn({}, n));
};
Lf.isSideCarExport = !0;
function yv(e, t) {
  return e.useMedium(t), Lf;
}
var Mf = gv(), La = function() {
}, ua = C.forwardRef(function(e, t) {
  var n = C.useRef(null), r = C.useState({
    onScrollCapture: La,
    onWheelCapture: La,
    onTouchMoveCapture: La
  }), i = r[0], o = r[1], a = e.forwardProps, s = e.children, l = e.className, c = e.removeScrollBar, f = e.enabled, u = e.shards, p = e.sideCar, h = e.noRelative, m = e.noIsolation, y = e.inert, v = e.allowPinchZoom, g = e.as, x = g === void 0 ? "div" : g, w = e.gapMode, k = Ff(e, ["forwardProps", "children", "className", "removeScrollBar", "enabled", "shards", "sideCar", "noRelative", "noIsolation", "inert", "allowPinchZoom", "as", "gapMode"]), A = p, I = hv([n, t]), D = tn(tn({}, k), i);
  return C.createElement(
    C.Fragment,
    null,
    f && C.createElement(A, { sideCar: Mf, removeScrollBar: c, shards: u, noRelative: h, noIsolation: m, inert: y, setCallbacks: o, allowPinchZoom: !!v, lockRef: n, gapMode: w }),
    a ? C.cloneElement(C.Children.only(s), tn(tn({}, D), { ref: I })) : C.createElement(x, tn({}, D, { className: l, ref: I }), s)
  );
});
ua.defaultProps = {
  enabled: !0,
  removeScrollBar: !0,
  inert: !1
};
ua.classNames = {
  fullWidth: No,
  zeroRight: Ao
};
var vv = function() {
  if (typeof __webpack_nonce__ < "u")
    return __webpack_nonce__;
};
function bv() {
  if (!document)
    return null;
  var e = document.createElement("style");
  e.type = "text/css";
  var t = vv();
  return t && e.setAttribute("nonce", t), e;
}
function wv(e, t) {
  e.styleSheet ? e.styleSheet.cssText = t : e.appendChild(document.createTextNode(t));
}
function xv(e) {
  var t = document.head || document.getElementsByTagName("head")[0];
  t.appendChild(e);
}
var kv = function() {
  var e = 0, t = null;
  return {
    add: function(n) {
      e == 0 && (t = bv()) && (wv(t, n), xv(t)), e++;
    },
    remove: function() {
      e--, !e && t && (t.parentNode && t.parentNode.removeChild(t), t = null);
    }
  };
}, Sv = function() {
  var e = kv();
  return function(t, n) {
    C.useEffect(function() {
      return e.add(t), function() {
        e.remove();
      };
    }, [t && n]);
  };
}, zf = function() {
  var e = Sv(), t = function(n) {
    var r = n.styles, i = n.dynamic;
    return e(r, i), null;
  };
  return t;
}, Cv = {
  left: 0,
  top: 0,
  right: 0,
  gap: 0
}, Ma = function(e) {
  return parseInt(e || "", 10) || 0;
}, Iv = function(e) {
  var t = window.getComputedStyle(document.body), n = t[e === "padding" ? "paddingLeft" : "marginLeft"], r = t[e === "padding" ? "paddingTop" : "marginTop"], i = t[e === "padding" ? "paddingRight" : "marginRight"];
  return [Ma(n), Ma(r), Ma(i)];
}, _v = function(e) {
  if (e === void 0 && (e = "margin"), typeof window > "u")
    return Cv;
  var t = Iv(e), n = document.documentElement.clientWidth, r = window.innerWidth;
  return {
    left: t[0],
    top: t[1],
    right: t[2],
    gap: Math.max(0, r - n + t[2] - t[0])
  };
}, Ev = zf(), Qr = "data-scroll-locked", Tv = function(e, t, n, r) {
  var i = e.left, o = e.top, a = e.right, s = e.gap;
  return n === void 0 && (n = "margin"), `
  .`.concat(cv, ` {
   overflow: hidden `).concat(r, `;
   padding-right: `).concat(s, "px ").concat(r, `;
  }
  body[`).concat(Qr, `] {
    overflow: hidden `).concat(r, `;
    overscroll-behavior: contain;
    `).concat([
    t && "position: relative ".concat(r, ";"),
    n === "margin" && `
    padding-left: `.concat(i, `px;
    padding-top: `).concat(o, `px;
    padding-right: `).concat(a, `px;
    margin-left:0;
    margin-top:0;
    margin-right: `).concat(s, "px ").concat(r, `;
    `),
    n === "padding" && "padding-right: ".concat(s, "px ").concat(r, ";")
  ].filter(Boolean).join(""), `
  }
  
  .`).concat(Ao, ` {
    right: `).concat(s, "px ").concat(r, `;
  }
  
  .`).concat(No, ` {
    margin-right: `).concat(s, "px ").concat(r, `;
  }
  
  .`).concat(Ao, " .").concat(Ao, ` {
    right: 0 `).concat(r, `;
  }
  
  .`).concat(No, " .").concat(No, ` {
    margin-right: 0 `).concat(r, `;
  }
  
  body[`).concat(Qr, `] {
    `).concat(uv, ": ").concat(s, `px;
  }
`);
}, Rc = function() {
  var e = parseInt(document.body.getAttribute(Qr) || "0", 10);
  return isFinite(e) ? e : 0;
}, Av = function() {
  C.useEffect(function() {
    return document.body.setAttribute(Qr, (Rc() + 1).toString()), function() {
      var e = Rc() - 1;
      e <= 0 ? document.body.removeAttribute(Qr) : document.body.setAttribute(Qr, e.toString());
    };
  }, []);
}, Nv = function(e) {
  var t = e.noRelative, n = e.noImportant, r = e.gapMode, i = r === void 0 ? "margin" : r;
  Av();
  var o = C.useMemo(function() {
    return _v(i);
  }, [i]);
  return C.createElement(Ev, { styles: Tv(o, !t, i, n ? "" : "!important") });
}, Is = !1;
if (typeof window < "u")
  try {
    var bo = Object.defineProperty({}, "passive", {
      get: function() {
        return Is = !0, !0;
      }
    });
    window.addEventListener("test", bo, bo), window.removeEventListener("test", bo, bo);
  } catch {
    Is = !1;
  }
var Ur = Is ? { passive: !1 } : !1, Pv = function(e) {
  return e.tagName === "TEXTAREA";
}, Bf = function(e, t) {
  if (!(e instanceof Element))
    return !1;
  var n = window.getComputedStyle(e);
  return (
    // not-not-scrollable
    n[t] !== "hidden" && // contains scroll inside self
    !(n.overflowY === n.overflowX && !Pv(e) && n[t] === "visible")
  );
}, Dv = function(e) {
  return Bf(e, "overflowY");
}, Rv = function(e) {
  return Bf(e, "overflowX");
}, Oc = function(e, t) {
  var n = t.ownerDocument, r = t;
  do {
    typeof ShadowRoot < "u" && r instanceof ShadowRoot && (r = r.host);
    var i = Uf(e, r);
    if (i) {
      var o = jf(e, r), a = o[1], s = o[2];
      if (a > s)
        return !0;
    }
    r = r.parentNode;
  } while (r && r !== n.body);
  return !1;
}, Ov = function(e) {
  var t = e.scrollTop, n = e.scrollHeight, r = e.clientHeight;
  return [
    t,
    n,
    r
  ];
}, Fv = function(e) {
  var t = e.scrollLeft, n = e.scrollWidth, r = e.clientWidth;
  return [
    t,
    n,
    r
  ];
}, Uf = function(e, t) {
  return e === "v" ? Dv(t) : Rv(t);
}, jf = function(e, t) {
  return e === "v" ? Ov(t) : Fv(t);
}, Lv = function(e, t) {
  return e === "h" && t === "rtl" ? -1 : 1;
}, Mv = function(e, t, n, r, i) {
  var o = Lv(e, window.getComputedStyle(t).direction), a = o * r, s = n.target, l = t.contains(s), c = !1, f = a > 0, u = 0, p = 0;
  do {
    if (!s)
      break;
    var h = jf(e, s), m = h[0], y = h[1], v = h[2], g = y - v - o * m;
    (m || g) && Uf(e, s) && (u += g, p += m);
    var x = s.parentNode;
    s = x && x.nodeType === Node.DOCUMENT_FRAGMENT_NODE ? x.host : x;
  } while (
    // portaled content
    !l && s !== document.body || // self content
    l && (t.contains(s) || t === s)
  );
  return (f && Math.abs(u) < 1 || !f && Math.abs(p) < 1) && (c = !0), c;
}, wo = function(e) {
  return "changedTouches" in e ? [e.changedTouches[0].clientX, e.changedTouches[0].clientY] : [0, 0];
}, Fc = function(e) {
  return [e.deltaX, e.deltaY];
}, Lc = function(e) {
  return e && "current" in e ? e.current : e;
}, zv = function(e, t) {
  return e[0] === t[0] && e[1] === t[1];
}, Bv = function(e) {
  return `
  .block-interactivity-`.concat(e, ` {pointer-events: none;}
  .allow-interactivity-`).concat(e, ` {pointer-events: all;}
`);
}, Uv = 0, jr = [];
function jv(e) {
  var t = C.useRef([]), n = C.useRef([0, 0]), r = C.useRef(), i = C.useState(Uv++)[0], o = C.useState(zf)[0], a = C.useRef(e);
  C.useEffect(function() {
    a.current = e;
  }, [e]), C.useEffect(function() {
    if (e.inert) {
      document.body.classList.add("block-interactivity-".concat(i));
      var y = lv([e.lockRef.current], (e.shards || []).map(Lc), !0).filter(Boolean);
      return y.forEach(function(v) {
        return v.classList.add("allow-interactivity-".concat(i));
      }), function() {
        document.body.classList.remove("block-interactivity-".concat(i)), y.forEach(function(v) {
          return v.classList.remove("allow-interactivity-".concat(i));
        });
      };
    }
  }, [e.inert, e.lockRef.current, e.shards]);
  var s = C.useCallback(function(y, v) {
    if ("touches" in y && y.touches.length === 2 || y.type === "wheel" && y.ctrlKey)
      return !a.current.allowPinchZoom;
    var g = wo(y), x = n.current, w = "deltaX" in y ? y.deltaX : x[0] - g[0], k = "deltaY" in y ? y.deltaY : x[1] - g[1], A, I = y.target, D = Math.abs(w) > Math.abs(k) ? "h" : "v";
    if ("touches" in y && D === "h" && I.type === "range")
      return !1;
    var L = window.getSelection(), B = L && L.anchorNode, N = B ? B === I || B.contains(I) : !1;
    if (N)
      return !1;
    var P = Oc(D, I);
    if (!P)
      return !0;
    if (P ? A = D : (A = D === "v" ? "h" : "v", P = Oc(D, I)), !P)
      return !1;
    if (!r.current && "changedTouches" in y && (w || k) && (r.current = A), !A)
      return !0;
    var M = r.current || A;
    return Mv(M, v, y, M === "h" ? w : k);
  }, []), l = C.useCallback(function(y) {
    var v = y;
    if (!(!jr.length || jr[jr.length - 1] !== o)) {
      var g = "deltaY" in v ? Fc(v) : wo(v), x = t.current.filter(function(A) {
        return A.name === v.type && (A.target === v.target || v.target === A.shadowParent) && zv(A.delta, g);
      })[0];
      if (x && x.should) {
        v.cancelable && v.preventDefault();
        return;
      }
      if (!x) {
        var w = (a.current.shards || []).map(Lc).filter(Boolean).filter(function(A) {
          return A.contains(v.target);
        }), k = w.length > 0 ? s(v, w[0]) : !a.current.noIsolation;
        k && v.cancelable && v.preventDefault();
      }
    }
  }, []), c = C.useCallback(function(y, v, g, x) {
    var w = { name: y, delta: v, target: g, should: x, shadowParent: Hv(g) };
    t.current.push(w), setTimeout(function() {
      t.current = t.current.filter(function(k) {
        return k !== w;
      });
    }, 1);
  }, []), f = C.useCallback(function(y) {
    n.current = wo(y), r.current = void 0;
  }, []), u = C.useCallback(function(y) {
    c(y.type, Fc(y), y.target, s(y, e.lockRef.current));
  }, []), p = C.useCallback(function(y) {
    c(y.type, wo(y), y.target, s(y, e.lockRef.current));
  }, []);
  C.useEffect(function() {
    return jr.push(o), e.setCallbacks({
      onScrollCapture: u,
      onWheelCapture: u,
      onTouchMoveCapture: p
    }), document.addEventListener("wheel", l, Ur), document.addEventListener("touchmove", l, Ur), document.addEventListener("touchstart", f, Ur), function() {
      jr = jr.filter(function(y) {
        return y !== o;
      }), document.removeEventListener("wheel", l, Ur), document.removeEventListener("touchmove", l, Ur), document.removeEventListener("touchstart", f, Ur);
    };
  }, []);
  var h = e.removeScrollBar, m = e.inert;
  return C.createElement(
    C.Fragment,
    null,
    m ? C.createElement(o, { styles: Bv(i) }) : null,
    h ? C.createElement(Nv, { noRelative: e.noRelative, gapMode: e.gapMode }) : null
  );
}
function Hv(e) {
  for (var t = null; e !== null; )
    e instanceof ShadowRoot && (t = e.host, e = e.host), e = e.parentNode;
  return t;
}
const $v = yv(Mf, jv);
var bl = C.forwardRef(function(e, t) {
  return C.createElement(ua, tn({}, e, { ref: t, sideCar: $v }));
});
bl.classNames = ua.classNames;
var Wv = Object.defineProperty, Re = (e, t) => Wv(e, "name", { value: t, configurable: !0 }), Vv = ["Enter", " "], qv = ["ArrowDown", "PageUp", "Home"], Hf = ["ArrowUp", "PageDown", "End"], Gv = [...qv, ...Hf], da = "Menu", [_s, Yv, Kv] = /* @__PURE__ */ il(da), [wr, $f] = /* @__PURE__ */ Pn(da, [
  Kv,
  pf,
  ca
]), wl = pf(), Wf = ca(), [Xv, Ji] = wr(da), [Qv, xl] = wr(da), Jv = /* @__PURE__ */ Re((e) => {
  const { __scopeMenu: t, open: n = !1, children: r, dir: i, onOpenChange: o, modal: a = !0 } = e, s = wl(t), [l, c] = C.useState(null), f = C.useRef(!1), u = Tn(o), p = ea(i);
  return C.useEffect(() => {
    const h = /* @__PURE__ */ Re(() => {
      f.current = !0, document.addEventListener("pointerdown", m, { capture: !0, once: !0 }), document.addEventListener("pointermove", m, { capture: !0, once: !0 });
    }, "handleKeyDown"), m = /* @__PURE__ */ Re(() => f.current = !1, "handlePointer");
    return document.addEventListener("keydown", h, { capture: !0 }), () => {
      document.removeEventListener("keydown", h, { capture: !0 }), document.removeEventListener("pointerdown", m, { capture: !0 }), document.removeEventListener("pointermove", m, { capture: !0 });
    };
  }, []), C.useEffect(() => {
    if (!n)
      return;
    const h = /* @__PURE__ */ Re(() => u(!1), "handleBlur");
    return window.addEventListener("blur", h), () => window.removeEventListener("blur", h);
  }, [n, u]), /* @__PURE__ */ d(zy, { ...s, children: /* @__PURE__ */ d(
    Xv,
    {
      scope: t,
      open: n,
      onOpenChange: u,
      content: l,
      onContentChange: c,
      children: /* @__PURE__ */ d(
        Qv,
        {
          scope: t,
          onClose: C.useCallback(() => u(!1), [u]),
          isUsingKeyboardRef: f,
          dir: p,
          modal: a,
          children: r
        }
      )
    }
  ) });
}, "Menu"), Zv = /* @__PURE__ */ C.forwardRef(
  /* @__PURE__ */ Re(function(t, n) {
    const { __scopeMenu: r, ...i } = t, o = wl(r);
    return /* @__PURE__ */ d(Uy, { ...o, ...i, ref: n });
  }, "MenuAnchor")
), Vf = "MenuPortal", [eb, tb] = wr(Vf, {
  forceMount: void 0
}), nb = /* @__PURE__ */ Re((e) => {
  const { __scopeMenu: t, forceMount: n, children: r, container: i } = e, o = Ji(Vf, t);
  return /* @__PURE__ */ d(eb, { scope: t, forceMount: n, children: /* @__PURE__ */ d(li, { present: n || o.open, children: /* @__PURE__ */ d(vf, { asChild: !0, container: i, children: r }) }) });
}, "MenuPortal"), Yn = "MenuContent", [rb, qf] = wr(Yn), ib = /* @__PURE__ */ C.forwardRef(
  /* @__PURE__ */ Re(function(t, n) {
    const r = tb(Yn, t.__scopeMenu), { forceMount: i = r.forceMount, ...o } = t, a = Ji(Yn, t.__scopeMenu), s = xl(Yn, t.__scopeMenu);
    return /* @__PURE__ */ d(_s.Provider, { scope: t.__scopeMenu, children: /* @__PURE__ */ d(li, { present: i || a.open, children: /* @__PURE__ */ d(_s.Slot, { scope: t.__scopeMenu, children: s.modal ? /* @__PURE__ */ d(ob, { ...o, ref: n }) : /* @__PURE__ */ d(ab, { ...o, ref: n }) }) }) });
  }, "MenuContent")
), ob = /* @__PURE__ */ C.forwardRef(
  // blank line to reduce diff noise
  /* @__PURE__ */ Re(function(t, n) {
    const r = Ji(Yn, t.__scopeMenu), i = C.useRef(null), o = Xe(n, i);
    return C.useEffect(() => {
      const a = i.current;
      if (a) return Of(a);
    }, []), /* @__PURE__ */ d(
      Gf,
      {
        ...t,
        ref: o,
        trapFocus: r.open,
        disableOutsidePointerEvents: r.open,
        disableOutsideScroll: !0,
        onFocusOutside: ke(
          t.onFocusOutside,
          (a) => a.preventDefault(),
          { checkForDefaultPrevented: !1 }
        ),
        onDismiss: () => r.onOpenChange(!1)
      }
    );
  }, "MenuRootContentModal")
), ab = /* @__PURE__ */ C.forwardRef(/* @__PURE__ */ Re(function(t, n) {
  const r = Ji(Yn, t.__scopeMenu);
  return /* @__PURE__ */ d(
    Gf,
    {
      ...t,
      ref: n,
      trapFocus: !1,
      disableOutsidePointerEvents: !1,
      disableOutsideScroll: !1,
      onDismiss: () => r.onOpenChange(!1)
    }
  );
}, "MenuRootContentNonModal")), sb = /* @__PURE__ */ Kn("MenuContent.ScrollLock"), Gf = /* @__PURE__ */ C.forwardRef(
  // blank line to reduce diff noise
  /* @__PURE__ */ Re(function(t, n) {
    const {
      __scopeMenu: r,
      loop: i = !1,
      trapFocus: o,
      onOpenAutoFocus: a,
      onCloseAutoFocus: s,
      disableOutsidePointerEvents: l,
      onEntryFocus: c,
      onEscapeKeyDown: f,
      onPointerDownOutside: u,
      onFocusOutside: p,
      onInteractOutside: h,
      onDismiss: m,
      disableOutsideScroll: y,
      ...v
    } = t, g = Ji(Yn, r), x = xl(Yn, r), w = wl(r), k = Wf(r), A = Yv(r), [I, D] = C.useState(null), L = C.useRef(null), [B, N] = C.useState(null);
    qd(B);
    const { nodes: P, registry: M } = cl(), W = !!(o || y), $ = Xe(
      n,
      L,
      g.onContentChange,
      N
    ), U = C.useRef(0), X = C.useRef(""), J = C.useRef(0), te = C.useRef(null), he = C.useRef("right"), E = C.useRef(0), ze = C.useMemo(
      () => y ? [L, ...P.map((K) => ({ current: K }))] : [],
      [L, P, y]
    ), Q = y ? bl : C.Fragment, T = y ? {
      as: sb,
      allowPinchZoom: !0,
      shards: ze
    } : void 0, ee = /* @__PURE__ */ Re((K) => {
      const He = X.current + K, de = A().filter((ae) => !ae.disabled), Fe = document.activeElement, Le = de.find((ae) => ae.ref.current === Fe)?.textValue, O = de.map((ae) => ae.textValue), ne = Jf(O, He, Le), Se = de.find((ae) => ae.textValue === ne)?.ref.current;
      (/* @__PURE__ */ Re((function ae(Pe) {
        X.current = Pe, window.clearTimeout(U.current), Pe !== "" && (U.current = window.setTimeout(() => ae(""), 1e3));
      }), "updateSearch"))(He), Se && setTimeout(() => Se.focus());
    }, "handleTypeaheadSearch");
    C.useEffect(() => () => window.clearTimeout(U.current), []), ta();
    const Be = C.useCallback((K) => he.current === te.current?.side && eh(K, te.current?.area), []);
    return /* @__PURE__ */ d(
      rb,
      {
        scope: r,
        searchRef: X,
        onItemEnter: C.useCallback(
          (K) => {
            Be(K) && K.preventDefault();
          },
          [Be]
        ),
        onItemLeave: C.useCallback(
          (K) => {
            Be(K) || (L.current?.focus(), D(null));
          },
          [Be]
        ),
        onTriggerLeave: C.useCallback(
          (K) => {
            Be(K) && K.preventDefault();
          },
          [Be]
        ),
        pointerGraceTimerRef: J,
        onPointerGraceIntentChange: C.useCallback((K) => {
          te.current = K;
        }, []),
        children: /* @__PURE__ */ d(ll, { registry: W ? M : null, children: /* @__PURE__ */ d(Q, { ...T, children: /* @__PURE__ */ d(
          Wd,
          {
            asChild: !0,
            trapped: o,
            branches: P,
            onMountAutoFocus: ke(a, (K) => {
              K.preventDefault(), L.current?.focus({ preventScroll: !0 });
            }),
            onUnmountAutoFocus: s,
            children: /* @__PURE__ */ d(
              Ud,
              {
                asChild: !0,
                disableOutsidePointerEvents: l,
                onEscapeKeyDown: f,
                onPointerDownOutside: u,
                onFocusOutside: p,
                onInteractOutside: h,
                onDismiss: m,
                children: /* @__PURE__ */ d(
                  Tf,
                  {
                    asChild: !0,
                    ...k,
                    dir: x.dir,
                    orientation: "vertical",
                    loop: i,
                    currentTabStopId: I,
                    onCurrentTabStopIdChange: D,
                    onEntryFocus: ke(c, (K) => {
                      x.isUsingKeyboardRef.current || K.preventDefault();
                    }),
                    preventScrollOnEntryFocus: !0,
                    children: /* @__PURE__ */ d(
                      Hy,
                      {
                        role: "menu",
                        "aria-orientation": "vertical",
                        "data-state": Yf(g.open),
                        "data-radix-menu-content": "",
                        dir: x.dir,
                        ...w,
                        ...v,
                        ref: $,
                        style: { outline: "none", ...v.style },
                        onKeyDown: ke(v.onKeyDown, (K) => {
                          const de = K.target.closest("[data-radix-menu-content]") === K.currentTarget, Fe = K.ctrlKey || K.altKey || K.metaKey, Le = K.key.length === 1;
                          de && (K.key === "Tab" && K.preventDefault(), !Fe && Le && ee(K.key));
                          const O = L.current;
                          if (K.target !== O || !Gv.includes(K.key)) return;
                          K.preventDefault();
                          const Se = A().filter((ae) => !ae.disabled).map((ae) => ae.ref.current);
                          Hf.includes(K.key) && Se.reverse(), Xf(Se);
                        }),
                        onBlur: ke(t.onBlur, (K) => {
                          K.currentTarget.contains(K.target) || (window.clearTimeout(U.current), X.current = "");
                        }),
                        onPointerMove: ke(
                          t.onPointerMove,
                          jo((K) => {
                            const He = K.target, de = E.current !== K.clientX;
                            if (K.currentTarget.contains(He) && de) {
                              const Fe = K.clientX > E.current ? "right" : "left";
                              he.current = Fe, E.current = K.clientX;
                            }
                          })
                        )
                      }
                    )
                  }
                )
              }
            )
          }
        ) }) })
      }
    );
  }, "MenuContentImpl")
), lb = /* @__PURE__ */ C.forwardRef(
  /* @__PURE__ */ Re(function(t, n) {
    const { __scopeMenu: r, ...i } = t;
    return /* @__PURE__ */ d(Je.div, { ...i, ref: n });
  }, "MenuLabel")
), Es = "MenuItem", Mc = "menu.itemSelect", cb = /* @__PURE__ */ C.forwardRef(
  // blank line to reduce diff noise
  /* @__PURE__ */ Re(function(t, n) {
    const { disabled: r = !1, onSelect: i, ...o } = t, a = C.useRef(null), s = xl(Es, t.__scopeMenu), l = qf(Es, t.__scopeMenu), c = Xe(n, a), f = C.useRef(!1), u = /* @__PURE__ */ Re(() => {
      const p = a.current;
      if (!r && p) {
        const h = new CustomEvent(Mc, { bubbles: !0, cancelable: !0 });
        p.addEventListener(Mc, (m) => i?.(m), { once: !0 }), rl(p, h), h.defaultPrevented ? f.current = !1 : s.onClose();
      }
    }, "handleSelect");
    return /* @__PURE__ */ d(
      ub,
      {
        ...o,
        ref: c,
        disabled: r,
        onClick: ke(t.onClick, u),
        onPointerDown: (p) => {
          t.onPointerDown?.(p), f.current = !0;
        },
        onPointerUp: ke(t.onPointerUp, (p) => {
          f.current || p.currentTarget?.click();
        }),
        onKeyDown: ke(t.onKeyDown, (p) => {
          r || p.target !== p.currentTarget || l.searchRef.current !== "" && p.key === " " || Vv.includes(p.key) && (p.currentTarget.click(), p.preventDefault());
        })
      }
    );
  }, "MenuItem")
), ub = /* @__PURE__ */ C.forwardRef(
  /* @__PURE__ */ Re(function(t, n) {
    const { __scopeMenu: r, disabled: i = !1, textValue: o, ...a } = t, s = qf(Es, r), l = Wf(r), c = C.useRef(null), f = Xe(n, c), [u, p] = C.useState(!1), [h, m] = C.useState("");
    return C.useEffect(() => {
      const y = c.current;
      y && m((y.textContent ?? "").trim());
    }, [a.children]), /* @__PURE__ */ d(
      _s.ItemSlot,
      {
        scope: r,
        disabled: i,
        textValue: o ?? h,
        children: /* @__PURE__ */ d(Af, { asChild: !0, ...l, focusable: !i, children: /* @__PURE__ */ d(
          Je.div,
          {
            role: "menuitem",
            "data-highlighted": u ? "" : void 0,
            "aria-disabled": i || void 0,
            "data-disabled": i ? "" : void 0,
            ...a,
            ref: f,
            onPointerMove: ke(
              t.onPointerMove,
              jo((y) => {
                i ? s.onItemLeave(y) : (s.onItemEnter(y), y.defaultPrevented || y.currentTarget.focus({ preventScroll: !0 }));
              })
            ),
            onPointerLeave: ke(
              t.onPointerLeave,
              jo((y) => s.onItemLeave(y))
            ),
            onFocus: ke(t.onFocus, () => p(!0)),
            onBlur: ke(t.onBlur, () => p(!1))
          }
        ) })
      }
    );
  }, "MenuItemImpl")
), db = "MenuRadioGroup", [qI, GI] = wr(
  db,
  { value: void 0, onValueChange: /* @__PURE__ */ Re(() => {
  }, "onValueChange") }
), fb = "MenuItemIndicator", [YI, KI] = wr(
  fb,
  { checked: !1 }
), hb = /* @__PURE__ */ C.forwardRef(
  /* @__PURE__ */ Re(function(t, n) {
    const { __scopeMenu: r, ...i } = t;
    return /* @__PURE__ */ d(
      Je.div,
      {
        role: "separator",
        "aria-orientation": "horizontal",
        ...i,
        ref: n
      }
    );
  }, "MenuSeparator")
), pb = "MenuSub", [XI, QI] = wr(pb);
function Yf(e) {
  return e ? "open" : "closed";
}
Re(Yf, "getOpenState");
function Kf(e) {
  return e === "indeterminate";
}
Re(Kf, "isIndeterminate");
function mb(e) {
  return Kf(e) ? "indeterminate" : e ? "checked" : "unchecked";
}
Re(mb, "getCheckedState");
function Xf(e) {
  const t = document.activeElement;
  for (const n of e)
    if (n === t || (n.focus(), document.activeElement !== t)) return;
}
Re(Xf, "focusFirst");
function Qf(e, t) {
  return e.map((n, r) => e[(t + r) % e.length]);
}
Re(Qf, "wrapArray");
function Jf(e, t, n) {
  const i = t.length > 1 && Array.from(t).every((c) => c === t[0]) ? t[0] : t, o = n ? e.indexOf(n) : -1;
  let a = Qf(e, Math.max(o, 0));
  i.length === 1 && (a = a.filter((c) => c !== n));
  const l = a.find(
    (c) => c.toLowerCase().startsWith(i.toLowerCase())
  );
  return l !== n ? l : void 0;
}
Re(Jf, "getNextMatch");
function Zf(e, t) {
  const { x: n, y: r } = e;
  let i = !1;
  for (let o = 0, a = t.length - 1; o < t.length; a = o++) {
    const s = t[o], l = t[a], c = s.x, f = s.y, u = l.x, p = l.y;
    f > r != p > r && n < (u - c) * (r - f) / (p - f) + c && (i = !i);
  }
  return i;
}
Re(Zf, "isPointInPolygon");
function eh(e, t) {
  if (!t) return !1;
  const n = { x: e.clientX, y: e.clientY };
  return Zf(n, t);
}
Re(eh, "isPointerInGraceArea");
function jo(e) {
  return (t) => t.pointerType === "mouse" ? e(t) : void 0;
}
Re(jo, "whenMouse");
var gb = Object.defineProperty, xr = (e, t) => gb(e, "name", { value: t, configurable: !0 }), kl = "DropdownMenu", [yb, JI] = /* @__PURE__ */ Pn(
  kl,
  [$f]
), kr = $f(), [vb, th] = yb(kl), fa = /* @__PURE__ */ xr((e) => {
  const {
    __scopeDropdownMenu: t,
    children: n,
    dir: r,
    open: i,
    defaultOpen: o,
    onOpenChange: a,
    modal: s = !0
  } = e, l = kr(t), c = C.useRef(null), [f, u] = Qi({
    prop: i,
    defaultProp: o ?? !1,
    onChange: a,
    caller: kl
  });
  return /* @__PURE__ */ d(
    vb,
    {
      scope: t,
      triggerId: qn(),
      triggerRef: c,
      contentId: qn(),
      open: f,
      onOpenChange: u,
      onOpenToggle: C.useCallback(() => u((p) => !p), [u]),
      modal: s,
      children: /* @__PURE__ */ d(Jv, { ...l, open: f, onOpenChange: u, dir: r, modal: s, children: n })
    }
  );
}, "DropdownMenu"), bb = "DropdownMenuTrigger", ha = /* @__PURE__ */ C.forwardRef(
  // blank line to reduce diff noise
  /* @__PURE__ */ xr(function(t, n) {
    const { __scopeDropdownMenu: r, disabled: i = !1, ...o } = t, a = th(bb, r), s = kr(r), l = Xe(n, a.triggerRef);
    return /* @__PURE__ */ d(Zv, { asChild: !0, ...s, children: /* @__PURE__ */ d(
      Je.button,
      {
        type: "button",
        id: a.triggerId,
        "aria-haspopup": "menu",
        "aria-expanded": a.open,
        "aria-controls": a.open ? a.contentId : void 0,
        "data-state": a.open ? "open" : "closed",
        "data-disabled": i ? "" : void 0,
        disabled: i,
        ...o,
        ref: l,
        onPointerDown: ke(t.onPointerDown, (c) => {
          !i && c.button === 0 && c.ctrlKey === !1 && (a.onOpenToggle(), a.open || c.preventDefault());
        }),
        onKeyDown: ke(t.onKeyDown, (c) => {
          i || (["Enter", " "].includes(c.key) && a.onOpenToggle(), c.key === "ArrowDown" && a.onOpenChange(!0), ["Enter", " ", "ArrowDown"].includes(c.key) && c.preventDefault());
        })
      }
    ) });
  }, "DropdownMenuTrigger")
), pa = /* @__PURE__ */ xr((e) => {
  const { __scopeDropdownMenu: t, ...n } = e, r = kr(t);
  return /* @__PURE__ */ d(nb, { ...r, ...n });
}, "DropdownMenuPortal"), wb = "DropdownMenuContent", ma = /* @__PURE__ */ C.forwardRef(
  // blank line to reduce diff noise
  /* @__PURE__ */ xr(function(t, n) {
    const { __scopeDropdownMenu: r, ...i } = t, o = th(wb, r), a = kr(r), s = C.useRef(!1);
    return /* @__PURE__ */ d(
      ib,
      {
        id: o.contentId,
        "aria-labelledby": o.triggerId,
        ...a,
        ...i,
        ref: n,
        onCloseAutoFocus: ke(t.onCloseAutoFocus, (l) => {
          s.current || o.triggerRef.current?.focus(), s.current = !1, l.preventDefault();
        }),
        onInteractOutside: ke(t.onInteractOutside, (l) => {
          const c = l.detail.originalEvent, f = c.button === 0 && c.ctrlKey === !0, u = c.button === 2 || f;
          (!o.modal || u) && (s.current = !0);
        }),
        style: {
          ...t.style,
          "--radix-dropdown-menu-content-transform-origin": "var(--radix-popper-transform-origin)",
          "--radix-dropdown-menu-content-available-width": "var(--radix-popper-available-width)",
          "--radix-dropdown-menu-content-available-height": "var(--radix-popper-available-height)",
          "--radix-dropdown-menu-trigger-width": "var(--radix-popper-anchor-width)",
          "--radix-dropdown-menu-trigger-height": "var(--radix-popper-anchor-height)"
        }
      }
    );
  }, "DropdownMenuContent")
), xb = /* @__PURE__ */ C.forwardRef(
  // blank line to reduce diff noise
  /* @__PURE__ */ xr(function(t, n) {
    const { __scopeDropdownMenu: r, ...i } = t, o = kr(r);
    return /* @__PURE__ */ d(lb, { ...o, ...i, ref: n });
  }, "DropdownMenuLabel")
), yt = /* @__PURE__ */ C.forwardRef(
  // blank line to reduce diff noise
  /* @__PURE__ */ xr(function(t, n) {
    const { __scopeDropdownMenu: r, ...i } = t, o = kr(r);
    return /* @__PURE__ */ d(cb, { ...o, ...i, ref: n });
  }, "DropdownMenuItem")
), Ho = /* @__PURE__ */ C.forwardRef(/* @__PURE__ */ xr(function(t, n) {
  const { __scopeDropdownMenu: r, ...i } = t, o = kr(r);
  return /* @__PURE__ */ d(hb, { ...o, ...i, ref: n });
}, "DropdownMenuSeparator")), kb = Object.defineProperty, St = (e, t) => kb(e, "name", { value: t, configurable: !0 }), Sl = "Dialog", [nh, ZI] = /* @__PURE__ */ Pn(Sl), [Sb, Yt] = nh(Sl), ci = /* @__PURE__ */ St((e) => {
  const {
    __scopeDialog: t,
    children: n,
    open: r,
    defaultOpen: i,
    onOpenChange: o,
    modal: a = !0
  } = e, s = C.useRef(null), l = C.useRef(null), { nodes: c, registry: f } = cl(), [u, p] = Qi({
    prop: r,
    defaultProp: i ?? !1,
    onChange: o,
    caller: Sl
  }), [h, m] = C.useState(0), [y, v] = C.useState(0);
  return /* @__PURE__ */ d(
    Sb,
    {
      scope: t,
      triggerRef: s,
      contentRef: l,
      contentId: qn(),
      titleId: qn(),
      descriptionId: qn(),
      titlePresent: h > 0,
      descriptionPresent: y > 0,
      setTitleCount: m,
      setDescriptionCount: v,
      open: u,
      onOpenChange: p,
      onOpenToggle: C.useCallback(() => p((g) => !g), [p]),
      modal: a,
      branchNodes: c,
      branchRegistry: f,
      children: n
    }
  );
}, "Dialog"), Cb = "DialogTrigger", rh = /* @__PURE__ */ C.forwardRef(
  /* @__PURE__ */ St(function(t, n) {
    const { __scopeDialog: r, ...i } = t, o = Yt(Cb, r), a = Xe(n, o.triggerRef);
    return /* @__PURE__ */ d(
      Je.button,
      {
        type: "button",
        "aria-haspopup": "dialog",
        "aria-expanded": o.open,
        "aria-controls": o.open ? o.contentId : void 0,
        "data-state": ga(o.open),
        ...i,
        ref: a,
        onClick: ke(t.onClick, o.onOpenToggle)
      }
    );
  }, "DialogTrigger")
), ih = "DialogPortal", [Ib, oh] = nh(ih, {
  forceMount: void 0
}), ui = /* @__PURE__ */ St((e) => {
  const { __scopeDialog: t, forceMount: n, children: r, container: i } = e, o = Yt(ih, t);
  return /* @__PURE__ */ d(Ib, { scope: t, forceMount: n, children: C.Children.map(r, (a) => /* @__PURE__ */ d(li, { present: n || o.open, children: /* @__PURE__ */ d(vf, { asChild: !0, container: i, children: a }) })) });
}, "DialogPortal"), Ts = "DialogOverlay", di = /* @__PURE__ */ C.forwardRef(
  /* @__PURE__ */ St(function(t, n) {
    const r = oh(Ts, t.__scopeDialog), { forceMount: i = r.forceMount, ...o } = t, a = Yt(Ts, t.__scopeDialog);
    return a.modal ? /* @__PURE__ */ d(li, { present: i || a.open, children: /* @__PURE__ */ d(Eb, { ...o, ref: n }) }) : null;
  }, "DialogOverlay")
), _b = /* @__PURE__ */ Kn("DialogOverlay.RemoveScroll"), Eb = /* @__PURE__ */ C.forwardRef(
  // blank line to reduce diff noise
  /* @__PURE__ */ St(function(t, n) {
    const { __scopeDialog: r, ...i } = t, o = Yt(Ts, r), a = jd(), s = Xe(n, a);
    return (
      // Make sure `Content` is scrollable even when it doesn't live inside
      // `RemoveScroll` (eg. when `Overlay` and `Content` are siblings). Nested
      // layers are registered as branches and added as shards so they remain
      // scrollable too. See https://github.com/radix-ui/primitives/issues/3423
      /* @__PURE__ */ d(
        bl,
        {
          as: _b,
          allowPinchZoom: !0,
          shards: C.useMemo(
            () => [o.contentRef, ...o.branchNodes.map((l) => ({ current: l }))],
            [o.contentRef, o.branchNodes]
          ),
          children: /* @__PURE__ */ d(
            Je.div,
            {
              "data-state": ga(o.open),
              ...i,
              ref: s,
              style: { pointerEvents: "auto", ...i.style }
            }
          )
        }
      )
    );
  }, "DialogOverlayImpl")
), Gi = "DialogContent", fi = /* @__PURE__ */ C.forwardRef(
  /* @__PURE__ */ St(function(t, n) {
    const r = oh(Gi, t.__scopeDialog), { forceMount: i = r.forceMount, ...o } = t, a = Yt(Gi, t.__scopeDialog);
    return /* @__PURE__ */ d(li, { present: i || a.open, children: a.modal ? /* @__PURE__ */ d(Tb, { ...o, ref: n }) : /* @__PURE__ */ d(Ab, { ...o, ref: n }) });
  }, "DialogContent")
), Tb = /* @__PURE__ */ C.forwardRef(
  // blank line to reduce diff noise
  /* @__PURE__ */ St(function(t, n) {
    const r = Yt(Gi, t.__scopeDialog), i = C.useRef(null), o = Xe(n, r.contentRef, i);
    return C.useEffect(() => {
      const a = i.current;
      if (a) return Of(a);
    }, []), /* @__PURE__ */ d(
      ah,
      {
        ...t,
        ref: o,
        trapFocus: r.open,
        disableOutsidePointerEvents: r.open,
        onCloseAutoFocus: ke(t.onCloseAutoFocus, (a) => {
          a.preventDefault(), r.triggerRef.current?.focus();
        }),
        onPointerDownOutside: ke(t.onPointerDownOutside, (a) => {
          const s = a.detail.originalEvent, l = s.button === 0 && s.ctrlKey === !0;
          (s.button === 2 || l) && a.preventDefault();
        }),
        onFocusOutside: ke(
          t.onFocusOutside,
          (a) => a.preventDefault()
        )
      }
    );
  }, "DialogContentModal")
), Ab = /* @__PURE__ */ C.forwardRef(
  // blank line to reduce diff noise
  /* @__PURE__ */ St(function(t, n) {
    const r = Yt(Gi, t.__scopeDialog), i = C.useRef(!1), o = C.useRef(!1);
    return /* @__PURE__ */ d(
      ah,
      {
        ...t,
        ref: n,
        trapFocus: !1,
        disableOutsidePointerEvents: !1,
        onCloseAutoFocus: (a) => {
          t.onCloseAutoFocus?.(a), a.defaultPrevented || (i.current || r.triggerRef.current?.focus(), a.preventDefault()), i.current = !1, o.current = !1;
        },
        onInteractOutside: (a) => {
          t.onInteractOutside?.(a), a.defaultPrevented || (i.current = !0, a.detail.originalEvent.type === "pointerdown" && (o.current = !0));
          const s = a.target;
          r.triggerRef.current?.contains(s) && a.preventDefault(), a.detail.originalEvent.type === "focusin" && o.current && a.preventDefault();
        }
      }
    );
  }, "DialogContentNonModal")
), ah = /* @__PURE__ */ C.forwardRef(
  // blank line to reduce diff noise
  /* @__PURE__ */ St(function(t, n) {
    const {
      __scopeDialog: r,
      trapFocus: i,
      onOpenAutoFocus: o,
      onCloseAutoFocus: a,
      "aria-describedby": s,
      children: l,
      ...c
    } = t, f = Yt(Gi, r);
    return ta(), /* @__PURE__ */ d(ll, { registry: f.branchRegistry, children: /* @__PURE__ */ d(
      Wd,
      {
        asChild: !0,
        loop: !0,
        trapped: i,
        branches: f.branchNodes,
        onMountAutoFocus: o,
        onUnmountAutoFocus: a,
        children: /* @__PURE__ */ d(
          Ud,
          {
            role: "dialog",
            id: f.contentId,
            "aria-labelledby": f.titlePresent ? f.titleId : void 0,
            "aria-describedby": f.descriptionPresent ? sh(s, f.descriptionId) : s,
            "data-state": ga(f.open),
            ...c,
            ref: n,
            deferPointerDownOutside: !0,
            onDismiss: () => f.onOpenChange(!1),
            children: l
          }
        )
      }
    ) });
  }, "DialogContentImpl")
), hi = /* @__PURE__ */ C.forwardRef(
  /* @__PURE__ */ St(function(t, n) {
    const { __scopeDialog: r, ...i } = t, o = Yt("DialogTitle", r), { setTitleCount: a } = o;
    return Ot(() => (a((s) => s + 1), () => a((s) => s - 1)), [a]), /* @__PURE__ */ d(Je.h2, { id: o.titleId, ...i, ref: n });
  }, "DialogTitle")
), pi = /* @__PURE__ */ C.forwardRef(
  // blank line to reduce diff noise
  /* @__PURE__ */ St(function(t, n) {
    const { __scopeDialog: r, ...i } = t, o = Yt("DialogDescription", r), { setDescriptionCount: a } = o;
    return Ot(() => (a((s) => s + 1), () => a((s) => s - 1)), [a]), /* @__PURE__ */ d(Je.p, { id: o.descriptionId, ...i, ref: n });
  }, "DialogDescription")
), Nb = "DialogClose", Yi = /* @__PURE__ */ C.forwardRef(
  /* @__PURE__ */ St(function(t, n) {
    const { __scopeDialog: r, ...i } = t, o = Yt(Nb, r);
    return /* @__PURE__ */ d(
      Je.button,
      {
        type: "button",
        ...i,
        ref: n,
        onClick: ke(t.onClick, () => o.onOpenChange(!1))
      }
    );
  }, "DialogClose")
);
function sh(...e) {
  const t = /* @__PURE__ */ new Set();
  for (const n of e)
    if (typeof n == "string")
      for (const r of String(n).trim().split(/\s+/))
        r && t.add(r);
  return t.size > 0 ? Array.from(t).join(" ") : void 0;
}
St(sh, "concatAriaDescribedby");
function ga(e) {
  return e ? "open" : "closed";
}
St(ga, "getState");
const Pb = ["project", "folder", "topic", "status"], Db = {
  project: "projects",
  folder: "folders",
  topic: "topics",
  status: "statuses"
};
async function zc(e, t) {
  const n = await Ee(e, void 0, t);
  return n && typeof n == "object" && "job_id" in n ? await _n(n, t) : n;
}
function Rb(e) {
  const t = ve(), n = Jn(), [r, i] = F({}), [o, a] = F(), [s, l] = F(), [c, f] = F([]), [u, p] = F(), [h, m] = F(), [y, v] = F(""), [g, x] = F(""), [w, k] = F(!1), [A, I] = F(!1), [D, L] = F(0);
  Z(() => {
    e.open || (a(void 0), p(void 0), m(void 0), f([]), l(void 0));
  }, [e.open]), Z(() => {
    if (!e.open) return;
    const P = new AbortController();
    k(!0), v(""), l(void 0);
    const M = new URLSearchParams({ limit: "50", ...r });
    return o && M.set("cursor", o), zc("catalog?" + M, P.signal).then((W) => {
      P.signal.aborted || l(W);
    }).catch((W) => {
      P.signal.aborted || v(W.message);
    }).finally(() => {
      P.signal.aborted || k(!1);
    }), () => P.abort();
  }, [e.open, r, o, D]), Z(() => {
    if (!e.open) return;
    const P = new AbortController();
    return x(""), I(!0), zc(
      "taxonomy?limit=100" + (u ? "&cursor=" + encodeURIComponent(u) : ""),
      P.signal
    ).then((M) => {
      P.signal.aborted || (f(
        (W) => u ? [...W, ...M.items] : M.items
      ), m(M.next_cursor || void 0));
    }).catch((M) => {
      P.signal.aborted || x(M.message);
    }).finally(() => {
      P.signal.aborted || I(!1);
    }), () => P.abort();
  }, [e.open, u, D]);
  function B(P, M) {
    a(void 0), i((W) => {
      const $ = { ...W };
      return M === "*" ? delete $[P] : $[P] = M, $;
    });
  }
  function N() {
    a(void 0), p(void 0), L((P) => P + 1);
  }
  return /* @__PURE__ */ d(ci, { open: e.open, onOpenChange: e.onOpenChange, children: /* @__PURE__ */ b(ui, { container: n, children: [
    /* @__PURE__ */ d(di, { className: "overlay" }),
    /* @__PURE__ */ b(fi, { className: "reset-dialog original-inventory", children: [
      /* @__PURE__ */ b("header", { children: [
        /* @__PURE__ */ b("div", { children: [
          /* @__PURE__ */ d(hi, { children: t("originalInventory.browseAllOriginals") }),
          /* @__PURE__ */ d(pi, { children: t("originalInventory.everySavedCurrentOriginalIncluding") })
        ] }),
        /* @__PURE__ */ d(Yi, { asChild: !0, children: /* @__PURE__ */ d("button", { className: "icon", "aria-label": t("originalInventory.closeOriginalInventory"), children: /* @__PURE__ */ d(nn, { size: 18 }) }) })
      ] }),
      /* @__PURE__ */ d("p", { className: "field-help", children: t("originalInventory.projectIsOwnershipFolderIs") }),
      /* @__PURE__ */ d("div", { className: "inventory-filters", children: Pb.map((P) => /* @__PURE__ */ b("label", { children: [
        t(P === "status" ? "originalInventory.searchStatus" : "originalInventory.dimension." + P),
        /* @__PURE__ */ b(
          "select",
          {
            "aria-label": t("originalInventory.inventoryDimension", { name: t("originalInventory.dimension." + P) }),
            value: r[P] ?? "*",
            onChange: (M) => B(P, M.target.value),
            children: [
              /* @__PURE__ */ d("option", { value: "*", children: t("originalInventory.allOfDimension", { name: t("originalInventory.dimensionPlural." + P) }) }),
              P === "folder" && /* @__PURE__ */ d("option", { value: "", children: t("originalInventory.unfiled") }),
              c.filter(
                (M) => M.dimension === Db[P] && (P !== "folder" || M.id)
              ).map((M) => /* @__PURE__ */ b("option", { value: M.id, children: [
                M.name || t("originalInventory.unassigned"),
                " (",
                M.count,
                ")"
              ] }, M.id))
            ]
          }
        )
      ] }, P)) }),
      A && /* @__PURE__ */ d("p", { role: "status", children: t("originalInventory.loadingFilterChoices") }),
      /* @__PURE__ */ d("p", { className: "field-help", children: t("originalInventory.filterCountsDescribeTheWhole") }),
      h && /* @__PURE__ */ d("button", { onClick: () => p(h), children: t("originalInventory.loadMoreFilterChoices") }),
      g && /* @__PURE__ */ b("p", { role: "alert", children: [
        t("originalInventory.filterChoices"),
        " ",
        g,
        " ",
        /* @__PURE__ */ d("button", { onClick: N, children: t("originalInventory.refreshChoices") })
      ] }),
      /* @__PURE__ */ b("div", { className: "inventory-controls", children: [
        /* @__PURE__ */ d(
          "button",
          {
            onClick: () => {
              i({}), a(void 0);
            },
            children: t("originalInventory.clearInventoryFilters")
          }
        ),
        /* @__PURE__ */ d("button", { onClick: N, children: t("originalInventory.refreshInventory") })
      ] }),
      w && /* @__PURE__ */ d("p", { role: "status", children: t("originalInventory.loadingSavedOriginals") }),
      y && /* @__PURE__ */ b("p", { role: "alert", children: [
        y,
        " ",
        /* @__PURE__ */ d("button", { onClick: N, children: t("originalInventory.restartInventory") })
      ] }),
      s && /* @__PURE__ */ b(Ye, { children: [
        /* @__PURE__ */ d("p", { role: "status", children: t(Object.keys(r).length ? "originalInventory.summaryFiltered" : "originalInventory.summary", { total: s.total_originals, shown: s.documents.length }) }),
        !s.documents.length && /* @__PURE__ */ d("p", { children: s.has_more ? t("originalInventory.noMatchesInThisPart") : t("originalInventory.noOriginalsMatchTheseFilters") }),
        /* @__PURE__ */ d("ul", { className: "inventory-results", children: s.documents.map((P) => /* @__PURE__ */ b("li", { children: [
          /* @__PURE__ */ b(
            "button",
            {
              className: "inventory-open",
              title: P.filename,
              onClick: () => {
                e.onOpenChange(!1), e.onOpen({ ...P, status: P.indexing_status });
              },
              children: [
                /* @__PURE__ */ d("strong", { children: P.filename }),
                /* @__PURE__ */ b("span", { children: [
                  P.version,
                  ",",
                  " ",
                  P.indexing_status === "indexed" && !P.searchable ? t("originalInventory.storedCurrentVersionNotReady") : Do(P.indexing_status, t)
                ] })
              ]
            }
          ),
          /* @__PURE__ */ b("p", { className: "inventory-meta", children: [
            /* @__PURE__ */ b("span", { children: [
              t("originalInventory.project"),
              " ",
              P.project?.name || t("originalInventory.unassigned")
            ] }),
            " ",
            /* @__PURE__ */ b("span", { children: [
              t("originalInventory.folder"),
              " ",
              P.folder || t("originalInventory.unfiled")
            ] }),
            " ",
            /* @__PURE__ */ b("span", { children: [
              t("originalInventory.topics"),
              " ",
              P.topics.join(", ") || t("originalInventory.none")
            ] })
          ] }),
          P.indexing_error && /* @__PURE__ */ d("p", { children: P.indexing_error })
        ] }, P.document_id)) }),
        /* @__PURE__ */ b("div", { className: "inventory-controls", children: [
          o && /* @__PURE__ */ d("button", { onClick: () => a(void 0), children: t("originalInventory.firstPage") }),
          s.has_more && /* @__PURE__ */ d(
            "button",
            {
              onClick: () => a(s.next_cursor || void 0),
              children: t("originalInventory.nextOriginals")
            }
          )
        ] })
      ] })
    ] })
  ] }) });
}
function xn(e, t) {
  try {
    return JSON.parse(localStorage.getItem(e) || "null") ?? t;
  } catch {
    return t;
  }
}
function wn(e, t) {
  try {
    if (e.includes("|search:") && !localStorage.getItem(e)) {
      const n = e.slice(0, e.indexOf("canvas:")) + "canvas:", r = Array.from(
        { length: localStorage.length },
        (i, o) => localStorage.key(o) || ""
      ).filter((i) => i.startsWith(n) && i.includes("|search:"));
      r.slice(0, Math.max(0, r.length - 19)).forEach((i) => localStorage.removeItem(i));
    }
    localStorage.setItem(e, JSON.stringify(t));
  } catch {
  }
}
const gt = (e, t) => `${ti.storagePrefix}.${e}.${t}`;
function Hr(e, t, n, r) {
  const [i, o] = F(n), [a, s] = F(""), l = ue(!1), c = ue(""), f = Vn((u) => {
    l.current = !0, o(u);
  }, []);
  return Z(() => {
    if (!e) return;
    c.current && c.current !== e && (l.current = !1), c.current = e;
    const u = xn(gt(e, t), n);
    l.current || o(r(u) ? u : n), s(e);
  }, [e, t]), Z(() => {
    e && a === e && wn(gt(e, t), i);
  }, [e, a, t, i]), [i, f];
}
function Ob(e, t) {
  const n = {};
  for (const [r, i] of Object.entries(e)) {
    if (!r || t !== void 0 && (!t || !r.startsWith(t + " / ")))
      continue;
    const o = t ? r.slice(t.length + 3) : r, a = (t ? t + " / " : "") + o.split(" / ")[0];
    n[a] = (n[a] || 0) + i;
  }
  return Object.entries(n).sort(([r], [i]) => r.localeCompare(i));
}
function Fb(e) {
  const t = e.library_id;
  if (!t) return !1;
  const n = e.organization_revision || "";
  if (xn(gt(t, "organizationRevision"), "") === n)
    return !1;
  const r = !!e.manual_revision && xn(gt(t, "manualRevision"), "") !== e.manual_revision, i = [];
  for (let l = 0; l < localStorage.length; l++) {
    const c = localStorage.key(l);
    c?.startsWith(gt(t, "canvas:")) && i.push(c);
  }
  const o = (l, c) => l === c || !!c && l.startsWith(c + " / ");
  for (const l of i) {
    const c = l.slice(gt(t, "canvas:").length), f = c.split("|search:")[0], u = c.slice(f.length), p = xn(l, {}), h = p && typeof p == "object" && !Array.isArray(p) ? p : {}, m = h.positions && typeof h.positions == "object" ? h.positions : {}, y = h.overviewPositions && typeof h.overviewPositions == "object" ? h.overviewPositions : {}, v = h.folderById && typeof h.folderById == "object" ? h.folderById : {};
    r && delete h.previous;
    const g = e.organization_change;
    if (r && g?.kind === "rename" && g.paths) {
      const { from: x, to: w } = g.paths, k = (L) => o(L, x) ? w + L.slice(x.length) : L, A = {};
      for (const [L, B] of Object.entries(m))
        A[L.startsWith("folder:") ? "folder:" + k(L.slice(7)) : L] = B;
      for (const L of Object.keys(v))
        typeof v[L] == "string" && (v[L] = k(v[L]));
      const I = Array.isArray(h.collapsed) ? h.collapsed.filter((L) => typeof L == "string").map(k) : [];
      h.overviewPositions && (h.overviewPositions = Object.fromEntries(
        Object.entries(y).map(([L, B]) => [
          L.startsWith("folder:") ? "folder:" + k(L.slice(7)) : L,
          B
        ])
      ));
      for (const L of ["positionOrigins", "overviewPositionOrigins"])
        h[L] && typeof h[L] == "object" && (h[L] = Object.fromEntries(
          Object.entries(h[L]).map(([B, N]) => [
            B.startsWith("folder:") ? "folder:" + k(B.slice(7)) : B,
            N
          ])
        ));
      const D = gt(
        t,
        "canvas:" + k(f) + u
      );
      wn(D, { ...h, positions: A, folderById: v, collapsed: I }), D !== l && localStorage.removeItem(l);
    } else {
      if (r && g?.kind === "move")
        for (const x of g.all_documents ? Object.keys(m) : g.document_ids) {
          delete m[x], delete y[x], delete v[x];
          for (const w of ["positionOrigins", "overviewPositionOrigins"])
            h[w] && typeof h[w] == "object" && delete h[w][x];
        }
      wn(l, { ...h, positions: m, folderById: v });
    }
  }
  if (r && e.organization_change?.paths) {
    const { from: l, to: c } = e.organization_change.paths, f = xn(gt(t, "expanded"), []);
    Array.isArray(f) && wn(
      gt(t, "expanded"),
      f.filter((u) => typeof u == "string").map((u) => o(u, l) ? c + u.slice(l.length) : u)
    );
  }
  const a = gt(t, "expanded"), s = xn(a, []);
  if (Array.isArray(s)) {
    const l = Object.keys(e.folders);
    wn(
      a,
      s.filter(
        (c) => typeof c == "string" && l.some((f) => o(f, c))
      )
    );
  }
  return wn(gt(t, "organizationRevision"), n), e.manual_revision && wn(gt(t, "manualRevision"), e.manual_revision), !0;
}
const mi = (e) => ({ size: t = 20, className: n = "", ...r }) => Hi(e, { size: t, className: n, "aria-hidden": !0, ...r }), Lb = mi(gd), Mb = mi(bm), Jr = mi(gm), zb = mi(ym), Bc = mi(xm), Bb = mi(Im);
function Ub({ size: e = 24, className: t }) {
  return /* @__PURE__ */ d(lm, { size: e, className: t, "aria-hidden": "true" });
}
function jb() {
  const e = ve(), { logoSrc: t } = Mp();
  return /* @__PURE__ */ b("span", { className: "logo", children: [
    t ? /* @__PURE__ */ d("img", { className: "logo-symbol", src: t, alt: "", width: 32, height: 32 }) : /* @__PURE__ */ d(Ub, { className: "logo-symbol", size: 32 }),
    e("sidebar.brandName")
  ] });
}
function Hb(e) {
  const t = ve(), n = Jn(), [r, i] = F([]), [o, a] = F(""), [s, l] = F(""), [c, f] = F(!1), u = sn(), p = ue(null);
  function h(k, A) {
    e.onChoose(k, A), f(!1), window.matchMedia("(max-width: 760px)").matches && p.current?.focus();
  }
  const m = ue(/* @__PURE__ */ new Map()), y = hr(e.folders);
  Z(() => {
    if (e.libraryId) {
      const k = xn(
        gt(e.libraryId, "expanded"),
        []
      );
      i(
        Array.isArray(k) ? k.filter((A) => typeof A == "string") : []
      );
    }
  }, [e.libraryId]), Z(() => {
    if (!e.folder) return;
    const k = e.folder.split(" / ");
    i((A) => [
      .../* @__PURE__ */ new Set([
        ...A,
        ...k.slice(0, -1).map((I, D) => k.slice(0, D + 1).join(" / "))
      ])
    ]);
  }, [e.folder]);
  function v(k) {
    i((A) => {
      const I = A.includes(k) ? A.filter((D) => D !== k) : [...A, k];
      return e.libraryId && wn(gt(e.libraryId, "expanded"), I), I;
    });
  }
  const g = Object.keys(y).filter(Boolean).sort((k, A) => k.localeCompare(A)), x = g.filter((k) => {
    if (s.trim())
      return k.toLocaleLowerCase().includes(s.trim().toLocaleLowerCase());
    const A = k.split(" / ");
    return A.slice(0, -1).every((I, D) => r.includes(A.slice(0, D + 1).join(" / ")));
  });
  function w(k) {
    a(k), m.current.get(k)?.focus();
  }
  return /* @__PURE__ */ b(
    "aside",
    {
      className: "sidebar" + (c ? " navigation-open" : ""),
      onKeyDown: (k) => {
        k.key === "Escape" && c && window.matchMedia("(max-width: 760px)").matches && (k.preventDefault(), k.stopPropagation(), f(!1), p.current?.focus());
      },
      children: [
        /* @__PURE__ */ b("div", { className: "sidebar-brand", children: [
          /* @__PURE__ */ d(jb, {}),
          /* @__PURE__ */ b(
            "button",
            {
              ref: p,
              className: "mobile-navigation-toggle",
              "aria-label": t("sidebar.foldersToggleLibraryNavigation"),
              "aria-expanded": c,
              "aria-controls": u,
              onClick: () => f((k) => !k),
              children: [
                /* @__PURE__ */ d(Lo, { size: 16 }),
                t("sidebar.folders"),
                /* @__PURE__ */ d(us, { size: 14 })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ b("nav", { id: u, "aria-label": t("sidebar.libraryNavigation"), children: [
          /* @__PURE__ */ b(
            "button",
            {
              "aria-label": t("sidebar.allFilesCount", { count: e.total }),
              "aria-description": t("sidebar.filesCount", { count: e.total }),
              "aria-current": e.folder === void 0 && !e.recent ? "page" : void 0,
              className: e.folder === void 0 && !e.recent ? "active" : "",
              onClick: () => h(),
              children: [
                /* @__PURE__ */ d(Lb, { size: 16 }),
                /* @__PURE__ */ d("span", { children: t("sidebar.allFiles") }),
                /* @__PURE__ */ b("small", { "aria-hidden": "true", children: [
                  " ",
                  e.total
                ] })
              ]
            }
          ),
          /* @__PURE__ */ b(
            "button",
            {
              className: e.recent ? "active" : "",
              "aria-current": e.recent ? "page" : void 0,
              onClick: () => h(void 0, !0),
              children: [
                /* @__PURE__ */ d(hm, {}),
                /* @__PURE__ */ d("span", { children: t("sidebar.recent") })
              ]
            }
          ),
          /* @__PURE__ */ b(
            "button",
            {
              "aria-label": t("sidebar.unfiledCount", { count: y[""] || 0 }),
              "aria-description": t("sidebar.filesCount", { count: y[""] || 0 }),
              "aria-current": e.folder === "" && !e.recent ? "page" : void 0,
              className: e.folder === "" && !e.recent ? "active" : "",
              onClick: () => h(""),
              children: [
                /* @__PURE__ */ d(Mb, { size: 16 }),
                /* @__PURE__ */ d("span", { children: t("sidebar.unfiled") }),
                /* @__PURE__ */ b("small", { "aria-hidden": "true", children: [
                  " ",
                  y[""] || 0
                ] })
              ]
            }
          ),
          /* @__PURE__ */ d("h2", { children: t("sidebar.folders") }),
          (e.onNextTaxonomy || e.onFirstTaxonomy) && /* @__PURE__ */ b("div", { children: [
            e.onFirstTaxonomy && /* @__PURE__ */ d("button", { onClick: e.onFirstTaxonomy, children: t("sidebar.firstFolders") }),
            e.onNextTaxonomy && /* @__PURE__ */ d("button", { onClick: e.onNextTaxonomy, children: t("sidebar.nextFoldersAndGroups") })
          ] }),
          /* @__PURE__ */ d(
            "input",
            {
              className: "sidebar-folder-search",
              type: "search",
              "aria-label": t("sidebar.findAFolder"),
              placeholder: t("sidebar.findAFolder2"),
              value: s,
              onChange: (k) => {
                l(k.target.value), a("");
              }
            }
          ),
          s && !x.length && /* @__PURE__ */ d("p", { role: "status", children: t("sidebar.noMatchingFolders") }),
          /* @__PURE__ */ d("div", { role: "tree", "aria-label": t("sidebar.folders"), children: x.map((k) => {
            const A = k.split(" / ").length, I = g.some((D) => D.startsWith(k + " / "));
            return /* @__PURE__ */ b(
              "div",
              {
                role: "treeitem",
                "aria-level": A,
                "aria-selected": e.folder === k,
                "aria-expanded": I ? r.includes(k) : void 0,
                tabIndex: (o || x[0]) === k ? 0 : -1,
                ref: (D) => {
                  D ? m.current.set(k, D) : m.current.delete(k);
                },
                className: "folder-nav-row " + (e.folder === k ? "active" : ""),
                title: k,
                "aria-label": `${k}, ${y[k]} ${y[k] === 1 ? "file" : "files"}`,
                style: { paddingLeft: 8 + Math.min(A - 1, 5) * 12 },
                onFocus: () => a(k),
                onKeyDown: (D) => {
                  if (D.target !== D.currentTarget) return;
                  const L = x.indexOf(k);
                  [
                    "ArrowDown",
                    "ArrowUp",
                    "ArrowRight",
                    "ArrowLeft",
                    "Enter",
                    " ",
                    "Home",
                    "End"
                  ].includes(D.key) && D.preventDefault(), D.key === "ArrowDown" && w(x[Math.min(L + 1, x.length - 1)]), D.key === "ArrowUp" && w(x[Math.max(L - 1, 0)]), D.key === "ArrowRight" && I && (r.includes(k) ? x[L + 1] && w(x[L + 1]) : v(k)), D.key === "ArrowLeft" && (I && r.includes(k) ? v(k) : A > 1 && x.includes(k.split(" / ").slice(0, -1).join(" / ")) && w(k.split(" / ").slice(0, -1).join(" / "))), D.key === "Home" && w(x[0]), D.key === "End" && w(x[x.length - 1]), (D.key === "Enter" || D.key === " ") && h(k);
                },
                children: [
                  /* @__PURE__ */ d(
                    "button",
                    {
                      className: "disclosure icon",
                      "aria-label": t(r.includes(k) ? "sidebar.collapseFolder" : "sidebar.expandFolder", { name: k }),
                      tabIndex: -1,
                      disabled: !I,
                      onClick: () => {
                        v(k), w(k);
                      },
                      children: I && (r.includes(k) ? /* @__PURE__ */ d(us, { size: 14 }) : /* @__PURE__ */ d(Ko, { size: 14 }))
                    }
                  ),
                  /* @__PURE__ */ b(
                    "button",
                    {
                      className: "folder-label",
                      "aria-label": t("sidebar.folderCount", { name: k, count: y[k] }),
                      tabIndex: -1,
                      onClick: () => {
                        h(k), w(k);
                      },
                      title: k,
                      children: [
                        /* @__PURE__ */ d(Lo, { size: 18 }),
                        /* @__PURE__ */ d("span", { children: k.split(" / ").at(-1) }),
                        /* @__PURE__ */ b("small", { "aria-hidden": "true", children: [
                          " ",
                          y[k]
                        ] })
                      ]
                    }
                  ),
                  /* @__PURE__ */ b(fa, { children: [
                    /* @__PURE__ */ d(ha, { asChild: !0, children: /* @__PURE__ */ d(
                      "button",
                      {
                        className: "icon folder-menu",
                        "aria-label": t("sidebar.folderActionsFor", { name: k }),
                        children: /* @__PURE__ */ d(Xo, { size: 16 })
                      }
                    ) }),
                    /* @__PURE__ */ d(pa, { container: n, children: /* @__PURE__ */ b(
                      ma,
                      {
                        className: "menu",
                        align: "end",
                        onCloseAutoFocus: (D) => {
                          D.preventDefault(), w(k);
                        },
                        children: [
                          /* @__PURE__ */ b(
                            yt,
                            {
                              onSelect: () => e.onEdit("rename-folder", k),
                              children: [
                                /* @__PURE__ */ d(yd, { size: 14, "aria-hidden": "true" }),
                                " ",
                                t("sidebar.rename")
                              ]
                            }
                          ),
                          /* @__PURE__ */ b(
                            yt,
                            {
                              onSelect: () => e.onEdit("move-folder", k),
                              children: [
                                /* @__PURE__ */ d(Qo, { size: 14, "aria-hidden": "true" }),
                                " ",
                                t("sidebar.moveTo")
                              ]
                            }
                          ),
                          /* @__PURE__ */ d(Ho, { className: "menu-separator" }),
                          /* @__PURE__ */ b(
                            yt,
                            {
                              className: "menu-danger",
                              onSelect: () => e.onDelete(k, y[k]),
                              children: [
                                /* @__PURE__ */ d(Zo, { size: 14, "aria-hidden": "true" }),
                                " ",
                                t("sidebar.removeFolder")
                              ]
                            }
                          )
                        ]
                      }
                    ) })
                  ] })
                ]
              },
              k
            );
          }) })
        ] }),
        /* @__PURE__ */ b("div", { className: "local-library", children: [
          /* @__PURE__ */ d(vm, { size: 18 }),
          /* @__PURE__ */ b("div", { children: [
            t("sidebar.localLibrary"),
            !(e.quiet ?? e.status === "Your library") && /* @__PURE__ */ b("small", { children: [
              /* @__PURE__ */ d(
                "span",
                {
                  className: e.status === "Up to date" ? "status-dot" : "status-dot pending"
                }
              ),
              e.status
            ] })
          ] })
        ] })
      ]
    }
  );
}
function $b(e) {
  const t = ve(), n = Jn(), [r, i] = F(""), [o, a] = F(!1), [s, l] = F(e.mode), [c, f] = F(!0), [u, p] = F(!1);
  Z(() => {
    l((y) => e.mode === "semantic" ? "semantic" : y === "semantic" ? "grep" : y);
  }, [e.mode]);
  const h = Object.keys(hr(e.folders)).filter((y) => !!y && y.toLowerCase().includes(r.toLowerCase())).sort(), m = +(e.folder !== void 0) + +!!e.group;
  return /* @__PURE__ */ b(Ye, { children: [
    /* @__PURE__ */ b("header", { className: "topbar", children: [
      /* @__PURE__ */ b(
        "form",
        {
          onSubmit: (y) => {
            y.preventDefault();
            const v = e.query.trim();
            if (s === "exact" && v) {
              const g = `${c ? "" : "i"}${u ? "w" : ""}`, x = v.replace(/'/g, "'\\''");
              e.onSubmit(`grep -F${g} -e '${x}'`);
            } else
              e.onSubmit(v);
          },
          children: [
            /* @__PURE__ */ b("div", { className: "search-ask-switch", role: "group", "aria-label": t("searchBar.searchOrAsk"), children: [
              /* @__PURE__ */ b("button", { type: "button", "aria-pressed": !e.evaluate, onClick: () => e.onEvaluate(!1), children: [
                /* @__PURE__ */ d(ii, { size: 14 }),
                t("searchBar.search")
              ] }),
              /* @__PURE__ */ b("button", { type: "button", "aria-pressed": e.evaluate, onClick: () => e.onEvaluate(!0), children: [
                /* @__PURE__ */ d(Tm, { size: 14 }),
                t("searchBar.ask")
              ] })
            ] }),
            /* @__PURE__ */ d(
              "input",
              {
                ref: e.inputRef,
                "aria-label": t("searchBar.searchYourKnowledge"),
                placeholder: e.evaluate ? t("searchBar.askAQuestionAboutYour") : s === "exact" ? t("searchBar.searchExactText") : e.mode === "grep" ? t("searchBar.grepInYourPattern") : e.folder ? t("searchBar.searchIn", { folder: e.folder.split(" / ").at(-1) ?? "" }) : t("searchBar.findAnIdeaAFile"),
                value: e.query,
                onChange: (y) => e.onQuery(y.target.value)
              }
            ),
            e.query || e.submitted ? /* @__PURE__ */ d(
              "button",
              {
                type: "button",
                title: t("searchBar.clearSearch"),
                "aria-label": t("searchBar.clearSearch"),
                className: "icon",
                onClick: e.onClear,
                children: /* @__PURE__ */ d(nn, { size: 16 })
              }
            ) : /* @__PURE__ */ d("kbd", { children: t("searchBar.k") }),
            /* @__PURE__ */ d("button", { className: "search-submit", type: "submit", "aria-label": e.evaluate ? t("searchBar.ask") : t("searchBar.runSearch"), children: "↵" })
          ]
        }
      ),
      e.evaluate ? /* @__PURE__ */ d("span", { className: "ask-method", role: "status", title: t("searchBar.askFindsTheBestPassages"), children: t("searchBar.semanticLocalCheck") }) : /* @__PURE__ */ b("select", { className: "search-method-select", "aria-label": t("searchBar.searchMode"), title: t("searchBar.searchMode"), value: s, onChange: (y) => {
        const v = y.target.value;
        l(v), e.onMode(v === "semantic" ? "semantic" : "grep");
      }, children: [
        /* @__PURE__ */ d("option", { value: "semantic", children: t("searchBar.semantic") }),
        /* @__PURE__ */ d("option", { value: "exact", children: t("searchBar.exactText") }),
        /* @__PURE__ */ d("option", { value: "grep", children: t("searchBar.advancedGrep") })
      ] }),
      !e.evaluate && s === "exact" && /* @__PURE__ */ b("div", { className: "exact-search-options", role: "group", "aria-label": t("searchBar.exactTextOptions"), children: [
        /* @__PURE__ */ b("label", { children: [
          /* @__PURE__ */ d("input", { type: "checkbox", checked: c, onChange: (y) => f(y.target.checked) }),
          " ",
          t("searchBar.matchCase")
        ] }),
        /* @__PURE__ */ b("label", { children: [
          /* @__PURE__ */ d("input", { type: "checkbox", checked: u, onChange: (y) => p(y.target.checked) }),
          " ",
          t("searchBar.wholeWord")
        ] })
      ] }),
      /* @__PURE__ */ b(ci, { open: o, onOpenChange: a, children: [
        /* @__PURE__ */ d(rh, { asChild: !0, children: /* @__PURE__ */ b(
          "button",
          {
            className: "filters-button",
            "aria-label": m ? t("searchBar.scopeAndFiltersCount", { count: m }) : t("searchBar.scopeAndFilters"),
            children: [
              /* @__PURE__ */ d(Em, { size: 16 }),
              /* @__PURE__ */ d("span", { className: "filters-label", children: t("searchBar.filters") }),
              m > 0 && /* @__PURE__ */ b("span", { className: "filter-count", children: [
                " ",
                m
              ] })
            ]
          }
        ) }),
        /* @__PURE__ */ b(ui, { container: n, children: [
          /* @__PURE__ */ d(di, { className: "overlay" }),
          /* @__PURE__ */ b(fi, { className: "reset-dialog search-options-dialog", children: [
            /* @__PURE__ */ b("div", { className: "search-options-heading", children: [
              /* @__PURE__ */ b("div", { children: [
                /* @__PURE__ */ d(hi, { children: t("searchBar.searchFilters") }),
                /* @__PURE__ */ d(pi, { children: t("searchBar.chooseWhereToSearchAnd") })
              ] }),
              /* @__PURE__ */ d(Yi, { asChild: !0, children: /* @__PURE__ */ d("button", { className: "icon", "aria-label": t("searchBar.closeSearchFilters"), children: /* @__PURE__ */ d(nn, { size: 18 }) }) })
            ] }),
            /* @__PURE__ */ d("label", { className: "field-label", htmlFor: "find-folder", children: t("searchBar.folder") }),
            /* @__PURE__ */ d(
              "input",
              {
                id: "find-folder",
                className: "folder-picker-search",
                placeholder: t("searchBar.findFolder"),
                value: r,
                onChange: (y) => i(y.target.value)
              }
            ),
            /* @__PURE__ */ b(
              "div",
              {
                className: "folder-options",
                role: "group",
                "aria-label": t("searchBar.searchFolder"),
                children: [
                  /* @__PURE__ */ d(
                    "button",
                    {
                      "aria-pressed": e.folder === void 0,
                      onClick: () => e.onFolder(void 0),
                      children: t("searchBar.allFiles")
                    }
                  ),
                  /* @__PURE__ */ d(
                    "button",
                    {
                      "aria-pressed": e.folder === "",
                      onClick: () => e.onFolder(""),
                      children: t("searchBar.unfiled")
                    }
                  ),
                  h.map((y) => /* @__PURE__ */ d(
                    "button",
                    {
                      title: y,
                      "aria-label": y,
                      "aria-pressed": e.folder === y,
                      onClick: () => e.onFolder(y),
                      style: {
                        paddingLeft: 12 + (y.split(" / ").length - 1) * 14
                      },
                      children: y.split(" / ").at(-1)
                    },
                    y
                  )),
                  r && !h.length && /* @__PURE__ */ d("p", { className: "secondary", children: t("searchBar.noMatchingFolders") })
                ]
              }
            ),
            /* @__PURE__ */ d("label", { className: "field-label", htmlFor: "search-group", children: t("searchBar.topicGroup") }),
            /* @__PURE__ */ b(
              "select",
              {
                id: "search-group",
                "aria-label": t("searchBar.topicGroup"),
                value: e.group || "",
                onChange: (y) => e.onGroup(y.target.value || void 0),
                children: [
                  /* @__PURE__ */ d("option", { value: "", children: t("searchBar.allGroups") }),
                  e.groups.map((y) => /* @__PURE__ */ d("option", { children: y }, y))
                ]
              }
            ),
            /* @__PURE__ */ d("p", { className: "field-help", children: t("searchBar.topicsDescribeSubjectsAcrossFolders") }),
            /* @__PURE__ */ d("p", { className: "field-help", children: t("searchBar.searchFindsPassagesByMeaning") }),
            /* @__PURE__ */ b("div", { className: "search-options-footer", children: [
              /* @__PURE__ */ d(
                "button",
                {
                  onClick: () => {
                    e.onFolder(void 0), e.onGroup(void 0), i("");
                  },
                  children: t("searchBar.clearFilters")
                }
              ),
              /* @__PURE__ */ d(Yi, { asChild: !0, children: /* @__PURE__ */ d("button", { className: "primary", children: t("searchBar.done") }) })
            ] })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ b("button", { className: "import-button primary", "aria-label": t("searchBar.import"), title: t("searchBar.importFiles"), onClick: e.add, children: [
        /* @__PURE__ */ d(mr, { size: 16 }),
        /* @__PURE__ */ d("span", { className: "import-label", children: t("searchBar.import") })
      ] }),
      e.actions
    ] }),
    (e.evaluate || s === "grep") && /* @__PURE__ */ d("div", { className: "tool-explanation", role: "note", children: /* @__PURE__ */ d("span", { children: e.evaluate ? t("searchBar.askReadsTheBestMatching") : t("searchBar.advancedGrepSearchesExtractedText") }) }),
    (e.folder !== void 0 || e.group) && /* @__PURE__ */ b("div", { className: "scope-chips", "aria-label": t("searchBar.currentSearchScope"), children: [
      e.folder !== void 0 && /* @__PURE__ */ b(
        "button",
        {
          title: e.folder || t("searchBar.unfiled"),
          onClick: () => e.onFolder(void 0),
          "aria-label": t("searchBar.clearFolderScope", { folder: e.folder || t("searchBar.unfiled") }),
          children: [
            /* @__PURE__ */ d("span", { children: e.folder || t("searchBar.unfiled") }),
            /* @__PURE__ */ d(nn, { size: 13 })
          ]
        }
      ),
      e.group && /* @__PURE__ */ b(
        "button",
        {
          title: e.group,
          onClick: () => e.onGroup(void 0),
          "aria-label": t("searchBar.clearGroupFilter", { group: e.group }),
          children: [
            /* @__PURE__ */ b("span", { children: [
              t("searchBar.group"),
              " ",
              e.group
            ] }),
            /* @__PURE__ */ d(nn, { size: 13 })
          ]
        }
      )
    ] })
  ] });
}
function lh(e, t = !0) {
  const n = t ? e.answer_check?.evidence_id : void 0, r = e.answer_check?.status === "answers";
  return (e.evidence || []).filter(
    (i) => i.evidence_id.startsWith(`${e.document_id}:${e.version}:`)
  ).map((i) => ({
    evidence: i,
    role: n === i.evidence_id && r ? xe("evidence.answersTheQuestion") : xe("evidence.retrievedPassage"),
    priority: n === i.evidence_id ? 0 : 3
  })).sort((i, o) => i.priority - o.priority);
}
function Wb(e) {
  const t = new Intl.Segmenter("en", { granularity: "sentence" });
  return e.replace(/^\s*#{1,6}[^\n]*\n/gm, "").split(/(```[\s\S]*?```)/g).flatMap((n) => n.startsWith("```") ? [n.trim()] : n.split(/\n\s*\n/).flatMap((r) => {
    const i = r.replace(/\s*\n\s*/g, " ").replace(/\s+/g, " ").trim();
    return i ? Array.from(t.segment(i), (o) => o.segment.trim()) : [];
  }));
}
function As(e, t = 360, n = "", r = !1) {
  const i = Wb(e.text);
  let o = n ? i.join(" ") : e.text.replace(/^\s*#{1,6}[^\n]*\n/gm, "").trim();
  if (n && o.length > (r ? 80 : t) && i.length) {
    const s = (v) => v.toLowerCase().match(new RegExp("\\p{L}[\\p{L}\\p{N}]*", "gu")) || [], l = new Set(s((e.provenance?.headings || []).join(" "))), c = /* @__PURE__ */ new Set([
      "does",
      "which",
      "where",
      "what",
      "the",
      "use",
      "uses",
      "with",
      "that",
      "for",
      "how",
      "why",
      "and",
      "are",
      "using"
    ]), f = [...new Set(s(n))].filter(
      (v) => v.length > 2 && !l.has(v) && !c.has(v)
    ), u = i.map((v) => new Set(s(v))), p = (v, g) => v.has(g) || v.has(g + "s") || g.endsWith("s") && v.has(g.slice(0, -1)), h = (v) => u.filter((g) => p(g, v)).length, m = (v) => f.reduce(
      (g, x) => g + (p(u[v], x) ? 1 / h(x) : 0),
      0
    );
    let y = 0;
    for (let v = 1; v < i.length; v++)
      m(v) > m(y) && (y = v);
    m(y) > 0 && (o = i[y], /^[,;:]/.test(o) && y > 0 && (o = i[y - 1] + " " + o));
  }
  if (r)
    return o.replace(/\*\*|__/g, "").replace(/\s+([,;:.!?])/g, "$1");
  if (o.length <= t) return o;
  const a = o.lastIndexOf(" ", t);
  return o.slice(0, a > t / 2 ? a : t) + "…";
}
const Vb = Ju(() => Promise.resolve().then(() => UC));
function qb(e) {
  const t = ve();
  return /* @__PURE__ */ d(
    Zu,
    {
      fallback: /* @__PURE__ */ d("span", { className: "secondary", role: "status", children: t("markdown.renderingText") }),
      children: /* @__PURE__ */ d(Vb, { ...e })
    }
  );
}
function Gb(e) {
  const t = e.filter((n) => n.text).map((n) => {
    const r = n.provenance?.headings || [], i = r.at(-1) || "";
    return { text: n.text.split(`
`).filter((a) => {
      const s = a.replace(/^#+\s*/, "").trim();
      return !r.includes(s) && !/^(Knowledge-base entry\.?\s*(Snapshot:.*)?|Snapshot:.*|Tags:.*|Last updated:.*|Newest first\.?)$/i.test(
        s
      );
    }).join(`
`).trim(), heading: i };
  });
  return t.find((n) => n.text.length >= 60) || t.find((n) => n.text.length > 0) || { text: "", heading: "" };
}
function ch(e, t) {
  const n = e.replace(/\.[^.]+$/, ""), r = (t || "").split(" / ")[0];
  return r && n.toLowerCase().startsWith(r.toLowerCase() + " ") ? n.slice(r.length + 1) : n;
}
function Ns({
  doc: e,
  search: t = !1,
  evaluate: n = !0,
  query: r = "",
  compactPreview: i = !1
}) {
  const o = ve(), a = ue(null), [s, l] = F(), [c, f] = F(!1), [u, p] = F(""), [h, m] = F(""), [y, v] = F(!1), [g, x] = F(!0), w = ri(), k = Sn(e), A = JSON.stringify([e.document_id, e.version, k === "Image" || k === "PDF" ? "" : w]);
  return Z(() => {
    const I = new IntersectionObserver(
      (D) => {
        f(D.some((L) => L.isIntersecting));
      },
      { rootMargin: "150px" }
    );
    return a.current && I.observe(a.current), () => I.disconnect();
  }, [e.document_id, e.version]), Z(() => {
    if (!c && !(t && e.evidence)) return;
    v(!1), l(void 0), p(""), m(""), x(!0);
    const I = new AbortController();
    if (k === "Image" || k === "PDF")
      return Ee("preview-ready?id=" + encodeURIComponent(e.document_id) + "&version=" + encodeURIComponent(e.version), void 0, I.signal).then(() => {
        I.signal.aborted || x(!1);
      }).catch((D) => {
        D.name !== "AbortError" && (v(!0), x(!1));
      }), () => I.abort();
    if (t && e.evidence) {
      const D = lh(e, n), L = (e.excerpt || "").replace(/[.…]+$/, "").trim(), B = D.find((N) => N.priority < 3 && N.evidence.text) || (L ? D.find((N) => N.evidence.text.includes(L)) : void 0) || D.find((N) => N.evidence.text);
      p(
        B ? As(B.evidence, 360, r, i) : ""
      ), m(B?.role || o("contentCard.retrievedPassage")), x(!1);
      return;
    }
    return Ee(
      `card?id=${encodeURIComponent(e.document_id)}&version=${e.version}`,
      void 0,
      I.signal
    ).then((D) => {
      if (I.signal.aborted) return;
      l(D.table);
      const L = Gb(D.evidence);
      p(L.text), m(L.heading);
    }).catch((D) => {
      D.name !== "AbortError" && v(!0);
    }).finally(() => {
      I.signal.aborted || x(!1);
    }), () => I.abort();
  }, [
    A,
    c,
    t,
    e.excerpt,
    e.evidence,
    e.answer_check,
    n,
    r,
    i,
    k
  ]), /* @__PURE__ */ b(
    "div",
    {
      ref: a,
      className: `content-card nodrag nowheel preview-${k.toLowerCase()}`,
      "aria-label": o("contentCard.kindPreview", { kind: $i(o, k) }),
      children: [
        c && !g && !y && (k === "Image" || k === "PDF") ? /* @__PURE__ */ d(
          "img",
          {
            loading: "lazy",
            alt: e.filename,
            src: Hp(e),
            onError: () => v(!0)
          }
        ) : s?.length ? /* @__PURE__ */ d("table", { className: "card-table", children: /* @__PURE__ */ d("tbody", { children: s.map((I, D) => /* @__PURE__ */ d("tr", { children: I.map(
          (L, B) => D === 0 ? /* @__PURE__ */ d("th", { title: L, children: L }, B) : /* @__PURE__ */ d("td", { title: L, children: L }, B)
        ) }, D)) }) }) : u ? /* @__PURE__ */ b("div", { className: "card-prose", children: [
          h && !i && /* @__PURE__ */ d("h2", { children: h }),
          /* @__PURE__ */ d(
            qb,
            {
              components: {
                img: () => null,
                a: ({ children: I }) => /* @__PURE__ */ d("span", { children: I })
              },
              children: (h && u.startsWith(h) ? u.slice(h.length).trim() : u).slice(0, 1200)
            }
          )
        ] }) : /* @__PURE__ */ b("div", { className: "card-placeholder", children: [
          k === "Image" ? /* @__PURE__ */ d(md, { size: 18 }) : /* @__PURE__ */ d(Jr, { size: 18 }),
          /* @__PURE__ */ d("span", { children: g ? o("contentCard.loadingPreview") : y ? o("contentCard.previewUnavailableOpenOrDownload") : o("contentCard.kindOpenOrDownload", { kind: $i(o, k) }) })
        ] }),
        c && !g && !y && k === "PDF" && /* @__PURE__ */ d("span", { className: "preview-page-label", children: o("contentCard.page1") })
      ]
    }
  );
}
function Ps({ doc: e, onEvidence: t }) {
  const n = ve();
  return e.answer_check?.status !== "answers" ? null : /* @__PURE__ */ b(
    "span",
    {
      className: "answer-mark",
      role: t ? "button" : void 0,
      tabIndex: t ? 0 : void 0,
      "aria-label": t ? n("answerMark.viewThePassageIn", { name: e.filename }) : void 0,
      onClick: t ? (r) => {
        r.stopPropagation(), t();
      } : void 0,
      onKeyDown: t ? (r) => {
        (r.key === "Enter" || r.key === " ") && (r.preventDefault(), r.stopPropagation(), t());
      } : void 0,
      children: [
        /* @__PURE__ */ d(dd, { size: 14, "aria-hidden": "true" }),
        /* @__PURE__ */ d("span", { className: "answer-mark-label", children: n("answerMark.answersTheQuestion") })
      ]
    }
  );
}
function Yb(e) {
  const t = ve(), n = Jn(), [r, i] = F(""), o = ue(void 0), a = () => {
    o.current && (clearTimeout(o.current.timer), o.current.controller.abort(), o.current = void 0);
  };
  Z(() => a, []);
  const s = (g) => /* @__PURE__ */ b(
    fa,
    {
      open: r === g.document_id,
      onOpenChange: (x) => i(x ? g.document_id : ""),
      children: [
        /* @__PURE__ */ d(ha, { asChild: !0, children: /* @__PURE__ */ d(
          "button",
          {
            className: "icon row-menu",
            "aria-label": t("fileList.fileActionsFor", { name: g.filename }),
            title: t("fileList.fileActions"),
            children: /* @__PURE__ */ d(Xo, { size: 16 })
          }
        ) }),
        /* @__PURE__ */ d(pa, { container: n, children: /* @__PURE__ */ b(ma, { className: "menu", align: "end", children: [
          /* @__PURE__ */ b(yt, { onSelect: () => e.onOpen(g), children: [
            /* @__PURE__ */ d(el, { size: 14, "aria-hidden": "true" }),
            " ",
            t("fileList.open")
          ] }),
          /* @__PURE__ */ d(yt, { asChild: !0, children: /* @__PURE__ */ b("a", { href: En(g, !0), onClick: (x) => {
            x.preventDefault(), Wi(g);
          }, children: [
            /* @__PURE__ */ d(Fo, { size: 14, "aria-hidden": "true" }),
            " ",
            t("fileList.download")
          ] }) }),
          /* @__PURE__ */ d(Ho, { className: "menu-separator" }),
          /* @__PURE__ */ b(yt, { onSelect: () => e.onUpdate(g), children: [
            /* @__PURE__ */ d(hd, { size: 14, "aria-hidden": "true" }),
            " ",
            t("fileList.updateVersion")
          ] }),
          /* @__PURE__ */ b(yt, { onSelect: () => e.onMove([g]), children: [
            /* @__PURE__ */ d(Qo, { size: 14, "aria-hidden": "true" }),
            " ",
            t("fileList.moveTo")
          ] }),
          /* @__PURE__ */ b(yt, { onSelect: () => e.onVersions(g), children: [
            /* @__PURE__ */ d(Jo, { size: 14, "aria-hidden": "true" }),
            " ",
            t("fileList.viewVersions")
          ] }),
          /* @__PURE__ */ d(Ho, { className: "menu-separator" }),
          /* @__PURE__ */ b(yt, { className: "menu-danger", onSelect: () => e.onDelete(g), children: [
            /* @__PURE__ */ d(Zo, { size: 14, "aria-hidden": "true" }),
            " ",
            t("fileList.deleteDocument")
          ] })
        ] }) })
      ]
    }
  ), l = e.layout === "list", c = (g) => {
    const x = g.folder || "";
    return x ? e.scope && x.startsWith(e.scope + " / ") ? x.slice(e.scope.length + 3).split(" / ")[0] : x === e.scope ? t("fileList.thisFolder") : x : t("fileList.unfiled");
  }, f = (g) => {
    switch (g.status?.trim().toLowerCase()) {
      case "indexed":
        return t("fileList.searchReady");
      case "pending":
      case "queued":
        return t("fileList.searchQueued");
      case "indexing":
      case "processing":
        return t("fileList.indexing");
      case "unsupported":
        return t("fileList.searchUnsupported");
      case "failed":
        return t("fileList.indexingFailed");
      case "empty":
        return t("fileList.noExtractedText");
      case "disabled":
        return t("fileList.searchDisabled");
      case void 0:
      case "":
        return t("fileList.searchStatusNotReported");
      default:
        return t("fileList.searchStatusUnknown");
    }
  }, u = (g) => {
    switch (g.organization_status) {
      case void 0:
      case "":
      case "evaluated":
        return "";
      case "not_evaluated":
        return t("fileList.notPlacedInAFolderYet");
      default:
        return t("fileList.organizationStatus", { status: g.organization_status.replaceAll("_", " ") });
    }
  }, p = (g) => e.search && e.evaluate && g.answer_check?.status === "answers" ? t("fileList.answersTheQuestion") : "", h = (g) => /* @__PURE__ */ b(
    "button",
    {
      className: "file-select",
      "aria-label": t("fileList.selectFile", { name: g.filename }),
      "aria-description": [t("fileList.originalSaved"), f(g), u(g), p(g)].filter(Boolean).join(" · "),
      title: g.filename,
      "aria-pressed": e.selectedIds.includes(g.document_id),
      onClick: (x) => e.onSelect(g, x),
      onDoubleClick: (x) => e.onOpen(g, x.currentTarget),
      onKeyDown: (x) => {
        x.key === "Enter" && (x.preventDefault(), e.onOpen(g, x.currentTarget)), x.key === " " && (x.preventDefault(), e.onSelect(g), (e.onQuickLook || e.onOpen)(g));
      },
      children: [
        l ? e.selectedIds.includes(g.document_id) ? /* @__PURE__ */ d(Am, { size: 15, className: "type-icon" }) : Sn(g) === "Image" ? /* @__PURE__ */ d(md, { size: 15, className: "type-icon image" }) : /* @__PURE__ */ d(Jr, { size: 16, className: "type-icon " + Sn(g).toLowerCase() }) : null,
        /* @__PURE__ */ d("span", { className: "file-description", children: /* @__PURE__ */ d("strong", { title: g.filename, children: l ? g.filename : Oo(g) }) })
      ]
    }
  ), m = (g) => /* @__PURE__ */ b("span", { className: "file-description file-readiness-meta", children: [
    /* @__PURE__ */ b("small", { className: "file-readiness", "data-state": g.status?.trim().toLowerCase() === "indexed" ? "ready" : "attention", title: `${t("fileList.originalSaved")} · ${f(g)}`, children: [
      /* @__PURE__ */ d("span", { children: t("fileList.originalSaved") }),
      /* @__PURE__ */ d("span", { "aria-hidden": "true", children: "·" }),
      /* @__PURE__ */ d("span", { children: f(g) })
    ] }),
    u(g) && /* @__PURE__ */ d("small", { className: "file-organization-status", "data-state": "waiting", children: u(g) }),
    e.search && e.evaluate && /* @__PURE__ */ d(Ps, { doc: g, onEvidence: () => e.onEvidence(g) })
  ] }), y = (g) => /* @__PURE__ */ d(
    "time",
    {
      dateTime: g.created_at || void 0,
      title: g.created_at ? t("fileList.latestSavedVersion", { time: new Date(g.created_at).toLocaleString() }) : t("fileList.timestampUnavailable"),
      children: g.created_at ? new Date(g.created_at).toLocaleDateString(void 0, {
        month: "short",
        day: "numeric"
      }) : "—"
    }
  ), v = (g) => ({
    onPointerEnter: () => {
      a();
      const x = new AbortController(), w = setTimeout(() => {
        Ee("document?id=" + g.document_id + "&version=" + g.version + "&section=summary", void 0, x.signal).catch(() => {
        });
      }, 200);
      o.current = { timer: w, controller: x };
    },
    onPointerLeave: a,
    onClick: (x) => {
      x.target.closest("button,a") || e.onSelect(g, x);
    },
    onDoubleClick: (x) => {
      x.target.closest("button,a") || e.onOpen(g);
    },
    onContextMenu: (x) => {
      x.preventDefault(), i(g.document_id);
    }
  });
  return l ? /* @__PURE__ */ b(
    "table",
    {
      className: "file-list file-table " + (e.search ? "results-list search-table" : ""),
      "aria-label": e.search ? t("fileList.searchResults") : t("fileList.files"),
      children: [
        /* @__PURE__ */ b("colgroup", { children: [
          /* @__PURE__ */ d("col", { className: "name-column" }),
          /* @__PURE__ */ d("col", { className: "folder-column" }),
          /* @__PURE__ */ d("col", { className: "type-column" }),
          /* @__PURE__ */ d("col", { className: "version-column" }),
          /* @__PURE__ */ d("col", { className: "date-column" }),
          /* @__PURE__ */ d("col", { className: "actions-column" })
        ] }),
        /* @__PURE__ */ d("thead", { children: /* @__PURE__ */ b("tr", { className: "file-columns", children: [
          [
            ["filename", t("fileList.name")],
            ["folder", t("fileList.folder")],
            ["type", t("fileList.type")],
            ["version", t("fileList.version")],
            ["date", t("fileList.modified")]
          ].map(([g, x]) => {
            const w = ["filename", "type", "date"].includes(g);
            return /* @__PURE__ */ d(
              "th",
              {
                className: g + "-cell",
                scope: "col",
                "aria-sort": w ? e.sort === g ? e.descending ? "descending" : "ascending" : "none" : void 0,
                children: w ? /* @__PURE__ */ b(
                  "button",
                  {
                    onClick: () => e.onSort(g),
                    "aria-label": t("fileList.sortBy", { name: x }),
                    children: [
                      x,
                      e.sort === g && (e.descending ? /* @__PURE__ */ d(im, { size: 12 }) : /* @__PURE__ */ d(sm, { size: 12 }))
                    ]
                  }
                ) : x
              },
              g
            );
          }),
          /* @__PURE__ */ d("th", { scope: "col", children: /* @__PURE__ */ d("span", { className: "sr-only", children: t("fileList.actions") }) })
        ] }) }),
        /* @__PURE__ */ d("tbody", { children: e.docs.map((g) => /* @__PURE__ */ b(
          "tr",
          {
            "data-document-id": g.document_id,
            style: { contentVisibility: "auto", containIntrinsicSize: "auto 52px" },
            className: "file-row " + (e.selectedIds.includes(g.document_id) ? "selected" : ""),
            "aria-selected": e.selectedIds.includes(g.document_id),
            ...v(g),
            children: [
              /* @__PURE__ */ b("td", { children: [
                h(g),
                m(g),
                e.search && /* @__PURE__ */ d("div", { className: "search-row-excerpt", children: /* @__PURE__ */ d(Ns, { doc: g, search: !0, evaluate: e.evaluate, query: e.query, compactPreview: !0 }) })
              ] }),
              /* @__PURE__ */ d("td", { className: "folder-cell", children: /* @__PURE__ */ d("span", { className: "file-folder", title: g.folder, children: c(g) }) }),
              /* @__PURE__ */ d("td", { className: "type-cell", children: Sn(g) === "Markdown" ? t("fileList.md") : $i(t, Sn(g)) }),
              /* @__PURE__ */ d("td", { className: "version-cell", children: g.version }),
              /* @__PURE__ */ d("td", { className: "date-cell", children: y(g) }),
              /* @__PURE__ */ b("td", { className: "actions-cell", children: [
                /* @__PURE__ */ d("button", { className: "row-open", "aria-label": t("fileList.openFile", { name: g.filename }), title: t("fileList.open"), onClick: (x) => e.onOpen(g, x.currentTarget), children: t("fileList.open") }),
                s(g)
              ] })
            ]
          },
          g.document_id
        )) })
      ]
    }
  ) : /* @__PURE__ */ d(
    "div",
    {
      className: "file-grid " + (e.search ? "results-list" : ""),
      "aria-label": e.search ? t("fileList.searchResults") : t("fileList.files"),
      children: e.docs.map((g) => /* @__PURE__ */ b(
        "div",
        {
          "data-document-id": g.document_id,
          style: { contentVisibility: "auto", containIntrinsicSize: "auto 320px" },
          className: "file-row grid-file " + (e.selectedIds.includes(g.document_id) ? "selected" : ""),
          ...v(g),
          children: [
            h(g),
            m(g),
            /* @__PURE__ */ b(Ye, { children: [
              /* @__PURE__ */ d(
                Ns,
                {
                  doc: g,
                  search: !!e.search,
                  evaluate: e.evaluate,
                  query: e.query,
                  compactPreview: !0
                }
              ),
              /* @__PURE__ */ b("span", { className: "file-card-meta", children: [
                /* @__PURE__ */ b("span", { title: g.folder || t("fileList.unfiled"), children: [
                  jp(g),
                  " · ",
                  c(g)
                ] }),
                /* @__PURE__ */ d("span", { children: g.version })
              ] })
            ] }),
            /* @__PURE__ */ b(
              "button",
              {
                className: "card-preview-action",
                "aria-label": t("fileList.previewFile", { name: Oo(g) }),
                onClick: (x) => e.onOpen(g, x.currentTarget),
                children: [
                  /* @__PURE__ */ d(pm, { size: 14 }),
                  t("fileList.preview")
                ]
              }
            ),
            s(g)
          ]
        },
        g.document_id
      ))
    }
  );
}
const Uc = 200;
function Kb({ onOpen: e }) {
  const t = ve(), n = Jn(), r = ri(), [i, o] = F(!1), [a, s] = F([]), [l, c] = F(!1), [f, u] = F(""), [p, h] = F(0);
  Z(() => {
    const g = new AbortController();
    return u(""), Zs(void 0, "open", g.signal).then((x) => {
      g.signal.aborted || (s(x.notes ?? []), c(!0));
    }).catch((x) => {
      x.name !== "AbortError" && u(x.message);
    }), () => g.abort();
  }, [r, p, i]);
  const m = /* @__PURE__ */ new Map();
  for (const g of a) m.set(g.document_id, [...m.get(g.document_id) || [], g]);
  const y = a.length >= Uc ? `${Uc}+` : String(a.length), v = (g) => ({
    document_id: g.document_id,
    version: g.version,
    filename: g.filename || t("libraryNotes.file"),
    mime_type: g.mime_type || "text/plain"
  });
  return /* @__PURE__ */ b(ci, { open: i, onOpenChange: o, children: [
    /* @__PURE__ */ d(rh, { asChild: !0, children: /* @__PURE__ */ b("button", { className: "notes-trigger", title: t("libraryNotes.linesThatSomeoneShouldCheck"), children: [
      /* @__PURE__ */ d(tl, { size: 16, "aria-hidden": "true" }),
      t("libraryNotes.notes"),
      l && a.length > 0 && /* @__PURE__ */ d("span", { className: "status-pill", "aria-label": t("libraryNotes.openNotesCount", { count: y }), children: y })
    ] }) }),
    /* @__PURE__ */ b(ui, { container: n, children: [
      /* @__PURE__ */ d(di, { className: "overlay" }),
      /* @__PURE__ */ b(fi, { className: "reset-dialog notes-dialog", children: [
        /* @__PURE__ */ b("div", { className: "search-options-heading", children: [
          /* @__PURE__ */ b("div", { children: [
            /* @__PURE__ */ d(hi, { children: t("libraryNotes.notes") }),
            /* @__PURE__ */ d(pi, { children: t("libraryNotes.linesInYourFilesThat") })
          ] }),
          /* @__PURE__ */ d(Yi, { asChild: !0, children: /* @__PURE__ */ d("button", { className: "icon", "aria-label": t("libraryNotes.closeNotes"), children: /* @__PURE__ */ d(nn, { size: 18 }) }) })
        ] }),
        f && /* @__PURE__ */ b("p", { className: "notice error", role: "alert", children: [
          f,
          " ",
          /* @__PURE__ */ d("button", { type: "button", onClick: () => h((g) => g + 1), children: t("libraryNotes.retry") })
        ] }),
        !f && l && !a.length && /* @__PURE__ */ d("p", { className: "secondary", children: t("libraryNotes.noOpenNotesANote") }),
        [...m].map(([g, x]) => {
          const w = v(x[0]);
          return /* @__PURE__ */ b("section", { className: "note-group", "aria-label": w.filename, children: [
            /* @__PURE__ */ d("h3", { children: w.filename }),
            /* @__PURE__ */ d("ul", { children: x.map((k) => /* @__PURE__ */ d("li", { children: /* @__PURE__ */ b(
              "button",
              {
                type: "button",
                className: "note-open",
                onClick: () => {
                  o(!1), e({ ...w, version: k.version });
                },
                children: [
                  /* @__PURE__ */ b("small", { children: [
                    t("libraryNotes.line"),
                    " ",
                    k.line_number
                  ] }),
                  /* @__PURE__ */ d("span", { children: k.message })
                ]
              }
            ) }, k.id)) })
          ] }, g);
        })
      ] })
    ] })
  ] });
}
function Xb(e, t, n) {
  return t === "relevance" ? e : [...e].sort((r, i) => {
    let o;
    if (t === "date") {
      const a = Date.parse(r.created_at || ""), s = Date.parse(i.created_at || "");
      if (!Number.isFinite(a) || !Number.isFinite(s))
        return +!Number.isFinite(a) - +!Number.isFinite(s);
      o = a - s;
    } else {
      const a = t === "type" ? "mime_type" : "filename";
      o = r[a].localeCompare(i[a], void 0, { numeric: !0 });
    }
    return n ? -o : o;
  });
}
function Qb(e, t, n, r, i) {
  if (!n) return e;
  const o = new Map(t.map((a) => [a.document_id, a]));
  return e.flatMap((a) => {
    const s = o.get(a.document_id);
    return s ? s.version !== a.version || s.status && s.status !== "indexed" || !(r === void 0 || s.folder === r || r && s.folder?.startsWith(r + " / ")) || i && !s.groups?.includes(i) ? [] : [
      {
        ...a,
        folder: s.folder,
        groups: s.groups,
        organization_status: s.organization_status
      }
    ] : [a];
  });
}
function uh() {
  return {
    title: xe("searchPresentation.answerCheckingUnavailable"),
    body: xe("searchPresentation.answerCheckingUnavailableBody")
  };
}
function Jb(e, t, n) {
  return t ? n ? uh() : e.status === "not_found" ? {
    title: xe("searchPresentation.notFound"),
    body: xe("searchPresentation.notFoundBody")
  } : {
    title: xe("searchPresentation.noMatchingFiles"),
    body: xe("searchPresentation.tryDifferentWords")
  } : {
    title: xe("searchPresentation.noMatchingFiles"),
    body: xe("searchPresentation.tryDifferentWords")
  };
}
function Zb(e) {
  return typeof e != "number" || !Number.isFinite(e) ? "" : e >= 6 ? xe("searchPresentation.verySure") : e >= 4.5 ? xe("searchPresentation.fairlySure") : xe("searchPresentation.closeCall");
}
const ew = 0.3;
function tw(e, t, n) {
  if (t !== "semantic" || n || !e.length) return !1;
  const r = e.map((i) => {
    const o = i.retrieval;
    return o?.score_kind === "_distance" && typeof o.score == "number" ? o.score : void 0;
  });
  return r.some((i) => i === void 0) ? !1 : Math.min(...r) >= ew;
}
function nw({
  answer: e,
  matches: t,
  onOpen: n
}) {
  const r = ve();
  if (e.status === "answered") {
    const i = t.find(
      (s) => s.document_id === e.document_id && s.version === e.version
    ), o = i?.evidence?.find((s) => s.evidence_id === e.evidence_id), a = Zb(e.score);
    return /* @__PURE__ */ b("section", { className: "ask-answer", "data-state": "answered", "aria-label": r("askAnswer.answer"), children: [
      /* @__PURE__ */ b("h2", { children: [
        /* @__PURE__ */ d(dd, { size: 16, "aria-hidden": "true" }),
        " ",
        r("askAnswer.answerFound")
      ] }),
      /* @__PURE__ */ b("p", { className: "ask-source", children: [
        r("askAnswer.in"),
        " ",
        /* @__PURE__ */ d("strong", { children: i?.filename || r("askAnswer.aFileInYourLibrary") }),
        " · ",
        e.version
      ] }),
      o?.text && /* @__PURE__ */ d("blockquote", { className: "ask-passage", children: /* @__PURE__ */ d("mark", { children: o.text }) }),
      /* @__PURE__ */ b("div", { className: "ask-answer-foot", children: [
        a && /* @__PURE__ */ d("span", { className: "ask-sure", children: a }),
        i && /* @__PURE__ */ d("button", { type: "button", onClick: () => n(i, e.evidence_id), children: r("askAnswer.openInReader") })
      ] })
    ] });
  }
  if (e.status === "not_found")
    return /* @__PURE__ */ b("section", { className: "ask-answer", "data-state": "not-found", "aria-label": r("askAnswer.answer"), children: [
      /* @__PURE__ */ b("h2", { children: [
        /* @__PURE__ */ d(fm, { size: 16, "aria-hidden": "true" }),
        " ",
        r("askAnswer.notFoundInYourFiles")
      ] }),
      /* @__PURE__ */ d("p", { children: r("askAnswer.noPassageInTheFiles") })
    ] });
  if (e.status === "unavailable") {
    const i = uh();
    return /* @__PURE__ */ b("section", { className: "ask-answer", "data-state": "unavailable", "aria-label": r("askAnswer.answer"), children: [
      /* @__PURE__ */ b("h2", { children: [
        /* @__PURE__ */ d(dm, { size: 16, "aria-hidden": "true" }),
        " ",
        i.title
      ] }),
      /* @__PURE__ */ d("p", { children: i.body }),
      e.reason && /* @__PURE__ */ d("p", { className: "ask-reason", children: e.reason })
    ] });
  }
  return null;
}
function rw(e) {
  const t = ve(), [n, r] = F(!1);
  return Z(() => r(!1), [e.featured?.document_id, e.featured?.version]), /* @__PURE__ */ b("div", { className: "connected-workspace", children: [
    !!e.folders.length && /* @__PURE__ */ b("section", { className: "space-section", "aria-label": t("connectedWorkspace.foldersInThisSpace"), children: [
      /* @__PURE__ */ b("div", { className: "section-caption", children: [
        /* @__PURE__ */ d("h2", { children: t("connectedWorkspace.yourSpaces") }),
        /* @__PURE__ */ d("span", { children: t("connectedWorkspace.foldersThatKeepThingsTogether") })
      ] }),
      /* @__PURE__ */ d("div", { className: "space-shelves", children: e.folders.map(([i, o]) => /* @__PURE__ */ b("button", { className: "space-tile", onClick: () => e.onFolder(i), title: i, children: [
        /* @__PURE__ */ d(Lo, { size: 20 }),
        /* @__PURE__ */ d("strong", { children: i.split(" / ").at(-1) }),
        /* @__PURE__ */ d("small", { children: t("connectedWorkspace.fileCount", { count: o }) }),
        /* @__PURE__ */ d(lc, { size: 14 })
      ] }, i)) })
    ] }),
    e.featured && /* @__PURE__ */ b("section", { className: `focus-document${n ? " preview-expanded" : ""}`, "aria-label": t("connectedWorkspace.featuredFile"), children: [
      /* @__PURE__ */ b("div", { className: "focus-copy", children: [
        /* @__PURE__ */ d("span", { className: "focus-label", children: e.selected ? t("connectedWorkspace.inFocus") : t("connectedWorkspace.fromYourLibrary") }),
        /* @__PURE__ */ d("h2", { children: Oo(e.featured) }),
        /* @__PURE__ */ b("p", { className: "focus-meta", children: [
          /* @__PURE__ */ d("span", { children: e.featured.folder || t("connectedWorkspace.unfiled") }),
          " ",
          /* @__PURE__ */ d("span", { children: $i(t, Sn(e.featured)) }),
          " ",
          /* @__PURE__ */ d("span", { children: e.featured.version })
        ] }),
        /* @__PURE__ */ b("div", { className: "focus-actions", children: [
          /* @__PURE__ */ b("button", { className: "primary", onClick: () => e.onOpen(e.featured), children: [
            t("connectedWorkspace.openFile"),
            " ",
            /* @__PURE__ */ d(lc, { size: 15 })
          ] }),
          e.onMap && /* @__PURE__ */ b("button", { title: t("connectedWorkspace.openTheConnectionsMapAround"), onClick: e.onMap, children: [
            /* @__PURE__ */ d(Cm, { size: 15 }),
            " ",
            t("connectedWorkspace.mapThisFile")
          ] }),
          /* @__PURE__ */ d("button", { className: "focus-preview-toggle", "aria-expanded": n, onClick: () => r((i) => !i), children: t(n ? "connectedWorkspace.hidePreview" : "connectedWorkspace.showPreview") })
        ] })
      ] }),
      n && /* @__PURE__ */ d(Ns, { doc: e.featured }, e.featured.document_id + e.featured.version)
    ] }),
    /* @__PURE__ */ b("section", { className: "working-files", "aria-label": t("connectedWorkspace.filesInThisSpace"), children: [
      /* @__PURE__ */ b("div", { className: "section-caption", children: [
        /* @__PURE__ */ d("h2", { children: e.group ? t("connectedWorkspace.filesAbout", { group: e.group }) : t("connectedWorkspace.yourFiles") }),
        /* @__PURE__ */ b("span", { className: "file-hint", children: [
          /* @__PURE__ */ d("span", { children: t("connectedWorkspace.selectToExplore") }),
          " ",
          /* @__PURE__ */ d("span", { className: "file-hint-pointer", children: t("connectedWorkspace.doubleClickToRead") })
        ] })
      ] }),
      e.files
    ] })
  ] });
}
function iw(e) {
  const t = ve(), [n, r] = F(), [i, o] = F(""), [a, s] = F(""), [l, c] = F(!1), [f, u] = F(0), p = ue([void 0]), [h, m] = F(0), y = e.doc.folder || "";
  Z(() => {
    u(0), p.current = [void 0], s(""), r(void 0);
  }, [y, e.search, e.group, e.revision]), Z(() => {
    if (e.search) return;
    const w = new AbortController();
    c(!0), o("");
    const k = new URLSearchParams({
      folder: y,
      limit: "60",
      sort: "filename"
    });
    e.group && k.set("group", e.group);
    const A = p.current[f];
    return A && k.set("cursor", A), Ee("library?" + k, void 0, w.signal).then((I) => {
      w.signal.aborted || (p.current[f + 1] = I.next_cursor || void 0, r(I));
    }).catch((I) => {
      w.signal.aborted || (f > 0 && /cursor/i.test(I.message) ? (p.current = [void 0], u(0)) : o(I.message));
    }).finally(() => {
      w.signal.aborted || c(!1);
    }), () => w.abort();
  }, [y, e.search, e.group, e.revision, f, h]);
  const v = e.search ? e.docs : n?.documents || e.docs.filter((w) => (w.folder || "") === y), x = (v.some((w) => w.document_id === e.doc.document_id) ? v : [e.doc, ...v]).filter(
    (w) => Oo(w).toLowerCase().includes(a.toLowerCase())
  );
  return /* @__PURE__ */ b("nav", { className: "reader-navigator", "aria-label": t("readerNavigator.readerFileNavigation"), children: [
    /* @__PURE__ */ b("div", { className: "reader-navigation-heading", children: [
      /* @__PURE__ */ d(Lo, { size: 17 }),
      /* @__PURE__ */ d("strong", { title: y, children: e.search ? t("readerNavigator.searchResults") : y || t("readerNavigator.unfiled") })
    ] }),
    /* @__PURE__ */ b("label", { className: "reader-file-search", children: [
      /* @__PURE__ */ d(ii, { size: 15 }),
      /* @__PURE__ */ d(
        "input",
        {
          "aria-label": t("readerNavigator.findAFileInReader"),
          placeholder: t("readerNavigator.findAFile"),
          value: a,
          onChange: (w) => s(w.target.value)
        }
      )
    ] }),
    /* @__PURE__ */ b("p", { className: "reader-navigation-count", children: [
      e.search ? t("readerNavigator.matchesCount", { count: v.length }) : t("readerNavigator.rangeOfFiles", { from: v.length ? f * 60 + 1 : 0, to: f * 60 + v.length, total: n?.total ?? v.length }),
      l ? t("readerNavigator.loading") : ""
    ] }),
    i && /* @__PURE__ */ b("p", { role: "alert", children: [
      t("readerNavigator.filesUnavailable"),
      " ",
      /* @__PURE__ */ d("button", { onClick: () => m((w) => w + 1), children: t("readerNavigator.retry") })
    ] }),
    /* @__PURE__ */ b("div", { className: "reader-file-list", children: [
      x.map((w) => /* @__PURE__ */ b(
        "button",
        {
          title: w.filename,
          "aria-label": t("readerNavigator.readFile", { name: w.filename }),
          "aria-current": w.document_id === e.doc.document_id ? "page" : void 0,
          onClick: () => e.onOpen(w),
          children: [
            /* @__PURE__ */ d(Jr, { size: 17 }),
            /* @__PURE__ */ d("span", { children: ch(w.filename, w.folder) })
          ]
        },
        w.document_id
      )),
      !x.length && /* @__PURE__ */ d("p", { className: "secondary", children: t("readerNavigator.noMatchingLoadedFiles") })
    ] }),
    !e.search && (f > 0 || n?.has_more) && /* @__PURE__ */ b("div", { className: "reader-navigation-more", children: [
      /* @__PURE__ */ d(
        "button",
        {
          disabled: l || f === 0,
          onClick: () => u((w) => Math.max(0, w - 1)),
          children: t("readerNavigator.previousFiles")
        }
      ),
      /* @__PURE__ */ d(
        "button",
        {
          disabled: l || !n?.has_more || !p.current[f + 1],
          onClick: () => u((w) => w + 1),
          children: t("readerNavigator.nextFiles")
        }
      ),
      /* @__PURE__ */ d("p", { children: t("readerNavigator.fileSearchFiltersThisPage") })
    ] })
  ] });
}
function ow({
  target: e,
  onClose: t,
  onDelete: n
}) {
  const r = ve(), i = Jn(), [o, a] = F(!1), [s, l] = F(""), c = ue(null);
  Z(() => l(""), [e]);
  const f = e?.kind === "document" ? e.doc.filename : e?.folder;
  return /* @__PURE__ */ d(
    ci,
    {
      open: !!e,
      onOpenChange: (u) => {
        !u && !o && t();
      },
      children: /* @__PURE__ */ b(ui, { container: i, children: [
        /* @__PURE__ */ d(di, { className: "overlay" }),
        /* @__PURE__ */ b(
          fi,
          {
            className: "reset-dialog",
            onOpenAutoFocus: (u) => {
              u.preventDefault(), c.current?.focus();
            },
            children: [
              /* @__PURE__ */ d(hi, { children: e?.kind === "document" ? r("deleteDialog.deleteDocument") : r("deleteDialog.removeFolder") }),
              /* @__PURE__ */ d(pi, { children: e?.kind === "document" ? r("deleteDialog.confirmDocument", { name: f ?? "" }) : r("deleteDialog.confirmFolder", { name: f ?? "", count: e?.count || 0 }) }),
              s && /* @__PURE__ */ d("p", { className: "error", role: "alert", children: s }),
              /* @__PURE__ */ b("div", { className: "dialog-actions", children: [
                /* @__PURE__ */ d("button", { ref: c, disabled: o, onClick: t, children: r("deleteDialog.cancel") }),
                /* @__PURE__ */ d(
                  "button",
                  {
                    className: "danger-button",
                    disabled: o,
                    onClick: async () => {
                      if (e) {
                        a(!0), l("");
                        try {
                          await n(e), t();
                        } catch (u) {
                          l(u.message);
                        } finally {
                          a(!1);
                        }
                      }
                    },
                    children: o ? r("deleteDialog.deleting") : e?.kind === "document" ? r("deleteDialog.deleteDocument2") : r("deleteDialog.removeFolder2")
                  }
                )
              ] })
            ]
          }
        )
      ] })
    }
  );
}
function aw(e) {
  const t = ve(), n = Jn(), [r, i] = F(""), [o, a] = F(""), [s, l] = F(!1), c = ue(null);
  Z(() => {
    a(""), i(
      e.target?.action === "rename-folder" ? e.target.folder.split(" / ").at(-1) : ""
    );
  }, [e.target]);
  const f = e.target?.action === "rename-folder";
  return /* @__PURE__ */ d(
    ci,
    {
      open: !!e.target,
      onOpenChange: (u) => {
        !u && !s && e.onClose();
      },
      children: /* @__PURE__ */ b(ui, { container: n, children: [
        /* @__PURE__ */ d(di, { className: "overlay" }),
        /* @__PURE__ */ b(
          fi,
          {
            className: "reset-dialog organization-dialog",
            onOpenAutoFocus: (u) => {
              u.preventDefault(), c.current?.focus();
            },
            children: [
              /* @__PURE__ */ d(hi, { children: t(f ? "organizationDialog.renameFolder" : "organizationDialog.moveToFolder") }),
              /* @__PURE__ */ d(pi, { children: t("organizationDialog.logicalFoldersOnlyOriginalFiles") }),
              /* @__PURE__ */ b(
                "form",
                {
                  onSubmit: async (u) => {
                    if (u.preventDefault(), !!e.target) {
                      l(!0), a("");
                      try {
                        const p = e.target, h = p.action === "move-documents" ? {
                          folder: r,
                          documents: p.docs.map((m) => ({
                            document_id: m.document_id,
                            expected_version: m.version
                          }))
                        } : p.action === "rename-folder" ? { folder: p.folder, name: r } : { folder: p.folder, destination: r };
                        await e.onDone(await Ee(p.action, h)), e.onClose();
                      } catch (p) {
                        a(p.message);
                      } finally {
                        l(!1);
                      }
                    }
                  },
                  children: [
                    /* @__PURE__ */ b("label", { className: "destination-label", children: [
                      t(f ? "organizationDialog.name" : "organizationDialog.existingFolderOrNewPath"),
                      /* @__PURE__ */ d(
                        "input",
                        {
                          ref: c,
                          "aria-label": t(f ? "organizationDialog.folderName" : "organizationDialog.destinationFolder"),
                          value: r,
                          onChange: (u) => i(u.target.value),
                          list: f ? void 0 : "folder-destinations",
                          placeholder: e.target?.action === "move-documents" ? t("organizationDialog.emptyForUnfiled") : t("organizationDialog.emptyForLibraryRoot")
                        }
                      )
                    ] }),
                    /* @__PURE__ */ d("datalist", { id: "folder-destinations", children: Object.keys(hr(e.folders)).filter(Boolean).map((u) => /* @__PURE__ */ d("option", { value: u }, u)) }),
                    !f && /* @__PURE__ */ d("p", { className: "secondary", children: t("organizationDialog.separateFolderLevelsWith") }),
                    o && /* @__PURE__ */ d("p", { role: "alert", className: "error", children: o }),
                    /* @__PURE__ */ b("div", { className: "dialog-actions", children: [
                      /* @__PURE__ */ d("button", { type: "button", disabled: s, onClick: e.onClose, children: t("organizationDialog.cancel") }),
                      /* @__PURE__ */ d(
                        "button",
                        {
                          className: "primary",
                          disabled: s || f && !r.trim(),
                          children: t(s ? "organizationDialog.saving" : f ? "organizationDialog.rename" : "organizationDialog.move")
                        }
                      )
                    ] })
                  ]
                }
              )
            ]
          }
        )
      ] })
    }
  );
}
const sw = Ju(() => Promise.resolve().then(() => jI)), lw = {
  documents: [],
  total: 0,
  has_more: !1,
  folders: {},
  groups: [],
  processing: !1,
  max_file_bytes: 268435456,
  max_chunk_bytes: 262144
};
function cw(e) {
  const t = ve(), { root: n, view: r, onView: i } = e, [o, a] = F(lw), [s, l] = F(!0), [c, f] = F(""), [u, p] = F(), [h, m] = F(), [y, v] = F(!1), [g, x] = F(""), w = ue([void 0]), k = ue(0), A = ue(void 0), I = ue(""), [D, L] = Hr(
    o.library_id,
    "fileLayout",
    "list",
    (_) => ["list", "grid"].includes(_)
  ), [B, N] = Hr(
    o.library_id,
    "sidebarWidth",
    224,
    (_) => Number.isFinite(_) && _ >= 200 && _ <= 320
  ), [P, M] = Hr(
    o.library_id,
    "inspectorWidth",
    420,
    (_) => Number.isFinite(_) && _ >= 340 && _ <= 600
  ), [W, $] = Hr(
    o.library_id,
    "density",
    "compact",
    (_) => ["compact", "comfortable"].includes(_)
  ), [U, X] = F(!1), J = ue(!1);
  Z(() => {
    if (J.current) {
      J.current = !1;
      return;
    }
    X(!1), se(!1);
  }, [u, h, y]);
  const [te, he] = F({ field: "relevance", descending: !1 }), { field: E, descending: ze } = te, [Q, T] = Hr(
    o.library_id,
    "searchToolMode",
    "semantic",
    (_) => ["semantic", "grep"].includes(_)
  ), [ee, Be] = Hr(
    o.library_id,
    "ask",
    !1,
    (_) => typeof _ == "boolean"
  ), [K, He] = F(""), [de, Fe] = F("filename"), [Le, O] = F(!1), ne = JSON.stringify([u, h, y, de, Le]), [Se, ae] = F(""), [Pe, Ie] = F(""), [cn, rt] = F(0), [jt, un] = F([]), [Ze, On] = F(!1), [Ht, dn] = F(""), [tr, It] = F(!1), [z, q] = F({ status: "not_requested" }), [ie, se] = F(!1), [je, _e] = F(!1), [me, Ne] = F(), [_t, st] = F([]), [Kt, $t] = F("preview"), [Xt, Ue] = F(), [$e, We] = F(!1), [no, bi] = F(), [ro, io] = F(0), [Cr, Qt] = F(), [fn, lt] = F(), [Fn, nr] = F(!1), [Ir, oo] = F(!1), rr = ue(null), Ln = ue(null), wi = ue(null), ir = ue(void 0), xi = ue(null), Jt = ue(null), ki = ue(null), _r = ue(""), Me = ue(null), hn = ue(/* @__PURE__ */ new Map()), Er = ue(0), pn = ue(0), Tr = ue(void 0), et = !!Pe, Mn = [u === "" ? t("shell.unfiled") : u || t("shell.allFiles"), h && t("shell.topicGroup", { group: h })].filter(Boolean).join(" · "), Et = Yr(
    () => Qb(jt, o.documents, K === ne, u, h),
    [
      jt,
      K,
      ne,
      o.documents,
      u,
      h
    ]
  ), ka = Et.filter((_) => _.answer_check?.status === "answers").length, ao = Jb(z, ee, tr), zn = JSON.stringify([
    Pe,
    Q,
    ee,
    u,
    h,
    cn
  ]), [Zt, so] = F(""), Tt = Zt === zn, mt = ue(void 0), Si = ue({ intent: "", revision: "" }), [Ar, lo] = F(0), Nr = ue(void 0), tt = Yr(() => !et || E === "relevance" ? et ? Et : o.documents : Xb(Et, E, ze), [et, Et, o.documents, E, ze]), Ci = ue(!1);
  Z(() => {
    if (Ci.current) {
      Ci.current = !1;
      return;
    }
    he({ field: "relevance", descending: !1 });
  }, [Pe]);
  const mn = o.documents.map((_) => _.document_id + ":" + _.version).join(","), or = `${u ?? "*"}:${h || ""}:${y}:${Pe}:${D}`, Pr = Yr(() => [...tt].sort((_, j) => (j.created_at || "").localeCompare(_.created_at || "") || _.filename.localeCompare(j.filename))[0], [tt]), Bn = me || (!et && K === ne ? Pr : void 0), Wt = tt.filter(
    (_) => _t.includes(_.document_id)
  );
  function Ft(_) {
    Fb(_) && io((j) => j + 1);
  }
  const bt = Vn(
    async (_ = !1, j = !1, ce = !1, Ae = !1) => {
      const be = JSON.stringify([
        u,
        h,
        y,
        de,
        Le
      ]);
      if (j && Nr.current?.scope === be) return;
      const pe = ++Er.current;
      Nr.current = { scope: be, generation: pe }, A.current?.abort();
      const At = new AbortController();
      A.current = At;
      try {
        const ut = new URLSearchParams({
          limit: "60",
          recent: String(y),
          sort: de,
          descending: String(Le)
        });
        let Fr;
        ce ? Fr = w.current[Math.max(0, k.current - 1)] : _ ? Fr = o.next_cursor || void 0 : Ae && (Fr = w.current[k.current]), Fr && ut.set("cursor", Fr), I.current && ut.set("taxonomy_after", I.current), u !== void 0 && ut.set("folder", u), h && ut.set("group", h);
        const Kl = "library?" + ut, Sp = ce ? Math.max(0, k.current - 1) : _ ? k.current + 1 : Ae ? k.current : 0, Cp = _ ? [...w.current.slice(0, k.current + 1), Fr] : !ce && !Ae ? [void 0] : w.current, Xl = (jn) => {
          k.current = Sp, w.current = Cp, Ft(jn), a((lr) => {
            const Ip = new Map(lr.documents.map((Mr) => [Mr.document_id, Mr])), Jl = {
              ...jn,
              documents: jn.documents.map((Mr) => {
                const Sa = Ip.get(Mr.document_id);
                return Sa && cs(Sa, Mr) ? Sa : Mr;
              })
            };
            return cs(lr, Jl) ? lr : Jl;
          }), He(be), f("");
        }, Ql = !j && zp(Kl);
        Ql ? (Xl(Ql), l(!1)) : j || l(!0);
        const Lr = await Ee(Kl, void 0, At.signal);
        if (pe !== Er.current || At.signal.aborted) return;
        if (Xl(Lr), u && !I.current && !Lr.taxonomy_has_more && !(u in hr(Lr.folders))) {
          const jn = u.split(" / ");
          let lr;
          for (; jn.length > 1; )
            if (jn.pop(), jn.join(" / ") in hr(Lr.folders)) {
              lr = jn.join(" / ");
              break;
            }
          x(
            t("shell.folderGone", { folder: u ?? "", next: lr || t("shell.allFiles") })
          ), p(lr);
        }
        h && !I.current && !Lr.taxonomy_has_more && !Lr.groups.includes(h) && m(void 0);
      } catch (ut) {
        pe === Er.current && ut.name !== "AbortError" && f(ut.message);
      } finally {
        pe === Er.current && l(!1), Nr.current?.generation === pe && (Nr.current = void 0);
      }
    },
    [u, h, y, de, Le, o.next_cursor]
  );
  Z(() => (I.current = "", bt(), () => A.current?.abort()), [u, h, y, de, Le]), Z(() => {
    let _ = !1, j = !1;
    const ce = async () => {
      if (!(_ || document.hidden)) {
        _ = !0;
        try {
          const be = await Ee("progress");
          if (j) return;
          be.index_revision !== o.index_revision || be.organization_revision !== o.organization_revision || be.manual_revision !== o.manual_revision || be.library_id !== o.library_id ? await bt(!1, !0) : a(
            (pe) => pe.processing === be.processing ? pe : { ...pe, processing: be.processing }
          );
        } catch {
        } finally {
          _ = !1;
        }
      }
    }, Ae = setInterval(() => {
      ce();
    }, 4e3);
    return document.addEventListener("visibilitychange", ce), () => {
      j = !0, clearInterval(Ae), document.removeEventListener("visibilitychange", ce);
    };
  }, [bt, o.library_id, o.index_revision, o.organization_revision, o.manual_revision]), Z(() => {
    const _ = JSON.stringify([
      mn,
      o.organization_revision,
      o.index_revision
    ]);
    if (Si.current = { intent: zn, revision: _ }, !Pe || K !== ne) {
      mt.current?.controller.abort(), mt.current = void 0, ++pn.current;
      return;
    }
    if (mt.current?.intent === zn) return;
    mt.current?.controller.abort();
    const j = new AbortController(), ce = ++pn.current, Ae = { intent: zn, revision: _, controller: j };
    mt.current = Ae, Tr.current = j, On(!0), dn("");
    let be = !1;
    Ee(
      ee ? "ask" : "search",
      ee ? { query: Pe, folder: u, group: h } : { query: Pe, mode: Q, folder: u, group: h, limit: 40 },
      j.signal
    ).then(async (pe) => {
      const At = (ut) => {
        ce === pn.current && (be = !0, un(ut.matches), so(zn), It(ut.answer?.status === "unavailable"), q(ut.answer || { status: "not_requested" }), ut.status === "indexing_disabled" && dn(
          t("shell.indexingDisabled")
        ));
      };
      "job_id" in pe ? await _n(pe, j.signal, At) : At(pe);
    }).catch((pe) => {
      pe.name !== "AbortError" && ce === pn.current && dn(pe.message);
    }).finally(() => {
      ce === pn.current && (mt.current = void 0, On(!1), be && Si.current.intent === Ae.intent && Si.current.revision !== Ae.revision && lo((pe) => pe + 1));
    });
  }, [
    zn,
    Pe,
    Q,
    ee,
    u,
    h,
    cn,
    mn,
    o.organization_revision,
    o.index_revision,
    K,
    Ar
  ]), Z(
    () => () => {
      mt.current?.controller.abort();
    },
    []
  ), Z(() => {
    if (s || Ze || $e || Xt) return;
    const _ = new Set(tt.map((j) => j.document_id));
    st((j) => j.filter((ce) => _.has(ce))), me && !_.has(me.document_id) && Ne(void 0);
  }, [
    u,
    h,
    y,
    Pe,
    mn,
    Et,
    s,
    Ze
  ]);
  const ct = Vn(
    (_, j) => {
      if (xi.current = document.activeElement, Ue(void 0), me?.document_id !== _.document_id && $t("preview"), j?.shiftKey && _r.current) {
        const ce = tt.findIndex(
          (be) => be.document_id === _r.current
        ), Ae = tt.findIndex((be) => be.document_id === _.document_id);
        st(
          tt.slice(Math.min(ce, Ae), Math.max(ce, Ae) + 1).map((be) => be.document_id)
        ), Ne(void 0);
      } else j?.metaKey || j?.ctrlKey ? (st(
        (ce) => ce.includes(_.document_id) ? ce.filter((Ae) => Ae !== _.document_id) : [...ce, _.document_id]
      ), Ne(void 0), _r.current = _.document_id) : (Ne((ce) => ce?.document_id === _.document_id ? ce : _), st([_.document_id]), _r.current = _.document_id);
    },
    [tt, me?.document_id]
  ), Lt = Vn(
    (_, j) => {
      U || (Jt.current = j || document.activeElement), ct(_), se(!0), X(!0);
    },
    [ct, U]
  ), Ii = Vn(
    async (_) => {
      try {
        const j = new URLSearchParams({ id: _.document_id, section: "summary" });
        _.version && j.set("version", _.version);
        const ce = await Ee("document?" + j);
        Lt(ce.document);
      } catch (j) {
        f(j.message);
      }
    },
    [Lt]
  ), Un = Vn(
    (_) => {
      ct(_), Ne(_), $t("evidence"), bi((j) => ({
        sequence: (j?.sequence || 0) + 1,
        document_id: _.document_id,
        version: _.version
      })), se(!0);
    },
    [ct]
  ), co = Vn(
    (_) => {
      ki.current = document.activeElement, ct(_), se(!0), We(!0);
    },
    [ct]
  );
  function Dr() {
    se(!1), X(!1), Ue(void 0), requestAnimationFrame(() => {
      const _ = me ? n?.querySelector(
        `[data-document-id="${me.document_id}"] .file-select`
      ) : void 0;
      ((Jt.current?.isConnected ? Jt.current : void 0) || (xi.current?.isConnected ? xi.current : void 0) || _ || (Me.current ?? void 0))?.focus(), Jt.current = null;
    });
  }
  function Rr() {
    se(!1), X(!1), Tr.current?.abort(), ++pn.current, Ie(""), ae(""), un([]), dn(""), On(!1), It(!1), Ne(void 0), st([]), Ue(void 0);
  }
  Z(() => {
    const _ = (j) => {
      if (j.defaultPrevented || j.target?.closest('[role="dialog"],[role="menu"]'))
        return;
      (j.metaKey || j.ctrlKey) && j.key.toLowerCase() === "k" && (j.preventDefault(), rr.current?.focus());
      const ce = j.target?.closest(
        "input,textarea,select,[contenteditable=true]"
      );
      if (j.key === "Escape" && !fn && !Cr && !$e && Dr(), !ce && !$e && j.target?.closest(".file-select") && ["ArrowUp", "ArrowDown"].includes(j.key)) {
        j.preventDefault();
        const Ae = tt.findIndex(
          (pe) => pe.document_id === me?.document_id
        ), be = tt[Math.max(
          0,
          Math.min(
            tt.length - 1,
            Ae + (j.key === "ArrowDown" ? 1 : -1)
          )
        )];
        be && (ct(be), requestAnimationFrame(
          () => n?.querySelector(
            `[data-document-id="${be.document_id}"] .file-select`
          )?.focus()
        ));
      }
      !ce && !$e && !fn && (j.metaKey || j.ctrlKey) && j.key.toLowerCase() === "a" && (j.preventDefault(), st(tt.map((Ae) => Ae.document_id)), Ne(void 0));
    };
    return n?.addEventListener("keydown", _), () => n?.removeEventListener("keydown", _);
  }, [
    n,
    me,
    tt,
    $e,
    fn,
    Cr
  ]), Z(() => {
    const _ = Me.current;
    _ && (_.scrollTop = hn.current.get(or) || 0);
  }, [or]);
  const ar = Bm({
    limits: o,
    onStored: async (_, j) => {
      await bt(!1, !0), j && (ct(_), Ne(_));
    },
    onOpen: (_) => {
      Lt(_), Ne(_);
    }
  }), { addFiles: _i } = ar;
  function uo(_) {
    ir.current = _, wi.current?.click();
  }
  async function fo() {
    oo(!0), f("");
    try {
      const _ = await fetch(ni("bulk-download"), {
        method: "POST",
        headers: { "Content-Type": "application/json", ...ti.writeHeaders },
        body: JSON.stringify({
          prepare: !0,
          documents: Wt.map((be) => ({
            document_id: be.document_id,
            version: be.version
          }))
        })
      });
      if (!_.ok) {
        const be = await _.json();
        throw new Error(
          be.error + (be.failures ? " " + be.failures.map(
            (pe) => (Wt.find((At) => At.document_id === pe.document_id)?.filename || pe.document_id) + ": " + pe.error
          ).join("; ") : "")
        );
      }
      const j = await _.json(), { url: ce } = j.job_id ? await _n(j) : j, Ae = document.createElement("a");
      Ae.href = td(ce), Ae.download = t("shell.archiveName"), Ae.click();
    } catch (_) {
      f(_.message);
    } finally {
      oo(!1);
    }
  }
  function sr(_, j) {
    j.currentTarget.setPointerCapture(j.pointerId);
    const ce = j.clientX, Ae = _ === "sidebar" ? B : P, be = (At) => {
      const ut = Math.max(
        _ === "sidebar" ? 200 : 340,
        Math.min(
          _ === "sidebar" ? 320 : 600,
          Ae + (At.clientX - ce) * (_ === "sidebar" ? 1 : -1)
        )
      );
      _ === "sidebar" ? N(ut) : M(ut);
    }, pe = () => {
      window.removeEventListener("pointermove", be), window.removeEventListener("pointerup", pe);
    };
    window.addEventListener("pointermove", be), window.addEventListener("pointerup", pe, { once: !0 });
  }
  const Or = o.processing_states || {}, V = s && !o.library_id ? t("shell.connecting") : c ? t("shell.connectionLost") : Or.failed || Or.disabled ? t("shell.needAttention") : t("shell.yourLibrary"), S = o.scoped_folders ?? o.folders, R = Ob(S, u), H = /* @__PURE__ */ d(
    Yb,
    {
      docs: tt,
      selectedIds: _t,
      onSelect: ct,
      onOpen: Lt,
      onEvidence: Un,
      onQuickLook: co,
      search: et,
      query: Pe,
      evaluate: ee,
      layout: D,
      scope: u,
      sort: et ? E : y ? "date" : de,
      descending: et ? ze : y || Le,
      onSort: (_) => {
        if (et) {
          he((j) => ({
            field: _,
            descending: j.field === _ ? !j.descending : !1
          }));
          return;
        }
        y ? (v(!1), Fe(_), O(!1)) : de === _ ? O((j) => !j) : (Fe(_), O(!1));
      },
      onMove: (_) => lt({ action: "move-documents", docs: _ }),
      onUpdate: uo,
      onVersions: (_) => {
        ct(_), se(!0), $t("history");
      },
      onDelete: (_) => Qt({ kind: "document", doc: _ })
    }
  ), G = r === "library" || r === "search", re = et ? t("shell.searchResults") : y ? t("shell.recent") : u === "" ? t("shell.unfiled") : u?.split(" / ").at(-1) || t("shell.yourKnowledge"), ge = et ? Ze || !Tt && !Ht ? Tt ? t("shell.matchesRefreshing", { count: Et.length, scope: Mn }) : t("shell.searchingIn", { scope: Mn }) : Tt ? t("shell.showingMatches", { count: Et.length, scope: Mn }) + (ee ? " · " + t("shell.answerCount", { count: ka }) : "") + (E !== "relevance" ? " · " + t("shell.sortedMatches") : "") : t("shell.searchUnavailableIn", { scope: Mn }) : t("shell.fileCount", { count: o.total }) + (u ? " · " + t("shell.subfolderCount", { count: R.length }) : "") + (y ? " · " + t("shell.latestActivity") : ""), we = e.root ?? void 0;
  return /* @__PURE__ */ b(
    "div",
    {
      "data-density": W,
      className: "app connected-app " + (et ? "searching " : "") + (ie && me ? "reader-open " : "") + (U ? "reader-expanded " : ""),
      style: {
        "--sidebar-width": B + "px",
        "--inspector-width": P + "px"
      },
      onDragOver: (_) => {
        _.dataTransfer.types.includes("Files") && (_.preventDefault(), nr(!0));
      },
      onDragLeave: (_) => {
        _.currentTarget.contains(_.relatedTarget) || nr(!1);
      },
      onDrop: (_) => {
        _.preventDefault(), nr(!1), _i(Array.from(_.dataTransfer.files));
      },
      children: [
        /* @__PURE__ */ d(
          "a",
          {
            className: "skip-content",
            tabIndex: 0,
            href: "#main-content",
            onClick: (_) => {
              _.preventDefault(), U ? n?.querySelector(".inspector")?.focus() : Me.current?.focus();
            },
            children: t("brainShell.skipToContent")
          }
        ),
        /* @__PURE__ */ d(
          Hb,
          {
            folders: o.folders,
            onNextTaxonomy: o.taxonomy_has_more ? () => {
              I.current = o.taxonomy_next_after || "", bt(!1, !1, !1, !0);
            } : void 0,
            onFirstTaxonomy: I.current ? () => {
              I.current = "", bt(!1, !1, !1, !0);
            } : void 0,
            folder: u,
            recent: y,
            libraryId: o.library_id,
            total: o.library_total ?? Object.values(o.folders).reduce((_, j) => _ + j, 0),
            status: V,
            quiet: V === t("shell.yourLibrary"),
            onDelete: (_, j) => Qt({ kind: "folder", folder: _, count: j }),
            onEdit: (_, j) => lt({ action: _, folder: j }),
            onChoose: (_, j) => {
              p(_), v(!!j), i("library");
            }
          },
          o.library_id + ":" + ro
        ),
        /* @__PURE__ */ d(
          "div",
          {
            className: "pane-resizer sidebar-resizer",
            role: "separator",
            "aria-label": t("brainShell.resizeSidebar"),
            "aria-orientation": "vertical",
            "aria-valuenow": B,
            "aria-valuemin": 200,
            "aria-valuemax": 320,
            tabIndex: 0,
            onPointerDown: (_) => sr("sidebar", _),
            onKeyDown: (_) => {
              (_.key === "ArrowLeft" || _.key === "ArrowRight") && (_.preventDefault(), N(
                (j) => Math.max(
                  200,
                  Math.min(320, j + (_.key === "ArrowRight" ? 10 : -10))
                )
              ));
            }
          }
        ),
        /* @__PURE__ */ b("div", { className: "workspace", children: [
          /* @__PURE__ */ d(
            $b,
            {
              inputRef: rr,
              query: Se,
              onQuery: ae,
              onSubmit: (_) => {
                _.trim() ? (Ie(_.trim()), rt((j) => j + 1), (!G || r === "library") && i("search")) : Rr();
              },
              onClear: Rr,
              mode: Q,
              onMode: (_) => {
                T(_), Ie("");
              },
              evaluate: ee,
              onEvaluate: (_) => {
                Be(_), Ie(""), _ && T("semantic");
              },
              folder: u,
              onFolder: p,
              folders: o.folders,
              group: h,
              onGroup: m,
              groups: o.groups,
              add: () => Ln.current?.click(),
              submitted: et,
              actions: /* @__PURE__ */ b(fa, { children: [
                /* @__PURE__ */ d(ha, { asChild: !0, children: /* @__PURE__ */ d(
                  "button",
                  {
                    className: "icon",
                    "aria-label": t("brainShell.libraryActions"),
                    title: t("brainShell.libraryActions"),
                    children: /* @__PURE__ */ d(Xo, { size: 19 })
                  }
                ) }),
                /* @__PURE__ */ d(pa, { container: we, children: /* @__PURE__ */ b(ma, { className: "menu", align: "end", children: [
                  /* @__PURE__ */ d(xb, { className: "menu-label", children: t("brainShell.browse") }),
                  /* @__PURE__ */ b(yt, { onSelect: () => _e(!0), children: [
                    /* @__PURE__ */ d(nm, { size: 14, "aria-hidden": "true" }),
                    " ",
                    t("brainShell.browseAllOriginals")
                  ] }),
                  /* @__PURE__ */ b(yt, { onSelect: () => {
                    bt();
                  }, children: [
                    /* @__PURE__ */ d(_m, { size: 14, "aria-hidden": "true" }),
                    " ",
                    t("brainShell.refreshLibrary")
                  ] })
                ] }) })
              ] })
            }
          ),
          /* @__PURE__ */ d(Wm, { view: r, onChange: i }),
          G && /* @__PURE__ */ d(wd, { ...ar }),
          /* @__PURE__ */ b(
            "div",
            {
              className: "content " + (me && ie ? "has-inspector" : ""),
              children: [
                /* @__PURE__ */ b(
                  "main",
                  {
                    id: "main-content",
                    tabIndex: -1,
                    ref: Me,
                    onScroll: (_) => hn.current.set(or, _.currentTarget.scrollTop),
                    className: et ? "search-main" : "library-main",
                    children: [
                      c && /* @__PURE__ */ b("div", { className: "notice error", role: "alert", children: [
                        c,
                        /* @__PURE__ */ d("button", { onClick: () => {
                          bt();
                        }, children: t("brainShell.retry") })
                      ] }),
                      r === "focus" && /* @__PURE__ */ d(Dm, { onOpen: (_) => {
                        Ii(_);
                      } }),
                      r === "changes" && /* @__PURE__ */ d(Rm, { onOpen: (_) => {
                        Ii(_);
                      } }),
                      r === "freshness" && /* @__PURE__ */ d(Mm, { onOpen: (_) => Lt(_) }),
                      r === "organization" && /* @__PURE__ */ d(
                        zm,
                        {
                          folders: o.folders,
                          total: o.library_total ?? o.total,
                          onEdit: (_, j) => lt({ action: _, folder: j }),
                          onDelete: (_, j) => Qt({ kind: "folder", folder: _, count: j }),
                          onShow: (_) => {
                            p(_), v(!1), i("library");
                          }
                        }
                      ),
                      r === "transfers" && /* @__PURE__ */ d(
                        Hm,
                        {
                          onPick: () => Ln.current?.click(),
                          maxFileBytes: o.max_file_bytes,
                          folders: Object.keys(hr(o.folders)).filter(Boolean).sort((_, j) => _.localeCompare(j)),
                          transfers: ar
                        }
                      ),
                      G && g && /* @__PURE__ */ b("div", { className: "scope-notice", role: "status", children: [
                        /* @__PURE__ */ d("span", { children: g }),
                        /* @__PURE__ */ d(
                          "button",
                          {
                            className: "icon",
                            "aria-label": t("brainShell.dismissFolderNotice"),
                            onClick: () => x(""),
                            children: /* @__PURE__ */ d(nn, { size: 14 })
                          }
                        )
                      ] }),
                      G && /* @__PURE__ */ b("div", { className: "content-heading", children: [
                        /* @__PURE__ */ b("div", { className: "location-heading", children: [
                          u && /* @__PURE__ */ b("div", { className: "breadcrumbs", children: [
                            /* @__PURE__ */ d("button", { onClick: () => p(void 0), children: t("brainShell.library") }),
                            u.split(" / ").map((_, j) => /* @__PURE__ */ b("span", { children: [
                              /* @__PURE__ */ d(Ko, { size: 12 }),
                              /* @__PURE__ */ d(
                                "button",
                                {
                                  title: u.split(" / ").slice(0, j + 1).join(" / "),
                                  onClick: () => p(
                                    u.split(" / ").slice(0, j + 1).join(" / ")
                                  ),
                                  children: _
                                }
                              )
                            ] }, j))
                          ] }),
                          /* @__PURE__ */ d("h1", { title: u, children: re }),
                          /* @__PURE__ */ d("p", { className: "secondary", role: "status", "aria-live": "polite", children: ge }),
                          et && /* @__PURE__ */ b("div", { className: "search-inventory-context", children: [
                            /* @__PURE__ */ b("p", { className: "secondary", children: [
                              t("brainShell.currentSearchRequest"),
                              " ",
                              /* @__PURE__ */ d("q", { children: Pe })
                            ] }),
                            K === ne && /* @__PURE__ */ b("p", { children: [
                              t("shell.totalInScope", { total: o.total, scope: Mn }),
                              " ",
                              /* @__PURE__ */ d("button", { className: "link-button", onClick: Rr, children: t("shell.showAllInScope", { total: o.total }) })
                            ] })
                          ] })
                        ] }),
                        /* @__PURE__ */ d("div", { className: "heading-tools", children: /* @__PURE__ */ b("div", { className: "library-actions", children: [
                          /* @__PURE__ */ b(
                            "select",
                            {
                              "aria-label": t("brainShell.fileLayout"),
                              title: t("brainShell.fileLayout"),
                              value: D,
                              onChange: (_) => L(_.target.value),
                              children: [
                                /* @__PURE__ */ d("option", { value: "list", children: t("brainShell.list") }),
                                /* @__PURE__ */ d("option", { value: "grid", children: t("brainShell.cards") })
                              ]
                            }
                          ),
                          /* @__PURE__ */ b(
                            "select",
                            {
                              "aria-label": t("brainShell.displayDensity"),
                              title: t("brainShell.rowDensity"),
                              value: W,
                              onChange: (_) => $(_.target.value),
                              children: [
                                /* @__PURE__ */ d("option", { value: "compact", children: t("brainShell.compact") }),
                                /* @__PURE__ */ d("option", { value: "comfortable", children: t("brainShell.comfortable") })
                              ]
                            }
                          ),
                          /* @__PURE__ */ d(Kb, { onOpen: Lt })
                        ] }) })
                      ] }),
                      G && Wt.length > 1 && /* @__PURE__ */ b("div", { className: "bulk-toolbar", children: [
                        /* @__PURE__ */ d("strong", { children: t("shell.selectedCount", { count: Wt.length }) }),
                        /* @__PURE__ */ d("span", { children: t("brainShell.loadedFilesOnly") }),
                        /* @__PURE__ */ b(
                          "button",
                          {
                            disabled: Ir,
                            onClick: () => {
                              fo();
                            },
                            children: [
                              /* @__PURE__ */ d(Fo, { size: 15 }),
                              t(Ir ? "brainShell.preparing" : "brainShell.downloadSelected")
                            ]
                          }
                        ),
                        /* @__PURE__ */ d(
                          "button",
                          {
                            title: t("brainShell.moveSelectedFiles"),
                            onClick: () => lt({
                              action: "move-documents",
                              docs: Wt
                            }),
                            children: t("brainShell.moveTo")
                          }
                        ),
                        /* @__PURE__ */ d("button", { onClick: () => st([]), children: t("brainShell.clearSelection") })
                      ] }),
                      G && (et ? /* @__PURE__ */ b(Ye, { children: [
                        /* @__PURE__ */ b("div", { className: "search-method-note", children: [
                          /* @__PURE__ */ d("strong", { children: t(ee ? "brainShell.askSemanticLocalCheck" : Q === "grep" ? "brainShell.searchGrep" : "brainShell.searchSemantic") }),
                          /* @__PURE__ */ d("span", { children: t(ee ? "brainShell.askFindsTheBestPassages" : Q === "grep" ? "brainShell.theseFilesContainMatchingExtracted" : "brainShell.resultsAreRetrievedByMeaning") })
                        ] }),
                        !Ze && !Ht && tw(jt, Q, ee) && /* @__PURE__ */ d("p", { className: "notice", role: "status", children: t("brainShell.noStrongMatchForThis") }),
                        Ht && /* @__PURE__ */ b("p", { className: "notice error", role: "alert", children: [
                          Ht,
                          /* @__PURE__ */ d("button", { onClick: () => rt((_) => _ + 1), children: t("brainShell.retrySearch") })
                        ] }),
                        !Ze && ee && Tt && Et.length > 0 && /* @__PURE__ */ d(
                          nw,
                          {
                            answer: z,
                            matches: Et,
                            onOpen: (_, j) => {
                              ct(_), Ne(_), $t("evidence"), bi((ce) => ({
                                sequence: (ce?.sequence || 0) + 1,
                                document_id: _.document_id,
                                version: _.version,
                                evidence_id: j
                              })), se(!0), X(!0);
                            }
                          }
                        ),
                        Ze && /* @__PURE__ */ d(
                          "div",
                          {
                            className: Tt ? "notice" : "loading",
                            role: "status",
                            children: t(Tt ? "brainShell.refreshingSearchResults" : "brainShell.findingUsefulEvidence")
                          }
                        ),
                        (Tt || !Ze) && (Et.length ? H : !Ht && /* @__PURE__ */ b("div", { className: "empty", children: [
                          /* @__PURE__ */ d("h2", { children: ao.title }),
                          /* @__PURE__ */ d("p", { children: ao.body }),
                          ee && /* @__PURE__ */ d("button", { onClick: () => Be(!1), children: t("brainShell.showRelatedFiles") }),
                          /* @__PURE__ */ d("button", { onClick: Rr, children: t("brainShell.backToBrowsing") }),
                          (u !== void 0 || h) && /* @__PURE__ */ d(
                            "button",
                            {
                              onClick: () => {
                                p(void 0), m(void 0);
                              },
                              children: t("brainShell.clearScope")
                            }
                          )
                        ] }))
                      ] }) : r === "search" ? /* @__PURE__ */ b("div", { className: "empty", children: [
                        /* @__PURE__ */ d(ii, { size: 28, "aria-hidden": "true" }),
                        /* @__PURE__ */ d("h2", { children: t("brainShell.searchAndAsk") }),
                        /* @__PURE__ */ d("p", { children: t("brainShell.typeWhatYouAreLooking") }),
                        /* @__PURE__ */ d("button", { onClick: () => rr.current?.focus(), children: t("brainShell.startTyping") })
                      ] }) : /* @__PURE__ */ b(Ye, { children: [
                        K !== ne || s && !o.documents.length ? /* @__PURE__ */ d("div", { className: "loading", role: "status", children: t(c ? "brainShell.thisFolderCouldNotBe" : "brainShell.loadingYourLibrary") }) : o.documents.length ? /* @__PURE__ */ d(
                          rw,
                          {
                            featured: Bn,
                            selected: me,
                            folders: y ? [] : R,
                            files: H,
                            group: h,
                            onOpen: Lt,
                            onFolder: p
                          }
                        ) : /* @__PURE__ */ b("div", { className: "empty", children: [
                          /* @__PURE__ */ d(mr, { size: 28 }),
                          /* @__PURE__ */ d("h2", { children: t(h ? "brainShell.noFilesMatchTheseFilters" : u !== void 0 ? "brainShell.thisFolderIsEmpty" : "brainShell.yourKnowledgeInOnePlace") }),
                          /* @__PURE__ */ d("p", { children: t(h ? "brainShell.clearTheGroupFilterTo" : "brainShell.importDocumentsToKeepTheir") }),
                          h ? /* @__PURE__ */ d("button", { onClick: () => m(void 0), children: t("brainShell.clearFilters") }) : /* @__PURE__ */ d("button", { onClick: () => Ln.current?.click(), children: t("brainShell.importFiles") })
                        ] }),
                        o.documents.length > 0 && /* @__PURE__ */ b("div", { className: "browse-footer", children: [
                          /* @__PURE__ */ d("span", { children: t("shell.showingOf", { shown: o.documents.length, total: o.total }) }),
                          k.current > 0 && /* @__PURE__ */ d("button", { disabled: s, onClick: () => {
                            bt(!1, !1, !0);
                          }, children: t("brainShell.previousPage") }),
                          o.has_more && /* @__PURE__ */ d(
                            "button",
                            {
                              disabled: s,
                              onClick: () => {
                                bt(!0);
                              },
                              children: t("brainShell.nextPage")
                            }
                          )
                        ] })
                      ] }))
                    ]
                  }
                ),
                me && ie && U && /* @__PURE__ */ d(
                  iw,
                  {
                    doc: me,
                    docs: tt,
                    search: et,
                    group: h,
                    revision: JSON.stringify([
                      o.organization_revision,
                      o.index_revision,
                      o.manual_revision
                    ]),
                    onOpen: Lt
                  }
                ),
                me && /* @__PURE__ */ b(Ye, { children: [
                  ie && /* @__PURE__ */ d(
                    "div",
                    {
                      className: "pane-resizer inspector-resizer",
                      role: "separator",
                      "aria-label": t("brainShell.resizeInspector"),
                      "aria-orientation": "vertical",
                      "aria-valuenow": P,
                      "aria-valuemin": 340,
                      "aria-valuemax": 600,
                      tabIndex: 0,
                      onPointerDown: (_) => sr("inspector", _),
                      onKeyDown: (_) => {
                        ["ArrowLeft", "ArrowRight"].includes(_.key) && (_.preventDefault(), M(
                          (j) => Math.max(
                            340,
                            Math.min(600, j + (_.key === "ArrowLeft" ? 10 : -10))
                          )
                        ));
                      }
                    }
                  ),
                  /* @__PURE__ */ d(
                    Zu,
                    {
                      fallback: ie ? /* @__PURE__ */ d("div", { role: "status", className: "inspector", children: t("brainShell.loadingReader") }) : null,
                      children: /* @__PURE__ */ d(
                        sw,
                        {
                          libraryId: o.library_id,
                          hidden: !ie,
                          expanded: U,
                          onExpand: () => X((_) => !_),
                          doc: me,
                          visibleIds: tt.map((_) => _.document_id),
                          initialTab: Kt,
                          onTabChange: $t,
                          evidenceNavigation: no,
                          onVersion: (_) => Ne((j) => j && { ...j, version: _ }),
                          onMove: (_) => lt({
                            action: "move-documents",
                            docs: [_]
                          }),
                          refreshKey: mn + ":" + o.organization_revision,
                          match: Tt ? Et.find(
                            (_) => _.document_id === me.document_id
                          ) : void 0,
                          evaluate: ee,
                          unavailable: tr,
                          onClose: Dr,
                          onSelect: Lt,
                          onUpdate: uo,
                          onDelete: (_) => Qt({ kind: "document", doc: _ }),
                          open: $e,
                          onOpen: (_) => {
                            _ && (ki.current = document.activeElement), We(_);
                          },
                          onPreviewClose: () => {
                            const _ = ki.current;
                            if (_?.isConnected && _.getClientRects().length) _.focus();
                            else {
                              const j = n?.querySelector(".inspector .open-file");
                              j?.getClientRects().length ? j.focus() : rr.current?.focus();
                            }
                          },
                          link: Xt,
                          onLink: Ue
                        }
                      )
                    }
                  )
                ] })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ d(
          "input",
          {
            className: "sr-only",
            type: "file",
            ref: Ln,
            tabIndex: -1,
            multiple: !0,
            "aria-label": t("brainShell.uploadFiles"),
            onChange: (_) => {
              _i(Array.from(_.target.files || [])), _.target.value = "";
            }
          }
        ),
        /* @__PURE__ */ d(
          "input",
          {
            className: "sr-only",
            type: "file",
            ref: wi,
            tabIndex: -1,
            "aria-label": t("brainShell.updateSelectedFile"),
            onChange: (_) => {
              _.target.files?.[0] && ir.current && _i([_.target.files[0]], ir.current), _.target.value = "";
            }
          }
        ),
        /* @__PURE__ */ d(
          aw,
          {
            target: fn,
            folders: o.folders,
            onClose: () => lt(void 0),
            onDone: async (_) => {
              _.paths && u && (u === _.paths.from || u.startsWith(_.paths.from + " / ")) && p(_.paths.to + u.slice(_.paths.from.length)), await bt(!1, !0), rt((j) => j + 1);
            }
          }
        ),
        /* @__PURE__ */ d(
          ow,
          {
            target: Cr,
            onClose: () => Qt(void 0),
            onDelete: async (_) => {
              _.kind === "document" ? (await Ee("delete-document", {
                document_id: _.doc.document_id,
                expected_version: _.doc.version
              }), un(
                (j) => j.filter((ce) => ce.document_id !== _.doc.document_id)
              ), Dr(), Ne(void 0), st([]), We(!1), ar.forgetDocument(_.doc.document_id)) : await Ee("delete-folder", { folder: _.folder }), rt((j) => j + 1), await bt(!1, !0);
            }
          }
        ),
        /* @__PURE__ */ d(Rb, { open: je, onOpenChange: _e, onOpen: Lt }),
        Fn && /* @__PURE__ */ b("div", { className: "drop-overlay", children: [
          /* @__PURE__ */ d(mr, { size: 36 }),
          /* @__PURE__ */ d("h2", { children: t("brainShell.dropFilesToImport") })
        ] })
      ]
    }
  );
}
const jc = ["library", "search", "focus", "changes", "freshness", "organization", "transfers"];
class uw extends Tp {
  state = { failed: !1 };
  static getDerivedStateFromError() {
    return { failed: !0 };
  }
  componentDidCatch(t, n) {
    console.error(t, n.componentStack);
  }
  render() {
    return this.state.failed ? /* @__PURE__ */ b("div", { className: "empty", role: "alert", children: [
      /* @__PURE__ */ d("h2", { children: this.props.message }),
      /* @__PURE__ */ d("button", { onClick: () => this.setState({ failed: !1 }), children: this.props.retry })
    ] }) : this.props.children;
  }
}
function dw({ children: e }) {
  const t = ve();
  return /* @__PURE__ */ d(uw, { message: t("app.failed"), retry: t("app.retry"), children: e });
}
function e_(e) {
  const { apiBase: t, theme: n, words: r, onNavigate: i, initialView: o = "library", locale: a, logoSrc: s, className: l, style: c } = e;
  Pp(t);
  const [f, u] = F(null), [p, h] = F(jc.includes(o) ? o : "library"), m = ue(o);
  Z(() => {
    m.current !== o && jc.includes(o) && h(o), m.current = o;
  }, [o]);
  const y = ue(i);
  y.current = i;
  const v = Vn((x) => {
    h((w) => (w !== x && queueMicrotask(() => y.current?.(x)), x));
  }, []), g = Yr(() => {
    const x = {};
    for (const [w, k] of Object.entries(n || {}))
      k !== void 0 && (x[w.startsWith("--") ? w : "--" + w] = k);
    return { ...x, ...c };
  }, [n, c]);
  return /* @__PURE__ */ d("div", { ref: u, className: "brain-root" + (l ? " " + l : ""), style: g, lang: a, children: /* @__PURE__ */ d(Xs.Provider, { value: f, children: /* @__PURE__ */ d(Fp, { words: r, locale: a, brandLogoSrc: s, children: f && /* @__PURE__ */ d(dw, { children: /* @__PURE__ */ d(cw, { root: f, view: p, onView: v }) }) }) }) });
}
const t_ = [
  "--accent",
  "--accent-foreground",
  "--accent-hover",
  "--accent-soft",
  "--accent-soft-ink",
  "--border",
  "--border-field",
  "--border-strong",
  "--danger-fill",
  "--danger-ink",
  "--dot",
  "--duration-fast",
  "--error",
  "--error-soft",
  "--evidence",
  "--focus",
  "--font-mono",
  "--font-ui",
  "--highlight",
  "--highlight-soft",
  "--inspector-width",
  "--line-height",
  "--link-muted",
  "--mark-claude",
  "--mark-claude-soft",
  "--mark-codex",
  "--mark-codex-soft",
  "--match",
  "--match-current",
  "--match-ink",
  "--overlay",
  "--page-white",
  "--pane-sticky-top",
  "--preview-font",
  "--preview-ink",
  "--preview-surface",
  "--primary",
  "--primary-foreground",
  "--primary-hover",
  "--radius-card",
  "--radius-control",
  "--radius-dialog",
  "--radius-pill",
  "--radius-sm",
  "--reader-tools-height",
  "--row-height",
  "--selection",
  "--shadow-float",
  "--shadow-tint",
  "--sidebar-width",
  "--space-2xl",
  "--space-2xs",
  "--space-3xs",
  "--space-4xs",
  "--space-lg",
  "--space-md",
  "--space-sm",
  "--space-xl",
  "--space-xs",
  "--success",
  "--surface",
  "--surface-frame",
  "--surface-raised",
  "--surface-sidebar",
  "--surface-subtle",
  "--text",
  "--text-2xl",
  "--text-lg",
  "--text-md",
  "--text-secondary",
  "--text-sm",
  "--text-ui",
  "--text-xl",
  "--toolbar-height",
  "--tracking-display",
  "--warning"
];
function fw(e, t) {
  const n = {};
  return (e[e.length - 1] === "" ? [...e, ""] : e).join(
    (n.padRight ? " " : "") + "," + (n.padLeft === !1 ? "" : " ")
  ).trim();
}
const hw = /^[$_\p{ID_Start}][$_\u{200C}\u{200D}\p{ID_Continue}]*$/u, pw = /^[$_\p{ID_Start}][-$_\u{200C}\u{200D}\p{ID_Continue}]*$/u, mw = {};
function Hc(e, t) {
  return (mw.jsx ? pw : hw).test(e);
}
const gw = /[ \t\n\f\r]/g;
function yw(e) {
  return typeof e == "object" ? e.type === "text" ? $c(e.value) : !1 : $c(e);
}
function $c(e) {
  return e.replace(gw, "") === "";
}
class Zi {
  /**
   * @param {SchemaType['property']} property
   *   Property.
   * @param {SchemaType['normal']} normal
   *   Normal.
   * @param {Space | undefined} [space]
   *   Space.
   * @returns
   *   Schema.
   */
  constructor(t, n, r) {
    this.normal = n, this.property = t, r && (this.space = r);
  }
}
Zi.prototype.normal = {};
Zi.prototype.property = {};
Zi.prototype.space = void 0;
function dh(e, t) {
  const n = {}, r = {};
  for (const i of e)
    Object.assign(n, i.property), Object.assign(r, i.normal);
  return new Zi(n, r, t);
}
function Ds(e) {
  return e.toLowerCase();
}
class Ct {
  /**
   * @param {string} property
   *   Property.
   * @param {string} attribute
   *   Attribute.
   * @returns
   *   Info.
   */
  constructor(t, n) {
    this.attribute = n, this.property = t;
  }
}
Ct.prototype.attribute = "";
Ct.prototype.booleanish = !1;
Ct.prototype.boolean = !1;
Ct.prototype.commaOrSpaceSeparated = !1;
Ct.prototype.commaSeparated = !1;
Ct.prototype.defined = !1;
Ct.prototype.mustUseProperty = !1;
Ct.prototype.number = !1;
Ct.prototype.overloadedBoolean = !1;
Ct.prototype.property = "";
Ct.prototype.spaceSeparated = !1;
Ct.prototype.space = void 0;
let vw = 0;
const fe = Sr(), Ge = Sr(), Rs = Sr(), Y = Sr(), De = Sr(), pr = Sr(), Pt = Sr();
function Sr() {
  return 2 ** ++vw;
}
const Os = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  boolean: fe,
  booleanish: Ge,
  commaOrSpaceSeparated: Pt,
  commaSeparated: pr,
  number: Y,
  overloadedBoolean: Rs,
  spaceSeparated: De
}, Symbol.toStringTag, { value: "Module" })), za = (
  /** @type {ReadonlyArray<keyof typeof types>} */
  Object.keys(Os)
);
class Cl extends Ct {
  /**
   * @constructor
   * @param {string} property
   *   Property.
   * @param {string} attribute
   *   Attribute.
   * @param {number | null | undefined} [mask]
   *   Mask.
   * @param {Space | undefined} [space]
   *   Space.
   * @returns
   *   Info.
   */
  constructor(t, n, r, i) {
    let o = -1;
    if (super(t, n), Wc(this, "space", i), typeof r == "number")
      for (; ++o < za.length; ) {
        const a = za[o];
        Wc(this, za[o], (r & Os[a]) === Os[a]);
      }
  }
}
Cl.prototype.defined = !0;
function Wc(e, t, n) {
  n && (e[t] = n);
}
function gi(e) {
  const t = {}, n = {};
  for (const [r, i] of Object.entries(e.properties)) {
    const o = new Cl(
      r,
      e.transform(e.attributes || {}, r),
      i,
      e.space
    );
    e.mustUseProperty && e.mustUseProperty.includes(r) && (o.mustUseProperty = !0), t[r] = o, n[Ds(r)] = r, n[Ds(o.attribute)] = r;
  }
  return new Zi(t, n, e.space);
}
const fh = gi({
  properties: {
    ariaActiveDescendant: null,
    ariaAtomic: Ge,
    ariaAutoComplete: null,
    ariaBusy: Ge,
    ariaChecked: Ge,
    ariaColCount: Y,
    ariaColIndex: Y,
    ariaColSpan: Y,
    ariaControls: De,
    ariaCurrent: null,
    ariaDescribedBy: De,
    ariaDetails: null,
    ariaDisabled: Ge,
    ariaDropEffect: De,
    ariaErrorMessage: null,
    ariaExpanded: Ge,
    ariaFlowTo: De,
    ariaGrabbed: Ge,
    ariaHasPopup: null,
    ariaHidden: Ge,
    ariaInvalid: null,
    ariaKeyShortcuts: null,
    ariaLabel: null,
    ariaLabelledBy: De,
    ariaLevel: Y,
    ariaLive: null,
    ariaModal: Ge,
    ariaMultiLine: Ge,
    ariaMultiSelectable: Ge,
    ariaOrientation: null,
    ariaOwns: De,
    ariaPlaceholder: null,
    ariaPosInSet: Y,
    ariaPressed: Ge,
    ariaReadOnly: Ge,
    ariaRelevant: null,
    ariaRequired: Ge,
    ariaRoleDescription: De,
    ariaRowCount: Y,
    ariaRowIndex: Y,
    ariaRowSpan: Y,
    ariaSelected: Ge,
    ariaSetSize: Y,
    ariaSort: null,
    ariaValueMax: Y,
    ariaValueMin: Y,
    ariaValueNow: Y,
    ariaValueText: null,
    role: null
  },
  transform(e, t) {
    return t === "role" ? t : "aria-" + t.slice(4).toLowerCase();
  }
});
function hh(e, t) {
  return t in e ? e[t] : t;
}
function ph(e, t) {
  return hh(e, t.toLowerCase());
}
const bw = gi({
  attributes: {
    acceptcharset: "accept-charset",
    classname: "class",
    htmlfor: "for",
    httpequiv: "http-equiv"
  },
  mustUseProperty: ["checked", "multiple", "muted", "selected"],
  properties: {
    // Standard Properties.
    abbr: null,
    accept: pr,
    acceptCharset: De,
    accessKey: De,
    action: null,
    allow: null,
    allowFullScreen: fe,
    allowPaymentRequest: fe,
    allowUserMedia: fe,
    alpha: fe,
    alt: null,
    as: null,
    async: fe,
    autoCapitalize: null,
    autoComplete: De,
    autoFocus: fe,
    autoPlay: fe,
    blocking: De,
    capture: null,
    charSet: null,
    checked: fe,
    cite: null,
    className: De,
    closedBy: null,
    colorSpace: null,
    cols: Y,
    colSpan: Y,
    command: null,
    commandFor: null,
    content: null,
    contentEditable: Ge,
    controls: fe,
    controlsList: De,
    coords: Y | pr,
    crossOrigin: null,
    data: null,
    dateTime: null,
    decoding: null,
    default: fe,
    defer: fe,
    dir: null,
    dirName: null,
    disabled: fe,
    download: Rs,
    draggable: Ge,
    encType: null,
    enterKeyHint: null,
    fetchPriority: null,
    form: null,
    formAction: null,
    formEncType: null,
    formMethod: null,
    formNoValidate: fe,
    formTarget: null,
    headers: De,
    height: Y,
    hidden: Rs,
    high: Y,
    href: null,
    hrefLang: null,
    htmlFor: De,
    httpEquiv: De,
    id: null,
    imageSizes: null,
    imageSrcSet: null,
    inert: fe,
    inputMode: null,
    integrity: null,
    is: null,
    isMap: fe,
    itemId: null,
    itemProp: De,
    itemRef: De,
    itemScope: fe,
    itemType: De,
    kind: null,
    label: null,
    lang: null,
    language: null,
    list: null,
    loading: null,
    loop: fe,
    low: Y,
    manifest: null,
    max: null,
    maxLength: Y,
    media: null,
    method: null,
    min: null,
    minLength: Y,
    multiple: fe,
    muted: fe,
    name: null,
    nonce: null,
    noModule: fe,
    noValidate: fe,
    onAbort: null,
    onAfterPrint: null,
    onAuxClick: null,
    onBeforeMatch: null,
    onBeforePrint: null,
    onBeforeToggle: null,
    onBeforeUnload: null,
    onBlur: null,
    onCancel: null,
    onCanPlay: null,
    onCanPlayThrough: null,
    onChange: null,
    onClick: null,
    onClose: null,
    onContextLost: null,
    onContextMenu: null,
    onContextRestored: null,
    onCopy: null,
    onCueChange: null,
    onCut: null,
    onDblClick: null,
    onDrag: null,
    onDragEnd: null,
    onDragEnter: null,
    onDragExit: null,
    onDragLeave: null,
    onDragOver: null,
    onDragStart: null,
    onDrop: null,
    onDurationChange: null,
    onEmptied: null,
    onEnded: null,
    onError: null,
    onFocus: null,
    onFormData: null,
    onHashChange: null,
    onInput: null,
    onInvalid: null,
    onKeyDown: null,
    onKeyPress: null,
    onKeyUp: null,
    onLanguageChange: null,
    onLoad: null,
    onLoadedData: null,
    onLoadedMetadata: null,
    onLoadEnd: null,
    onLoadStart: null,
    onMessage: null,
    onMessageError: null,
    onMouseDown: null,
    onMouseEnter: null,
    onMouseLeave: null,
    onMouseMove: null,
    onMouseOut: null,
    onMouseOver: null,
    onMouseUp: null,
    onOffline: null,
    onOnline: null,
    onPageHide: null,
    onPageShow: null,
    onPaste: null,
    onPause: null,
    onPlay: null,
    onPlaying: null,
    onPopState: null,
    onProgress: null,
    onRateChange: null,
    onRejectionHandled: null,
    onReset: null,
    onResize: null,
    onScroll: null,
    onScrollEnd: null,
    onSecurityPolicyViolation: null,
    onSeeked: null,
    onSeeking: null,
    onSelect: null,
    onSlotChange: null,
    onStalled: null,
    onStorage: null,
    onSubmit: null,
    onSuspend: null,
    onTimeUpdate: null,
    onToggle: null,
    onUnhandledRejection: null,
    onUnload: null,
    onVolumeChange: null,
    onWaiting: null,
    onWheel: null,
    open: fe,
    optimum: Y,
    pattern: null,
    ping: De,
    placeholder: null,
    playsInline: fe,
    popover: null,
    popoverTarget: null,
    popoverTargetAction: null,
    poster: null,
    preload: null,
    readOnly: fe,
    referrerPolicy: null,
    rel: De,
    required: fe,
    reversed: fe,
    rows: Y,
    rowSpan: Y,
    sandbox: De,
    scope: null,
    scoped: fe,
    seamless: fe,
    selected: fe,
    shadowRootClonable: fe,
    shadowRootCustomElementRegistry: fe,
    shadowRootDelegatesFocus: fe,
    shadowRootMode: null,
    shadowRootSerializable: fe,
    shape: null,
    size: Y,
    sizes: null,
    slot: null,
    span: Y,
    spellCheck: Ge,
    src: null,
    srcDoc: null,
    srcLang: null,
    srcSet: null,
    start: Y,
    step: null,
    style: null,
    tabIndex: Y,
    target: null,
    title: null,
    translate: null,
    type: null,
    typeMustMatch: fe,
    useMap: null,
    value: Ge,
    width: Y,
    wrap: null,
    writingSuggestions: null,
    // Legacy.
    // See: https://html.spec.whatwg.org/#other-elements,-attributes-and-apis
    align: null,
    // Several. Use CSS `text-align` instead,
    aLink: null,
    // `<body>`. Use CSS `a:active {color}` instead
    archive: De,
    // `<object>`. List of URIs to archives
    axis: null,
    // `<td>` and `<th>`. Use `scope` on `<th>`
    background: null,
    // `<body>`. Use CSS `background-image` instead
    bgColor: null,
    // `<body>` and table elements. Use CSS `background-color` instead
    border: Y,
    // `<table>`. Use CSS `border-width` instead,
    borderColor: null,
    // `<table>`. Use CSS `border-color` instead,
    bottomMargin: Y,
    // `<body>`
    cellPadding: null,
    // `<table>`
    cellSpacing: null,
    // `<table>`
    char: null,
    // Several table elements. When `align=char`, sets the character to align on
    charOff: null,
    // Several table elements. When `char`, offsets the alignment
    classId: null,
    // `<object>`
    clear: null,
    // `<br>`. Use CSS `clear` instead
    code: null,
    // `<object>`
    codeBase: null,
    // `<object>`
    codeType: null,
    // `<object>`
    color: null,
    // `<font>` and `<hr>`. Use CSS instead
    compact: fe,
    // Lists. Use CSS to reduce space between items instead
    declare: fe,
    // `<object>`
    event: null,
    // `<script>`
    face: null,
    // `<font>`. Use CSS instead
    frame: null,
    // `<table>`
    frameBorder: null,
    // `<iframe>`. Use CSS `border` instead
    hSpace: Y,
    // `<img>` and `<object>`
    leftMargin: Y,
    // `<body>`
    link: null,
    // `<body>`. Use CSS `a:link {color: *}` instead
    longDesc: null,
    // `<frame>`, `<iframe>`, and `<img>`. Use an `<a>`
    lowSrc: null,
    // `<img>`. Use a `<picture>`
    marginHeight: Y,
    // `<body>`
    marginWidth: Y,
    // `<body>`
    noResize: fe,
    // `<frame>`
    noHref: fe,
    // `<area>`. Use no href instead of an explicit `nohref`
    noShade: fe,
    // `<hr>`. Use background-color and height instead of borders
    noWrap: fe,
    // `<td>` and `<th>`
    object: null,
    // `<applet>`
    profile: null,
    // `<head>`
    prompt: null,
    // `<isindex>`
    rev: null,
    // `<link>`
    rightMargin: Y,
    // `<body>`
    rules: null,
    // `<table>`
    scheme: null,
    // `<meta>`
    scrolling: Ge,
    // `<frame>`. Use overflow in the child context
    standby: null,
    // `<object>`
    summary: null,
    // `<table>`
    text: null,
    // `<body>`. Use CSS `color` instead
    topMargin: Y,
    // `<body>`
    valueType: null,
    // `<param>`
    version: null,
    // `<html>`. Use a doctype.
    vAlign: null,
    // Several. Use CSS `vertical-align` instead
    vLink: null,
    // `<body>`. Use CSS `a:visited {color}` instead
    vSpace: Y,
    // `<img>` and `<object>`
    // Non-standard Properties.
    allowTransparency: null,
    autoCorrect: null,
    autoSave: null,
    credentialless: fe,
    disablePictureInPicture: fe,
    disableRemotePlayback: fe,
    exportParts: pr,
    part: De,
    prefix: null,
    property: null,
    results: Y,
    security: null,
    unselectable: null
  },
  space: "html",
  transform: ph
}), ww = gi({
  attributes: {
    accentHeight: "accent-height",
    alignmentBaseline: "alignment-baseline",
    arabicForm: "arabic-form",
    baselineShift: "baseline-shift",
    capHeight: "cap-height",
    className: "class",
    clipPath: "clip-path",
    clipRule: "clip-rule",
    colorInterpolation: "color-interpolation",
    colorInterpolationFilters: "color-interpolation-filters",
    colorProfile: "color-profile",
    colorRendering: "color-rendering",
    crossOrigin: "crossorigin",
    dataType: "datatype",
    dominantBaseline: "dominant-baseline",
    enableBackground: "enable-background",
    fillOpacity: "fill-opacity",
    fillRule: "fill-rule",
    floodColor: "flood-color",
    floodOpacity: "flood-opacity",
    fontFamily: "font-family",
    fontSize: "font-size",
    fontSizeAdjust: "font-size-adjust",
    fontStretch: "font-stretch",
    fontStyle: "font-style",
    fontVariant: "font-variant",
    fontWeight: "font-weight",
    glyphName: "glyph-name",
    glyphOrientationHorizontal: "glyph-orientation-horizontal",
    glyphOrientationVertical: "glyph-orientation-vertical",
    hrefLang: "hreflang",
    horizAdvX: "horiz-adv-x",
    horizOriginX: "horiz-origin-x",
    horizOriginY: "horiz-origin-y",
    imageRendering: "image-rendering",
    letterSpacing: "letter-spacing",
    lightingColor: "lighting-color",
    markerEnd: "marker-end",
    markerMid: "marker-mid",
    markerStart: "marker-start",
    maskType: "mask-type",
    navDown: "nav-down",
    navDownLeft: "nav-down-left",
    navDownRight: "nav-down-right",
    navLeft: "nav-left",
    navNext: "nav-next",
    navPrev: "nav-prev",
    navRight: "nav-right",
    navUp: "nav-up",
    navUpLeft: "nav-up-left",
    navUpRight: "nav-up-right",
    onAbort: "onabort",
    onActivate: "onactivate",
    onAfterPrint: "onafterprint",
    onBeforePrint: "onbeforeprint",
    onBegin: "onbegin",
    onCancel: "oncancel",
    onCanPlay: "oncanplay",
    onCanPlayThrough: "oncanplaythrough",
    onChange: "onchange",
    onClick: "onclick",
    onClose: "onclose",
    onCopy: "oncopy",
    onCueChange: "oncuechange",
    onCut: "oncut",
    onDblClick: "ondblclick",
    onDrag: "ondrag",
    onDragEnd: "ondragend",
    onDragEnter: "ondragenter",
    onDragExit: "ondragexit",
    onDragLeave: "ondragleave",
    onDragOver: "ondragover",
    onDragStart: "ondragstart",
    onDrop: "ondrop",
    onDurationChange: "ondurationchange",
    onEmptied: "onemptied",
    onEnd: "onend",
    onEnded: "onended",
    onError: "onerror",
    onFocus: "onfocus",
    onFocusIn: "onfocusin",
    onFocusOut: "onfocusout",
    onHashChange: "onhashchange",
    onInput: "oninput",
    onInvalid: "oninvalid",
    onKeyDown: "onkeydown",
    onKeyPress: "onkeypress",
    onKeyUp: "onkeyup",
    onLoad: "onload",
    onLoadedData: "onloadeddata",
    onLoadedMetadata: "onloadedmetadata",
    onLoadStart: "onloadstart",
    onMessage: "onmessage",
    onMouseDown: "onmousedown",
    onMouseEnter: "onmouseenter",
    onMouseLeave: "onmouseleave",
    onMouseMove: "onmousemove",
    onMouseOut: "onmouseout",
    onMouseOver: "onmouseover",
    onMouseUp: "onmouseup",
    onMouseWheel: "onmousewheel",
    onOffline: "onoffline",
    onOnline: "ononline",
    onPageHide: "onpagehide",
    onPageShow: "onpageshow",
    onPaste: "onpaste",
    onPause: "onpause",
    onPlay: "onplay",
    onPlaying: "onplaying",
    onPopState: "onpopstate",
    onProgress: "onprogress",
    onRateChange: "onratechange",
    onRepeat: "onrepeat",
    onReset: "onreset",
    onResize: "onresize",
    onScroll: "onscroll",
    onSeeked: "onseeked",
    onSeeking: "onseeking",
    onSelect: "onselect",
    onShow: "onshow",
    onStalled: "onstalled",
    onStorage: "onstorage",
    onSubmit: "onsubmit",
    onSuspend: "onsuspend",
    onTimeUpdate: "ontimeupdate",
    onToggle: "ontoggle",
    onUnload: "onunload",
    onVolumeChange: "onvolumechange",
    onWaiting: "onwaiting",
    onZoom: "onzoom",
    overlinePosition: "overline-position",
    overlineThickness: "overline-thickness",
    paintOrder: "paint-order",
    panose1: "panose-1",
    pointerEvents: "pointer-events",
    referrerPolicy: "referrerpolicy",
    renderingIntent: "rendering-intent",
    shapeRendering: "shape-rendering",
    stopColor: "stop-color",
    stopOpacity: "stop-opacity",
    strikethroughPosition: "strikethrough-position",
    strikethroughThickness: "strikethrough-thickness",
    strokeDashArray: "stroke-dasharray",
    strokeDashOffset: "stroke-dashoffset",
    strokeLineCap: "stroke-linecap",
    strokeLineJoin: "stroke-linejoin",
    strokeMiterLimit: "stroke-miterlimit",
    strokeOpacity: "stroke-opacity",
    strokeWidth: "stroke-width",
    tabIndex: "tabindex",
    textAnchor: "text-anchor",
    textDecoration: "text-decoration",
    textRendering: "text-rendering",
    transformOrigin: "transform-origin",
    typeOf: "typeof",
    underlinePosition: "underline-position",
    underlineThickness: "underline-thickness",
    unicodeBidi: "unicode-bidi",
    unicodeRange: "unicode-range",
    unitsPerEm: "units-per-em",
    vAlphabetic: "v-alphabetic",
    vHanging: "v-hanging",
    vIdeographic: "v-ideographic",
    vMathematical: "v-mathematical",
    vectorEffect: "vector-effect",
    vertAdvY: "vert-adv-y",
    vertOriginX: "vert-origin-x",
    vertOriginY: "vert-origin-y",
    wordSpacing: "word-spacing",
    writingMode: "writing-mode",
    xHeight: "x-height",
    // These were camelcased in Tiny. Now lowercased in SVG 2
    playbackOrder: "playbackorder",
    timelineBegin: "timelinebegin"
  },
  properties: {
    about: Pt,
    accentHeight: Y,
    accumulate: null,
    additive: null,
    alignmentBaseline: null,
    alphabetic: Y,
    amplitude: Y,
    arabicForm: null,
    ascent: Y,
    attributeName: null,
    attributeType: null,
    azimuth: Y,
    bandwidth: null,
    baselineShift: null,
    baseFrequency: null,
    baseProfile: null,
    bbox: null,
    begin: null,
    bias: Y,
    by: null,
    calcMode: null,
    capHeight: Y,
    className: De,
    clip: null,
    clipPath: null,
    clipPathUnits: null,
    clipRule: null,
    color: null,
    colorInterpolation: null,
    colorInterpolationFilters: null,
    colorProfile: null,
    colorRendering: null,
    content: null,
    contentScriptType: null,
    contentStyleType: null,
    crossOrigin: null,
    cursor: null,
    cx: null,
    cy: null,
    d: null,
    dataType: null,
    defaultAction: null,
    descent: Y,
    diffuseConstant: Y,
    direction: null,
    display: null,
    dur: null,
    divisor: Y,
    dominantBaseline: null,
    download: fe,
    dx: null,
    dy: null,
    edgeMode: null,
    editable: null,
    elevation: Y,
    enableBackground: null,
    end: null,
    event: null,
    exponent: Y,
    externalResourcesRequired: null,
    fill: null,
    fillOpacity: Y,
    fillRule: null,
    filter: null,
    filterRes: null,
    filterUnits: null,
    floodColor: null,
    floodOpacity: null,
    focusable: null,
    focusHighlight: null,
    fontFamily: null,
    fontSize: null,
    fontSizeAdjust: null,
    fontStretch: null,
    fontStyle: null,
    fontVariant: null,
    fontWeight: null,
    format: null,
    fr: null,
    from: null,
    fx: null,
    fy: null,
    g1: pr,
    g2: pr,
    glyphName: pr,
    glyphOrientationHorizontal: null,
    glyphOrientationVertical: null,
    glyphRef: null,
    gradientTransform: null,
    gradientUnits: null,
    handler: null,
    hanging: Y,
    hatchContentUnits: null,
    hatchUnits: null,
    height: null,
    href: null,
    hrefLang: null,
    horizAdvX: Y,
    horizOriginX: Y,
    horizOriginY: Y,
    id: null,
    ideographic: Y,
    imageRendering: null,
    initialVisibility: null,
    in: null,
    in2: null,
    intercept: Y,
    k: Y,
    k1: Y,
    k2: Y,
    k3: Y,
    k4: Y,
    kernelMatrix: Pt,
    kernelUnitLength: null,
    keyPoints: null,
    // SEMI_COLON_SEPARATED
    keySplines: null,
    // SEMI_COLON_SEPARATED
    keyTimes: null,
    // SEMI_COLON_SEPARATED
    kerning: null,
    lang: null,
    lengthAdjust: null,
    letterSpacing: null,
    lightingColor: null,
    limitingConeAngle: Y,
    local: null,
    markerEnd: null,
    markerMid: null,
    markerStart: null,
    markerHeight: null,
    markerUnits: null,
    markerWidth: null,
    mask: null,
    maskContentUnits: null,
    maskType: null,
    maskUnits: null,
    mathematical: null,
    max: null,
    media: null,
    mediaCharacterEncoding: null,
    mediaContentEncodings: null,
    mediaSize: Y,
    mediaTime: null,
    method: null,
    min: null,
    mode: null,
    name: null,
    navDown: null,
    navDownLeft: null,
    navDownRight: null,
    navLeft: null,
    navNext: null,
    navPrev: null,
    navRight: null,
    navUp: null,
    navUpLeft: null,
    navUpRight: null,
    numOctaves: null,
    observer: null,
    offset: null,
    onAbort: null,
    onActivate: null,
    onAfterPrint: null,
    onBeforePrint: null,
    onBegin: null,
    onCancel: null,
    onCanPlay: null,
    onCanPlayThrough: null,
    onChange: null,
    onClick: null,
    onClose: null,
    onCopy: null,
    onCueChange: null,
    onCut: null,
    onDblClick: null,
    onDrag: null,
    onDragEnd: null,
    onDragEnter: null,
    onDragExit: null,
    onDragLeave: null,
    onDragOver: null,
    onDragStart: null,
    onDrop: null,
    onDurationChange: null,
    onEmptied: null,
    onEnd: null,
    onEnded: null,
    onError: null,
    onFocus: null,
    onFocusIn: null,
    onFocusOut: null,
    onHashChange: null,
    onInput: null,
    onInvalid: null,
    onKeyDown: null,
    onKeyPress: null,
    onKeyUp: null,
    onLoad: null,
    onLoadedData: null,
    onLoadedMetadata: null,
    onLoadStart: null,
    onMessage: null,
    onMouseDown: null,
    onMouseEnter: null,
    onMouseLeave: null,
    onMouseMove: null,
    onMouseOut: null,
    onMouseOver: null,
    onMouseUp: null,
    onMouseWheel: null,
    onOffline: null,
    onOnline: null,
    onPageHide: null,
    onPageShow: null,
    onPaste: null,
    onPause: null,
    onPlay: null,
    onPlaying: null,
    onPopState: null,
    onProgress: null,
    onRateChange: null,
    onRepeat: null,
    onReset: null,
    onResize: null,
    onScroll: null,
    onSeeked: null,
    onSeeking: null,
    onSelect: null,
    onShow: null,
    onStalled: null,
    onStorage: null,
    onSubmit: null,
    onSuspend: null,
    onTimeUpdate: null,
    onToggle: null,
    onUnload: null,
    onVolumeChange: null,
    onWaiting: null,
    onZoom: null,
    opacity: null,
    operator: null,
    order: null,
    orient: null,
    orientation: null,
    origin: null,
    overflow: null,
    overlay: null,
    overlinePosition: Y,
    overlineThickness: Y,
    paintOrder: null,
    panose1: null,
    path: null,
    pathLength: Y,
    patternContentUnits: null,
    patternTransform: null,
    patternUnits: null,
    phase: null,
    ping: De,
    pitch: null,
    playbackOrder: null,
    pointerEvents: null,
    points: null,
    pointsAtX: Y,
    pointsAtY: Y,
    pointsAtZ: Y,
    preserveAlpha: null,
    preserveAspectRatio: null,
    primitiveUnits: null,
    propagate: null,
    property: Pt,
    r: null,
    radius: null,
    referrerPolicy: null,
    refX: null,
    refY: null,
    rel: Pt,
    rev: Pt,
    renderingIntent: null,
    repeatCount: null,
    repeatDur: null,
    requiredExtensions: Pt,
    requiredFeatures: Pt,
    requiredFonts: Pt,
    requiredFormats: Pt,
    resource: null,
    restart: null,
    result: null,
    rotate: null,
    rx: null,
    ry: null,
    scale: null,
    seed: null,
    shapeRendering: null,
    side: null,
    slope: null,
    snapshotTime: null,
    specularConstant: Y,
    specularExponent: Y,
    spreadMethod: null,
    spacing: null,
    startOffset: null,
    stdDeviation: null,
    stemh: null,
    stemv: null,
    stitchTiles: null,
    stopColor: null,
    stopOpacity: null,
    strikethroughPosition: Y,
    strikethroughThickness: Y,
    string: null,
    stroke: null,
    strokeDashArray: Pt,
    strokeDashOffset: null,
    strokeLineCap: null,
    strokeLineJoin: null,
    strokeMiterLimit: Y,
    strokeOpacity: Y,
    strokeWidth: null,
    style: null,
    surfaceScale: Y,
    syncBehavior: null,
    syncBehaviorDefault: null,
    syncMaster: null,
    syncTolerance: null,
    syncToleranceDefault: null,
    systemLanguage: Pt,
    tabIndex: Y,
    tableValues: null,
    target: null,
    targetX: Y,
    targetY: Y,
    textAnchor: null,
    textDecoration: null,
    textRendering: null,
    textLength: null,
    timelineBegin: null,
    title: null,
    transformBehavior: null,
    type: null,
    typeOf: Pt,
    to: null,
    transform: null,
    transformOrigin: null,
    u1: null,
    u2: null,
    underlinePosition: Y,
    underlineThickness: Y,
    unicode: null,
    unicodeBidi: null,
    unicodeRange: null,
    unitsPerEm: Y,
    values: null,
    vAlphabetic: Y,
    vMathematical: Y,
    vectorEffect: null,
    vHanging: Y,
    vIdeographic: Y,
    version: null,
    vertAdvY: Y,
    vertOriginX: Y,
    vertOriginY: Y,
    viewBox: null,
    viewTarget: null,
    visibility: null,
    width: null,
    widths: null,
    wordSpacing: null,
    writingMode: null,
    x: null,
    x1: null,
    x2: null,
    xChannelSelector: null,
    xHeight: Y,
    y: null,
    y1: null,
    y2: null,
    yChannelSelector: null,
    z: null,
    zoomAndPan: null
  },
  space: "svg",
  transform: hh
}), mh = gi({
  properties: {
    xLinkActuate: null,
    xLinkArcRole: null,
    xLinkHref: null,
    xLinkRole: null,
    xLinkShow: null,
    xLinkTitle: null,
    xLinkType: null
  },
  space: "xlink",
  transform(e, t) {
    return "xlink:" + t.slice(5).toLowerCase();
  }
}), gh = gi({
  attributes: { xmlnsxlink: "xmlns:xlink" },
  properties: { xmlnsXLink: null, xmlns: null },
  space: "xmlns",
  transform: ph
}), yh = gi({
  properties: { xmlBase: null, xmlLang: null, xmlSpace: null },
  space: "xml",
  transform(e, t) {
    return "xml:" + t.slice(3).toLowerCase();
  }
}), xw = {
  classId: "classID",
  dataType: "datatype",
  itemId: "itemID",
  strokeDashArray: "strokeDasharray",
  strokeDashOffset: "strokeDashoffset",
  strokeLineCap: "strokeLinecap",
  strokeLineJoin: "strokeLinejoin",
  strokeMiterLimit: "strokeMiterlimit",
  typeOf: "typeof",
  xLinkActuate: "xlinkActuate",
  xLinkArcRole: "xlinkArcrole",
  xLinkHref: "xlinkHref",
  xLinkRole: "xlinkRole",
  xLinkShow: "xlinkShow",
  xLinkTitle: "xlinkTitle",
  xLinkType: "xlinkType",
  xmlnsXLink: "xmlnsXlink"
}, kw = /[A-Z]/g, Vc = /-[a-z]/g, Sw = /^data[-\w.:]+$/i;
function Cw(e, t) {
  const n = Ds(t);
  let r = t, i = Ct;
  if (n in e.normal)
    return e.property[e.normal[n]];
  if (n.length > 4 && n.slice(0, 4) === "data" && Sw.test(t)) {
    if (t.charAt(4) === "-") {
      const o = t.slice(5).replace(Vc, _w);
      r = "data" + o.charAt(0).toUpperCase() + o.slice(1);
    } else {
      const o = t.slice(4);
      if (!Vc.test(o)) {
        let a = o.replace(kw, Iw);
        a.charAt(0) !== "-" && (a = "-" + a), t = "data" + a;
      }
    }
    i = Cl;
  }
  return new i(r, t);
}
function Iw(e) {
  return "-" + e.toLowerCase();
}
function _w(e) {
  return e.charAt(1).toUpperCase();
}
const Ew = dh([fh, bw, mh, gh, yh], "html"), Il = dh([fh, ww, mh, gh, yh], "svg");
function Tw(e) {
  return e.join(" ").trim();
}
function vh(e) {
  return e && e.__esModule && Object.prototype.hasOwnProperty.call(e, "default") ? e.default : e;
}
var $r = {}, Ba, qc;
function Aw() {
  if (qc) return Ba;
  qc = 1;
  var e = /\/\*[^*]*\*+([^/*][^*]*\*+)*\//g, t = /\n/g, n = /^\s*/, r = /^(\*?[-#/*\\\w]+(\[[0-9a-z_-]+\])?)\s*/, i = /^:\s*/, o = /^((?:'(?:\\'|.)*?'|"(?:\\"|.)*?"|\([^)]*?\)|[^};])+)/, a = /^[;\s]*/, s = /^\s+|\s+$/g, l = `
`, c = "/", f = "*", u = "", p = "comment", h = "declaration";
  function m(v, g) {
    if (typeof v != "string")
      throw new TypeError("First argument must be a string");
    if (!v) return [];
    g = g || {};
    var x = 1, w = 1;
    function k($) {
      var U = $.match(t);
      U && (x += U.length);
      var X = $.lastIndexOf(l);
      w = ~X ? $.length - X : w + $.length;
    }
    function A() {
      var $ = { line: x, column: w };
      return function(U) {
        return U.position = new I($), B(), U;
      };
    }
    function I($) {
      this.start = $, this.end = { line: x, column: w }, this.source = g.source;
    }
    I.prototype.content = v;
    function D($) {
      var U = new Error(
        g.source + ":" + x + ":" + w + ": " + $
      );
      if (U.reason = $, U.filename = g.source, U.line = x, U.column = w, U.source = v, !g.silent) throw U;
    }
    function L($) {
      var U = $.exec(v);
      if (U) {
        var X = U[0];
        return k(X), v = v.slice(X.length), U;
      }
    }
    function B() {
      L(n);
    }
    function N($) {
      var U;
      for ($ = $ || []; U = P(); )
        U !== !1 && $.push(U);
      return $;
    }
    function P() {
      var $ = A();
      if (!(c != v.charAt(0) || f != v.charAt(1))) {
        for (var U = 2; u != v.charAt(U) && (f != v.charAt(U) || c != v.charAt(U + 1)); )
          ++U;
        if (U += 2, u === v.charAt(U - 1))
          return D("End of comment missing");
        var X = v.slice(2, U - 2);
        return w += 2, k(X), v = v.slice(U), w += 2, $({
          type: p,
          comment: X
        });
      }
    }
    function M() {
      var $ = A(), U = L(r);
      if (U) {
        if (P(), !L(i)) return D("property missing ':'");
        var X = L(o), J = $({
          type: h,
          property: y(U[0].replace(e, u)),
          value: X ? y(X[0].replace(e, u)) : u
        });
        return L(a), J;
      }
    }
    function W() {
      var $ = [];
      N($);
      for (var U; U = M(); )
        U !== !1 && ($.push(U), N($));
      return $;
    }
    return B(), W();
  }
  function y(v) {
    return v ? v.replace(s, u) : u;
  }
  return Ba = m, Ba;
}
var Gc;
function Nw() {
  if (Gc) return $r;
  Gc = 1;
  var e = $r && $r.__importDefault || function(r) {
    return r && r.__esModule ? r : { default: r };
  };
  Object.defineProperty($r, "__esModule", { value: !0 }), $r.default = n;
  const t = e(Aw());
  function n(r, i) {
    let o = null;
    if (!r || typeof r != "string")
      return o;
    const a = (0, t.default)(r), s = typeof i == "function";
    return a.forEach((l) => {
      if (l.type !== "declaration")
        return;
      const { property: c, value: f } = l;
      s ? i(c, f, l) : f && (o = o || {}, o[c] = f);
    }), o;
  }
  return $r;
}
var Ti = {}, Yc;
function Pw() {
  if (Yc) return Ti;
  Yc = 1, Object.defineProperty(Ti, "__esModule", { value: !0 }), Ti.camelCase = void 0;
  var e = /^--[a-zA-Z0-9_-]+$/, t = /-([a-z])/g, n = /^[^-]+$/, r = /^-(webkit|moz|ms|o|khtml)-/, i = /^-(ms)-/, o = function(c) {
    return !c || n.test(c) || e.test(c);
  }, a = function(c, f) {
    return f.toUpperCase();
  }, s = function(c, f) {
    return "".concat(f, "-");
  }, l = function(c, f) {
    return f === void 0 && (f = {}), o(c) ? c : (c = c.toLowerCase(), f.reactCompat ? c = c.replace(i, s) : c = c.replace(r, s), c.replace(t, a));
  };
  return Ti.camelCase = l, Ti;
}
var Ai, Kc;
function Dw() {
  if (Kc) return Ai;
  Kc = 1;
  var e = Ai && Ai.__importDefault || function(i) {
    return i && i.__esModule ? i : { default: i };
  }, t = e(Nw()), n = Pw();
  function r(i, o) {
    var a = {};
    return !i || typeof i != "string" || (0, t.default)(i, function(s, l) {
      s && l && (a[(0, n.camelCase)(s, o)] = l);
    }), a;
  }
  return r.default = r, Ai = r, Ai;
}
var Rw = Dw();
const Ow = /* @__PURE__ */ vh(Rw), bh = wh("end"), _l = wh("start");
function wh(e) {
  return t;
  function t(n) {
    const r = n && n.position && n.position[e] || {};
    if (typeof r.line == "number" && r.line > 0 && typeof r.column == "number" && r.column > 0)
      return {
        line: r.line,
        column: r.column,
        offset: typeof r.offset == "number" && r.offset > -1 ? r.offset : void 0
      };
  }
}
function Fw(e) {
  const t = _l(e), n = bh(e);
  if (t && n)
    return { start: t, end: n };
}
function Bi(e) {
  return !e || typeof e != "object" ? "" : "position" in e || "type" in e ? Xc(e.position) : "start" in e || "end" in e ? Xc(e) : "line" in e || "column" in e ? Fs(e) : "";
}
function Fs(e) {
  return Qc(e && e.line) + ":" + Qc(e && e.column);
}
function Xc(e) {
  return Fs(e && e.start) + "-" + Fs(e && e.end);
}
function Qc(e) {
  return e && typeof e == "number" ? e : 1;
}
class pt extends Error {
  /**
   * Create a message for `reason`.
   *
   * > 🪦 **Note**: also has obsolete signatures.
   *
   * @overload
   * @param {string} reason
   * @param {Options | null | undefined} [options]
   * @returns
   *
   * @overload
   * @param {string} reason
   * @param {Node | NodeLike | null | undefined} parent
   * @param {string | null | undefined} [origin]
   * @returns
   *
   * @overload
   * @param {string} reason
   * @param {Point | Position | null | undefined} place
   * @param {string | null | undefined} [origin]
   * @returns
   *
   * @overload
   * @param {string} reason
   * @param {string | null | undefined} [origin]
   * @returns
   *
   * @overload
   * @param {Error | VFileMessage} cause
   * @param {Node | NodeLike | null | undefined} parent
   * @param {string | null | undefined} [origin]
   * @returns
   *
   * @overload
   * @param {Error | VFileMessage} cause
   * @param {Point | Position | null | undefined} place
   * @param {string | null | undefined} [origin]
   * @returns
   *
   * @overload
   * @param {Error | VFileMessage} cause
   * @param {string | null | undefined} [origin]
   * @returns
   *
   * @param {Error | VFileMessage | string} causeOrReason
   *   Reason for message, should use markdown.
   * @param {Node | NodeLike | Options | Point | Position | string | null | undefined} [optionsOrParentOrPlace]
   *   Configuration (optional).
   * @param {string | null | undefined} [origin]
   *   Place in code where the message originates (example:
   *   `'my-package:my-rule'` or `'my-rule'`).
   * @returns
   *   Instance of `VFileMessage`.
   */
  // eslint-disable-next-line complexity
  constructor(t, n, r) {
    super(), typeof n == "string" && (r = n, n = void 0);
    let i = "", o = {}, a = !1;
    if (n && ("line" in n && "column" in n ? o = { place: n } : "start" in n && "end" in n ? o = { place: n } : "type" in n ? o = {
      ancestors: [n],
      place: n.position
    } : o = { ...n }), typeof t == "string" ? i = t : !o.cause && t && (a = !0, i = t.message, o.cause = t), !o.ruleId && !o.source && typeof r == "string") {
      const l = r.indexOf(":");
      l === -1 ? o.ruleId = r : (o.source = r.slice(0, l), o.ruleId = r.slice(l + 1));
    }
    if (!o.place && o.ancestors && o.ancestors) {
      const l = o.ancestors[o.ancestors.length - 1];
      l && (o.place = l.position);
    }
    const s = o.place && "start" in o.place ? o.place.start : o.place;
    this.ancestors = o.ancestors || void 0, this.cause = o.cause || void 0, this.column = s ? s.column : void 0, this.fatal = void 0, this.file = "", this.message = i, this.line = s ? s.line : void 0, this.name = Bi(o.place) || "1:1", this.place = o.place || void 0, this.reason = this.message, this.ruleId = o.ruleId || void 0, this.source = o.source || void 0, this.stack = a && o.cause && typeof o.cause.stack == "string" ? o.cause.stack : "", this.actual = void 0, this.expected = void 0, this.note = void 0, this.url = void 0;
  }
}
pt.prototype.file = "";
pt.prototype.name = "";
pt.prototype.reason = "";
pt.prototype.message = "";
pt.prototype.stack = "";
pt.prototype.column = void 0;
pt.prototype.line = void 0;
pt.prototype.ancestors = void 0;
pt.prototype.cause = void 0;
pt.prototype.fatal = void 0;
pt.prototype.place = void 0;
pt.prototype.ruleId = void 0;
pt.prototype.source = void 0;
const El = {}.hasOwnProperty, Lw = /* @__PURE__ */ new Map(), Mw = /[A-Z]/g, zw = /* @__PURE__ */ new Set(["table", "tbody", "thead", "tfoot", "tr"]), Bw = /* @__PURE__ */ new Set(["td", "th"]), xh = "https://github.com/syntax-tree/hast-util-to-jsx-runtime";
function Uw(e, t) {
  if (!t || t.Fragment === void 0)
    throw new TypeError("Expected `Fragment` in options");
  const n = t.filePath || void 0;
  let r;
  if (t.development) {
    if (typeof t.jsxDEV != "function")
      throw new TypeError(
        "Expected `jsxDEV` in options when `development: true`"
      );
    r = Yw(n, t.jsxDEV);
  } else {
    if (typeof t.jsx != "function")
      throw new TypeError("Expected `jsx` in production options");
    if (typeof t.jsxs != "function")
      throw new TypeError("Expected `jsxs` in production options");
    r = Gw(n, t.jsx, t.jsxs);
  }
  const i = {
    Fragment: t.Fragment,
    ancestors: [],
    components: t.components || {},
    create: r,
    elementAttributeNameCase: t.elementAttributeNameCase || "react",
    evaluater: t.createEvaluater ? t.createEvaluater() : void 0,
    filePath: n,
    ignoreInvalidStyle: t.ignoreInvalidStyle || !1,
    passKeys: t.passKeys !== !1,
    passNode: t.passNode || !1,
    schema: t.space === "svg" ? Il : Ew,
    stylePropertyNameCase: t.stylePropertyNameCase || "dom",
    tableCellAlignToStyle: t.tableCellAlignToStyle !== !1
  }, o = kh(i, e, void 0);
  return o && typeof o != "string" ? o : i.create(
    e,
    i.Fragment,
    { children: o || void 0 },
    void 0
  );
}
function kh(e, t, n) {
  if (t.type === "element")
    return jw(e, t, n);
  if (t.type === "mdxFlowExpression" || t.type === "mdxTextExpression")
    return Hw(e, t);
  if (t.type === "mdxJsxFlowElement" || t.type === "mdxJsxTextElement")
    return Ww(e, t, n);
  if (t.type === "mdxjsEsm")
    return $w(e, t);
  if (t.type === "root")
    return Vw(e, t, n);
  if (t.type === "text")
    return qw(e, t);
}
function jw(e, t, n) {
  const r = e.schema;
  let i = r;
  t.tagName.toLowerCase() === "svg" && r.space === "html" && (i = Il, e.schema = i), e.ancestors.push(t);
  const o = Ch(e, t.tagName, !1), a = Kw(e, t);
  let s = Al(e, t);
  return zw.has(t.tagName) && (s = s.filter(function(l) {
    return typeof l == "string" ? !yw(l) : !0;
  })), Sh(e, a, o, t), Tl(a, s), e.ancestors.pop(), e.schema = r, e.create(t, o, a, n);
}
function Hw(e, t) {
  if (t.data && t.data.estree && e.evaluater) {
    const r = t.data.estree.body[0];
    return r.type, /** @type {Child | undefined} */
    e.evaluater.evaluateExpression(r.expression);
  }
  Ki(e, t.position);
}
function $w(e, t) {
  if (t.data && t.data.estree && e.evaluater)
    return (
      /** @type {Child | undefined} */
      e.evaluater.evaluateProgram(t.data.estree)
    );
  Ki(e, t.position);
}
function Ww(e, t, n) {
  const r = e.schema;
  let i = r;
  t.name === "svg" && r.space === "html" && (i = Il, e.schema = i), e.ancestors.push(t);
  const o = t.name === null ? e.Fragment : Ch(e, t.name, !0), a = Xw(e, t), s = Al(e, t);
  return Sh(e, a, o, t), Tl(a, s), e.ancestors.pop(), e.schema = r, e.create(t, o, a, n);
}
function Vw(e, t, n) {
  const r = {};
  return Tl(r, Al(e, t)), e.create(t, e.Fragment, r, n);
}
function qw(e, t) {
  return t.value;
}
function Sh(e, t, n, r) {
  typeof n != "string" && n !== e.Fragment && e.passNode && (t.node = r);
}
function Tl(e, t) {
  if (t.length > 0) {
    const n = t.length > 1 ? t : t[0];
    n && (e.children = n);
  }
}
function Gw(e, t, n) {
  return r;
  function r(i, o, a, s) {
    const c = Array.isArray(a.children) ? n : t;
    return s ? c(o, a, s) : c(o, a);
  }
}
function Yw(e, t) {
  return n;
  function n(r, i, o, a) {
    const s = Array.isArray(o.children), l = _l(r);
    return t(
      i,
      o,
      a,
      s,
      {
        columnNumber: l ? l.column - 1 : void 0,
        fileName: e,
        lineNumber: l ? l.line : void 0
      },
      void 0
    );
  }
}
function Kw(e, t) {
  const n = {};
  let r, i;
  for (i in t.properties)
    if (i !== "children" && El.call(t.properties, i)) {
      const o = Qw(e, i, t.properties[i]);
      if (o) {
        const [a, s] = o;
        e.tableCellAlignToStyle && a === "align" && typeof s == "string" && Bw.has(t.tagName) ? r = s : n[a] = s;
      }
    }
  if (r) {
    const o = (
      /** @type {Style} */
      n.style || (n.style = {})
    );
    o[e.stylePropertyNameCase === "css" ? "text-align" : "textAlign"] = r;
  }
  return n;
}
function Xw(e, t) {
  const n = {};
  for (const r of t.attributes)
    if (r.type === "mdxJsxExpressionAttribute")
      if (r.data && r.data.estree && e.evaluater) {
        const o = r.data.estree.body[0];
        o.type;
        const a = o.expression;
        a.type;
        const s = a.properties[0];
        s.type, Object.assign(
          n,
          e.evaluater.evaluateExpression(s.argument)
        );
      } else
        Ki(e, t.position);
    else {
      const i = r.name;
      let o;
      if (r.value && typeof r.value == "object")
        if (r.value.data && r.value.data.estree && e.evaluater) {
          const s = r.value.data.estree.body[0];
          s.type, o = e.evaluater.evaluateExpression(s.expression);
        } else
          Ki(e, t.position);
      else
        o = r.value === null ? !0 : r.value;
      n[i] = /** @type {Props[keyof Props]} */
      o;
    }
  return n;
}
function Al(e, t) {
  const n = [];
  let r = -1;
  const i = e.passKeys ? /* @__PURE__ */ new Map() : Lw;
  for (; ++r < t.children.length; ) {
    const o = t.children[r];
    let a;
    if (e.passKeys) {
      const l = o.type === "element" ? o.tagName : o.type === "mdxJsxFlowElement" || o.type === "mdxJsxTextElement" ? o.name : void 0;
      if (l) {
        const c = i.get(l) || 0;
        a = l + "-" + c, i.set(l, c + 1);
      }
    }
    const s = kh(e, o, a);
    s !== void 0 && n.push(s);
  }
  return n;
}
function Qw(e, t, n) {
  const r = Cw(e.schema, t);
  if (!(n == null || typeof n == "number" && Number.isNaN(n))) {
    if (Array.isArray(n) && (n = r.commaSeparated ? fw(n) : Tw(n)), r.property === "style") {
      let i = typeof n == "object" ? n : Jw(e, String(n));
      return e.stylePropertyNameCase === "css" && (i = Zw(i)), ["style", i];
    }
    return [
      e.elementAttributeNameCase === "react" && r.space ? xw[r.property] || r.property : r.attribute,
      n
    ];
  }
}
function Jw(e, t) {
  try {
    return Ow(t, { reactCompat: !0 });
  } catch (n) {
    if (e.ignoreInvalidStyle)
      return {};
    const r = (
      /** @type {Error} */
      n
    ), i = new pt("Cannot parse `style` attribute", {
      ancestors: e.ancestors,
      cause: r,
      ruleId: "style",
      source: "hast-util-to-jsx-runtime"
    });
    throw i.file = e.filePath || void 0, i.url = xh + "#cannot-parse-style-attribute", i;
  }
}
function Ch(e, t, n) {
  let r;
  if (!n)
    r = { type: "Literal", value: t };
  else if (t.includes(".")) {
    const i = t.split(".");
    let o = -1, a;
    for (; ++o < i.length; ) {
      const s = Hc(i[o]) ? { type: "Identifier", name: i[o] } : { type: "Literal", value: i[o] };
      a = a ? {
        type: "MemberExpression",
        object: a,
        property: s,
        computed: !!(o && s.type === "Literal"),
        optional: !1
      } : s;
    }
    r = a;
  } else
    r = Hc(t) && !/^[a-z]/.test(t) ? { type: "Identifier", name: t } : { type: "Literal", value: t };
  if (r.type === "Literal") {
    const i = (
      /** @type {string | number} */
      r.value
    );
    return El.call(e.components, i) ? e.components[i] : i;
  }
  if (e.evaluater)
    return e.evaluater.evaluateExpression(r);
  Ki(e);
}
function Ki(e, t) {
  const n = new pt(
    "Cannot handle MDX estrees without `createEvaluater`",
    {
      ancestors: e.ancestors,
      place: t,
      ruleId: "mdx-estree",
      source: "hast-util-to-jsx-runtime"
    }
  );
  throw n.file = e.filePath || void 0, n.url = xh + "#cannot-handle-mdx-estrees-without-createevaluater", n;
}
function Zw(e) {
  const t = {};
  let n;
  for (n in e)
    El.call(e, n) && (t[ex(n)] = e[n]);
  return t;
}
function ex(e) {
  let t = e.replace(Mw, tx);
  return t.slice(0, 3) === "ms-" && (t = "-" + t), t;
}
function tx(e) {
  return "-" + e.toLowerCase();
}
const Ua = {
  action: ["form"],
  cite: ["blockquote", "del", "ins", "q"],
  data: ["object"],
  formAction: ["button", "input"],
  href: ["a", "area", "base", "link"],
  icon: ["menuitem"],
  itemId: null,
  manifest: ["html"],
  ping: ["a", "area"],
  poster: ["video"],
  src: [
    "audio",
    "embed",
    "iframe",
    "img",
    "input",
    "script",
    "source",
    "track",
    "video"
  ]
}, nx = {};
function Nl(e, t) {
  const n = nx, r = typeof n.includeImageAlt == "boolean" ? n.includeImageAlt : !0, i = typeof n.includeHtml == "boolean" ? n.includeHtml : !0;
  return Ih(e, r, i);
}
function Ih(e, t, n) {
  if (rx(e)) {
    if ("value" in e)
      return e.type === "html" && !n ? "" : e.value;
    if (t && "alt" in e && e.alt)
      return e.alt;
    if ("children" in e)
      return Jc(e.children, t, n);
  }
  return Array.isArray(e) ? Jc(e, t, n) : "";
}
function Jc(e, t, n) {
  const r = [];
  let i = -1;
  for (; ++i < e.length; )
    r[i] = Ih(e[i], t, n);
  return r.join("");
}
function rx(e) {
  return !!(e && typeof e == "object");
}
const Zc = document.createElement("i");
function Pl(e) {
  const t = "&" + e + ";";
  Zc.innerHTML = t;
  const n = Zc.textContent;
  return n.charCodeAt(n.length - 1) === 59 && e !== "semi" || n === t ? !1 : n;
}
function qt(e, t, n, r) {
  const i = e.length;
  let o = 0, a;
  if (t < 0 ? t = -t > i ? 0 : i + t : t = t > i ? i : t, n = n > 0 ? n : 0, r.length < 1e4)
    a = Array.from(r), a.unshift(t, n), e.splice(...a);
  else
    for (n && e.splice(t, n); o < r.length; )
      a = r.slice(o, o + 1e4), a.unshift(t, 0), e.splice(...a), o += 1e4, t += 1e4;
}
function zt(e, t) {
  return e.length > 0 ? (qt(e, e.length, 0, t), e) : t;
}
const eu = {}.hasOwnProperty;
function _h(e) {
  const t = {};
  let n = -1;
  for (; ++n < e.length; )
    ix(t, e[n]);
  return t;
}
function ix(e, t) {
  let n;
  for (n in t) {
    const i = (eu.call(e, n) ? e[n] : void 0) || (e[n] = {}), o = t[n];
    let a;
    if (o)
      for (a in o) {
        eu.call(i, a) || (i[a] = []);
        const s = o[a];
        ox(
          // @ts-expect-error Looks like a list.
          i[a],
          Array.isArray(s) ? s : s ? [s] : []
        );
      }
  }
}
function ox(e, t) {
  let n = -1;
  const r = [];
  for (; ++n < t.length; )
    (t[n].add === "after" ? e : r).push(t[n]);
  qt(e, 0, 0, r);
}
function Eh(e, t) {
  const n = Number.parseInt(e, t);
  return (
    // C0 except for HT, LF, FF, CR, space.
    n < 9 || n === 11 || n > 13 && n < 32 || // Control character (DEL) of C0, and C1 controls.
    n > 126 && n < 160 || // Lone high surrogates and low surrogates.
    n > 55295 && n < 57344 || // Noncharacters.
    n > 64975 && n < 65008 || /* eslint-disable no-bitwise */
    (n & 65535) === 65535 || (n & 65535) === 65534 || /* eslint-enable no-bitwise */
    // Out of range
    n > 1114111 ? "�" : String.fromCodePoint(n)
  );
}
function Gt(e) {
  return e.replace(/[\t\n\r ]+/g, " ").replace(/^ | $/g, "").toLowerCase().toUpperCase();
}
const vt = er(/[A-Za-z]/), ht = er(/[\dA-Za-z]/), ax = er(/[#-'*+\--9=?A-Z^-~]/);
function $o(e) {
  return (
    // Special whitespace codes (which have negative values), C0 and Control
    // character DEL
    e !== null && (e < 32 || e === 127)
  );
}
const Ls = er(/\d/), sx = er(/[\dA-Fa-f]/), lx = er(/[!-/:-@[-`{-~]/);
function le(e) {
  return e !== null && e < -2;
}
function Oe(e) {
  return e !== null && (e < 0 || e === 32);
}
function ye(e) {
  return e === -2 || e === -1 || e === 32;
}
const ya = er(new RegExp("\\p{P}|\\p{S}", "u")), vr = er(/\s/);
function er(e) {
  return t;
  function t(n) {
    return n !== null && n > -1 && e.test(String.fromCharCode(n));
  }
}
function yi(e) {
  const t = [];
  let n = -1, r = 0, i = 0;
  for (; ++n < e.length; ) {
    const o = e.charCodeAt(n);
    let a = "";
    if (o === 37 && ht(e.charCodeAt(n + 1)) && ht(e.charCodeAt(n + 2)))
      i = 2;
    else if (o < 128)
      /[!#$&-;=?-Z_a-z~]/.test(String.fromCharCode(o)) || (a = String.fromCharCode(o));
    else if (o > 55295 && o < 57344) {
      const s = e.charCodeAt(n + 1);
      o < 56320 && s > 56319 && s < 57344 ? (a = String.fromCharCode(o, s), i = 1) : a = "�";
    } else
      a = String.fromCharCode(o);
    a && (t.push(e.slice(r, n), encodeURIComponent(a)), r = n + i + 1, a = ""), i && (n += i, i = 0);
  }
  return t.join("") + e.slice(r);
}
function Te(e, t, n, r) {
  const i = r ? r - 1 : 1 / 0;
  let o = 0;
  return a;
  function a(l) {
    return ye(l) ? (e.enter(n), s(l)) : t(l);
  }
  function s(l) {
    return ye(l) && o++ < i ? (e.consume(l), s) : (e.exit(n), t(l));
  }
}
function Th(e, t, n, r, i, o) {
  let a = 0;
  return s;
  function s(f) {
    return ye(f) ? (e.enter(r), l(f)) : c(f);
  }
  function l(f) {
    return ye(f) && a < o ? (e.consume(f), a++, l) : (e.exit(r), c(f));
  }
  function c(f) {
    return a >= i ? t(f) : n(f);
  }
}
const cx = {
  tokenize: ux
};
function ux(e) {
  const t = e.attempt(this.parser.constructs.contentInitial, r, i);
  let n;
  return t;
  function r(s) {
    if (s === null) {
      e.consume(s);
      return;
    }
    return e.enter("lineEnding"), e.consume(s), e.exit("lineEnding"), Te(e, t, "linePrefix");
  }
  function i(s) {
    return e.enter("paragraph"), o(s);
  }
  function o(s) {
    const l = e.enter("chunkText", {
      contentType: "text",
      previous: n
    });
    return n && (n.next = l), n = l, a(s);
  }
  function a(s) {
    if (s === null) {
      e.exit("chunkText"), e.exit("paragraph"), e.consume(s);
      return;
    }
    return le(s) ? (e.consume(s), e.exit("chunkText"), o) : (e.consume(s), a);
  }
}
let Wo = class {
  /**
   * Create a new edit map.
   *
   * @returns
   *   New instance.
   */
  constructor() {
    this.index = /* @__PURE__ */ new Map(), this.map = [];
  }
  /**
   * Create an edit: a remove and/or add at a certain place.
   *
   * @param {number} index
   *   Index at which to apply the edit.
   * @param {number} remove
   *   Count of items to remove at the index.
   * @param {Array<Event>} add
   *   Items to add at the index.
   * @returns {undefined}
   *   Nothing.
   */
  add(t, n, r) {
    tu(this, t, n, r, !1);
  }
  /**
   * Create an edit: but insert `add` before existing additions, instead of
   * after them.
   *
   * @param {number} index
   *   Index at which to apply the edit.
   * @param {number} remove
   *   Count of items to remove at the index.
   * @param {Array<Event>} add
   *   Items to add at the index.
   * @returns {undefined}
   *   Nothing.
   */
  addBefore(t, n, r) {
    tu(this, t, n, r, !0);
  }
  /**
   * Done, change the events.
   *
   * @param {Array<Event>} events
   *   List of events to apply the edits to.
   * @returns {undefined}
   *   Nothing.
   */
  consume(t) {
    if (this.map.sort(function(o, a) {
      return o[0] - a[0];
    }), this.map.length === 0)
      return;
    let n = this.map.length;
    const r = [];
    for (; n > 0; )
      n -= 1, r.push(t.slice(this.map[n][0] + this.map[n][1]), this.map[n][2]), t.length = this.map[n][0];
    r.push(t.slice()), t.length = 0;
    let i = r.pop();
    for (; i; ) {
      for (const o of i)
        t.push(o);
      i = r.pop();
    }
    this.map.length = 0, this.index.clear();
  }
};
function tu(e, t, n, r, i) {
  if (n === 0 && r.length === 0)
    return;
  const o = e.index.get(t);
  if (o) {
    o[1] += n, i ? (r.push(...o[2]), o[2] = r) : o[2].push(...r);
    return;
  }
  const a = [t, n, r];
  e.map.push(a), e.index.set(t, a);
}
const dx = {
  tokenize: fx
}, nu = {
  tokenize: hx
};
function fx(e) {
  const t = this, n = [];
  let r = 0, i, o, a;
  return s;
  function s(w) {
    if (r < n.length) {
      const k = n[r];
      return t.containerState = k[1], e.attempt(k[0].continuation, l, c)(w);
    }
    return c(w);
  }
  function l(w) {
    if (r++, t.containerState._closeFlow) {
      t.containerState._closeFlow = void 0, i && x();
      const k = t.events.length;
      let A = k, I;
      for (; A--; )
        if (t.events[A][0] === "exit" && t.events[A][1].type === "chunkFlow") {
          I = t.events[A][1].end;
          break;
        }
      g(r);
      let D = k;
      for (; D < t.events.length; )
        t.events[D][1].end = {
          ...I
        }, D++;
      const L = new Wo();
      return L.add(A + 1, 0, t.events.slice(k)), L.add(k, D - k, []), L.consume(t.events), c(w);
    }
    return s(w);
  }
  function c(w) {
    if (r === n.length) {
      if (!i)
        return p(w);
      if (i.currentConstruct && i.currentConstruct.concrete)
        return m(w);
      t.interrupt = !!(i.currentConstruct && !i._gfmTableDynamicInterruptHack);
    }
    return t.containerState = {}, e.check(nu, f, u)(w);
  }
  function f(w) {
    return i && x(), g(r), p(w);
  }
  function u(w) {
    return t.parser.lazy[t.now().line] = r !== n.length, a = t.now().offset, m(w);
  }
  function p(w) {
    return t.containerState = {}, e.attempt(nu, h, m)(w);
  }
  function h(w) {
    return r++, n.push([t.currentConstruct, t.containerState]), p(w);
  }
  function m(w) {
    if (w === null) {
      i && x(), g(0), e.consume(w);
      return;
    }
    return i = i || t.parser.flow(t.now()), e.enter("chunkFlow", {
      _tokenizer: i,
      contentType: "flow",
      previous: o
    }), y(w);
  }
  function y(w) {
    if (w === null) {
      v(e.exit("chunkFlow"), !0), g(0), e.consume(w);
      return;
    }
    return le(w) ? (e.consume(w), v(e.exit("chunkFlow")), r = 0, t.interrupt = void 0, s) : (e.consume(w), y);
  }
  function v(w, k) {
    const A = t.sliceStream(w);
    if (k && A.push(null), w.previous = o, o && (o.next = w), o = w, i.defineSkip(w.start), i.write(A), t.parser.lazy[w.start.line]) {
      let I = i.events.length;
      for (; I--; )
        if (
          // The token starts before the line ending…
          i.events[I][1].start.offset < a && // …and either is not ended yet…
          (!i.events[I][1].end || // …or ends after it.
          i.events[I][1].end.offset > a)
        )
          return;
      const D = t.events.length;
      let L = D, B, N;
      for (; L--; )
        if (t.events[L][0] === "exit" && t.events[L][1].type === "chunkFlow") {
          if (B) {
            N = t.events[L][1].end;
            break;
          }
          B = !0;
        }
      for (g(r), I = D; I < t.events.length; )
        t.events[I][1].end = {
          ...N
        }, I++;
      const P = new Wo();
      P.add(L + 1, 0, t.events.slice(D)), P.add(D, I - D, []), P.consume(t.events);
    }
  }
  function g(w) {
    let k = n.length;
    for (; k-- > w; ) {
      const A = n[k];
      t.containerState = A[1], A[0].exit.call(t, e);
    }
    n.length = w;
  }
  function x() {
    i.write([null]), o = void 0, i = void 0, t.containerState._closeFlow = void 0;
  }
}
function hx(e, t, n) {
  return Te(e, e.attempt(this.parser.constructs.document, t, n), "linePrefix", this.parser.constructs.disable.null.includes("codeIndented") ? void 0 : 4);
}
function Vo(e) {
  if (e === null || Oe(e) || vr(e))
    return 1;
  if (ya(e))
    return 2;
}
function va(e, t, n) {
  const r = [];
  let i = -1;
  for (; ++i < e.length; ) {
    const o = e[i].resolveAll;
    o && !r.includes(o) && (t = o(t, n), r.push(o));
  }
  return t;
}
const Ms = {
  name: "attention",
  resolveAll: px,
  tokenize: mx
};
function px(e, t) {
  let n = -1, r;
  for (; ++n < e.length; )
    if (e[n][0] === "enter" && e[n][1].type === "attentionSequence" && e[n][1]._close) {
      let i = n;
      for (; i--; )
        if (e[i][0] === "exit" && e[i][1].type === "attentionSequence" && e[i][1]._open && // If the markers are the same:
        t.sliceSerialize(e[i][1]).charCodeAt(0) === t.sliceSerialize(e[n][1]).charCodeAt(0)) {
          if ((e[i][1]._close || e[n][1]._open) && (e[n][1].end.offset - e[n][1].start.offset) % 3 && !((e[i][1].end.offset - e[i][1].start.offset + e[n][1].end.offset - e[n][1].start.offset) % 3))
            continue;
          const o = e[i][1].end.offset - e[i][1].start.offset > 1 && e[n][1].end.offset - e[n][1].start.offset > 1 ? 2 : 1, a = {
            ...e[i][1].end
          }, s = {
            ...e[n][1].start
          };
          ru(a, -o), ru(s, o);
          const l = {
            type: o > 1 ? "strongSequence" : "emphasisSequence",
            start: a,
            end: {
              ...e[i][1].end
            }
          }, c = {
            type: o > 1 ? "strongSequence" : "emphasisSequence",
            start: {
              ...e[n][1].start
            },
            end: s
          }, f = {
            type: o > 1 ? "strongText" : "emphasisText",
            start: {
              ...e[i][1].end
            },
            end: {
              ...e[n][1].start
            }
          }, u = {
            type: o > 1 ? "strong" : "emphasis",
            start: {
              ...l.start
            },
            end: {
              ...c.end
            }
          };
          e[i][1].end = {
            ...l.start
          }, e[n][1].start = {
            ...c.end
          }, r = [], e[i][1].end.offset - e[i][1].start.offset && (r = zt(r, [["enter", e[i][1], t], ["exit", e[i][1], t]])), r = zt(r, [["enter", u, t], ["enter", l, t], ["exit", l, t], ["enter", f, t]]), r = zt(r, va(t.parser.constructs.insideSpan.null, e.slice(i + 1, n), t)), r = zt(r, [["exit", f, t], ["enter", c, t], ["exit", c, t], ["exit", u, t]]);
          let p = 0;
          e[n][1].end.offset - e[n][1].start.offset && (p = 2, r = zt(r, [["enter", e[n][1], t], ["exit", e[n][1], t]])), qt(e, i - 1, n - i + 3, r), n = i + r.length - p - 2;
          break;
        }
    }
  for (n = -1; ++n < e.length; )
    e[n][1].type === "attentionSequence" && (e[n][1].type = "data");
  return e;
}
function mx(e, t) {
  const n = this.parser.constructs.attentionMarkers.null, r = this.previous, i = Vo(r);
  let o;
  return a;
  function a(l) {
    return o = l, e.enter("attentionSequence"), s(l);
  }
  function s(l) {
    if (l === o)
      return e.consume(l), s;
    const c = e.exit("attentionSequence"), f = Vo(l), u = !f || f === 2 && i || n.includes(l) && l !== 42 && l !== 95, p = !i || i === 2 && f || n.includes(r) && r !== 42 && r !== 95;
    return c._open = !!(o === 42 ? u : u && (i || !p)), c._close = !!(o === 42 ? p : p && (f || !u)), t(l);
  }
}
function ru(e, t) {
  e.column += t, e.offset += t, e._bufferIndex += t;
}
const gx = {
  name: "autolink",
  tokenize: yx
};
function yx(e, t, n) {
  let r = 0;
  return i;
  function i(h) {
    return e.enter("autolink"), e.enter("autolinkMarker"), e.consume(h), e.exit("autolinkMarker"), e.enter("autolinkProtocol"), o;
  }
  function o(h) {
    return vt(h) ? (e.consume(h), a) : h === 64 ? n(h) : c(h);
  }
  function a(h) {
    return h === 43 || h === 45 || h === 46 || ht(h) ? (r = 1, s(h)) : c(h);
  }
  function s(h) {
    return h === 58 ? (e.consume(h), r = 0, l) : (h === 43 || h === 45 || h === 46 || ht(h)) && r++ < 32 ? (e.consume(h), s) : (r = 0, c(h));
  }
  function l(h) {
    return h === 62 ? (e.exit("autolinkProtocol"), e.enter("autolinkMarker"), e.consume(h), e.exit("autolinkMarker"), e.exit("autolink"), t) : h === null || h === 32 || h === 60 || $o(h) ? n(h) : (e.consume(h), l);
  }
  function c(h) {
    return h === 64 ? (e.consume(h), f) : ax(h) ? (e.consume(h), c) : n(h);
  }
  function f(h) {
    return ht(h) ? u(h) : n(h);
  }
  function u(h) {
    return h === 46 ? (e.consume(h), r = 0, f) : h === 62 ? (e.exit("autolinkProtocol").type = "autolinkEmail", e.enter("autolinkMarker"), e.consume(h), e.exit("autolinkMarker"), e.exit("autolink"), t) : p(h);
  }
  function p(h) {
    if ((h === 45 || ht(h)) && r++ < 63) {
      const m = h === 45 ? p : u;
      return e.consume(h), m;
    }
    return n(h);
  }
}
const eo = {
  partial: !0,
  tokenize: vx
};
function vx(e, t, n) {
  return r;
  function r(o) {
    return ye(o) ? Te(e, i, "linePrefix")(o) : i(o);
  }
  function i(o) {
    return o === null || le(o) ? t(o) : n(o);
  }
}
const Ah = {
  continuation: {
    tokenize: wx
  },
  exit: xx,
  name: "blockQuote",
  tokenize: bx
};
function bx(e, t, n) {
  const r = this;
  return i;
  function i(a) {
    if (a === 62) {
      const s = r.containerState;
      return s.open || (e.enter("blockQuote", {
        _container: !0
      }), s.open = !0), e.enter("blockQuotePrefix"), e.enter("blockQuoteMarker"), e.consume(a), e.exit("blockQuoteMarker"), o;
    }
    return n(a);
  }
  function o(a) {
    return ye(a) ? (e.enter("blockQuotePrefixWhitespace"), e.consume(a), e.exit("blockQuotePrefixWhitespace"), e.exit("blockQuotePrefix"), t) : (e.exit("blockQuotePrefix"), t(a));
  }
}
function wx(e, t, n) {
  const r = this;
  return i;
  function i(a) {
    return ye(a) ? Te(e, o, "linePrefix", r.parser.constructs.disable.null.includes("codeIndented") ? void 0 : 4)(a) : o(a);
  }
  function o(a) {
    return e.attempt(Ah, t, n)(a);
  }
}
function xx(e) {
  e.exit("blockQuote");
}
const Nh = {
  name: "characterEscape",
  tokenize: kx
};
function kx(e, t, n) {
  return r;
  function r(o) {
    return e.enter("characterEscape"), e.enter("escapeMarker"), e.consume(o), e.exit("escapeMarker"), i;
  }
  function i(o) {
    return lx(o) ? (e.enter("characterEscapeValue"), e.consume(o), e.exit("characterEscapeValue"), e.exit("characterEscape"), t) : n(o);
  }
}
const Ph = {
  name: "characterReference",
  tokenize: Sx
};
function Sx(e, t, n) {
  const r = this;
  let i = 0, o, a;
  return s;
  function s(u) {
    return e.enter("characterReference"), e.enter("characterReferenceMarker"), e.consume(u), e.exit("characterReferenceMarker"), l;
  }
  function l(u) {
    return u === 35 ? (e.enter("characterReferenceMarkerNumeric"), e.consume(u), e.exit("characterReferenceMarkerNumeric"), c) : (e.enter("characterReferenceValue"), o = 31, a = ht, f(u));
  }
  function c(u) {
    return u === 88 || u === 120 ? (e.enter("characterReferenceMarkerHexadecimal"), e.consume(u), e.exit("characterReferenceMarkerHexadecimal"), e.enter("characterReferenceValue"), o = 6, a = sx, f) : (e.enter("characterReferenceValue"), o = 7, a = Ls, f(u));
  }
  function f(u) {
    if (u === 59 && i) {
      const p = e.exit("characterReferenceValue");
      return a === ht && !Pl(r.sliceSerialize(p)) ? n(u) : (e.enter("characterReferenceMarker"), e.consume(u), e.exit("characterReferenceMarker"), e.exit("characterReference"), t);
    }
    return a(u) && i++ < o ? (e.consume(u), f) : n(u);
  }
}
const zs = {
  partial: !0,
  tokenize: Cx
};
function Cx(e, t, n) {
  const r = this;
  return i;
  function i(a) {
    return a === null ? n(a) : (e.enter("lineEnding"), e.consume(a), e.exit("lineEnding"), o);
  }
  function o(a) {
    return r.parser.lazy[r.now().line] ? n(a) : t(a);
  }
}
const iu = {
  concrete: !0,
  name: "codeFenced",
  tokenize: Ix
};
function Ix(e, t, n) {
  const r = this, i = {
    partial: !0,
    tokenize: A
  };
  let o = 0, a = 0, s;
  return l;
  function l(I) {
    return c(I);
  }
  function c(I) {
    const D = r.events[r.events.length - 1];
    return o = D && D[1].type === "linePrefix" ? D[2].sliceSerialize(D[1], !0).length : 0, s = I, e.enter("codeFenced"), e.enter("codeFencedFence"), e.enter("codeFencedFenceSequence"), f(I);
  }
  function f(I) {
    return I === s ? (a++, e.consume(I), f) : a < 3 ? n(I) : (e.exit("codeFencedFenceSequence"), ye(I) ? Te(e, u, "whitespace")(I) : u(I));
  }
  function u(I) {
    return I === null || le(I) ? (e.exit("codeFencedFence"), r.interrupt ? t(I) : e.check(zs, y, k)(I)) : (e.enter("codeFencedFenceInfo"), e.enter("chunkString", {
      contentType: "string"
    }), p(I));
  }
  function p(I) {
    return I === null || le(I) ? (e.exit("chunkString"), e.exit("codeFencedFenceInfo"), u(I)) : ye(I) ? (e.exit("chunkString"), e.exit("codeFencedFenceInfo"), Te(e, h, "whitespace")(I)) : I === 96 && I === s ? n(I) : (e.consume(I), p);
  }
  function h(I) {
    return I === null || le(I) ? u(I) : (e.enter("codeFencedFenceMeta"), e.enter("chunkString", {
      contentType: "string"
    }), m(I));
  }
  function m(I) {
    return I === null || le(I) ? (e.exit("chunkString"), e.exit("codeFencedFenceMeta"), u(I)) : I === 96 && I === s ? n(I) : (e.consume(I), m);
  }
  function y(I) {
    return e.attempt(i, k, v)(I);
  }
  function v(I) {
    return e.enter("lineEnding"), e.consume(I), e.exit("lineEnding"), g;
  }
  function g(I) {
    return o > 0 && ye(I) ? Te(e, x, "linePrefix", o + 1)(I) : x(I);
  }
  function x(I) {
    return I === null || le(I) ? e.check(zs, y, k)(I) : (e.enter("codeFlowValue"), w(I));
  }
  function w(I) {
    return I === null || le(I) ? (e.exit("codeFlowValue"), x(I)) : (e.consume(I), w);
  }
  function k(I) {
    return e.exit("codeFenced"), t(I);
  }
  function A(I, D, L) {
    let B = 0;
    return N;
    function N(U) {
      return I.enter("lineEnding"), I.consume(U), I.exit("lineEnding"), P;
    }
    function P(U) {
      return I.enter("codeFencedFence"), ye(U) ? Te(I, M, "linePrefix", r.parser.constructs.disable.null.includes("codeIndented") ? void 0 : 4)(U) : M(U);
    }
    function M(U) {
      return U === s ? (I.enter("codeFencedFenceSequence"), W(U)) : L(U);
    }
    function W(U) {
      return U === s ? (B++, I.consume(U), W) : B >= a ? (I.exit("codeFencedFenceSequence"), ye(U) ? Te(I, $, "whitespace")(U) : $(U)) : L(U);
    }
    function $(U) {
      return U === null || le(U) ? (I.exit("codeFencedFence"), D(U)) : L(U);
    }
  }
}
const ja = {
  name: "codeIndented",
  tokenize: Ex
}, _x = {
  partial: !0,
  tokenize: Tx
};
function Ex(e, t, n) {
  return r;
  function r(s) {
    return e.enter("codeIndented"), Th(e, i, n, "linePrefix", 4, 4)(s);
  }
  function i(s) {
    return s === null ? a(s) : le(s) ? e.attempt(_x, i, a)(s) : (e.enter("codeFlowValue"), o(s));
  }
  function o(s) {
    return s === null || le(s) ? (e.exit("codeFlowValue"), i(s)) : (e.consume(s), o);
  }
  function a(s) {
    return e.exit("codeIndented"), t(s);
  }
}
function Tx(e, t, n) {
  const r = this;
  return i;
  function i(a) {
    return r.parser.lazy[r.now().line] ? n(a) : le(a) ? (e.enter("lineEnding"), e.consume(a), e.exit("lineEnding"), i) : Th(e, t, o, "linePrefix", 4, 4)(a);
  }
  function o(a) {
    return le(a) ? i(a) : n(a);
  }
}
const Ax = {
  name: "codeText",
  previous: Px,
  resolve: Nx,
  tokenize: Dx
};
function Nx(e) {
  let t = e.length - 4, n = 3, r, i;
  if ((e[n][1].type === "lineEnding" || e[n][1].type === "space") && (e[t][1].type === "lineEnding" || e[t][1].type === "space")) {
    for (r = n; ++r < t; )
      if (e[r][1].type === "codeTextData") {
        e[n][1].type = "codeTextPadding", e[t][1].type = "codeTextPadding", n += 2, t -= 2;
        break;
      }
  }
  for (r = n - 1, t++; ++r <= t; )
    i === void 0 ? r !== t && e[r][1].type !== "lineEnding" && (i = r) : (r === t || e[r][1].type === "lineEnding") && (e[i][1].type = "codeTextData", r !== i + 2 && (e[i][1].end = e[r - 1][1].end, e.splice(i + 2, r - i - 2), t -= r - i - 2, r = i + 2), i = void 0);
  return e;
}
function Px(e) {
  return e !== 96 || this.events[this.events.length - 1][1].type === "characterEscape";
}
function Dx(e, t, n) {
  let r = 0, i, o;
  return a;
  function a(u) {
    return e.enter("codeText"), e.enter("codeTextSequence"), s(u);
  }
  function s(u) {
    return u === 96 ? (e.consume(u), r++, s) : (e.exit("codeTextSequence"), l(u));
  }
  function l(u) {
    return u === null ? n(u) : u === 32 ? (e.enter("space"), e.consume(u), e.exit("space"), l) : u === 96 ? (o = e.enter("codeTextSequence"), i = 0, f(u)) : le(u) ? (e.enter("lineEnding"), e.consume(u), e.exit("lineEnding"), l) : (e.enter("codeTextData"), c(u));
  }
  function c(u) {
    return u === null || u === 32 || u === 96 || le(u) ? (e.exit("codeTextData"), l(u)) : (e.consume(u), c);
  }
  function f(u) {
    return u === 96 ? (e.consume(u), i++, f) : i === r ? (e.exit("codeTextSequence"), e.exit("codeText"), t(u)) : (o.type = "codeTextData", c(u));
  }
}
class Rx {
  /**
   * @param {ReadonlyArray<T> | null | undefined} [initial]
   *   Initial items (optional).
   * @returns
   *   Splice buffer.
   */
  constructor(t) {
    this.left = t ? [...t] : [], this.right = [];
  }
  /**
   * Array access;
   * does not move the cursor.
   *
   * @param {number} index
   *   Index.
   * @return {T}
   *   Item.
   */
  get(t) {
    if (t < 0 || t >= this.left.length + this.right.length)
      throw new RangeError("Cannot access index `" + t + "` in a splice buffer of size `" + (this.left.length + this.right.length) + "`");
    return t < this.left.length ? this.left[t] : this.right[this.right.length - t + this.left.length - 1];
  }
  /**
   * The length of the splice buffer, one greater than the largest index in the
   * array.
   */
  get length() {
    return this.left.length + this.right.length;
  }
  /**
   * Remove and return `list[0]`;
   * moves the cursor to `0`.
   *
   * @returns {T | undefined}
   *   Item, optional.
   */
  shift() {
    return this.setCursor(0), this.right.pop();
  }
  /**
   * Slice the buffer to get an array;
   * does not move the cursor.
   *
   * @param {number} start
   *   Start.
   * @param {number | null | undefined} [end]
   *   End (optional).
   * @returns {Array<T>}
   *   Array of items.
   */
  slice(t, n) {
    const r = n ?? Number.POSITIVE_INFINITY;
    return r < this.left.length ? this.left.slice(t, r) : t > this.left.length ? this.right.slice(this.right.length - r + this.left.length, this.right.length - t + this.left.length).reverse() : this.left.slice(t).concat(this.right.slice(this.right.length - r + this.left.length).reverse());
  }
  /**
   * Mimics the behavior of Array.prototype.splice() except for the change of
   * interface necessary to avoid segfaults when patching in very large arrays.
   *
   * This operation moves cursor is moved to `start` and results in the cursor
   * placed after any inserted items.
   *
   * @param {number} start
   *   Start;
   *   zero-based index at which to start changing the array;
   *   negative numbers count backwards from the end of the array and values
   *   that are out-of bounds are clamped to the appropriate end of the array.
   * @param {number | null | undefined} [deleteCount=0]
   *   Delete count (default: `0`);
   *   maximum number of elements to delete, starting from start.
   * @param {Array<T> | null | undefined} [items=[]]
   *   Items to include in place of the deleted items (default: `[]`).
   * @return {Array<T>}
   *   Any removed items.
   */
  splice(t, n, r) {
    const i = n || 0;
    this.setCursor(Math.trunc(t));
    const o = this.right.splice(this.right.length - i, Number.POSITIVE_INFINITY);
    return r && Ni(this.left, r), o.reverse();
  }
  /**
   * Remove and return the highest-numbered item in the array, so
   * `list[list.length - 1]`;
   * Moves the cursor to `length`.
   *
   * @returns {T | undefined}
   *   Item, optional.
   */
  pop() {
    return this.setCursor(Number.POSITIVE_INFINITY), this.left.pop();
  }
  /**
   * Inserts a single item to the high-numbered side of the array;
   * moves the cursor to `length`.
   *
   * @param {T} item
   *   Item.
   * @returns {undefined}
   *   Nothing.
   */
  push(t) {
    this.setCursor(Number.POSITIVE_INFINITY), this.left.push(t);
  }
  /**
   * Inserts many items to the high-numbered side of the array.
   * Moves the cursor to `length`.
   *
   * @param {Array<T>} items
   *   Items.
   * @returns {undefined}
   *   Nothing.
   */
  pushMany(t) {
    this.setCursor(Number.POSITIVE_INFINITY), Ni(this.left, t);
  }
  /**
   * Inserts a single item to the low-numbered side of the array;
   * Moves the cursor to `0`.
   *
   * @param {T} item
   *   Item.
   * @returns {undefined}
   *   Nothing.
   */
  unshift(t) {
    this.setCursor(0), this.right.push(t);
  }
  /**
   * Inserts many items to the low-numbered side of the array;
   * moves the cursor to `0`.
   *
   * @param {Array<T>} items
   *   Items.
   * @returns {undefined}
   *   Nothing.
   */
  unshiftMany(t) {
    this.setCursor(0), Ni(this.right, t.reverse());
  }
  /**
   * Move the cursor to a specific position in the array. Requires
   * time proportional to the distance moved.
   *
   * If `n < 0`, the cursor will end up at the beginning.
   * If `n > length`, the cursor will end up at the end.
   *
   * @param {number} n
   *   Position.
   * @return {undefined}
   *   Nothing.
   */
  setCursor(t) {
    if (!(t === this.left.length || t > this.left.length && this.right.length === 0 || t < 0 && this.left.length === 0))
      if (t < this.left.length) {
        const n = this.left.splice(t, Number.POSITIVE_INFINITY);
        Ni(this.right, n.reverse());
      } else {
        const n = this.right.splice(this.left.length + this.right.length - t, Number.POSITIVE_INFINITY);
        Ni(this.left, n.reverse());
      }
  }
}
function Ni(e, t) {
  let n = 0;
  if (t.length < 1e4)
    e.push(...t);
  else
    for (; n < t.length; )
      e.push(...t.slice(n, n + 1e4)), n += 1e4;
}
function Dh(e) {
  const t = {};
  let n = -1, r, i, o, a, s, l, c;
  const f = new Rx(e);
  for (; ++n < f.length; ) {
    for (; n in t; )
      n = t[n];
    if (r = f.get(n), n && r[1].type === "chunkFlow" && f.get(n - 1)[1].type === "listItemPrefix" && (l = r[1]._tokenizer.events, o = 0, o < l.length && l[o][1].type === "lineEndingBlank" && (o += 2), o < l.length && l[o][1].type === "content"))
      for (; ++o < l.length && l[o][1].type !== "content"; )
        l[o][1].type === "chunkText" && (l[o][1]._isInFirstContentOfListItem = !0, o++);
    if (r[0] === "enter")
      r[1].contentType && (Object.assign(t, Ox(f, n)), n = t[n], c = !0);
    else if (r[1]._container) {
      for (o = n, i = void 0; o--; )
        if (a = f.get(o), a[1].type === "lineEnding" || a[1].type === "lineEndingBlank")
          a[0] === "enter" && (i && (f.get(i)[1].type = "lineEndingBlank"), a[1].type = "lineEnding", i = o);
        else if (!(a[1].type === "linePrefix" || a[1].type === "listItemIndent")) break;
      i && (r[1].end = {
        ...f.get(i)[1].start
      }, s = f.slice(i, n), s.unshift(r), f.splice(i, n - i + 1, s));
    }
  }
  return qt(e, 0, Number.POSITIVE_INFINITY, f.slice(0)), !c;
}
function Ox(e, t) {
  const n = e.get(t)[1], r = e.get(t)[2];
  let i = t - 1;
  const o = [];
  let a = n._tokenizer;
  a || (a = r.parser[n.contentType](n.start), n._contentTypeTextTrailing && (a._contentTypeTextTrailing = !0));
  const s = a.events, l = [], c = {};
  let f, u, p = -1, h = n, m = 0, y = 0;
  const v = [y];
  for (; h; ) {
    for (; e.get(++i)[1] !== h; )
      ;
    o.push(i), h._tokenizer || (f = r.sliceStream(h), h.next || f.push(null), u && a.defineSkip(h.start), h._isInFirstContentOfListItem && (a._gfmTasklistFirstContentOfListItem = !0), a.write(f), h._isInFirstContentOfListItem && (a._gfmTasklistFirstContentOfListItem = void 0)), u = h, h = h.next;
  }
  for (h = n; ++p < s.length; )
    // Find a void token that includes a break.
    s[p][0] === "exit" && s[p - 1][0] === "enter" && s[p][1].type === s[p - 1][1].type && s[p][1].start.line !== s[p][1].end.line && (y = p + 1, v.push(y), h._tokenizer = void 0, h.previous = void 0, h = h.next);
  for (a.events = [], h ? (h._tokenizer = void 0, h.previous = void 0) : v.pop(), p = v.length; p--; ) {
    const g = s.slice(v[p], v[p + 1]), x = o.pop();
    l.push([x, x + g.length - 1]), e.splice(x, 2, g);
  }
  for (l.reverse(), p = -1; ++p < l.length; )
    c[m + l[p][0]] = m + l[p][1], m += l[p][1] - l[p][0] - 1;
  return c;
}
const Fx = {
  resolve: Mx,
  tokenize: zx
}, Lx = {
  partial: !0,
  tokenize: Bx
};
function Mx(e) {
  return Dh(e), e;
}
function zx(e, t) {
  let n;
  return r;
  function r(s) {
    return e.enter("content"), n = e.enter("chunkContent", {
      contentType: "content"
    }), i(s);
  }
  function i(s) {
    return s === null ? o(s) : le(s) ? e.check(Lx, a, o)(s) : (e.consume(s), i);
  }
  function o(s) {
    return e.exit("chunkContent"), e.exit("content"), t(s);
  }
  function a(s) {
    return e.consume(s), e.exit("chunkContent"), n.next = e.enter("chunkContent", {
      contentType: "content",
      previous: n
    }), n = n.next, i;
  }
}
function Bx(e, t, n) {
  const r = this;
  return i;
  function i(a) {
    return e.exit("chunkContent"), e.enter("lineEnding"), e.consume(a), e.exit("lineEnding"), Te(e, o, "linePrefix");
  }
  function o(a) {
    if (a === null || le(a))
      return n(a);
    const s = r.events[r.events.length - 1];
    return !r.parser.constructs.disable.null.includes("codeIndented") && s && s[1].type === "linePrefix" && s[2].sliceSerialize(s[1], !0).length >= 4 ? t(a) : e.interrupt(r.parser.constructs.flow, n, t)(a);
  }
}
function Rh(e, t, n, r, i, o, a, s, l) {
  const c = l || Number.POSITIVE_INFINITY;
  let f = 0;
  return u;
  function u(g) {
    return g === 60 ? (e.enter(r), e.enter(i), e.enter(o), e.consume(g), e.exit(o), p) : g === null || g === 32 || g === 41 || $o(g) ? n(g) : (e.enter(r), e.enter(a), e.enter(s), e.enter("chunkString", {
      contentType: "string"
    }), y(g));
  }
  function p(g) {
    return g === 62 ? (e.enter(o), e.consume(g), e.exit(o), e.exit(i), e.exit(r), t) : (e.enter(s), e.enter("chunkString", {
      contentType: "string"
    }), h(g));
  }
  function h(g) {
    return g === 62 ? (e.exit("chunkString"), e.exit(s), p(g)) : g === null || g === 60 || le(g) ? n(g) : (e.consume(g), g === 92 ? m : h);
  }
  function m(g) {
    return g === 60 || g === 62 || g === 92 ? (e.consume(g), h) : h(g);
  }
  function y(g) {
    return !f && (g === null || g === 41 || Oe(g)) ? (e.exit("chunkString"), e.exit(s), e.exit(a), e.exit(r), t(g)) : f < c && g === 40 ? (e.consume(g), f++, y) : g === 41 ? (e.consume(g), f--, y) : g === null || g === 32 || g === 40 || $o(g) ? n(g) : (e.consume(g), g === 92 ? v : y);
  }
  function v(g) {
    return g === 40 || g === 41 || g === 92 ? (e.consume(g), y) : y(g);
  }
}
function Oh(e, t, n, r, i, o) {
  const a = this;
  let s = 0, l;
  return c;
  function c(h) {
    return e.enter(r), e.enter(i), e.consume(h), e.exit(i), e.enter(o), f;
  }
  function f(h) {
    return s > 999 || h === null || h === 91 || h === 93 && !l || // To do: remove in the future once we’ve switched from
    // `micromark-extension-footnote` to `micromark-extension-gfm-footnote`,
    // which doesn’t need this.
    // Hidden footnotes hook.
    /* c8 ignore next 3 */
    h === 94 && !s && "_hiddenFootnoteSupport" in a.parser.constructs ? n(h) : h === 93 ? (e.exit(o), e.enter(i), e.consume(h), e.exit(i), e.exit(r), t) : le(h) ? (e.enter("lineEnding"), e.consume(h), e.exit("lineEnding"), f) : (e.enter("chunkString", {
      contentType: "string"
    }), u(h));
  }
  function u(h) {
    return h === null || h === 91 || h === 93 || le(h) || s++ > 999 ? (e.exit("chunkString"), f(h)) : (e.consume(h), l || (l = !ye(h)), h === 92 ? p : u);
  }
  function p(h) {
    return h === 91 || h === 92 || h === 93 ? (e.consume(h), s++, u) : u(h);
  }
}
function Fh(e, t, n, r, i, o) {
  let a;
  return s;
  function s(p) {
    return p === 34 || p === 39 || p === 40 ? (e.enter(r), e.enter(i), e.consume(p), e.exit(i), a = p === 40 ? 41 : p, l) : n(p);
  }
  function l(p) {
    return p === a ? (e.enter(i), e.consume(p), e.exit(i), e.exit(r), t) : (e.enter(o), c(p));
  }
  function c(p) {
    return p === a ? (e.exit(o), l(a)) : p === null ? n(p) : le(p) ? (e.enter("lineEnding"), e.consume(p), e.exit("lineEnding"), Te(e, c, "linePrefix")) : (e.enter("chunkString", {
      contentType: "string"
    }), f(p));
  }
  function f(p) {
    return p === a || p === null || le(p) ? (e.exit("chunkString"), c(p)) : (e.consume(p), p === 92 ? u : f);
  }
  function u(p) {
    return p === a || p === 92 ? (e.consume(p), f) : f(p);
  }
}
function Ui(e, t) {
  let n;
  return r;
  function r(i) {
    return le(i) ? (e.enter("lineEnding"), e.consume(i), e.exit("lineEnding"), n = !0, r) : ye(i) ? Te(e, r, n ? "linePrefix" : "lineSuffix")(i) : t(i);
  }
}
const Ux = {
  name: "definition",
  tokenize: Hx
}, jx = {
  partial: !0,
  tokenize: $x
};
function Hx(e, t, n) {
  const r = this;
  let i;
  return o;
  function o(h) {
    return e.enter("definition"), a(h);
  }
  function a(h) {
    return Oh.call(
      r,
      e,
      s,
      // Note: we don’t need to reset the way `markdown-rs` does.
      n,
      "definitionLabel",
      "definitionLabelMarker",
      "definitionLabelString"
    )(h);
  }
  function s(h) {
    return i = Gt(r.sliceSerialize(r.events[r.events.length - 1][1]).slice(1, -1)), h === 58 ? (e.enter("definitionMarker"), e.consume(h), e.exit("definitionMarker"), l) : n(h);
  }
  function l(h) {
    return Oe(h) ? Ui(e, c)(h) : c(h);
  }
  function c(h) {
    return Rh(
      e,
      f,
      // Note: we don’t need to reset the way `markdown-rs` does.
      n,
      "definitionDestination",
      "definitionDestinationLiteral",
      "definitionDestinationLiteralMarker",
      "definitionDestinationRaw",
      "definitionDestinationString"
    )(h);
  }
  function f(h) {
    return e.attempt(jx, u, u)(h);
  }
  function u(h) {
    return ye(h) ? Te(e, p, "whitespace")(h) : p(h);
  }
  function p(h) {
    return h === null || le(h) ? (e.exit("definition"), r.parser.defined.push(i), t(h)) : n(h);
  }
}
function $x(e, t, n) {
  return r;
  function r(s) {
    return Oe(s) ? Ui(e, i)(s) : n(s);
  }
  function i(s) {
    return Fh(e, o, n, "definitionTitle", "definitionTitleMarker", "definitionTitleString")(s);
  }
  function o(s) {
    return ye(s) ? Te(e, a, "whitespace")(s) : a(s);
  }
  function a(s) {
    return s === null || le(s) ? t(s) : n(s);
  }
}
const Wx = {
  name: "hardBreakEscape",
  tokenize: Vx
};
function Vx(e, t, n) {
  return r;
  function r(o) {
    return e.enter("hardBreakEscape"), e.consume(o), i;
  }
  function i(o) {
    return le(o) ? (e.exit("hardBreakEscape"), t(o)) : n(o);
  }
}
const qx = {
  name: "headingAtx",
  resolve: Gx,
  tokenize: Yx
};
function Gx(e, t) {
  let n = e.length - 2, r = 3;
  if (e[r][1].type === "whitespace" && (r += 2), n - 2 > r && e[n][1].type === "whitespace" && (n -= 2), e[n][1].type === "atxHeadingSequence" && (r === n - 1 || n - 4 > r && e[n - 2][1].type === "whitespace") && (n -= r + 1 === n ? 2 : 4), n > r) {
    const i = {
      type: "atxHeadingText",
      start: e[r][1].start,
      end: e[n][1].end
    }, o = {
      type: "chunkText",
      start: e[r][1].start,
      end: e[n][1].end,
      contentType: "text"
    };
    qt(e, r, n - r + 1, [["enter", i, t], ["enter", o, t], ["exit", o, t], ["exit", i, t]]);
  }
  return e;
}
function Yx(e, t, n) {
  let r = 0;
  return i;
  function i(f) {
    return e.enter("atxHeading"), o(f);
  }
  function o(f) {
    return e.enter("atxHeadingSequence"), a(f);
  }
  function a(f) {
    return f === 35 && r++ < 6 ? (e.consume(f), a) : f === null || Oe(f) ? (e.exit("atxHeadingSequence"), s(f)) : n(f);
  }
  function s(f) {
    return f === 35 ? (e.enter("atxHeadingSequence"), l(f)) : f === null || le(f) ? (e.exit("atxHeading"), t(f)) : ye(f) ? Te(e, s, "whitespace")(f) : (e.enter("atxHeadingText"), c(f));
  }
  function l(f) {
    return f === 35 ? (e.consume(f), l) : (e.exit("atxHeadingSequence"), s(f));
  }
  function c(f) {
    return f === null || f === 35 || Oe(f) ? (e.exit("atxHeadingText"), s(f)) : (e.consume(f), c);
  }
}
const Kx = [
  "address",
  "article",
  "aside",
  "base",
  "basefont",
  "blockquote",
  "body",
  "caption",
  "center",
  "col",
  "colgroup",
  "dd",
  "details",
  "dialog",
  "dir",
  "div",
  "dl",
  "dt",
  "fieldset",
  "figcaption",
  "figure",
  "footer",
  "form",
  "frame",
  "frameset",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "head",
  "header",
  "hr",
  "html",
  "iframe",
  "legend",
  "li",
  "link",
  "main",
  "menu",
  "menuitem",
  "nav",
  "noframes",
  "ol",
  "optgroup",
  "option",
  "p",
  "param",
  "search",
  "section",
  "summary",
  "table",
  "tbody",
  "td",
  "tfoot",
  "th",
  "thead",
  "title",
  "tr",
  "track",
  "ul"
], ou = ["pre", "script", "style", "textarea"], Xx = {
  concrete: !0,
  name: "htmlFlow",
  resolveTo: Jx,
  tokenize: Zx
}, Qx = {
  partial: !0,
  tokenize: e1
};
function Jx(e) {
  let t = e.length;
  for (; t-- && !(e[t][0] === "enter" && e[t][1].type === "htmlFlow"); )
    ;
  return t > 1 && e[t - 2][1].type === "linePrefix" && (e[t][1].start = e[t - 2][1].start, e[t + 1][1].start = e[t - 2][1].start, e.splice(t - 2, 2)), e;
}
function Zx(e, t, n) {
  const r = this;
  let i, o, a, s, l;
  return c;
  function c(T) {
    return f(T);
  }
  function f(T) {
    return e.enter("htmlFlow"), e.enter("htmlFlowData"), e.consume(T), u;
  }
  function u(T) {
    return T === 33 ? (e.consume(T), p) : T === 47 ? (e.consume(T), o = !0, y) : T === 63 ? (e.consume(T), i = 3, r.interrupt ? t : E) : vt(T) ? (e.consume(T), a = String.fromCharCode(T), v) : n(T);
  }
  function p(T) {
    return T === 45 ? (e.consume(T), i = 2, h) : T === 91 ? (e.consume(T), i = 5, s = 0, m) : vt(T) ? (e.consume(T), i = 4, r.interrupt ? t : E) : n(T);
  }
  function h(T) {
    return T === 45 ? (e.consume(T), r.interrupt ? t : E) : n(T);
  }
  function m(T) {
    const ee = "CDATA[";
    return T === ee.charCodeAt(s++) ? (e.consume(T), s === ee.length ? r.interrupt ? t : M : m) : n(T);
  }
  function y(T) {
    return vt(T) ? (e.consume(T), a = String.fromCharCode(T), v) : n(T);
  }
  function v(T) {
    if (T === null || T === 47 || T === 62 || Oe(T)) {
      const ee = T === 47, Be = a.toLowerCase();
      return !ee && !o && ou.includes(Be) ? (i = 1, r.interrupt ? t(T) : M(T)) : Kx.includes(a.toLowerCase()) ? (i = 6, ee ? (e.consume(T), g) : r.interrupt ? t(T) : M(T)) : (i = 7, r.interrupt && !r.parser.lazy[r.now().line] ? n(T) : o ? x(T) : w(T));
    }
    return T === 45 || ht(T) ? (e.consume(T), a += String.fromCharCode(T), v) : n(T);
  }
  function g(T) {
    return T === 62 ? (e.consume(T), r.interrupt ? t : M) : n(T);
  }
  function x(T) {
    return ye(T) ? (e.consume(T), x) : N(T);
  }
  function w(T) {
    return T === 47 ? (e.consume(T), N) : T === 58 || T === 95 || vt(T) ? (e.consume(T), k) : ye(T) ? (e.consume(T), w) : N(T);
  }
  function k(T) {
    return T === 45 || T === 46 || T === 58 || T === 95 || ht(T) ? (e.consume(T), k) : A(T);
  }
  function A(T) {
    return T === 61 ? (e.consume(T), I) : ye(T) ? (e.consume(T), A) : w(T);
  }
  function I(T) {
    return T === null || T === 60 || T === 61 || T === 62 || T === 96 ? n(T) : T === 34 || T === 39 ? (e.consume(T), l = T, D) : ye(T) ? (e.consume(T), I) : L(T);
  }
  function D(T) {
    return T === l ? (e.consume(T), l = null, B) : T === null || le(T) ? n(T) : (e.consume(T), D);
  }
  function L(T) {
    return T === null || T === 34 || T === 39 || T === 47 || T === 60 || T === 61 || T === 62 || T === 96 || Oe(T) ? A(T) : (e.consume(T), L);
  }
  function B(T) {
    return T === 47 || T === 62 || ye(T) ? w(T) : n(T);
  }
  function N(T) {
    return T === 62 ? (e.consume(T), P) : n(T);
  }
  function P(T) {
    return T === null || le(T) ? M(T) : ye(T) ? (e.consume(T), P) : n(T);
  }
  function M(T) {
    return T === 45 && i === 2 ? (e.consume(T), X) : T === 60 && i === 1 ? (e.consume(T), J) : T === 62 && i === 4 ? (e.consume(T), ze) : T === 63 && i === 3 ? (e.consume(T), E) : T === 93 && i === 5 ? (e.consume(T), he) : le(T) && (i === 6 || i === 7) ? (e.exit("htmlFlowData"), e.check(Qx, Q, W)(T)) : T === null || le(T) ? (e.exit("htmlFlowData"), W(T)) : (e.consume(T), M);
  }
  function W(T) {
    return e.check(zs, $, Q)(T);
  }
  function $(T) {
    return e.enter("lineEnding"), e.consume(T), e.exit("lineEnding"), U;
  }
  function U(T) {
    return T === null || le(T) ? W(T) : (e.enter("htmlFlowData"), M(T));
  }
  function X(T) {
    return T === 45 ? (e.consume(T), E) : M(T);
  }
  function J(T) {
    return T === 47 ? (e.consume(T), a = "", te) : M(T);
  }
  function te(T) {
    if (T === 62) {
      const ee = a.toLowerCase();
      return ou.includes(ee) ? (e.consume(T), ze) : M(T);
    }
    return vt(T) && a.length < 8 ? (e.consume(T), a += String.fromCharCode(T), te) : M(T);
  }
  function he(T) {
    return T === 93 ? (e.consume(T), E) : M(T);
  }
  function E(T) {
    return T === 62 ? (e.consume(T), ze) : T === 45 && i === 2 ? (e.consume(T), E) : M(T);
  }
  function ze(T) {
    return T === null || le(T) ? (e.exit("htmlFlowData"), Q(T)) : (e.consume(T), ze);
  }
  function Q(T) {
    return e.exit("htmlFlow"), t(T);
  }
}
function e1(e, t, n) {
  return r;
  function r(i) {
    return e.enter("lineEnding"), e.consume(i), e.exit("lineEnding"), e.attempt(eo, t, n);
  }
}
const t1 = {
  name: "htmlText",
  tokenize: n1
};
function n1(e, t, n) {
  const r = this;
  let i, o, a;
  return s;
  function s(E) {
    return e.enter("htmlText"), e.enter("htmlTextData"), e.consume(E), l;
  }
  function l(E) {
    return E === 33 ? (e.consume(E), c) : E === 47 ? (e.consume(E), A) : E === 63 ? (e.consume(E), w) : vt(E) ? (e.consume(E), L) : n(E);
  }
  function c(E) {
    return E === 45 ? (e.consume(E), f) : E === 91 ? (e.consume(E), o = 0, m) : vt(E) ? (e.consume(E), x) : n(E);
  }
  function f(E) {
    return E === 45 ? (e.consume(E), h) : n(E);
  }
  function u(E) {
    return E === null ? n(E) : E === 45 ? (e.consume(E), p) : le(E) ? (a = u, J(E)) : (e.consume(E), u);
  }
  function p(E) {
    return E === 45 ? (e.consume(E), h) : u(E);
  }
  function h(E) {
    return E === 62 ? X(E) : E === 45 ? p(E) : u(E);
  }
  function m(E) {
    const ze = "CDATA[";
    return E === ze.charCodeAt(o++) ? (e.consume(E), o === ze.length ? y : m) : n(E);
  }
  function y(E) {
    return E === null ? n(E) : E === 93 ? (e.consume(E), v) : le(E) ? (a = y, J(E)) : (e.consume(E), y);
  }
  function v(E) {
    return E === 93 ? (e.consume(E), g) : y(E);
  }
  function g(E) {
    return E === 62 ? X(E) : E === 93 ? (e.consume(E), g) : y(E);
  }
  function x(E) {
    return E === null || E === 62 ? X(E) : le(E) ? (a = x, J(E)) : (e.consume(E), x);
  }
  function w(E) {
    return E === null ? n(E) : E === 63 ? (e.consume(E), k) : le(E) ? (a = w, J(E)) : (e.consume(E), w);
  }
  function k(E) {
    return E === 62 ? X(E) : w(E);
  }
  function A(E) {
    return vt(E) ? (e.consume(E), I) : n(E);
  }
  function I(E) {
    return E === 45 || ht(E) ? (e.consume(E), I) : D(E);
  }
  function D(E) {
    return le(E) ? (a = D, J(E)) : ye(E) ? (e.consume(E), D) : X(E);
  }
  function L(E) {
    return E === 45 || ht(E) ? (e.consume(E), L) : E === 47 || E === 62 || Oe(E) ? B(E) : n(E);
  }
  function B(E) {
    return E === 47 ? (e.consume(E), X) : E === 58 || E === 95 || vt(E) ? (e.consume(E), N) : le(E) ? (a = B, J(E)) : ye(E) ? (e.consume(E), B) : X(E);
  }
  function N(E) {
    return E === 45 || E === 46 || E === 58 || E === 95 || ht(E) ? (e.consume(E), N) : P(E);
  }
  function P(E) {
    return E === 61 ? (e.consume(E), M) : le(E) ? (a = P, J(E)) : ye(E) ? (e.consume(E), P) : B(E);
  }
  function M(E) {
    return E === null || E === 60 || E === 61 || E === 62 || E === 96 ? n(E) : E === 34 || E === 39 ? (e.consume(E), i = E, W) : le(E) ? (a = M, J(E)) : ye(E) ? (e.consume(E), M) : (e.consume(E), $);
  }
  function W(E) {
    return E === i ? (e.consume(E), i = void 0, U) : E === null ? n(E) : le(E) ? (a = W, J(E)) : (e.consume(E), W);
  }
  function $(E) {
    return E === null || E === 34 || E === 39 || E === 60 || E === 61 || E === 96 ? n(E) : E === 47 || E === 62 || Oe(E) ? B(E) : (e.consume(E), $);
  }
  function U(E) {
    return E === 47 || E === 62 || Oe(E) ? B(E) : n(E);
  }
  function X(E) {
    return E === 62 ? (e.consume(E), e.exit("htmlTextData"), e.exit("htmlText"), t) : n(E);
  }
  function J(E) {
    return e.exit("htmlTextData"), e.enter("lineEnding"), e.consume(E), e.exit("lineEnding"), te;
  }
  function te(E) {
    return ye(E) ? Te(e, he, "linePrefix", r.parser.constructs.disable.null.includes("codeIndented") ? void 0 : 4)(E) : he(E);
  }
  function he(E) {
    return e.enter("htmlTextData"), a(E);
  }
}
const Dl = {
  name: "labelEnd",
  resolveAll: a1,
  resolveTo: s1,
  tokenize: l1
}, r1 = {
  tokenize: c1
}, i1 = {
  tokenize: u1
}, o1 = {
  tokenize: d1
};
function a1(e) {
  let t = -1;
  const n = [];
  for (; ++t < e.length; ) {
    const r = e[t][1];
    if (n.push(e[t]), r.type === "labelImage" || r.type === "labelLink" || r.type === "labelEnd") {
      const i = r.type === "labelImage" ? 4 : 2;
      r.type = "data", t += i;
    }
  }
  return e.length !== n.length && qt(e, 0, e.length, n), e;
}
function s1(e, t) {
  let n = e.length, r = 0, i, o, a;
  for (; n--; ) {
    const f = e[n][1];
    if (i) {
      if (f.type === "link" || f.type === "labelLink" && f._inactive)
        break;
      e[n][0] === "enter" && f.type === "labelLink" && (f._inactive = !0);
    } else if (o) {
      if (e[n][0] === "enter" && (f.type === "labelImage" || f.type === "labelLink") && !f._balanced && (i = n, f.type !== "labelLink")) {
        r = 2;
        break;
      }
    } else f.type === "labelEnd" && (o = n);
  }
  const s = {
    type: e[i][1].type === "labelLink" ? "link" : "image",
    start: {
      ...e[i][1].start
    },
    end: {
      ...e[e.length - 1][1].end
    }
  }, l = {
    type: "label",
    start: {
      ...e[i][1].start
    },
    end: {
      ...e[o][1].end
    }
  }, c = {
    type: "labelText",
    start: {
      ...e[i + r + 2][1].end
    },
    end: {
      ...e[o - 2][1].start
    }
  };
  return a = [["enter", s, t], ["enter", l, t]], a = zt(a, e.slice(i + 1, i + r + 3)), a = zt(a, [["enter", c, t]]), a = zt(a, va(t.parser.constructs.insideSpan.null, e.slice(i + r + 4, o - 3), t)), a = zt(a, [["exit", c, t], e[o - 2], e[o - 1], ["exit", l, t]]), a = zt(a, e.slice(o + 1)), a = zt(a, [["exit", s, t]]), qt(e, i, e.length, a), e;
}
function l1(e, t, n) {
  const r = this, i = r._labelStarts;
  let o, a;
  if (i) {
    for (; i.length > 0 && i[i.length - 1]._balanced; )
      i.pop();
    o = i[i.length - 1];
  }
  return s;
  function s(p) {
    return o ? o._inactive ? u(p) : (a = r.parser.defined.includes(Gt(r.sliceSerialize({
      start: o.end,
      end: r.now()
    }))), e.enter("labelEnd"), e.enter("labelMarker"), e.consume(p), e.exit("labelMarker"), e.exit("labelEnd"), l) : n(p);
  }
  function l(p) {
    return p === 40 ? e.attempt(r1, f, a ? f : u)(p) : p === 91 ? e.attempt(i1, f, a ? c : u)(p) : a ? f(p) : u(p);
  }
  function c(p) {
    return e.attempt(o1, f, u)(p);
  }
  function f(p) {
    return i.pop(), t(p);
  }
  function u(p) {
    return o._balanced = !0, n(p);
  }
}
function c1(e, t, n) {
  return r;
  function r(u) {
    return e.enter("resource"), e.enter("resourceMarker"), e.consume(u), e.exit("resourceMarker"), i;
  }
  function i(u) {
    return Oe(u) ? Ui(e, o)(u) : o(u);
  }
  function o(u) {
    return u === 41 ? f(u) : Rh(e, a, s, "resourceDestination", "resourceDestinationLiteral", "resourceDestinationLiteralMarker", "resourceDestinationRaw", "resourceDestinationString", 32)(u);
  }
  function a(u) {
    return Oe(u) ? Ui(e, l)(u) : f(u);
  }
  function s(u) {
    return n(u);
  }
  function l(u) {
    return u === 34 || u === 39 || u === 40 ? Fh(e, c, n, "resourceTitle", "resourceTitleMarker", "resourceTitleString")(u) : f(u);
  }
  function c(u) {
    return Oe(u) ? Ui(e, f)(u) : f(u);
  }
  function f(u) {
    return u === 41 ? (e.enter("resourceMarker"), e.consume(u), e.exit("resourceMarker"), e.exit("resource"), t) : n(u);
  }
}
function u1(e, t, n) {
  const r = this;
  return i;
  function i(s) {
    return Oh.call(r, e, o, a, "reference", "referenceMarker", "referenceString")(s);
  }
  function o(s) {
    return r.parser.defined.includes(Gt(r.sliceSerialize(r.events[r.events.length - 1][1]).slice(1, -1))) ? t(s) : n(s);
  }
  function a(s) {
    return n(s);
  }
}
function d1(e, t, n) {
  return r;
  function r(o) {
    return e.enter("reference"), e.enter("referenceMarker"), e.consume(o), e.exit("referenceMarker"), i;
  }
  function i(o) {
    return o === 93 ? (e.enter("referenceMarker"), e.consume(o), e.exit("referenceMarker"), e.exit("reference"), t) : n(o);
  }
}
const f1 = {
  name: "labelStartImage",
  resolveAll: Dl.resolveAll,
  tokenize: h1
};
function h1(e, t, n) {
  const r = this;
  let i;
  return o;
  function o(l) {
    return e.enter("labelImage"), e.enter("labelImageMarker"), e.consume(l), e.exit("labelImageMarker"), a;
  }
  function a(l) {
    return l === 91 ? (e.enter("labelMarker"), e.consume(l), e.exit("labelMarker"), i = e.exit("labelImage"), s) : n(l);
  }
  function s(l) {
    return l === 94 && "_hiddenFootnoteSupport" in r.parser.constructs ? n(l) : (r._labelStarts = r._labelStarts || [], r._labelStarts.push(i), t(l));
  }
}
const p1 = {
  name: "labelStartLink",
  resolveAll: Dl.resolveAll,
  tokenize: m1
};
function m1(e, t, n) {
  const r = this;
  let i;
  return o;
  function o(s) {
    return e.enter("labelLink"), e.enter("labelMarker"), e.consume(s), e.exit("labelMarker"), i = e.exit("labelLink"), a;
  }
  function a(s) {
    return s === 94 && "_hiddenFootnoteSupport" in r.parser.constructs ? n(s) : (r._labelStarts = r._labelStarts || [], r._labelStarts.push(i), t(s));
  }
}
const Ha = {
  name: "lineEnding",
  tokenize: g1
};
function g1(e, t) {
  return n;
  function n(r) {
    return e.enter("lineEnding"), e.consume(r), e.exit("lineEnding"), Te(e, t, "linePrefix");
  }
}
const Po = {
  name: "thematicBreak",
  tokenize: y1
};
function y1(e, t, n) {
  let r = 0, i;
  return o;
  function o(c) {
    return e.enter("thematicBreak"), a(c);
  }
  function a(c) {
    return i = c, s(c);
  }
  function s(c) {
    return c === i ? (e.enter("thematicBreakSequence"), l(c)) : r >= 3 && (c === null || le(c)) ? (e.exit("thematicBreak"), t(c)) : n(c);
  }
  function l(c) {
    return c === i ? (e.consume(c), r++, l) : (e.exit("thematicBreakSequence"), ye(c) ? Te(e, s, "whitespace")(c) : s(c));
  }
}
const wt = {
  continuation: {
    tokenize: x1
  },
  exit: S1,
  name: "list",
  tokenize: w1
}, v1 = {
  partial: !0,
  tokenize: C1
}, b1 = {
  partial: !0,
  tokenize: k1
};
function w1(e, t, n) {
  const r = this, i = r.events[r.events.length - 1];
  let o = i && i[1].type === "linePrefix" ? i[2].sliceSerialize(i[1], !0).length : 0, a = 0;
  return s;
  function s(h) {
    const m = r.containerState.type || (h === 42 || h === 43 || h === 45 ? "listUnordered" : "listOrdered");
    if (m === "listUnordered" ? !r.containerState.marker || h === r.containerState.marker : Ls(h)) {
      if (r.containerState.type || (r.containerState.type = m, e.enter(m, {
        _container: !0
      })), m === "listUnordered")
        return e.enter("listItemPrefix"), h === 42 || h === 45 ? e.check(Po, n, c)(h) : c(h);
      if (!r.interrupt || h === 49)
        return e.enter("listItemPrefix"), e.enter("listItemValue"), l(h);
    }
    return n(h);
  }
  function l(h) {
    return Ls(h) && ++a < 10 ? (e.consume(h), l) : (!r.interrupt || a < 2) && (r.containerState.marker ? h === r.containerState.marker : h === 41 || h === 46) ? (e.exit("listItemValue"), c(h)) : n(h);
  }
  function c(h) {
    return e.enter("listItemMarker"), e.consume(h), e.exit("listItemMarker"), r.containerState.marker = r.containerState.marker || h, e.check(
      eo,
      // Can’t be empty when interrupting.
      r.interrupt ? n : f,
      e.attempt(v1, p, u)
    );
  }
  function f(h) {
    return r.containerState.initialBlankLine = !0, o++, p(h);
  }
  function u(h) {
    return ye(h) ? (e.enter("listItemPrefixWhitespace"), e.consume(h), e.exit("listItemPrefixWhitespace"), p) : n(h);
  }
  function p(h) {
    return r.containerState.size = o + r.sliceSerialize(e.exit("listItemPrefix"), !0).length, t(h);
  }
}
function x1(e, t, n) {
  const r = this;
  return r.containerState._closeFlow = void 0, e.check(eo, i, o);
  function i(s) {
    return r.containerState.furtherBlankLines = r.containerState.furtherBlankLines || r.containerState.initialBlankLine, Te(e, t, "listItemIndent", r.containerState.size + 1)(s);
  }
  function o(s) {
    return r.containerState.furtherBlankLines || !ye(s) ? (r.containerState.furtherBlankLines = void 0, r.containerState.initialBlankLine = void 0, a(s)) : (r.containerState.furtherBlankLines = void 0, r.containerState.initialBlankLine = void 0, e.attempt(b1, t, a)(s));
  }
  function a(s) {
    return r.containerState._closeFlow = !0, r.interrupt = void 0, Te(e, e.attempt(wt, t, n), "linePrefix", r.parser.constructs.disable.null.includes("codeIndented") ? void 0 : 4)(s);
  }
}
function k1(e, t, n) {
  const r = this;
  return Te(e, i, "listItemIndent", r.containerState.size + 1);
  function i(o) {
    const a = r.events[r.events.length - 1];
    return a && a[1].type === "listItemIndent" && a[2].sliceSerialize(a[1], !0).length === r.containerState.size ? t(o) : n(o);
  }
}
function S1(e) {
  e.exit(this.containerState.type);
}
function C1(e, t, n) {
  const r = this;
  return Te(e, i, "listItemPrefixWhitespace", r.parser.constructs.disable.null.includes("codeIndented") ? void 0 : 5);
  function i(o) {
    const a = r.events[r.events.length - 1];
    return !ye(o) && a && a[1].type === "listItemPrefixWhitespace" ? t(o) : n(o);
  }
}
const au = {
  name: "setextUnderline",
  resolveTo: I1,
  tokenize: _1
};
function I1(e, t) {
  const n = new Wo();
  let r = e.length, i, o, a;
  for (; r--; )
    if (e[r][0] === "enter") {
      if (e[r][1].type === "content") {
        i = r;
        break;
      }
      e[r][1].type === "paragraph" && (o = r);
    } else
      e[r][1].type === "content" && n.add(r, 1, []), !a && e[r][1].type === "definition" && (a = r);
  const s = {
    type: "setextHeading",
    start: {
      ...e[i][1].start
    },
    end: {
      ...e[e.length - 1][1].end
    }
  };
  return e[o][1].type = "setextHeadingText", a ? (n.add(o, 0, [["enter", s, t]]), n.add(a + 1, 0, [["exit", e[i][1], t]]), e[i][1].end = {
    ...e[a][1].end
  }) : e[i][1] = s, n.add(e.length, 0, [["exit", s, t]]), n.consume(e), e;
}
function _1(e, t, n) {
  const r = this;
  let i;
  return o;
  function o(c) {
    let f = r.events.length, u;
    for (; f--; )
      if (r.events[f][1].type !== "lineEnding" && r.events[f][1].type !== "linePrefix" && r.events[f][1].type !== "content") {
        u = r.events[f][1].type === "paragraph";
        break;
      }
    return !r.parser.lazy[r.now().line] && (r.interrupt || u) ? (e.enter("setextHeadingLine"), i = c, a(c)) : n(c);
  }
  function a(c) {
    return e.enter("setextHeadingLineSequence"), s(c);
  }
  function s(c) {
    return c === i ? (e.consume(c), s) : (e.exit("setextHeadingLineSequence"), ye(c) ? Te(e, l, "lineSuffix")(c) : l(c));
  }
  function l(c) {
    return c === null || le(c) ? (e.exit("setextHeadingLine"), t(c)) : n(c);
  }
}
const E1 = {
  tokenize: T1
};
function T1(e) {
  const t = this, n = e.attempt(
    // Try to parse a blank line.
    eo,
    r,
    // Try to parse initial flow (essentially, only code).
    e.attempt(this.parser.constructs.flowInitial, i, Te(e, e.attempt(this.parser.constructs.flow, i, e.attempt(Fx, i)), "linePrefix"))
  );
  return n;
  function r(o) {
    if (o === null) {
      e.consume(o);
      return;
    }
    return e.enter("lineEndingBlank"), e.consume(o), e.exit("lineEndingBlank"), t.currentConstruct = void 0, n;
  }
  function i(o) {
    if (o === null) {
      e.consume(o);
      return;
    }
    return e.enter("lineEnding"), e.consume(o), e.exit("lineEnding"), t.currentConstruct = void 0, n;
  }
}
const A1 = {
  resolveAll: Mh()
}, N1 = Lh("string"), P1 = Lh("text");
function Lh(e) {
  return {
    resolveAll: Mh(e === "text" ? D1 : void 0),
    tokenize: t
  };
  function t(n) {
    const r = this, i = this.parser.constructs[e], o = n.attempt(i, a, s);
    return a;
    function a(f) {
      return c(f) ? o(f) : s(f);
    }
    function s(f) {
      if (f === null) {
        n.consume(f);
        return;
      }
      return n.enter("data"), n.consume(f), l;
    }
    function l(f) {
      return c(f) ? (n.exit("data"), o(f)) : (n.consume(f), l);
    }
    function c(f) {
      if (f === null)
        return !0;
      const u = i[f];
      let p = -1;
      if (u)
        for (; ++p < u.length; ) {
          const h = u[p];
          if (!h.previous || h.previous.call(r, r.previous))
            return !0;
        }
      return !1;
    }
  }
}
function Mh(e) {
  return t;
  function t(n, r) {
    let i = -1, o;
    for (; ++i <= n.length; )
      o === void 0 ? n[i] && n[i][1].type === "data" && (o = i, i++) : (!n[i] || n[i][1].type !== "data") && (i !== o + 2 && (n[o][1].end = n[i - 1][1].end, n.splice(o + 2, i - o - 2), i = o + 2), o = void 0);
    return e ? e(n, r) : n;
  }
}
function D1(e, t) {
  const n = new Wo();
  let r = 0;
  for (; ++r <= e.length; )
    if ((r === e.length || e[r][1].type === "lineEnding") && e[r - 1][1].type === "data") {
      const i = e[r - 1][1], o = t.sliceStream(i);
      let a = o.length, s = -1, l = 0, c;
      for (; a--; ) {
        const f = o[a];
        if (typeof f == "string") {
          for (s = f.length; f.charCodeAt(s - 1) === 32; )
            l++, s--;
          if (s)
            break;
          s = -1;
        } else if (f === -2)
          c = !0, l++;
        else if (f !== -1) {
          a++;
          break;
        }
      }
      if (t._contentTypeTextTrailing && r === e.length && (l = 0), l) {
        const f = {
          type: r === e.length || c || l < 2 ? "lineSuffix" : "hardBreakTrailing",
          start: {
            _bufferIndex: a ? s : i.start._bufferIndex + s,
            _index: i.start._index + a,
            line: i.end.line,
            column: i.end.column - l,
            offset: i.end.offset - l
          },
          end: {
            ...i.end
          }
        };
        i.end = {
          ...f.start
        }, i.start.offset === i.end.offset ? Object.assign(i, f) : n.add(r, 0, [["enter", f, t], ["exit", f, t]]);
      }
      r++;
    }
  return n.consume(e), e;
}
const R1 = {
  42: wt,
  43: wt,
  45: wt,
  48: wt,
  49: wt,
  50: wt,
  51: wt,
  52: wt,
  53: wt,
  54: wt,
  55: wt,
  56: wt,
  57: wt,
  62: Ah
}, O1 = {
  91: Ux
}, F1 = {
  [-2]: ja,
  [-1]: ja,
  32: ja
}, L1 = {
  35: qx,
  42: Po,
  45: [au, Po],
  60: Xx,
  61: au,
  95: Po,
  96: iu,
  126: iu
}, M1 = {
  38: Ph,
  92: Nh
}, z1 = {
  [-5]: Ha,
  [-4]: Ha,
  [-3]: Ha,
  33: f1,
  38: Ph,
  42: Ms,
  60: [gx, t1],
  91: p1,
  92: [Wx, Nh],
  93: Dl,
  95: Ms,
  96: Ax
}, B1 = {
  null: [Ms, A1]
}, U1 = {
  null: [42, 95]
}, j1 = {
  null: []
}, H1 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  attentionMarkers: U1,
  contentInitial: O1,
  disable: j1,
  document: R1,
  flow: L1,
  flowInitial: F1,
  insideSpan: B1,
  string: M1,
  text: z1
}, Symbol.toStringTag, { value: "Module" }));
function $1(e, t, n) {
  let r = {
    _bufferIndex: -1,
    _index: 0,
    line: n && n.line || 1,
    column: n && n.column || 1,
    offset: n && n.offset || 0
  };
  const i = {}, o = [];
  let a = [], s = [];
  const l = {
    attempt: D(A),
    check: D(I),
    consume: x,
    enter: w,
    exit: k,
    interrupt: D(I, {
      interrupt: !0
    })
  }, c = {
    code: null,
    containerState: {},
    defineSkip: y,
    events: [],
    now: m,
    parser: e,
    previous: null,
    sliceSerialize: p,
    sliceStream: h,
    write: u
  };
  let f = t.tokenize.call(c, l);
  return t.resolveAll && o.push(t), c;
  function u(P) {
    return a = zt(a, P), v(), a[a.length - 1] !== null ? [] : (L(t, 0), c.events = va(o, c.events, c), c.events);
  }
  function p(P, M) {
    return V1(h(P), M);
  }
  function h(P) {
    return W1(a, P);
  }
  function m() {
    const {
      _bufferIndex: P,
      _index: M,
      line: W,
      column: $,
      offset: U
    } = r;
    return {
      _bufferIndex: P,
      _index: M,
      line: W,
      column: $,
      offset: U
    };
  }
  function y(P) {
    i[P.line] = P.column, N();
  }
  function v() {
    for (; r._index < a.length; ) {
      const P = a[r._index];
      if (typeof P == "string") {
        const M = r._index;
        for (r._bufferIndex < 0 && (r._bufferIndex = 0); r._index === M && r._bufferIndex < P.length; )
          g(P.charCodeAt(r._bufferIndex));
      } else
        g(P);
    }
  }
  function g(P) {
    f = f(P);
  }
  function x(P) {
    le(P) ? (r.line++, r.column = 1, r.offset += P === -3 ? 2 : 1, N()) : P !== -1 && (r.column++, r.offset++), r._bufferIndex < 0 ? r._index++ : (r._bufferIndex++, r._bufferIndex === // Points w/ non-negative `_bufferIndex` reference
    // strings.
    /** @type {string} */
    a[r._index].length && (r._bufferIndex = -1, r._index++)), c.previous = P;
  }
  function w(P, M) {
    const W = M || {};
    return W.type = P, W.start = m(), c.events.push(["enter", W, c]), s.push(W), W;
  }
  function k(P) {
    const M = s.pop();
    return M.end = m(), c.events.push(["exit", M, c]), M;
  }
  function A(P, M) {
    L(P, M.from);
  }
  function I(P, M) {
    M.restore();
  }
  function D(P, M) {
    return W;
    function W($, U, X) {
      let J, te, he, E;
      return Array.isArray($) ? (
        /* c8 ignore next 1 */
        Q($)
      ) : "tokenize" in $ ? (
        // Looks like a construct.
        Q([
          /** @type {Construct} */
          $
        ])
      ) : ze($);
      function ze(K) {
        return He;
        function He(de) {
          const Fe = de !== null && K[de], Le = de !== null && K.null, O = [
            // To do: add more extension tests.
            /* c8 ignore next 2 */
            ...Array.isArray(Fe) ? Fe : Fe ? [Fe] : [],
            ...Array.isArray(Le) ? Le : Le ? [Le] : []
          ];
          return Q(O)(de);
        }
      }
      function Q(K) {
        return J = K, te = 0, K.length === 0 ? X : T(K[te]);
      }
      function T(K) {
        return He;
        function He(de) {
          return E = B(), he = K, K.partial || (c.currentConstruct = K), K.name && c.parser.constructs.disable.null.includes(K.name) ? Be() : K.tokenize.call(
            // If we do have fields, create an object w/ `context` as its
            // prototype.
            // This allows a “live binding”, which is needed for `interrupt`.
            M ? Object.assign(Object.create(c), M) : c,
            l,
            ee,
            Be
          )(de);
        }
      }
      function ee(K) {
        return P(he, E), U;
      }
      function Be(K) {
        return E.restore(), ++te < J.length ? T(J[te]) : X;
      }
    }
  }
  function L(P, M) {
    P.resolveAll && !o.includes(P) && o.push(P), P.resolve && qt(c.events, M, c.events.length - M, P.resolve(c.events.slice(M), c)), P.resolveTo && (c.events = P.resolveTo(c.events, c));
  }
  function B() {
    const P = m(), M = c.previous, W = c.currentConstruct, $ = c.events.length, U = Array.from(s);
    return {
      from: $,
      restore: X
    };
    function X() {
      r = P, c.previous = M, c.currentConstruct = W, c.events.length = $, s = U, N();
    }
  }
  function N() {
    r.line in i && r.column < 2 && (r.column = i[r.line], r.offset += i[r.line] - 1);
  }
}
function W1(e, t) {
  const n = t.start._index, r = t.start._bufferIndex, i = t.end._index, o = t.end._bufferIndex;
  let a;
  if (n === i)
    a = [e[n].slice(r, o)];
  else {
    if (a = e.slice(n, i), r > -1) {
      const s = a[0];
      typeof s == "string" ? a[0] = s.slice(r) : a.shift();
    }
    o > 0 && a.push(e[i].slice(0, o));
  }
  return a;
}
function V1(e, t) {
  let n = -1;
  const r = [];
  let i;
  for (; ++n < e.length; ) {
    const o = e[n];
    let a;
    if (typeof o == "string")
      a = o;
    else
      switch (o) {
        case -5: {
          a = "\r";
          break;
        }
        case -4: {
          a = `
`;
          break;
        }
        case -3: {
          a = `\r
`;
          break;
        }
        case -2: {
          a = t ? " " : "	";
          break;
        }
        case -1: {
          if (!t && i)
            continue;
          a = " ";
          break;
        }
        default:
          a = String.fromCharCode(o);
      }
    i = o === -2, r.push(a);
  }
  return r.join("");
}
function q1(e) {
  const r = {
    constructs: (
      /** @type {FullNormalizedExtension} */
      _h([H1, ...(e || {}).extensions || []])
    ),
    content: i(cx),
    defined: [],
    document: i(dx),
    flow: i(E1),
    lazy: {},
    string: i(N1),
    text: i(P1)
  };
  return r;
  function i(o) {
    return a;
    function a(s) {
      return $1(r, o, s);
    }
  }
}
function G1(e) {
  for (; !Dh(e); )
    ;
  return e;
}
const su = /[\0\t\n\r]/g;
function Y1() {
  let e = 1, t = "", n = !0, r;
  return i;
  function i(o, a, s) {
    o = t + (typeof o == "string" ? o.toString() : new TextDecoder(a || void 0).decode(o));
    const l = [];
    let c = 0;
    for (t = "", n && (o.charCodeAt(0) === 65279 && c++, n = void 0); c < o.length; ) {
      su.lastIndex = c;
      const f = su.exec(o), u = f && f.index !== void 0 ? f.index : o.length, p = o.charCodeAt(u);
      if (!f) {
        t = o.slice(c);
        break;
      }
      if (p === 10 && c === u && r)
        l.push(-3), r = void 0;
      else
        switch (r && (l.push(-5), r = void 0), c < u && (l.push(o.slice(c, u)), e += u - c), p) {
          case 0: {
            l.push(65533), e++;
            break;
          }
          case 9: {
            const h = Math.ceil(e / 4) * 4;
            for (l.push(-2); e++ < h; )
              l.push(-1);
            break;
          }
          case 10: {
            l.push(-4), e = 1;
            break;
          }
          default:
            r = !0, e = 1;
        }
      c = u + 1;
    }
    return s && (r && l.push(-5), t && l.push(t), l.push(null)), l;
  }
}
const K1 = /\\([!-/:-@[-`{-~])|&(#(?:\d{1,7}|x[\da-f]{1,6})|[\da-z]{1,31});/gi;
function X1(e) {
  return e.replace(K1, Q1);
}
function Q1(e, t, n) {
  if (t)
    return t;
  if (n.charCodeAt(0) === 35) {
    const i = n.charCodeAt(1), o = i === 120 || i === 88;
    return Eh(n.slice(o ? 2 : 1), o ? 16 : 10);
  }
  return Pl(n) || e;
}
const zh = {}.hasOwnProperty;
function J1(e, t, n) {
  return t && typeof t == "object" && (n = t, t = void 0), Z1(n)(G1(q1(n).document().write(Y1()(e, t, !0))));
}
function Z1(e) {
  const t = {
    afterExit: [],
    beforeEnter: [],
    transforms: [],
    canContainEols: ["emphasis", "fragment", "heading", "paragraph", "strong"],
    enter: {
      autolink: a(un),
      autolinkProtocol: N,
      autolinkEmail: N,
      atxHeading: a(Ie),
      blockQuote: a(O),
      characterEscape: N,
      characterReference: N,
      codeFenced: a(ne),
      codeFencedFenceInfo: s,
      codeFencedFenceMeta: s,
      codeIndented: a(ne, s),
      codeText: a(Se, s),
      codeTextData: N,
      data: N,
      codeFlowValue: N,
      definition: a(ae),
      definitionDestinationString: s,
      definitionLabelString: s,
      definitionTitleString: s,
      emphasis: a(Pe),
      hardBreakEscape: a(cn),
      hardBreakTrailing: a(cn),
      htmlFlow: a(rt, s),
      htmlFlowData: N,
      htmlText: a(rt, s),
      htmlTextData: N,
      image: a(jt),
      label: s,
      link: a(un),
      listItem: a(On),
      listItemValue: h,
      listOrdered: a(Ze, p),
      listUnordered: a(Ze),
      paragraph: a(Ht),
      reference: ee,
      referenceString: s,
      resourceDestinationString: s,
      resourceTitleString: s,
      setextHeading: a(Ie),
      strong: a(dn),
      thematicBreak: a(It)
    },
    exit: {
      atxHeading: c(),
      atxHeadingSequence: I,
      autolink: c(),
      autolinkEmail: Le,
      autolinkProtocol: Fe,
      blockQuote: c(),
      characterEscapeValue: P,
      characterReferenceMarkerHexadecimal: K,
      characterReferenceMarkerNumeric: K,
      characterReferenceValue: He,
      characterReference: de,
      codeFenced: c(g),
      codeFencedFence: v,
      codeFencedFenceInfo: m,
      codeFencedFenceMeta: y,
      codeFlowValue: P,
      codeIndented: c(x),
      codeText: c(X),
      codeTextData: P,
      data: P,
      definition: c(),
      definitionDestinationString: A,
      definitionLabelString: w,
      definitionTitleString: k,
      emphasis: c(),
      hardBreakEscape: c(W),
      hardBreakTrailing: c(W),
      htmlFlow: c($),
      htmlFlowData: P,
      htmlText: c(U),
      htmlTextData: P,
      image: c(te),
      label: E,
      labelText: he,
      lineEnding: M,
      link: c(J),
      listItem: c(),
      listOrdered: c(),
      listUnordered: c(),
      paragraph: c(),
      referenceString: Be,
      resourceDestinationString: ze,
      resourceTitleString: Q,
      resource: T,
      setextHeading: c(B),
      setextHeadingLineSequence: L,
      setextHeadingText: D,
      strong: c(),
      thematicBreak: c()
    }
  };
  Bh(t, (e || {}).mdastExtensions || []);
  const n = {};
  return r;
  function r(z) {
    let q = {
      type: "root",
      children: [],
      position: void 0
    };
    const ie = {
      stack: [q],
      tokenStack: [],
      config: t,
      enter: l,
      exit: f,
      buffer: s,
      resume: u,
      data: n
    }, se = [], je = [];
    let _e = -1;
    for (; ++_e < z.length; )
      if (je.push(z[_e]), z[_e][1].type === "listOrdered" || z[_e][1].type === "listUnordered")
        if (z[_e][0] === "enter")
          se.push(je.length - 1);
        else {
          const me = se.pop();
          o(je, me);
        }
    for (z = je, _e = -1; ++_e < z.length; ) {
      const me = t[z[_e][0]];
      z[_e][0] === "enter" && t.beforeEnter.length > 0 && i(t.beforeEnter, {
        ...ie,
        sliceSerialize: z[_e][2].sliceSerialize
      }, z[_e][1]), zh.call(me, z[_e][1].type) && me[z[_e][1].type].call({
        ...ie,
        sliceSerialize: z[_e][2].sliceSerialize
      }, z[_e][1]), z[_e][0] === "exit" && t.afterExit.length > 0 && i(t.afterExit, {
        ...ie,
        sliceSerialize: z[_e][2].sliceSerialize
      }, z[_e][1]);
    }
    if (ie.tokenStack.length > 0) {
      const me = ie.tokenStack[ie.tokenStack.length - 1];
      (me[1] || lu).call(ie, void 0, me[0]);
    }
    for (q.position = {
      start: Hn(z.length > 0 ? z[0][1].start : {
        line: 1,
        column: 1,
        offset: 0
      }),
      end: Hn(z.length > 0 ? z[z.length - 2][1].end : {
        line: 1,
        column: 1,
        offset: 0
      })
    }, _e = -1; ++_e < t.transforms.length; )
      q = t.transforms[_e](q) || q;
    return q;
  }
  function i(z, q, ie) {
    let se = -1;
    for (; ++se < z.length; )
      z[se].call(q, ie);
  }
  function o(z, q) {
    const ie = z.length - 1;
    let se = q - 1, je = -1, _e = !1, me, Ne, _t, st;
    const Kt = [];
    for (; ++se <= ie; ) {
      const Ue = z[se];
      switch (Ue[1].type) {
        case "listUnordered":
        case "listOrdered":
        case "blockQuote": {
          Ue[0] === "enter" ? je++ : je--, st = void 0;
          break;
        }
        case "lineEndingBlank": {
          Ue[0] === "enter" && (me && !st && !je && !_t && (_t = se), st = void 0);
          break;
        }
        case "linePrefix":
        case "listItemValue":
        case "listItemMarker":
        case "listItemPrefix":
        case "listItemPrefixWhitespace":
          break;
        default:
          st = void 0;
      }
      if (!je && Ue[0] === "enter" && Ue[1].type === "listItemPrefix" || je === -1 && Ue[0] === "exit" && (Ue[1].type === "listUnordered" || Ue[1].type === "listOrdered")) {
        if (me) {
          let $e = se;
          for (Ne = void 0; $e--; ) {
            const We = z[$e];
            if (We[1].type === "lineEnding" || We[1].type === "lineEndingBlank") {
              if (We[0] === "exit") continue;
              Ne && (z[Ne][1].type = "lineEndingBlank", _e = !0), We[1].type = "lineEnding", Ne = $e;
            } else if (!(We[1].type === "linePrefix" || We[1].type === "blockQuotePrefix" || We[1].type === "blockQuotePrefixWhitespace" || We[1].type === "blockQuoteMarker" || We[1].type === "listItemIndent")) break;
          }
          _t && (!Ne || _t < Ne) && (me._spread = !0), me.end = Object.assign({}, Ne ? z[Ne][1].start : Ue[1].end), Kt.push({
            at: Ne || se,
            event: ["exit", me, Ue[2]]
          });
        }
        if (Ue[1].type === "listItemPrefix") {
          const $e = {
            type: "listItem",
            _spread: !1,
            start: Object.assign({}, Ue[1].start),
            // @ts-expect-error: we’ll add `end` in a second.
            end: void 0
          };
          me = $e, Kt.push({
            at: se,
            event: ["enter", $e, Ue[2]]
          }), _t = void 0, st = !0;
        }
      }
    }
    const $t = z.splice(q);
    let Xt = 0;
    for (se = -1; ++se < $t.length; ) {
      for (; Xt < Kt.length && Kt[Xt].at === q + se; )
        z.push(Kt[Xt++].event);
      z.push($t[se]);
    }
    z[q][1]._spread = _e;
  }
  function a(z, q) {
    return ie;
    function ie(se) {
      l.call(this, z(se), se), q && q.call(this, se);
    }
  }
  function s() {
    this.stack.push({
      type: "fragment",
      children: []
    });
  }
  function l(z, q, ie) {
    this.stack[this.stack.length - 1].children.push(z), this.stack.push(z), this.tokenStack.push([q, ie || void 0]), z.position = {
      start: Hn(q.start),
      // @ts-expect-error: `end` will be patched later.
      end: void 0
    };
  }
  function c(z) {
    return q;
    function q(ie) {
      z && z.call(this, ie), f.call(this, ie);
    }
  }
  function f(z, q) {
    const ie = this.stack.pop(), se = this.tokenStack.pop();
    if (!se)
      throw new Error("Cannot close `" + z.type + "` (" + Bi({
        start: z.start,
        end: z.end
      }) + "): it’s not open");
    se[0].type !== z.type && (q ? q.call(this, z, se[0]) : (se[1] || lu).call(this, z, se[0])), ie.position.end = Hn(z.end);
  }
  function u() {
    return Nl(this.stack.pop());
  }
  function p() {
    this.data.expectingFirstListItemValue = !0;
  }
  function h(z) {
    if (this.data.expectingFirstListItemValue) {
      const q = this.stack[this.stack.length - 2];
      q.start = Number.parseInt(this.sliceSerialize(z), 10), this.data.expectingFirstListItemValue = void 0;
    }
  }
  function m() {
    const z = this.resume(), q = this.stack[this.stack.length - 1];
    q.lang = z;
  }
  function y() {
    const z = this.resume(), q = this.stack[this.stack.length - 1];
    q.meta = z;
  }
  function v() {
    this.data.flowCodeInside || (this.buffer(), this.data.flowCodeInside = !0);
  }
  function g() {
    const z = this.resume(), q = this.stack[this.stack.length - 1];
    q.value = z.replace(/^(\r?\n|\r)|(\r?\n|\r)$/g, ""), this.data.flowCodeInside = void 0;
  }
  function x() {
    const z = this.resume(), q = this.stack[this.stack.length - 1];
    q.value = z.replace(/(\r?\n|\r)$/g, "");
  }
  function w(z) {
    const q = this.resume(), ie = this.stack[this.stack.length - 1];
    ie.label = q, ie.identifier = Gt(this.sliceSerialize(z)).toLowerCase();
  }
  function k() {
    const z = this.resume(), q = this.stack[this.stack.length - 1];
    q.title = z;
  }
  function A() {
    const z = this.resume(), q = this.stack[this.stack.length - 1];
    q.url = z;
  }
  function I(z) {
    const q = this.stack[this.stack.length - 1];
    if (!q.depth) {
      const ie = this.sliceSerialize(z).length;
      q.depth = ie;
    }
  }
  function D() {
    this.data.setextHeadingSlurpLineEnding = !0;
  }
  function L(z) {
    const q = this.stack[this.stack.length - 1];
    q.depth = this.sliceSerialize(z).codePointAt(0) === 61 ? 1 : 2;
  }
  function B() {
    this.data.setextHeadingSlurpLineEnding = void 0;
  }
  function N(z) {
    const ie = this.stack[this.stack.length - 1].children;
    let se = ie[ie.length - 1];
    (!se || se.type !== "text") && (se = tr(), se.position = {
      start: Hn(z.start),
      // @ts-expect-error: we’ll add `end` later.
      end: void 0
    }, ie.push(se)), this.stack.push(se);
  }
  function P(z) {
    const q = this.stack.pop();
    q.value += this.sliceSerialize(z), q.position.end = Hn(z.end);
  }
  function M(z) {
    const q = this.stack[this.stack.length - 1];
    if (this.data.atHardBreak) {
      const ie = q.children[q.children.length - 1];
      ie.position.end = Hn(z.end), this.data.atHardBreak = void 0;
      return;
    }
    !this.data.setextHeadingSlurpLineEnding && t.canContainEols.includes(q.type) && (N.call(this, z), P.call(this, z));
  }
  function W() {
    this.data.atHardBreak = !0;
  }
  function $() {
    const z = this.resume(), q = this.stack[this.stack.length - 1];
    q.value = z;
  }
  function U() {
    const z = this.resume(), q = this.stack[this.stack.length - 1];
    q.value = z;
  }
  function X() {
    const z = this.resume(), q = this.stack[this.stack.length - 1];
    q.value = z;
  }
  function J() {
    const z = this.stack[this.stack.length - 1];
    if (this.data.inReference) {
      const q = this.data.referenceType || "shortcut";
      z.type += "Reference", z.referenceType = q, delete z.url, delete z.title;
    } else
      delete z.identifier, delete z.label;
    this.data.referenceType = void 0;
  }
  function te() {
    const z = this.stack[this.stack.length - 1];
    if (this.data.inReference) {
      const q = this.data.referenceType || "shortcut";
      z.type += "Reference", z.referenceType = q, delete z.url, delete z.title;
    } else
      delete z.identifier, delete z.label;
    this.data.referenceType = void 0;
  }
  function he(z) {
    const q = this.sliceSerialize(z), ie = this.stack[this.stack.length - 2];
    ie.label = X1(q), ie.identifier = Gt(q).toLowerCase();
  }
  function E() {
    const z = this.stack[this.stack.length - 1], q = this.resume(), ie = this.stack[this.stack.length - 1];
    if (this.data.inReference = !0, ie.type === "link") {
      const se = z.children;
      ie.children = se;
    } else
      ie.alt = q;
  }
  function ze() {
    const z = this.resume(), q = this.stack[this.stack.length - 1];
    q.url = z;
  }
  function Q() {
    const z = this.resume(), q = this.stack[this.stack.length - 1];
    q.title = z;
  }
  function T() {
    this.data.inReference = void 0;
  }
  function ee() {
    this.data.referenceType = "collapsed";
  }
  function Be(z) {
    const q = this.resume(), ie = this.stack[this.stack.length - 1];
    ie.label = q, ie.identifier = Gt(this.sliceSerialize(z)).toLowerCase(), this.data.referenceType = "full";
  }
  function K(z) {
    this.data.characterReferenceType = z.type;
  }
  function He(z) {
    const q = this.sliceSerialize(z), ie = this.data.characterReferenceType;
    let se;
    ie ? (se = Eh(q, ie === "characterReferenceMarkerNumeric" ? 10 : 16), this.data.characterReferenceType = void 0) : se = Pl(q);
    const je = this.stack[this.stack.length - 1];
    je.value += se;
  }
  function de(z) {
    const q = this.stack.pop();
    q.position.end = Hn(z.end);
  }
  function Fe(z) {
    P.call(this, z);
    const q = this.stack[this.stack.length - 1];
    q.url = this.sliceSerialize(z);
  }
  function Le(z) {
    P.call(this, z);
    const q = this.stack[this.stack.length - 1];
    q.url = "mailto:" + this.sliceSerialize(z);
  }
  function O() {
    return {
      type: "blockquote",
      children: [],
      position: void 0
    };
  }
  function ne() {
    return {
      type: "code",
      lang: null,
      meta: null,
      value: "",
      position: void 0
    };
  }
  function Se() {
    return {
      type: "inlineCode",
      value: "",
      position: void 0
    };
  }
  function ae() {
    return {
      type: "definition",
      identifier: "",
      label: null,
      title: null,
      url: "",
      position: void 0
    };
  }
  function Pe() {
    return {
      type: "emphasis",
      children: [],
      position: void 0
    };
  }
  function Ie() {
    return {
      type: "heading",
      // @ts-expect-error `depth` will be set later.
      depth: 0,
      children: [],
      position: void 0
    };
  }
  function cn() {
    return {
      type: "break",
      position: void 0
    };
  }
  function rt() {
    return {
      type: "html",
      value: "",
      position: void 0
    };
  }
  function jt() {
    return {
      type: "image",
      title: null,
      url: "",
      alt: null,
      position: void 0
    };
  }
  function un() {
    return {
      type: "link",
      title: null,
      url: "",
      children: [],
      position: void 0
    };
  }
  function Ze(z) {
    return {
      type: "list",
      ordered: z.type === "listOrdered",
      start: null,
      spread: z._spread,
      children: [],
      position: void 0
    };
  }
  function On(z) {
    return {
      type: "listItem",
      spread: z._spread,
      checked: null,
      children: [],
      position: void 0
    };
  }
  function Ht() {
    return {
      type: "paragraph",
      children: [],
      position: void 0
    };
  }
  function dn() {
    return {
      type: "strong",
      children: [],
      position: void 0
    };
  }
  function tr() {
    return {
      type: "text",
      value: "",
      position: void 0
    };
  }
  function It() {
    return {
      type: "thematicBreak",
      position: void 0
    };
  }
}
function Hn(e) {
  return {
    line: e.line,
    column: e.column,
    offset: e.offset
  };
}
function Bh(e, t) {
  let n = -1;
  for (; ++n < t.length; ) {
    const r = t[n];
    Array.isArray(r) ? Bh(e, r) : ek(e, r);
  }
}
function ek(e, t) {
  let n;
  for (n in t)
    if (zh.call(t, n))
      switch (n) {
        case "canContainEols": {
          const r = t[n];
          r && e[n].push(...r);
          break;
        }
        case "transforms": {
          const r = t[n];
          r && e[n].push(...r);
          break;
        }
        case "afterExit":
        case "beforeEnter": {
          const r = t[n];
          r && e[n].push(r);
          break;
        }
        case "enter":
        case "exit": {
          const r = t[n];
          r && Object.assign(e[n], r);
          break;
        }
      }
}
function lu(e, t) {
  throw e ? new Error("Cannot close `" + e.type + "` (" + Bi({
    start: e.start,
    end: e.end
  }) + "): a different token (`" + t.type + "`, " + Bi({
    start: t.start,
    end: t.end
  }) + ") is open") : new Error("Cannot close document, a token (`" + t.type + "`, " + Bi({
    start: t.start,
    end: t.end
  }) + ") is still open");
}
function tk(e) {
  const t = this;
  t.parser = n;
  function n(r) {
    return J1(r, {
      ...t.data("settings"),
      ...e,
      // Note: these options are not in the readme.
      // The goal is for them to be set by plugins on `data` instead of being
      // passed by users.
      extensions: t.data("micromarkExtensions") || [],
      mdastExtensions: t.data("fromMarkdownExtensions") || []
    });
  }
}
function nk(e, t) {
  const n = {
    type: "element",
    tagName: "blockquote",
    properties: {},
    children: e.wrap(e.all(t), !0)
  };
  return e.patch(t, n), e.applyData(t, n);
}
function rk(e, t) {
  const n = { type: "element", tagName: "br", properties: {}, children: [] };
  return e.patch(t, n), [e.applyData(t, n), { type: "text", value: `
` }];
}
function ik(e, t) {
  const n = t.value ? t.value + `
` : "", r = {}, i = t.lang ? t.lang.split(/\s+/) : [];
  i.length > 0 && (r.className = ["language-" + i[0]]);
  let o = {
    type: "element",
    tagName: "code",
    properties: r,
    children: [{ type: "text", value: n }]
  };
  return t.meta && (o.data = { meta: t.meta }), e.patch(t, o), o = e.applyData(t, o), o = { type: "element", tagName: "pre", properties: {}, children: [o] }, e.patch(t, o), o;
}
function ok(e, t) {
  const n = {
    type: "element",
    tagName: "del",
    properties: {},
    children: e.all(t)
  };
  return e.patch(t, n), e.applyData(t, n);
}
function ak(e, t) {
  const n = {
    type: "element",
    tagName: "em",
    properties: {},
    children: e.all(t)
  };
  return e.patch(t, n), e.applyData(t, n);
}
function sk(e, t) {
  const n = typeof e.options.clobberPrefix == "string" ? e.options.clobberPrefix : "user-content-", r = String(t.identifier).toUpperCase(), i = yi(r.toLowerCase()), o = e.footnoteOrder.indexOf(r);
  let a, s = e.footnoteCounts.get(r);
  s === void 0 ? (s = 0, e.footnoteOrder.push(r), a = e.footnoteOrder.length) : a = o + 1, s += 1, e.footnoteCounts.set(r, s);
  const l = {
    type: "element",
    tagName: "a",
    properties: {
      href: "#" + n + "fn-" + i,
      id: n + "fnref-" + i + (s > 1 ? "-" + s : ""),
      dataFootnoteRef: !0,
      ariaDescribedBy: ["footnote-label"]
    },
    children: [{ type: "text", value: String(a) }]
  };
  e.patch(t, l);
  const c = {
    type: "element",
    tagName: "sup",
    properties: {},
    children: [l]
  };
  return e.patch(t, c), e.applyData(t, c);
}
function lk(e, t) {
  const n = {
    type: "element",
    tagName: "h" + t.depth,
    properties: {},
    children: e.all(t)
  };
  return e.patch(t, n), e.applyData(t, n);
}
function ck(e, t) {
  if (e.options.allowDangerousHtml) {
    const n = { type: "raw", value: t.value };
    return e.patch(t, n), e.applyData(t, n);
  }
}
function Uh(e, t) {
  const n = t.referenceType;
  let r = "]";
  if (n === "collapsed" ? r += "[]" : n === "full" && (r += "[" + (t.label || t.identifier) + "]"), t.type === "imageReference")
    return [{ type: "text", value: "![" + t.alt + r }];
  const i = e.all(t), o = i[0];
  o && o.type === "text" ? o.value = "[" + o.value : i.unshift({ type: "text", value: "[" });
  const a = i[i.length - 1];
  return a && a.type === "text" ? a.value += r : i.push({ type: "text", value: r }), i;
}
function uk(e, t) {
  const n = String(t.identifier).toUpperCase(), r = e.definitionById.get(n);
  if (!r)
    return Uh(e, t);
  const i = { src: yi(r.url || ""), alt: t.alt };
  r.title !== null && r.title !== void 0 && (i.title = r.title);
  const o = { type: "element", tagName: "img", properties: i, children: [] };
  return e.patch(t, o), e.applyData(t, o);
}
function dk(e, t) {
  const n = { src: yi(t.url) };
  t.alt !== null && t.alt !== void 0 && (n.alt = t.alt), t.title !== null && t.title !== void 0 && (n.title = t.title);
  const r = { type: "element", tagName: "img", properties: n, children: [] };
  return e.patch(t, r), e.applyData(t, r);
}
function fk(e, t) {
  const n = { type: "text", value: t.value.replace(/\r?\n|\r/g, " ") };
  e.patch(t, n);
  const r = {
    type: "element",
    tagName: "code",
    properties: {},
    children: [n]
  };
  return e.patch(t, r), e.applyData(t, r);
}
function hk(e, t) {
  const n = String(t.identifier).toUpperCase(), r = e.definitionById.get(n);
  if (!r)
    return Uh(e, t);
  const i = { href: yi(r.url || "") };
  r.title !== null && r.title !== void 0 && (i.title = r.title);
  const o = {
    type: "element",
    tagName: "a",
    properties: i,
    children: e.all(t)
  };
  return e.patch(t, o), e.applyData(t, o);
}
function pk(e, t) {
  const n = { href: yi(t.url) };
  t.title !== null && t.title !== void 0 && (n.title = t.title);
  const r = {
    type: "element",
    tagName: "a",
    properties: n,
    children: e.all(t)
  };
  return e.patch(t, r), e.applyData(t, r);
}
function mk(e, t, n) {
  const r = e.all(t), i = n ? gk(n) : jh(t), o = {}, a = [];
  if (typeof t.checked == "boolean") {
    const f = r[0];
    let u;
    f && f.type === "element" && f.tagName === "p" ? u = f : (u = { type: "element", tagName: "p", properties: {}, children: [] }, r.unshift(u)), u.children.length > 0 && u.children.unshift({ type: "text", value: " " }), u.children.unshift({
      type: "element",
      tagName: "input",
      properties: { type: "checkbox", checked: t.checked, disabled: !0 },
      children: []
    }), o.className = ["task-list-item"];
  }
  let s = -1;
  for (; ++s < r.length; ) {
    const f = r[s];
    (i || s !== 0 || f.type !== "element" || f.tagName !== "p") && a.push({ type: "text", value: `
` }), f.type === "element" && f.tagName === "p" && !i ? a.push(...f.children) : a.push(f);
  }
  const l = r[r.length - 1];
  l && (i || l.type !== "element" || l.tagName !== "p") && a.push({ type: "text", value: `
` });
  const c = { type: "element", tagName: "li", properties: o, children: a };
  return e.patch(t, c), e.applyData(t, c);
}
function gk(e) {
  let t = !1;
  if (e.type === "list") {
    t = e.spread || !1;
    const n = e.children;
    let r = -1;
    for (; !t && ++r < n.length; )
      t = jh(n[r]);
  }
  return t;
}
function jh(e) {
  const t = e.spread;
  return t ?? e.children.length > 1;
}
function yk(e, t) {
  const n = {}, r = e.all(t);
  let i = -1;
  for (typeof t.start == "number" && t.start !== 1 && (n.start = t.start); ++i < r.length; ) {
    const a = r[i];
    if (a.type === "element" && a.tagName === "li" && a.properties && Array.isArray(a.properties.className) && a.properties.className.includes("task-list-item")) {
      n.className = ["contains-task-list"];
      break;
    }
  }
  const o = {
    type: "element",
    tagName: t.ordered ? "ol" : "ul",
    properties: n,
    children: e.wrap(r, !0)
  };
  return e.patch(t, o), e.applyData(t, o);
}
function vk(e, t) {
  const n = {
    type: "element",
    tagName: "p",
    properties: {},
    children: e.all(t)
  };
  return e.patch(t, n), e.applyData(t, n);
}
function bk(e, t) {
  const n = { type: "root", children: e.wrap(e.all(t)) };
  return e.patch(t, n), e.applyData(t, n);
}
function wk(e, t) {
  const n = {
    type: "element",
    tagName: "strong",
    properties: {},
    children: e.all(t)
  };
  return e.patch(t, n), e.applyData(t, n);
}
function xk(e, t) {
  const n = e.all(t), r = n.shift(), i = [];
  if (r) {
    const a = {
      type: "element",
      tagName: "thead",
      properties: {},
      children: e.wrap([r], !0)
    };
    e.patch(t.children[0], a), i.push(a);
  }
  if (n.length > 0) {
    const a = {
      type: "element",
      tagName: "tbody",
      properties: {},
      children: e.wrap(n, !0)
    }, s = _l(t.children[1]), l = bh(t.children[t.children.length - 1]);
    s && l && (a.position = { start: s, end: l }), i.push(a);
  }
  const o = {
    type: "element",
    tagName: "table",
    properties: {},
    children: e.wrap(i, !0)
  };
  return e.patch(t, o), e.applyData(t, o);
}
function kk(e, t, n) {
  const r = n ? n.children : void 0, o = (r ? r.indexOf(t) : 1) === 0 ? "th" : "td", a = n && n.type === "table" ? n.align : void 0, s = a ? a.length : t.children.length;
  let l = -1;
  const c = [];
  for (; ++l < s; ) {
    const u = t.children[l], p = {}, h = a ? a[l] : void 0;
    h && (p.align = h);
    let m = { type: "element", tagName: o, properties: p, children: [] };
    u && (m.children = e.all(u), e.patch(u, m), m = e.applyData(u, m)), c.push(m);
  }
  const f = {
    type: "element",
    tagName: "tr",
    properties: {},
    children: e.wrap(c, !0)
  };
  return e.patch(t, f), e.applyData(t, f);
}
function Sk(e, t) {
  const n = {
    type: "element",
    tagName: "td",
    // Assume body cell.
    properties: {},
    children: e.all(t)
  };
  return e.patch(t, n), e.applyData(t, n);
}
const cu = 9, uu = 32;
function Ck(e) {
  const t = String(e), n = /\r?\n|\r/g;
  let r = n.exec(t), i = 0;
  const o = [];
  for (; r; )
    o.push(
      du(t.slice(i, r.index), i > 0, !0),
      r[0]
    ), i = r.index + r[0].length, r = n.exec(t);
  return o.push(du(t.slice(i), i > 0, !1)), o.join("");
}
function du(e, t, n) {
  let r = 0, i = e.length;
  if (t) {
    let o = e.codePointAt(r);
    for (; o === cu || o === uu; )
      r++, o = e.codePointAt(r);
  }
  if (n) {
    let o = e.codePointAt(i - 1);
    for (; o === cu || o === uu; )
      i--, o = e.codePointAt(i - 1);
  }
  return i > r ? e.slice(r, i) : "";
}
function Ik(e, t) {
  const n = { type: "text", value: Ck(String(t.value)) };
  return e.patch(t, n), e.applyData(t, n);
}
function _k(e, t) {
  const n = {
    type: "element",
    tagName: "hr",
    properties: {},
    children: []
  };
  return e.patch(t, n), e.applyData(t, n);
}
const Ek = {
  blockquote: nk,
  break: rk,
  code: ik,
  delete: ok,
  emphasis: ak,
  footnoteReference: sk,
  heading: lk,
  html: ck,
  imageReference: uk,
  image: dk,
  inlineCode: fk,
  linkReference: hk,
  link: pk,
  listItem: mk,
  list: yk,
  paragraph: vk,
  // @ts-expect-error: root is different, but hard to type.
  root: bk,
  strong: wk,
  table: xk,
  tableCell: Sk,
  tableRow: kk,
  text: Ik,
  thematicBreak: _k,
  toml: xo,
  yaml: xo,
  definition: xo,
  footnoteDefinition: xo
};
function xo() {
}
const Hh = -1, ba = 0, ji = 1, qo = 2, Rl = 3, Ol = 4, Fl = 5, Ll = 6, $h = 7, Wh = 8, { defineProperty: Tk } = Object, Vh = typeof self == "object" ? self : globalThis, fu = (e, t) => {
  switch (e) {
    case "Function":
    case "SharedWorker":
    case "Worker":
    case "eval":
    case "setInterval":
    case "setTimeout":
      throw new TypeError("unable to deserialize " + e);
  }
  return new Vh[e](t);
}, Ak = (e, t) => {
  const n = (i, o) => (e.set(o, i), i), r = (i) => {
    if (e.has(i))
      return e.get(i);
    const [o, a] = t[i];
    switch (o) {
      case ba:
      case Hh:
        return n(a, i);
      case ji: {
        const s = n([], i);
        for (const l of a)
          s.push(r(l));
        return s;
      }
      case qo: {
        const s = n({}, i);
        for (const [l, c] of a) {
          const f = r(l), u = r(c);
          f === "__proto__" ? Tk(s, f, {
            value: u,
            configurable: !0,
            enumerable: !0,
            writable: !0
          }) : s[f] = u;
        }
        return s;
      }
      case Rl:
        return n(new Date(a), i);
      case Ol: {
        const { source: s, flags: l } = a;
        return n(new RegExp(s, l), i);
      }
      case Fl: {
        const s = n(/* @__PURE__ */ new Map(), i);
        for (const [l, c] of a)
          s.set(r(l), r(c));
        return s;
      }
      case Ll: {
        const s = n(/* @__PURE__ */ new Set(), i);
        for (const l of a)
          s.add(r(l));
        return s;
      }
      case $h: {
        const { name: s, message: l } = a;
        return n(
          typeof Vh[s] == "function" ? fu(s, l) : new Error(l),
          i
        );
      }
      case Wh:
        return n(BigInt(a), i);
      case "BigInt":
        return n(Object(BigInt(a)), i);
      case "ArrayBuffer":
        return n(new Uint8Array(a).buffer, a);
      case "DataView": {
        const { buffer: s } = new Uint8Array(a);
        return n(new DataView(s), a);
      }
      case "-0":
        return -0;
    }
    return n(fu(o, a), i);
  };
  return r;
}, hu = (e) => Ak(/* @__PURE__ */ new Map(), e)(0), dr = "", { toString: Nk } = {}, { keys: Pk, is: Dk } = Object, Pi = (e) => {
  const t = typeof e;
  if (t !== "object" || !e)
    return [ba, t];
  const n = Nk.call(e).slice(8, -1);
  switch (n) {
    case "Array":
      return [ji, dr];
    case "Object":
      return [qo, dr];
    case "Date":
      return [Rl, dr];
    case "RegExp":
      return [Ol, dr];
    case "Map":
      return [Fl, dr];
    case "Set":
      return [Ll, dr];
    case "DataView":
      return [ji, n];
  }
  return n.includes("Array") ? [ji, n] : e instanceof Error ? [$h, e.name || "Error"] : [qo, n];
}, ko = ([e, t]) => e === ba && (t === "function" || t === "symbol"), Rk = (e, t, n, r) => {
  const i = (a, s) => {
    const l = r.push(a) - 1;
    return n.set(s, l), l;
  }, o = (a) => {
    if (n.has(a))
      return n.get(a);
    let [s, l] = Pi(a);
    switch (s) {
      case ba: {
        let f = a;
        switch (l) {
          case "bigint":
            s = Wh, f = a.toString();
            break;
          case "number":
            if (!a && Dk(a, -0))
              return r.push(["-0"]) - 1;
            break;
          case "function":
          case "symbol":
            if (e)
              throw new TypeError("unable to serialize " + l);
            f = null;
            break;
          case "undefined":
            return i([Hh], a);
        }
        return i([s, f], a);
      }
      case ji: {
        if (l) {
          let p = a;
          return l === "DataView" ? p = new Uint8Array(a.buffer) : l === "ArrayBuffer" && (p = new Uint8Array(a)), i([l, [...p]], a);
        }
        const f = [], u = i([s, f], a);
        for (const p of a)
          f.push(o(p));
        return u;
      }
      case qo: {
        if (l)
          switch (l) {
            case "BigInt":
              return i([l, a.toString()], a);
            case "Boolean":
            case "Number":
            case "String":
              return i([l, a.valueOf()], a);
          }
        if (t && "toJSON" in a)
          return o(a.toJSON());
        const f = [], u = i([s, f], a);
        for (const p of Pk(a))
          (e || !ko(Pi(a[p]))) && f.push([o(p), o(a[p])]);
        return u;
      }
      case Rl:
        return i([s, isNaN(a.getTime()) ? dr : a.toISOString()], a);
      case Ol: {
        const { source: f, flags: u } = a;
        return i([s, { source: f, flags: u }], a);
      }
      case Fl: {
        const f = [], u = i([s, f], a);
        for (const [p, h] of a)
          (e || !(ko(Pi(p)) || ko(Pi(h)))) && f.push([o(p), o(h)]);
        return u;
      }
      case Ll: {
        const f = [], u = i([s, f], a);
        for (const p of a)
          (e || !ko(Pi(p))) && f.push(o(p));
        return u;
      }
    }
    const { message: c } = a;
    return i([s, { name: l, message: c }], a);
  };
  return o;
}, pu = (e, { json: t, lossy: n } = {}) => {
  const r = [];
  return Rk(!(t || n), !!t, /* @__PURE__ */ new Map(), r)(e), r;
}, Go = typeof structuredClone == "function" ? (
  /* c8 ignore start */
  (e, t) => t && ("json" in t || "lossy" in t) ? hu(pu(e, t)) : structuredClone(e)
) : (e, t) => hu(pu(e, t));
function Ok(e, t) {
  const n = [{ type: "text", value: "↩" }];
  return t > 1 && n.push({
    type: "element",
    tagName: "sup",
    properties: {},
    children: [{ type: "text", value: String(t) }]
  }), n;
}
function Fk(e, t) {
  return "Back to reference " + (e + 1) + (t > 1 ? "-" + t : "");
}
function Lk(e) {
  const t = typeof e.options.clobberPrefix == "string" ? e.options.clobberPrefix : "user-content-", n = e.options.footnoteBackContent || Ok, r = e.options.footnoteBackLabel || Fk, i = e.options.footnoteLabel || "Footnotes", o = e.options.footnoteLabelTagName || "h2", a = e.options.footnoteLabelProperties || {
    className: ["sr-only"]
  }, s = [];
  let l = -1;
  for (; ++l < e.footnoteOrder.length; ) {
    const c = e.footnoteById.get(
      e.footnoteOrder[l]
    );
    if (!c)
      continue;
    const f = e.all(c), u = String(c.identifier).toUpperCase(), p = yi(u.toLowerCase());
    let h = 0;
    const m = [], y = e.footnoteCounts.get(u);
    for (; y !== void 0 && ++h <= y; ) {
      m.length > 0 && m.push({ type: "text", value: " " });
      let x = typeof n == "string" ? n : n(l, h);
      typeof x == "string" && (x = { type: "text", value: x }), m.push({
        type: "element",
        tagName: "a",
        properties: {
          href: "#" + t + "fnref-" + p + (h > 1 ? "-" + h : ""),
          dataFootnoteBackref: "",
          ariaLabel: typeof r == "string" ? r : r(l, h),
          className: ["data-footnote-backref"]
        },
        children: Array.isArray(x) ? x : [x]
      });
    }
    const v = f[f.length - 1];
    if (v && v.type === "element" && v.tagName === "p") {
      const x = v.children[v.children.length - 1];
      x && x.type === "text" ? x.value += " " : v.children.push({ type: "text", value: " " }), v.children.push(...m);
    } else
      f.push(...m);
    const g = {
      type: "element",
      tagName: "li",
      properties: { id: t + "fn-" + p },
      children: e.wrap(f, !0)
    };
    e.patch(c, g), s.push(g);
  }
  if (s.length !== 0)
    return {
      type: "element",
      tagName: "section",
      properties: { dataFootnotes: !0, className: ["footnotes"] },
      children: [
        {
          type: "element",
          tagName: o,
          properties: {
            ...Go(a),
            id: "footnote-label"
          },
          children: [{ type: "text", value: i }]
        },
        { type: "text", value: `
` },
        {
          type: "element",
          tagName: "ol",
          properties: {},
          children: e.wrap(s, !0)
        },
        { type: "text", value: `
` }
      ]
    };
}
const wa = (
  // Note: overloads in JSDoc can’t yet use different `@template`s.
  /**
   * @type {(
   *   (<Condition extends string>(test: Condition) => (node: unknown, index?: number | null | undefined, parent?: Parent | null | undefined, context?: unknown) => node is Node & {type: Condition}) &
   *   (<Condition extends Props>(test: Condition) => (node: unknown, index?: number | null | undefined, parent?: Parent | null | undefined, context?: unknown) => node is Node & Condition) &
   *   (<Condition extends TestFunction>(test: Condition) => (node: unknown, index?: number | null | undefined, parent?: Parent | null | undefined, context?: unknown) => node is Node & Predicate<Condition, Node>) &
   *   ((test?: null | undefined) => (node?: unknown, index?: number | null | undefined, parent?: Parent | null | undefined, context?: unknown) => node is Node) &
   *   ((test?: Test) => Check)
   * )}
   */
  /**
   * @param {Test} [test]
   * @returns {Check}
   */
  (function(e) {
    if (e == null)
      return Uk;
    if (typeof e == "function")
      return xa(e);
    if (typeof e == "object")
      return Array.isArray(e) ? Mk(e) : (
        // Cast because `ReadonlyArray` goes into the above but `isArray`
        // narrows to `Array`.
        zk(
          /** @type {Props} */
          e
        )
      );
    if (typeof e == "string")
      return Bk(e);
    throw new Error("Expected function, string, or object as test");
  })
);
function Mk(e) {
  const t = [];
  let n = -1;
  for (; ++n < e.length; )
    t[n] = wa(e[n]);
  return xa(r);
  function r(...i) {
    let o = -1;
    for (; ++o < t.length; )
      if (t[o].apply(this, i)) return !0;
    return !1;
  }
}
function zk(e) {
  const t = (
    /** @type {Record<string, unknown>} */
    e
  );
  return xa(n);
  function n(r) {
    const i = (
      /** @type {Record<string, unknown>} */
      /** @type {unknown} */
      r
    );
    let o;
    for (o in e)
      if (i[o] !== t[o]) return !1;
    return !0;
  }
}
function Bk(e) {
  return xa(t);
  function t(n) {
    return n && n.type === e;
  }
}
function xa(e) {
  return t;
  function t(n, r, i) {
    return !!(jk(n) && e.call(
      this,
      n,
      typeof r == "number" ? r : void 0,
      i || void 0
    ));
  }
}
function Uk() {
  return !0;
}
function jk(e) {
  return e !== null && typeof e == "object" && "type" in e;
}
const qh = [], Hk = !0, Bs = !1, $k = "skip";
function Gh(e, t, n, r) {
  let i;
  typeof t == "function" && typeof n != "function" ? (r = n, n = t) : i = t;
  const o = wa(i), a = r ? -1 : 1;
  s(e, void 0, [])();
  function s(l, c, f) {
    const u = (
      /** @type {Record<string, unknown>} */
      l && typeof l == "object" ? l : {}
    );
    if (typeof u.type == "string") {
      const h = (
        // `hast`
        typeof u.tagName == "string" ? u.tagName : (
          // `xast`
          typeof u.name == "string" ? u.name : void 0
        )
      );
      Object.defineProperty(p, "name", {
        value: "node (" + (l.type + (h ? "<" + h + ">" : "")) + ")"
      });
    }
    return p;
    function p() {
      let h = qh, m, y, v;
      if ((!t || o(l, c, f[f.length - 1] || void 0)) && (h = Wk(n(l, f)), h[0] === Bs))
        return h;
      if ("children" in l && l.children) {
        const g = (
          /** @type {UnistParent} */
          l
        );
        if (g.children && h[0] !== $k)
          for (y = (r ? g.children.length : -1) + a, v = f.concat(g); y > -1 && y < g.children.length; ) {
            const x = g.children[y];
            if (m = s(x, y, v)(), m[0] === Bs)
              return m;
            y = typeof m[1] == "number" ? m[1] : y + a;
          }
      }
      return h;
    }
  }
}
function Wk(e) {
  return Array.isArray(e) ? e : typeof e == "number" ? [Hk, e] : e == null ? qh : [e];
}
function Ml(e, t, n, r) {
  let i, o, a;
  typeof t == "function" && typeof n != "function" ? (o = void 0, a = t, i = n) : (o = t, a = n, i = r), Gh(e, o, s, i);
  function s(l, c) {
    const f = c[c.length - 1], u = f ? f.children.indexOf(l) : void 0;
    return a(l, u, f);
  }
}
const Us = {}.hasOwnProperty, Vk = {};
function qk(e, t) {
  const n = t || Vk, r = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Map(), o = /* @__PURE__ */ new Map(), a = { ...Ek, ...n.handlers }, s = {
    all: c,
    applyData: Yk,
    definitionById: r,
    footnoteById: i,
    footnoteCounts: o,
    footnoteOrder: [],
    handlers: a,
    one: l,
    options: n,
    patch: Gk,
    wrap: Xk
  };
  return Ml(e, function(f) {
    if (f.type === "definition" || f.type === "footnoteDefinition") {
      const u = f.type === "definition" ? r : i, p = String(f.identifier).toUpperCase();
      u.has(p) || u.set(p, f);
    }
  }), s;
  function l(f, u) {
    const p = f.type, h = s.handlers[p];
    if (Us.call(s.handlers, p) && h)
      return h(s, f, u);
    if (s.options.passThrough && s.options.passThrough.includes(p)) {
      if ("children" in f) {
        const { children: y, ...v } = f, g = Go(v);
        return g.children = s.all(f), g;
      }
      return Go(f);
    }
    return (s.options.unknownHandler || Kk)(s, f, u);
  }
  function c(f) {
    const u = [];
    if ("children" in f) {
      const p = f.children;
      let h = -1;
      for (; ++h < p.length; ) {
        const m = s.one(p[h], f);
        if (m) {
          if (h && p[h - 1].type === "break" && (!Array.isArray(m) && m.type === "text" && (m.value = mu(m.value)), !Array.isArray(m) && m.type === "element")) {
            const y = m.children[0];
            y && y.type === "text" && (y.value = mu(y.value));
          }
          Array.isArray(m) ? u.push(...m) : u.push(m);
        }
      }
    }
    return u;
  }
}
function Gk(e, t) {
  e.position && (t.position = Fw(e));
}
function Yk(e, t) {
  let n = t;
  if (e && e.data) {
    const r = e.data.hName, i = e.data.hChildren, o = e.data.hProperties;
    if (typeof r == "string")
      if (n.type === "element")
        n.tagName = r;
      else {
        const a = "children" in n ? n.children : [n];
        n = { type: "element", tagName: r, properties: {}, children: a };
      }
    n.type === "element" && o && Object.assign(n.properties, Go(o)), "children" in n && n.children && i !== null && i !== void 0 && (n.children = i);
  }
  return n;
}
function Kk(e, t) {
  const n = t.data || {}, r = "value" in t && !(Us.call(n, "hProperties") || Us.call(n, "hChildren")) ? { type: "text", value: t.value } : {
    type: "element",
    tagName: "div",
    properties: {},
    children: e.all(t)
  };
  return e.patch(t, r), e.applyData(t, r);
}
function Xk(e, t) {
  const n = [];
  let r = -1;
  for (t && n.push({ type: "text", value: `
` }); ++r < e.length; )
    r && n.push({ type: "text", value: `
` }), n.push(e[r]);
  return t && e.length > 0 && n.push({ type: "text", value: `
` }), n;
}
function mu(e) {
  let t = 0, n = e.charCodeAt(t);
  for (; n === 9 || n === 32; )
    t++, n = e.charCodeAt(t);
  return e.slice(t);
}
function gu(e, t) {
  const n = qk(e, t), r = n.one(e, void 0), i = Lk(n), o = Array.isArray(r) ? { type: "root", children: r } : r || { type: "root", children: [] };
  return i && o.children.push({ type: "text", value: `
` }, i), o;
}
function Qk(e, t) {
  return e && "run" in e ? async function(n, r) {
    const i = (
      /** @type {HastRoot} */
      gu(n, { file: r, ...t })
    );
    await e.run(i, r);
  } : function(n, r) {
    return (
      /** @type {HastRoot} */
      gu(n, { file: r, ...e || t })
    );
  };
}
function yu(e) {
  if (e)
    throw e;
}
var $a, vu;
function Jk() {
  if (vu) return $a;
  vu = 1;
  var e = Object.prototype.hasOwnProperty, t = Object.prototype.toString, n = Object.defineProperty, r = Object.getOwnPropertyDescriptor, i = function(c) {
    return typeof Array.isArray == "function" ? Array.isArray(c) : t.call(c) === "[object Array]";
  }, o = function(c) {
    if (!c || t.call(c) !== "[object Object]")
      return !1;
    var f = e.call(c, "constructor"), u = c.constructor && c.constructor.prototype && e.call(c.constructor.prototype, "isPrototypeOf");
    if (c.constructor && !f && !u)
      return !1;
    var p;
    for (p in c)
      ;
    return typeof p > "u" || e.call(c, p);
  }, a = function(c, f) {
    n && f.name === "__proto__" ? n(c, f.name, {
      enumerable: !0,
      configurable: !0,
      value: f.newValue,
      writable: !0
    }) : c[f.name] = f.newValue;
  }, s = function(c, f) {
    if (f === "__proto__")
      if (e.call(c, f)) {
        if (r)
          return r(c, f).value;
      } else return;
    return c[f];
  };
  return $a = function l() {
    var c, f, u, p, h, m, y = arguments[0], v = 1, g = arguments.length, x = !1;
    for (typeof y == "boolean" && (x = y, y = arguments[1] || {}, v = 2), (y == null || typeof y != "object" && typeof y != "function") && (y = {}); v < g; ++v)
      if (c = arguments[v], c != null)
        for (f in c)
          u = s(y, f), p = s(c, f), y !== p && (x && p && (o(p) || (h = i(p))) ? (h ? (h = !1, m = u && i(u) ? u : []) : m = u && o(u) ? u : {}, a(y, { name: f, newValue: l(x, m, p) })) : typeof p < "u" && a(y, { name: f, newValue: p }));
    return y;
  }, $a;
}
var Zk = Jk();
const Wa = /* @__PURE__ */ vh(Zk);
function js(e) {
  if (typeof e != "object" || e === null)
    return !1;
  const t = Object.getPrototypeOf(e);
  return (t === null || t === Object.prototype || Object.getPrototypeOf(t) === null) && !(Symbol.toStringTag in e) && !(Symbol.iterator in e);
}
function e0() {
  const e = [], t = { run: n, use: r };
  return t;
  function n(...i) {
    let o = -1;
    const a = i.pop();
    if (typeof a != "function")
      throw new TypeError("Expected function as last argument, not " + a);
    s(null, ...i);
    function s(l, ...c) {
      const f = e[++o];
      let u = -1;
      if (l) {
        a(l);
        return;
      }
      for (; ++u < i.length; )
        (c[u] === null || c[u] === void 0) && (c[u] = i[u]);
      i = c, f ? t0(f, s)(...c) : a(null, ...c);
    }
  }
  function r(i) {
    if (typeof i != "function")
      throw new TypeError(
        "Expected `middelware` to be a function, not " + i
      );
    return e.push(i), t;
  }
}
function t0(e, t) {
  let n;
  return r;
  function r(...a) {
    const s = e.length > a.length;
    let l;
    s && a.push(i);
    try {
      l = e.apply(this, a);
    } catch (c) {
      const f = (
        /** @type {Error} */
        c
      );
      if (s && n)
        throw f;
      return i(f);
    }
    s || (l && l.then && typeof l.then == "function" ? l.then(o, i) : l instanceof Error ? i(l) : o(l));
  }
  function i(a, ...s) {
    n || (n = !0, t(a, ...s));
  }
  function o(a) {
    i(null, a);
  }
}
const en = { basename: n0, dirname: r0, extname: i0, join: o0, sep: "/" };
function n0(e, t) {
  if (t !== void 0 && typeof t != "string")
    throw new TypeError('"ext" argument must be a string');
  to(e);
  let n = 0, r = -1, i = e.length, o;
  if (t === void 0 || t.length === 0 || t.length > e.length) {
    for (; i--; )
      if (e.codePointAt(i) === 47) {
        if (o) {
          n = i + 1;
          break;
        }
      } else r < 0 && (o = !0, r = i + 1);
    return r < 0 ? "" : e.slice(n, r);
  }
  if (t === e)
    return "";
  let a = -1, s = t.length - 1;
  for (; i--; )
    if (e.codePointAt(i) === 47) {
      if (o) {
        n = i + 1;
        break;
      }
    } else
      a < 0 && (o = !0, a = i + 1), s > -1 && (e.codePointAt(i) === t.codePointAt(s--) ? s < 0 && (r = i) : (s = -1, r = a));
  return n === r ? r = a : r < 0 && (r = e.length), e.slice(n, r);
}
function r0(e) {
  if (to(e), e.length === 0)
    return ".";
  let t = -1, n = e.length, r;
  for (; --n; )
    if (e.codePointAt(n) === 47) {
      if (r) {
        t = n;
        break;
      }
    } else r || (r = !0);
  return t < 0 ? e.codePointAt(0) === 47 ? "/" : "." : t === 1 && e.codePointAt(0) === 47 ? "//" : e.slice(0, t);
}
function i0(e) {
  to(e);
  let t = e.length, n = -1, r = 0, i = -1, o = 0, a;
  for (; t--; ) {
    const s = e.codePointAt(t);
    if (s === 47) {
      if (a) {
        r = t + 1;
        break;
      }
      continue;
    }
    n < 0 && (a = !0, n = t + 1), s === 46 ? i < 0 ? i = t : o !== 1 && (o = 1) : i > -1 && (o = -1);
  }
  return i < 0 || n < 0 || // We saw a non-dot character immediately before the dot.
  o === 0 || // The (right-most) trimmed path component is exactly `..`.
  o === 1 && i === n - 1 && i === r + 1 ? "" : e.slice(i, n);
}
function o0(...e) {
  let t = -1, n;
  for (; ++t < e.length; )
    to(e[t]), e[t] && (n = n === void 0 ? e[t] : n + "/" + e[t]);
  return n === void 0 ? "." : a0(n);
}
function a0(e) {
  to(e);
  const t = e.codePointAt(0) === 47;
  let n = s0(e, !t);
  return n.length === 0 && !t && (n = "."), n.length > 0 && e.codePointAt(e.length - 1) === 47 && (n += "/"), t ? "/" + n : n;
}
function s0(e, t) {
  let n = "", r = 0, i = -1, o = 0, a = -1, s, l;
  for (; ++a <= e.length; ) {
    if (a < e.length)
      s = e.codePointAt(a);
    else {
      if (s === 47)
        break;
      s = 47;
    }
    if (s === 47) {
      if (!(i === a - 1 || o === 1)) if (i !== a - 1 && o === 2) {
        if (n.length < 2 || r !== 2 || n.codePointAt(n.length - 1) !== 46 || n.codePointAt(n.length - 2) !== 46) {
          if (n.length > 2) {
            if (l = n.lastIndexOf("/"), l !== n.length - 1) {
              l < 0 ? (n = "", r = 0) : (n = n.slice(0, l), r = n.length - 1 - n.lastIndexOf("/")), i = a, o = 0;
              continue;
            }
          } else if (n.length > 0) {
            n = "", r = 0, i = a, o = 0;
            continue;
          }
        }
        t && (n = n.length > 0 ? n + "/.." : "..", r = 2);
      } else
        n.length > 0 ? n += "/" + e.slice(i + 1, a) : n = e.slice(i + 1, a), r = a - i - 1;
      i = a, o = 0;
    } else s === 46 && o > -1 ? o++ : o = -1;
  }
  return n;
}
function to(e) {
  if (typeof e != "string")
    throw new TypeError(
      "Path must be a string. Received " + JSON.stringify(e)
    );
}
const l0 = { cwd: c0 };
function c0() {
  return "/";
}
function Hs(e) {
  return !!(e !== null && typeof e == "object" && "href" in e && e.href && "protocol" in e && e.protocol && // @ts-expect-error: indexing is fine.
  e.auth === void 0);
}
function u0(e) {
  if (typeof e == "string")
    e = new URL(e);
  else if (!Hs(e)) {
    const t = new TypeError(
      'The "path" argument must be of type string or an instance of URL. Received `' + e + "`"
    );
    throw t.code = "ERR_INVALID_ARG_TYPE", t;
  }
  if (e.protocol !== "file:") {
    const t = new TypeError("The URL must be of scheme file");
    throw t.code = "ERR_INVALID_URL_SCHEME", t;
  }
  return d0(e);
}
function d0(e) {
  if (e.hostname !== "") {
    const r = new TypeError(
      'File URL host must be "localhost" or empty on darwin'
    );
    throw r.code = "ERR_INVALID_FILE_URL_HOST", r;
  }
  const t = e.pathname;
  let n = -1;
  for (; ++n < t.length; )
    if (t.codePointAt(n) === 37 && t.codePointAt(n + 1) === 50) {
      const r = t.codePointAt(n + 2);
      if (r === 70 || r === 102) {
        const i = new TypeError(
          "File URL path must not include encoded / characters"
        );
        throw i.code = "ERR_INVALID_FILE_URL_PATH", i;
      }
    }
  return decodeURIComponent(t);
}
const Va = (
  /** @type {const} */
  [
    "history",
    "path",
    "basename",
    "stem",
    "extname",
    "dirname"
  ]
);
class Yh {
  /**
   * Create a new virtual file.
   *
   * `options` is treated as:
   *
   * *   `string` or `Uint8Array` — `{value: options}`
   * *   `URL` — `{path: options}`
   * *   `VFile` — shallow copies its data over to the new file
   * *   `object` — all fields are shallow copied over to the new file
   *
   * Path related fields are set in the following order (least specific to
   * most specific): `history`, `path`, `basename`, `stem`, `extname`,
   * `dirname`.
   *
   * You cannot set `dirname` or `extname` without setting either `history`,
   * `path`, `basename`, or `stem` too.
   *
   * @param {Compatible | null | undefined} [value]
   *   File value.
   * @returns
   *   New instance.
   */
  constructor(t) {
    let n;
    t ? Hs(t) ? n = { path: t } : typeof t == "string" || f0(t) ? n = { value: t } : n = t : n = {}, this.cwd = "cwd" in n ? "" : l0.cwd(), this.data = {}, this.history = [], this.messages = [], this.value, this.map, this.result, this.stored;
    let r = -1;
    for (; ++r < Va.length; ) {
      const o = Va[r];
      o in n && n[o] !== void 0 && n[o] !== null && (this[o] = o === "history" ? [...n[o]] : n[o]);
    }
    let i;
    for (i in n)
      Va.includes(i) || (this[i] = n[i]);
  }
  /**
   * Get the basename (including extname) (example: `'index.min.js'`).
   *
   * @returns {string | undefined}
   *   Basename.
   */
  get basename() {
    return typeof this.path == "string" ? en.basename(this.path) : void 0;
  }
  /**
   * Set basename (including extname) (`'index.min.js'`).
   *
   * Cannot contain path separators (`'/'` on unix, macOS, and browsers, `'\'`
   * on windows).
   * Cannot be nullified (use `file.path = file.dirname` instead).
   *
   * @param {string} basename
   *   Basename.
   * @returns {undefined}
   *   Nothing.
   */
  set basename(t) {
    Ga(t, "basename"), qa(t, "basename"), this.path = en.join(this.dirname || "", t);
  }
  /**
   * Get the parent path (example: `'~'`).
   *
   * @returns {string | undefined}
   *   Dirname.
   */
  get dirname() {
    return typeof this.path == "string" ? en.dirname(this.path) : void 0;
  }
  /**
   * Set the parent path (example: `'~'`).
   *
   * Cannot be set if there’s no `path` yet.
   *
   * @param {string | undefined} dirname
   *   Dirname.
   * @returns {undefined}
   *   Nothing.
   */
  set dirname(t) {
    bu(this.basename, "dirname"), this.path = en.join(t || "", this.basename);
  }
  /**
   * Get the extname (including dot) (example: `'.js'`).
   *
   * @returns {string | undefined}
   *   Extname.
   */
  get extname() {
    return typeof this.path == "string" ? en.extname(this.path) : void 0;
  }
  /**
   * Set the extname (including dot) (example: `'.js'`).
   *
   * Cannot contain path separators (`'/'` on unix, macOS, and browsers, `'\'`
   * on windows).
   * Cannot be set if there’s no `path` yet.
   *
   * @param {string | undefined} extname
   *   Extname.
   * @returns {undefined}
   *   Nothing.
   */
  set extname(t) {
    if (qa(t, "extname"), bu(this.dirname, "extname"), t) {
      if (t.codePointAt(0) !== 46)
        throw new Error("`extname` must start with `.`");
      if (t.includes(".", 1))
        throw new Error("`extname` cannot contain multiple dots");
    }
    this.path = en.join(this.dirname, this.stem + (t || ""));
  }
  /**
   * Get the full path (example: `'~/index.min.js'`).
   *
   * @returns {string}
   *   Path.
   */
  get path() {
    return this.history[this.history.length - 1];
  }
  /**
   * Set the full path (example: `'~/index.min.js'`).
   *
   * Cannot be nullified.
   * You can set a file URL (a `URL` object with a `file:` protocol) which will
   * be turned into a path with `url.fileURLToPath`.
   *
   * @param {URL | string} path
   *   Path.
   * @returns {undefined}
   *   Nothing.
   */
  set path(t) {
    Hs(t) && (t = u0(t)), Ga(t, "path"), this.path !== t && this.history.push(t);
  }
  /**
   * Get the stem (basename w/o extname) (example: `'index.min'`).
   *
   * @returns {string | undefined}
   *   Stem.
   */
  get stem() {
    return typeof this.path == "string" ? en.basename(this.path, this.extname) : void 0;
  }
  /**
   * Set the stem (basename w/o extname) (example: `'index.min'`).
   *
   * Cannot contain path separators (`'/'` on unix, macOS, and browsers, `'\'`
   * on windows).
   * Cannot be nullified (use `file.path = file.dirname` instead).
   *
   * @param {string} stem
   *   Stem.
   * @returns {undefined}
   *   Nothing.
   */
  set stem(t) {
    Ga(t, "stem"), qa(t, "stem"), this.path = en.join(this.dirname || "", t + (this.extname || ""));
  }
  // Normal prototypal methods.
  /**
   * Create a fatal message for `reason` associated with the file.
   *
   * The `fatal` field of the message is set to `true` (error; file not usable)
   * and the `file` field is set to the current file path.
   * The message is added to the `messages` field on `file`.
   *
   * > 🪦 **Note**: also has obsolete signatures.
   *
   * @overload
   * @param {string} reason
   * @param {MessageOptions | null | undefined} [options]
   * @returns {never}
   *
   * @overload
   * @param {string} reason
   * @param {Node | NodeLike | null | undefined} parent
   * @param {string | null | undefined} [origin]
   * @returns {never}
   *
   * @overload
   * @param {string} reason
   * @param {Point | Position | null | undefined} place
   * @param {string | null | undefined} [origin]
   * @returns {never}
   *
   * @overload
   * @param {string} reason
   * @param {string | null | undefined} [origin]
   * @returns {never}
   *
   * @overload
   * @param {Error | VFileMessage} cause
   * @param {Node | NodeLike | null | undefined} parent
   * @param {string | null | undefined} [origin]
   * @returns {never}
   *
   * @overload
   * @param {Error | VFileMessage} cause
   * @param {Point | Position | null | undefined} place
   * @param {string | null | undefined} [origin]
   * @returns {never}
   *
   * @overload
   * @param {Error | VFileMessage} cause
   * @param {string | null | undefined} [origin]
   * @returns {never}
   *
   * @param {Error | VFileMessage | string} causeOrReason
   *   Reason for message, should use markdown.
   * @param {Node | NodeLike | MessageOptions | Point | Position | string | null | undefined} [optionsOrParentOrPlace]
   *   Configuration (optional).
   * @param {string | null | undefined} [origin]
   *   Place in code where the message originates (example:
   *   `'my-package:my-rule'` or `'my-rule'`).
   * @returns {never}
   *   Never.
   * @throws {VFileMessage}
   *   Message.
   */
  fail(t, n, r) {
    const i = this.message(t, n, r);
    throw i.fatal = !0, i;
  }
  /**
   * Create an info message for `reason` associated with the file.
   *
   * The `fatal` field of the message is set to `undefined` (info; change
   * likely not needed) and the `file` field is set to the current file path.
   * The message is added to the `messages` field on `file`.
   *
   * > 🪦 **Note**: also has obsolete signatures.
   *
   * @overload
   * @param {string} reason
   * @param {MessageOptions | null | undefined} [options]
   * @returns {VFileMessage}
   *
   * @overload
   * @param {string} reason
   * @param {Node | NodeLike | null | undefined} parent
   * @param {string | null | undefined} [origin]
   * @returns {VFileMessage}
   *
   * @overload
   * @param {string} reason
   * @param {Point | Position | null | undefined} place
   * @param {string | null | undefined} [origin]
   * @returns {VFileMessage}
   *
   * @overload
   * @param {string} reason
   * @param {string | null | undefined} [origin]
   * @returns {VFileMessage}
   *
   * @overload
   * @param {Error | VFileMessage} cause
   * @param {Node | NodeLike | null | undefined} parent
   * @param {string | null | undefined} [origin]
   * @returns {VFileMessage}
   *
   * @overload
   * @param {Error | VFileMessage} cause
   * @param {Point | Position | null | undefined} place
   * @param {string | null | undefined} [origin]
   * @returns {VFileMessage}
   *
   * @overload
   * @param {Error | VFileMessage} cause
   * @param {string | null | undefined} [origin]
   * @returns {VFileMessage}
   *
   * @param {Error | VFileMessage | string} causeOrReason
   *   Reason for message, should use markdown.
   * @param {Node | NodeLike | MessageOptions | Point | Position | string | null | undefined} [optionsOrParentOrPlace]
   *   Configuration (optional).
   * @param {string | null | undefined} [origin]
   *   Place in code where the message originates (example:
   *   `'my-package:my-rule'` or `'my-rule'`).
   * @returns {VFileMessage}
   *   Message.
   */
  info(t, n, r) {
    const i = this.message(t, n, r);
    return i.fatal = void 0, i;
  }
  /**
   * Create a message for `reason` associated with the file.
   *
   * The `fatal` field of the message is set to `false` (warning; change may be
   * needed) and the `file` field is set to the current file path.
   * The message is added to the `messages` field on `file`.
   *
   * > 🪦 **Note**: also has obsolete signatures.
   *
   * @overload
   * @param {string} reason
   * @param {MessageOptions | null | undefined} [options]
   * @returns {VFileMessage}
   *
   * @overload
   * @param {string} reason
   * @param {Node | NodeLike | null | undefined} parent
   * @param {string | null | undefined} [origin]
   * @returns {VFileMessage}
   *
   * @overload
   * @param {string} reason
   * @param {Point | Position | null | undefined} place
   * @param {string | null | undefined} [origin]
   * @returns {VFileMessage}
   *
   * @overload
   * @param {string} reason
   * @param {string | null | undefined} [origin]
   * @returns {VFileMessage}
   *
   * @overload
   * @param {Error | VFileMessage} cause
   * @param {Node | NodeLike | null | undefined} parent
   * @param {string | null | undefined} [origin]
   * @returns {VFileMessage}
   *
   * @overload
   * @param {Error | VFileMessage} cause
   * @param {Point | Position | null | undefined} place
   * @param {string | null | undefined} [origin]
   * @returns {VFileMessage}
   *
   * @overload
   * @param {Error | VFileMessage} cause
   * @param {string | null | undefined} [origin]
   * @returns {VFileMessage}
   *
   * @param {Error | VFileMessage | string} causeOrReason
   *   Reason for message, should use markdown.
   * @param {Node | NodeLike | MessageOptions | Point | Position | string | null | undefined} [optionsOrParentOrPlace]
   *   Configuration (optional).
   * @param {string | null | undefined} [origin]
   *   Place in code where the message originates (example:
   *   `'my-package:my-rule'` or `'my-rule'`).
   * @returns {VFileMessage}
   *   Message.
   */
  message(t, n, r) {
    const i = new pt(
      // @ts-expect-error: the overloads are fine.
      t,
      n,
      r
    );
    return this.path && (i.name = this.path + ":" + i.name, i.file = this.path), i.fatal = !1, this.messages.push(i), i;
  }
  /**
   * Serialize the file.
   *
   * > **Note**: which encodings are supported depends on the engine.
   * > For info on Node.js, see:
   * > <https://nodejs.org/api/util.html#whatwg-supported-encodings>.
   *
   * @param {string | null | undefined} [encoding='utf8']
   *   Character encoding to understand `value` as when it’s a `Uint8Array`
   *   (default: `'utf-8'`).
   * @returns {string}
   *   Serialized file.
   */
  toString(t) {
    return this.value === void 0 ? "" : typeof this.value == "string" ? this.value : new TextDecoder(t || void 0).decode(this.value);
  }
}
function qa(e, t) {
  if (e && e.includes(en.sep))
    throw new Error(
      "`" + t + "` cannot be a path: did not expect `" + en.sep + "`"
    );
}
function Ga(e, t) {
  if (!e)
    throw new Error("`" + t + "` cannot be empty");
}
function bu(e, t) {
  if (!e)
    throw new Error("Setting `" + t + "` requires `path` to be set too");
}
function f0(e) {
  return !!(e && typeof e == "object" && "byteLength" in e && "byteOffset" in e);
}
const h0 = (
  /**
   * @type {new <Parameters extends Array<unknown>, Result>(property: string | symbol) => (...parameters: Parameters) => Result}
   */
  /** @type {unknown} */
  /**
   * @this {Function}
   * @param {string | symbol} property
   * @returns {(...parameters: Array<unknown>) => unknown}
   */
  (function(e) {
    const r = (
      /** @type {Record<string | symbol, Function>} */
      // Prototypes do exist.
      // type-coverage:ignore-next-line
      this.constructor.prototype
    ), i = r[e], o = function() {
      return i.apply(o, arguments);
    };
    return Object.setPrototypeOf(o, r), o;
  })
), p0 = {}.hasOwnProperty;
class zl extends h0 {
  /**
   * Create a processor.
   */
  constructor() {
    super("copy"), this.Compiler = void 0, this.Parser = void 0, this.attachers = [], this.compiler = void 0, this.freezeIndex = -1, this.frozen = void 0, this.namespace = {}, this.parser = void 0, this.transformers = e0();
  }
  /**
   * Copy a processor.
   *
   * @deprecated
   *   This is a private internal method and should not be used.
   * @returns {Processor<ParseTree, HeadTree, TailTree, CompileTree, CompileResult>}
   *   New *unfrozen* processor ({@linkcode Processor}) that is
   *   configured to work the same as its ancestor.
   *   When the descendant processor is configured in the future it does not
   *   affect the ancestral processor.
   */
  copy() {
    const t = (
      /** @type {Processor<ParseTree, HeadTree, TailTree, CompileTree, CompileResult>} */
      new zl()
    );
    let n = -1;
    for (; ++n < this.attachers.length; ) {
      const r = this.attachers[n];
      t.use(...r);
    }
    return t.data(Wa(!0, {}, this.namespace)), t;
  }
  /**
   * Configure the processor with info available to all plugins.
   * Information is stored in an object.
   *
   * Typically, options can be given to a specific plugin, but sometimes it
   * makes sense to have information shared with several plugins.
   * For example, a list of HTML elements that are self-closing, which is
   * needed during all phases.
   *
   * > **Note**: setting information cannot occur on *frozen* processors.
   * > Call the processor first to create a new unfrozen processor.
   *
   * > **Note**: to register custom data in TypeScript, augment the
   * > {@linkcode Data} interface.
   *
   * @example
   *   This example show how to get and set info:
   *
   *   ```js
   *   import {unified} from 'unified'
   *
   *   const processor = unified().data('alpha', 'bravo')
   *
   *   processor.data('alpha') // => 'bravo'
   *
   *   processor.data() // => {alpha: 'bravo'}
   *
   *   processor.data({charlie: 'delta'})
   *
   *   processor.data() // => {charlie: 'delta'}
   *   ```
   *
   * @template {keyof Data} Key
   *
   * @overload
   * @returns {Data}
   *
   * @overload
   * @param {Data} dataset
   * @returns {Processor<ParseTree, HeadTree, TailTree, CompileTree, CompileResult>}
   *
   * @overload
   * @param {Key} key
   * @returns {Data[Key]}
   *
   * @overload
   * @param {Key} key
   * @param {Data[Key]} value
   * @returns {Processor<ParseTree, HeadTree, TailTree, CompileTree, CompileResult>}
   *
   * @param {Data | Key} [key]
   *   Key to get or set, or entire dataset to set, or nothing to get the
   *   entire dataset (optional).
   * @param {Data[Key]} [value]
   *   Value to set (optional).
   * @returns {unknown}
   *   The current processor when setting, the value at `key` when getting, or
   *   the entire dataset when getting without key.
   */
  data(t, n) {
    return typeof t == "string" ? arguments.length === 2 ? (Xa("data", this.frozen), this.namespace[t] = n, this) : p0.call(this.namespace, t) && this.namespace[t] || void 0 : t ? (Xa("data", this.frozen), this.namespace = t, this) : this.namespace;
  }
  /**
   * Freeze a processor.
   *
   * Frozen processors are meant to be extended and not to be configured
   * directly.
   *
   * When a processor is frozen it cannot be unfrozen.
   * New processors working the same way can be created by calling the
   * processor.
   *
   * It’s possible to freeze processors explicitly by calling `.freeze()`.
   * Processors freeze automatically when `.parse()`, `.run()`, `.runSync()`,
   * `.stringify()`, `.process()`, or `.processSync()` are called.
   *
   * @returns {Processor<ParseTree, HeadTree, TailTree, CompileTree, CompileResult>}
   *   The current processor.
   */
  freeze() {
    if (this.frozen)
      return this;
    const t = (
      /** @type {Processor} */
      /** @type {unknown} */
      this
    );
    for (; ++this.freezeIndex < this.attachers.length; ) {
      const [n, ...r] = this.attachers[this.freezeIndex];
      if (r[0] === !1)
        continue;
      r[0] === !0 && (r[0] = void 0);
      const i = n.call(t, ...r);
      typeof i == "function" && this.transformers.use(i);
    }
    return this.frozen = !0, this.freezeIndex = Number.POSITIVE_INFINITY, this;
  }
  /**
   * Parse text to a syntax tree.
   *
   * > **Note**: `parse` freezes the processor if not already *frozen*.
   *
   * > **Note**: `parse` performs the parse phase, not the run phase or other
   * > phases.
   *
   * @param {Compatible | undefined} [file]
   *   file to parse (optional); typically `string` or `VFile`; any value
   *   accepted as `x` in `new VFile(x)`.
   * @returns {ParseTree extends undefined ? Node : ParseTree}
   *   Syntax tree representing `file`.
   */
  parse(t) {
    this.freeze();
    const n = So(t), r = this.parser || this.Parser;
    return Ya("parse", r), r(String(n), n);
  }
  /**
   * Process the given file as configured on the processor.
   *
   * > **Note**: `process` freezes the processor if not already *frozen*.
   *
   * > **Note**: `process` performs the parse, run, and stringify phases.
   *
   * @overload
   * @param {Compatible | undefined} file
   * @param {ProcessCallback<VFileWithOutput<CompileResult>>} done
   * @returns {undefined}
   *
   * @overload
   * @param {Compatible | undefined} [file]
   * @returns {Promise<VFileWithOutput<CompileResult>>}
   *
   * @param {Compatible | undefined} [file]
   *   File (optional); typically `string` or `VFile`]; any value accepted as
   *   `x` in `new VFile(x)`.
   * @param {ProcessCallback<VFileWithOutput<CompileResult>> | undefined} [done]
   *   Callback (optional).
   * @returns {Promise<VFile> | undefined}
   *   Nothing if `done` is given.
   *   Otherwise a promise, rejected with a fatal error or resolved with the
   *   processed file.
   *
   *   The parsed, transformed, and compiled value is available at
   *   `file.value` (see note).
   *
   *   > **Note**: unified typically compiles by serializing: most
   *   > compilers return `string` (or `Uint8Array`).
   *   > Some compilers, such as the one configured with
   *   > [`rehype-react`][rehype-react], return other values (in this case, a
   *   > React tree).
   *   > If you’re using a compiler that doesn’t serialize, expect different
   *   > result values.
   *   >
   *   > To register custom results in TypeScript, add them to
   *   > {@linkcode CompileResultMap}.
   *
   *   [rehype-react]: https://github.com/rehypejs/rehype-react
   */
  process(t, n) {
    const r = this;
    return this.freeze(), Ya("process", this.parser || this.Parser), Ka("process", this.compiler || this.Compiler), n ? i(void 0, n) : new Promise(i);
    function i(o, a) {
      const s = So(t), l = (
        /** @type {HeadTree extends undefined ? Node : HeadTree} */
        /** @type {unknown} */
        r.parse(s)
      );
      r.run(l, s, function(f, u, p) {
        if (f || !u || !p)
          return c(f);
        const h = (
          /** @type {CompileTree extends undefined ? Node : CompileTree} */
          /** @type {unknown} */
          u
        ), m = r.stringify(h, p);
        y0(m) ? p.value = m : p.result = m, c(
          f,
          /** @type {VFileWithOutput<CompileResult>} */
          p
        );
      });
      function c(f, u) {
        f || !u ? a(f) : o ? o(u) : n(void 0, u);
      }
    }
  }
  /**
   * Process the given file as configured on the processor.
   *
   * An error is thrown if asynchronous transforms are configured.
   *
   * > **Note**: `processSync` freezes the processor if not already *frozen*.
   *
   * > **Note**: `processSync` performs the parse, run, and stringify phases.
   *
   * @param {Compatible | undefined} [file]
   *   File (optional); typically `string` or `VFile`; any value accepted as
   *   `x` in `new VFile(x)`.
   * @returns {VFileWithOutput<CompileResult>}
   *   The processed file.
   *
   *   The parsed, transformed, and compiled value is available at
   *   `file.value` (see note).
   *
   *   > **Note**: unified typically compiles by serializing: most
   *   > compilers return `string` (or `Uint8Array`).
   *   > Some compilers, such as the one configured with
   *   > [`rehype-react`][rehype-react], return other values (in this case, a
   *   > React tree).
   *   > If you’re using a compiler that doesn’t serialize, expect different
   *   > result values.
   *   >
   *   > To register custom results in TypeScript, add them to
   *   > {@linkcode CompileResultMap}.
   *
   *   [rehype-react]: https://github.com/rehypejs/rehype-react
   */
  processSync(t) {
    let n = !1, r;
    return this.freeze(), Ya("processSync", this.parser || this.Parser), Ka("processSync", this.compiler || this.Compiler), this.process(t, i), xu("processSync", "process", n), r;
    function i(o, a) {
      n = !0, yu(o), r = a;
    }
  }
  /**
   * Run *transformers* on a syntax tree.
   *
   * > **Note**: `run` freezes the processor if not already *frozen*.
   *
   * > **Note**: `run` performs the run phase, not other phases.
   *
   * @overload
   * @param {HeadTree extends undefined ? Node : HeadTree} tree
   * @param {RunCallback<TailTree extends undefined ? Node : TailTree>} done
   * @returns {undefined}
   *
   * @overload
   * @param {HeadTree extends undefined ? Node : HeadTree} tree
   * @param {Compatible | undefined} file
   * @param {RunCallback<TailTree extends undefined ? Node : TailTree>} done
   * @returns {undefined}
   *
   * @overload
   * @param {HeadTree extends undefined ? Node : HeadTree} tree
   * @param {Compatible | undefined} [file]
   * @returns {Promise<TailTree extends undefined ? Node : TailTree>}
   *
   * @param {HeadTree extends undefined ? Node : HeadTree} tree
   *   Tree to transform and inspect.
   * @param {(
   *   RunCallback<TailTree extends undefined ? Node : TailTree> |
   *   Compatible
   * )} [file]
   *   File associated with `node` (optional); any value accepted as `x` in
   *   `new VFile(x)`.
   * @param {RunCallback<TailTree extends undefined ? Node : TailTree>} [done]
   *   Callback (optional).
   * @returns {Promise<TailTree extends undefined ? Node : TailTree> | undefined}
   *   Nothing if `done` is given.
   *   Otherwise, a promise rejected with a fatal error or resolved with the
   *   transformed tree.
   */
  run(t, n, r) {
    wu(t), this.freeze();
    const i = this.transformers;
    return !r && typeof n == "function" && (r = n, n = void 0), r ? o(void 0, r) : new Promise(o);
    function o(a, s) {
      const l = So(n);
      i.run(t, l, c);
      function c(f, u, p) {
        const h = (
          /** @type {TailTree extends undefined ? Node : TailTree} */
          u || t
        );
        f ? s(f) : a ? a(h) : r(void 0, h, p);
      }
    }
  }
  /**
   * Run *transformers* on a syntax tree.
   *
   * An error is thrown if asynchronous transforms are configured.
   *
   * > **Note**: `runSync` freezes the processor if not already *frozen*.
   *
   * > **Note**: `runSync` performs the run phase, not other phases.
   *
   * @param {HeadTree extends undefined ? Node : HeadTree} tree
   *   Tree to transform and inspect.
   * @param {Compatible | undefined} [file]
   *   File associated with `node` (optional); any value accepted as `x` in
   *   `new VFile(x)`.
   * @returns {TailTree extends undefined ? Node : TailTree}
   *   Transformed tree.
   */
  runSync(t, n) {
    let r = !1, i;
    return this.run(t, n, o), xu("runSync", "run", r), i;
    function o(a, s) {
      yu(a), i = s, r = !0;
    }
  }
  /**
   * Compile a syntax tree.
   *
   * > **Note**: `stringify` freezes the processor if not already *frozen*.
   *
   * > **Note**: `stringify` performs the stringify phase, not the run phase
   * > or other phases.
   *
   * @param {CompileTree extends undefined ? Node : CompileTree} tree
   *   Tree to compile.
   * @param {Compatible | undefined} [file]
   *   File associated with `node` (optional); any value accepted as `x` in
   *   `new VFile(x)`.
   * @returns {CompileResult extends undefined ? Value : CompileResult}
   *   Textual representation of the tree (see note).
   *
   *   > **Note**: unified typically compiles by serializing: most compilers
   *   > return `string` (or `Uint8Array`).
   *   > Some compilers, such as the one configured with
   *   > [`rehype-react`][rehype-react], return other values (in this case, a
   *   > React tree).
   *   > If you’re using a compiler that doesn’t serialize, expect different
   *   > result values.
   *   >
   *   > To register custom results in TypeScript, add them to
   *   > {@linkcode CompileResultMap}.
   *
   *   [rehype-react]: https://github.com/rehypejs/rehype-react
   */
  stringify(t, n) {
    this.freeze();
    const r = So(n), i = this.compiler || this.Compiler;
    return Ka("stringify", i), wu(t), i(t, r);
  }
  /**
   * Configure the processor to use a plugin, a list of usable values, or a
   * preset.
   *
   * If the processor is already using a plugin, the previous plugin
   * configuration is changed based on the options that are passed in.
   * In other words, the plugin is not added a second time.
   *
   * > **Note**: `use` cannot be called on *frozen* processors.
   * > Call the processor first to create a new unfrozen processor.
   *
   * @example
   *   There are many ways to pass plugins to `.use()`.
   *   This example gives an overview:
   *
   *   ```js
   *   import {unified} from 'unified'
   *
   *   unified()
   *     // Plugin with options:
   *     .use(pluginA, {x: true, y: true})
   *     // Passing the same plugin again merges configuration (to `{x: true, y: false, z: true}`):
   *     .use(pluginA, {y: false, z: true})
   *     // Plugins:
   *     .use([pluginB, pluginC])
   *     // Two plugins, the second with options:
   *     .use([pluginD, [pluginE, {}]])
   *     // Preset with plugins and settings:
   *     .use({plugins: [pluginF, [pluginG, {}]], settings: {position: false}})
   *     // Settings only:
   *     .use({settings: {position: false}})
   *   ```
   *
   * @template {Array<unknown>} [Parameters=[]]
   * @template {Node | string | undefined} [Input=undefined]
   * @template [Output=Input]
   *
   * @overload
   * @param {Preset | null | undefined} [preset]
   * @returns {Processor<ParseTree, HeadTree, TailTree, CompileTree, CompileResult>}
   *
   * @overload
   * @param {PluggableList} list
   * @returns {Processor<ParseTree, HeadTree, TailTree, CompileTree, CompileResult>}
   *
   * @overload
   * @param {Plugin<Parameters, Input, Output>} plugin
   * @param {...(Parameters | [boolean])} parameters
   * @returns {UsePlugin<ParseTree, HeadTree, TailTree, CompileTree, CompileResult, Input, Output>}
   *
   * @param {PluggableList | Plugin | Preset | null | undefined} value
   *   Usable value.
   * @param {...unknown} parameters
   *   Parameters, when a plugin is given as a usable value.
   * @returns {Processor<ParseTree, HeadTree, TailTree, CompileTree, CompileResult>}
   *   Current processor.
   */
  use(t, ...n) {
    const r = this.attachers, i = this.namespace;
    if (Xa("use", this.frozen), t != null) if (typeof t == "function")
      l(t, n);
    else if (typeof t == "object")
      Array.isArray(t) ? s(t) : a(t);
    else
      throw new TypeError("Expected usable value, not `" + t + "`");
    return this;
    function o(c) {
      if (typeof c == "function")
        l(c, []);
      else if (typeof c == "object")
        if (Array.isArray(c)) {
          const [f, ...u] = (
            /** @type {PluginTuple<Array<unknown>>} */
            c
          );
          l(f, u);
        } else
          a(c);
      else
        throw new TypeError("Expected usable value, not `" + c + "`");
    }
    function a(c) {
      if (!("plugins" in c) && !("settings" in c))
        throw new Error(
          "Expected usable value but received an empty preset, which is probably a mistake: presets typically come with `plugins` and sometimes with `settings`, but this has neither"
        );
      s(c.plugins), c.settings && (i.settings = Wa(!0, i.settings, c.settings));
    }
    function s(c) {
      let f = -1;
      if (c != null) if (Array.isArray(c))
        for (; ++f < c.length; ) {
          const u = c[f];
          o(u);
        }
      else
        throw new TypeError("Expected a list of plugins, not `" + c + "`");
    }
    function l(c, f) {
      let u = -1, p = -1;
      for (; ++u < r.length; )
        if (r[u][0] === c) {
          p = u;
          break;
        }
      if (p === -1)
        r.push([c, ...f]);
      else if (f.length > 0) {
        let [h, ...m] = f;
        const y = r[p][1];
        js(y) && js(h) && (h = Wa(!0, y, h)), r[p] = [c, h, ...m];
      }
    }
  }
}
const m0 = new zl().freeze();
function Ya(e, t) {
  if (typeof t != "function")
    throw new TypeError("Cannot `" + e + "` without `parser`");
}
function Ka(e, t) {
  if (typeof t != "function")
    throw new TypeError("Cannot `" + e + "` without `compiler`");
}
function Xa(e, t) {
  if (t)
    throw new Error(
      "Cannot call `" + e + "` on a frozen processor.\nCreate a new processor first, by calling it: use `processor()` instead of `processor`."
    );
}
function wu(e) {
  if (!js(e) || typeof e.type != "string")
    throw new TypeError("Expected node, got `" + e + "`");
}
function xu(e, t, n) {
  if (!n)
    throw new Error(
      "`" + e + "` finished async. Use `" + t + "` instead"
    );
}
function So(e) {
  return g0(e) ? e : new Yh(e);
}
function g0(e) {
  return !!(e && typeof e == "object" && "message" in e && "messages" in e);
}
function y0(e) {
  return typeof e == "string" || v0(e);
}
function v0(e) {
  return !!(e && typeof e == "object" && "byteLength" in e && "byteOffset" in e);
}
const b0 = "https://github.com/remarkjs/react-markdown/blob/main/changelog.md", ku = [], Su = { allowDangerousHtml: !0 }, w0 = /^(https?|ircs?|mailto|xmpp)$/i, x0 = [
  { from: "astPlugins", id: "remove-buggy-html-in-markdown-parser" },
  { from: "allowDangerousHtml", id: "remove-buggy-html-in-markdown-parser" },
  {
    from: "allowNode",
    id: "replace-allownode-allowedtypes-and-disallowedtypes",
    to: "allowElement"
  },
  {
    from: "allowedTypes",
    id: "replace-allownode-allowedtypes-and-disallowedtypes",
    to: "allowedElements"
  },
  { from: "className", id: "remove-classname" },
  {
    from: "disallowedTypes",
    id: "replace-allownode-allowedtypes-and-disallowedtypes",
    to: "disallowedElements"
  },
  { from: "escapeHtml", id: "remove-buggy-html-in-markdown-parser" },
  { from: "includeElementIndex", id: "#remove-includeelementindex" },
  {
    from: "includeNodeIndex",
    id: "change-includenodeindex-to-includeelementindex"
  },
  { from: "linkTarget", id: "remove-linktarget" },
  { from: "plugins", id: "change-plugins-to-remarkplugins", to: "remarkPlugins" },
  { from: "rawSourcePos", id: "#remove-rawsourcepos" },
  { from: "renderers", id: "change-renderers-to-components", to: "components" },
  { from: "source", id: "change-source-to-children", to: "children" },
  { from: "sourcePos", id: "#remove-sourcepos" },
  { from: "transformImageUri", id: "#add-urltransform", to: "urlTransform" },
  { from: "transformLinkUri", id: "#add-urltransform", to: "urlTransform" }
];
function k0(e) {
  const t = S0(e), n = C0(e);
  return I0(t.runSync(t.parse(n), n), e);
}
function S0(e) {
  const t = e.rehypePlugins || ku, n = e.remarkPlugins || ku, r = e.remarkRehypeOptions ? { ...e.remarkRehypeOptions, ...Su } : Su;
  return m0().use(tk).use(n).use(Qk, r).use(t);
}
function C0(e) {
  const t = e.children || "", n = new Yh();
  return typeof t == "string" && (n.value = t), n;
}
function I0(e, t) {
  const n = t.allowedElements, r = t.allowElement, i = t.components, o = t.disallowedElements, a = t.skipHtml, s = t.unwrapDisallowed, l = t.urlTransform || _0;
  for (const f of x0)
    Object.hasOwn(t, f.from) && ("" + f.from + (f.to ? "use `" + f.to + "` instead" : "remove it") + b0 + f.id, void 0);
  return Ml(e, c), Uw(e, {
    Fragment: Ye,
    components: i,
    ignoreInvalidStyle: !0,
    jsx: d,
    jsxs: b,
    passKeys: !0,
    passNode: !0
  });
  function c(f, u, p) {
    if (f.type === "raw" && p && typeof u == "number")
      return a ? p.children.splice(u, 1) : p.children[u] = { type: "text", value: f.value }, u;
    if (f.type === "element") {
      let h;
      for (h in Ua)
        if (Object.hasOwn(Ua, h) && Object.hasOwn(f.properties, h)) {
          const m = f.properties[h], y = Ua[h];
          (y === null || y.includes(f.tagName)) && (f.properties[h] = l(String(m || ""), h, f));
        }
    }
    if (f.type === "element") {
      let h = n ? !n.includes(f.tagName) : o ? o.includes(f.tagName) : !1;
      if (!h && r && typeof u == "number" && (h = !r(f, u, p)), h && p && typeof u == "number")
        return s && f.children ? p.children.splice(u, 1, ...f.children) : p.children.splice(u, 1), u;
    }
  }
}
function _0(e) {
  const t = e.indexOf(":"), n = e.indexOf("?"), r = e.indexOf("#"), i = e.indexOf("/");
  return (
    // If there is no protocol, it’s relative.
    t === -1 || // If the first colon is after a `?`, `#`, or `/`, it’s not a protocol.
    i !== -1 && t > i || n !== -1 && t > n || r !== -1 && t > r || // It is a protocol, it should be allowed.
    w0.test(e.slice(0, t)) ? e : ""
  );
}
function Cu(e, t) {
  const n = String(e);
  if (typeof t != "string")
    throw new TypeError("Expected character");
  let r = 0, i = n.indexOf(t);
  for (; i !== -1; )
    r++, i = n.indexOf(t, i + t.length);
  return r;
}
function E0(e) {
  if (typeof e != "string")
    throw new TypeError("Expected a string");
  return e.replace(/[|\\{}()[\]^$+*?.]/g, "\\$&").replace(/-/g, "\\x2d");
}
function T0(e, t, n) {
  const i = wa((n || {}).ignore || []), o = A0(t);
  let a = -1;
  for (; ++a < o.length; )
    Gh(e, "text", s);
  function s(c, f) {
    let u = -1, p;
    for (; ++u < f.length; ) {
      const h = f[u], m = p ? p.children : void 0;
      if (i(
        h,
        m ? m.indexOf(h) : void 0,
        p
      ))
        return;
      p = h;
    }
    if (p)
      return l(c, f);
  }
  function l(c, f) {
    const u = f[f.length - 1], p = o[a][0], h = o[a][1];
    let m = 0;
    const v = u.children.indexOf(c);
    let g = !1, x = [];
    p.lastIndex = 0;
    let w = p.exec(c.value);
    for (; w; ) {
      const A = w.index, I = {
        index: w.index,
        input: w.input,
        stack: [...f, c]
      };
      let D = h(...w, I);
      if (typeof D == "string" && (D = D.length > 0 ? { type: "text", value: D } : void 0), D === !1)
        p.lastIndex = A + 1;
      else {
        if (m !== A && k({ type: "text", value: c.value.slice(m, A) }), Array.isArray(D))
          for (const L of D) k(L);
        else D && k(D);
        m = A + w[0].length, g = !0;
      }
      if (!p.global)
        break;
      w = p.exec(c.value);
    }
    return g ? (m < c.value.length && k({ type: "text", value: c.value.slice(m) }), u.children.splice(v, 1, ...x)) : x = [c], v + x.length;
    function k(A) {
      const I = x[x.length - 1];
      I && I.type === "text" && A.type === "text" ? I.value += A.value : x.push(A);
    }
  }
}
function A0(e) {
  if (!Array.isArray(e))
    throw new TypeError("Expected find and replace tuple or list of tuples");
  const t = [], n = !e[0] || Array.isArray(e[0]) ? e : [e];
  let r = -1;
  for (; ++r < n.length; ) {
    const i = n[r];
    t.push([N0(i[0]), P0(i[1])]);
  }
  return t;
}
function N0(e) {
  return typeof e == "string" ? new RegExp(E0(e), "g") : e;
}
function P0(e) {
  return typeof e == "function" ? e : function() {
    return e;
  };
}
const Qa = "phrasing", Ja = ["autolink", "link", "image", "label"];
function D0() {
  return {
    transforms: [B0],
    enter: {
      literalAutolink: O0,
      literalAutolinkEmail: Za,
      literalAutolinkHttp: Za,
      literalAutolinkWww: Za
    },
    exit: {
      literalAutolink: z0,
      literalAutolinkEmail: M0,
      literalAutolinkHttp: F0,
      literalAutolinkWww: L0
    }
  };
}
function R0() {
  return {
    unsafe: [
      {
        character: "@",
        before: "[+\\-.\\w]",
        after: "[\\-.\\w]",
        inConstruct: Qa,
        notInConstruct: Ja
      },
      {
        character: ".",
        before: "[Ww]",
        after: "[\\-.\\w]",
        inConstruct: Qa,
        notInConstruct: Ja
      },
      {
        character: ":",
        before: "[ps]",
        after: "\\/",
        inConstruct: Qa,
        notInConstruct: Ja
      }
    ]
  };
}
function O0(e) {
  this.enter({ type: "link", title: null, url: "", children: [] }, e);
}
function Za(e) {
  this.config.enter.autolinkProtocol.call(this, e);
}
function F0(e) {
  this.config.exit.autolinkProtocol.call(this, e);
}
function L0(e) {
  this.config.exit.data.call(this, e);
  const t = this.stack[this.stack.length - 1];
  t.type, t.url = "http://" + this.sliceSerialize(e);
}
function M0(e) {
  this.config.exit.autolinkEmail.call(this, e);
}
function z0(e) {
  this.exit(e);
}
function B0(e) {
  T0(
    e,
    [
      [/(https?:\/\/|www(?=\.))([-.\w]+)([^ \t\r\n]*)/gi, U0],
      [new RegExp("(?<=^|\\s|\\p{P}|\\p{S})([-.\\w+]+)@([-\\w]+(?:\\.[-\\w]+)+)", "gu"), j0]
    ],
    { ignore: ["link", "linkReference"] }
  );
}
function U0(e, t, n, r, i) {
  let o = "";
  if (!Kh(i) || (/^w/i.test(t) && (n = t + n, t = "", o = "http://"), !H0(n)))
    return !1;
  const a = $0(n + r);
  if (!a[0]) return !1;
  const s = {
    type: "link",
    title: null,
    url: o + t + a[0],
    children: [{ type: "text", value: t + a[0] }]
  };
  return a[1] ? [s, { type: "text", value: a[1] }] : s;
}
function j0(e, t, n, r) {
  return (
    // Not an expected previous character.
    !Kh(r, !0) || // Label ends in not allowed character.
    /[-\d_]$/.test(n) ? !1 : {
      type: "link",
      title: null,
      url: "mailto:" + t + "@" + n,
      children: [{ type: "text", value: t + "@" + n }]
    }
  );
}
function H0(e) {
  const t = e.split(".");
  return !(t.length < 2 || t[t.length - 1] && (/_/.test(t[t.length - 1]) || !/[a-zA-Z\d]/.test(t[t.length - 1])) || t[t.length - 2] && (/_/.test(t[t.length - 2]) || !/[a-zA-Z\d]/.test(t[t.length - 2])));
}
function $0(e) {
  const t = /[!"&'),.:;<>?\]}]+$/.exec(e);
  if (!t)
    return [e, void 0];
  e = e.slice(0, t.index);
  let n = t[0], r = n.indexOf(")");
  const i = Cu(e, "(");
  let o = Cu(e, ")");
  for (; r !== -1 && i > o; )
    e += n.slice(0, r + 1), n = n.slice(r + 1), r = n.indexOf(")"), o++;
  return [e, n];
}
function Kh(e, t) {
  const n = e.input.charCodeAt(e.index - 1);
  return (e.index === 0 || vr(n) || ya(n)) && // If it’s an email, the previous character should not be a slash.
  (!t || n !== 47);
}
Xh.peek = J0;
function W0() {
  this.buffer();
}
function V0(e) {
  this.enter({ type: "footnoteReference", identifier: "", label: "" }, e);
}
function q0() {
  this.buffer();
}
function G0(e) {
  this.enter(
    { type: "footnoteDefinition", identifier: "", label: "", children: [] },
    e
  );
}
function Y0(e) {
  const t = this.resume(), n = this.stack[this.stack.length - 1];
  n.type, n.identifier = Gt(
    this.sliceSerialize(e)
  ).toLowerCase(), n.label = t;
}
function K0(e) {
  this.exit(e);
}
function X0(e) {
  const t = this.resume(), n = this.stack[this.stack.length - 1];
  n.type, n.identifier = Gt(
    this.sliceSerialize(e)
  ).toLowerCase(), n.label = t;
}
function Q0(e) {
  this.exit(e);
}
function J0() {
  return "[";
}
function Xh(e, t, n, r) {
  const i = n.createTracker(r);
  let o = i.move("[^");
  const a = n.enter("footnoteReference"), s = n.enter("reference");
  return o += i.move(
    n.safe(n.associationId(e), { after: "]", before: o })
  ), s(), a(), o += i.move("]"), o;
}
function Z0() {
  return {
    enter: {
      gfmFootnoteCallString: W0,
      gfmFootnoteCall: V0,
      gfmFootnoteDefinitionLabelString: q0,
      gfmFootnoteDefinition: G0
    },
    exit: {
      gfmFootnoteCallString: Y0,
      gfmFootnoteCall: K0,
      gfmFootnoteDefinitionLabelString: X0,
      gfmFootnoteDefinition: Q0
    }
  };
}
function eS(e) {
  let t = !1;
  return e && e.firstLineBlank && (t = !0), {
    handlers: { footnoteDefinition: n, footnoteReference: Xh },
    // This is on by default already.
    unsafe: [{ character: "[", inConstruct: ["label", "phrasing", "reference"] }]
  };
  function n(r, i, o, a) {
    const s = o.createTracker(a);
    let l = s.move("[^");
    const c = o.enter("footnoteDefinition"), f = o.enter("label");
    return l += s.move(
      o.safe(o.associationId(r), { before: l, after: "]" })
    ), f(), l += s.move("]:"), r.children && r.children.length > 0 && (s.shift(4), l += s.move(
      (t ? `
` : " ") + o.indentLines(
        o.containerFlow(r, s.current()),
        t ? Qh : tS
      )
    )), c(), l;
  }
}
function tS(e, t, n) {
  return t === 0 ? e : Qh(e, t, n);
}
function Qh(e, t, n) {
  return (n ? "" : "    ") + e;
}
const nS = [
  "autolink",
  "destinationLiteral",
  "destinationRaw",
  "reference",
  "titleQuote",
  "titleApostrophe"
];
Bl.attention = sS;
Bl.peek = lS;
function rS() {
  return {
    canContainEols: ["delete"],
    enter: { strikethrough: oS },
    exit: { strikethrough: aS }
  };
}
function iS() {
  return {
    handlers: { delete: Bl },
    unsafe: [
      {
        character: "~",
        inConstruct: "phrasing",
        notInConstruct: nS
      }
    ]
  };
}
function oS(e) {
  this.enter({ type: "delete", children: [], position: void 0 }, e);
}
function aS(e) {
  this.exit(e);
}
function Bl(e, t, n, r) {
  const i = n.createTracker(r), o = n.stack.includes("strikethrough") ? "~" : "~~", a = n.enter("strikethrough");
  let s = i.move(o);
  return s += n.containerPhrasing(e, {
    ...i.current(),
    before: s,
    after: "~"
  }), s += i.move(o), a(), s;
}
function sS() {
  return { construct: "strikethrough", markers: ["~"], sizes: [2, 1] };
}
function lS() {
  return "~";
}
function cS(e) {
  return e.length;
}
function uS(e, t) {
  const n = t || {}, r = (n.align || []).concat(), i = n.stringLength || cS, o = [], a = [], s = [], l = [];
  let c = 0, f = -1;
  for (; ++f < e.length; ) {
    const y = [], v = [];
    let g = -1;
    for (e[f].length > c && (c = e[f].length); ++g < e[f].length; ) {
      const x = dS(e[f][g]);
      if (n.alignDelimiters !== !1) {
        const w = i(x);
        v[g] = w, (l[g] === void 0 || w > l[g]) && (l[g] = w);
      }
      y.push(x);
    }
    a[f] = y, s[f] = v;
  }
  let u = -1;
  if (typeof r == "object" && "length" in r)
    for (; ++u < c; )
      o[u] = Iu(r[u]);
  else {
    const y = Iu(r);
    for (; ++u < c; )
      o[u] = y;
  }
  u = -1;
  const p = [], h = [];
  for (; ++u < c; ) {
    const y = o[u];
    let v = "", g = "";
    y === 99 ? (v = ":", g = ":") : y === 108 ? v = ":" : y === 114 && (g = ":");
    let x = n.alignDelimiters === !1 ? 1 : Math.max(
      1,
      l[u] - v.length - g.length
    );
    const w = v + "-".repeat(x) + g;
    n.alignDelimiters !== !1 && (x = v.length + x + g.length, x > l[u] && (l[u] = x), h[u] = x), p[u] = w;
  }
  a.splice(1, 0, p), s.splice(1, 0, h), f = -1;
  const m = [];
  for (; ++f < a.length; ) {
    const y = a[f], v = s[f];
    u = -1;
    const g = [];
    for (; ++u < c; ) {
      const x = y[u] || "";
      let w = "", k = "";
      if (n.alignDelimiters !== !1) {
        const A = l[u] - (v[u] || 0), I = o[u];
        I === 114 ? w = " ".repeat(A) : I === 99 ? A % 2 ? (w = " ".repeat(A / 2 + 0.5), k = " ".repeat(A / 2 - 0.5)) : (w = " ".repeat(A / 2), k = w) : k = " ".repeat(A);
      }
      n.delimiterStart !== !1 && !u && g.push("|"), n.padding !== !1 && // Don’t add the opening space if we’re not aligning and the cell is
      // empty: there will be a closing space.
      !(n.alignDelimiters === !1 && x === "") && (n.delimiterStart !== !1 || u) && g.push(" "), n.alignDelimiters !== !1 && g.push(w), g.push(x), n.alignDelimiters !== !1 && g.push(k), n.padding !== !1 && g.push(" "), (n.delimiterEnd !== !1 || u !== c - 1) && g.push("|");
    }
    m.push(
      n.delimiterEnd === !1 ? g.join("").replace(/ +$/, "") : g.join("")
    );
  }
  return m.join(`
`);
}
function dS(e) {
  return e == null ? "" : String(e);
}
function Iu(e) {
  const t = typeof e == "string" ? e.codePointAt(0) : 0;
  return t === 67 || t === 99 ? 99 : t === 76 || t === 108 ? 108 : t === 82 || t === 114 ? 114 : 0;
}
const fS = (
  /** @type {(node?: unknown) => node is Exclude<PhrasingContent, Html>} */
  wa([
    "break",
    "delete",
    "emphasis",
    // To do: next major: removed since footnotes were added to GFM.
    "footnote",
    "footnoteReference",
    "image",
    "imageReference",
    "inlineCode",
    // Enabled by `mdast-util-math`:
    "inlineMath",
    "link",
    "linkReference",
    // Enabled by `mdast-util-mdx`:
    "mdxJsxTextElement",
    // Enabled by `mdast-util-mdx`:
    "mdxTextExpression",
    "strong",
    "text",
    // Enabled by `mdast-util-directive`:
    "textDirective"
  ])
);
function hS(e, t, n, r) {
  const i = n.enter("blockquote"), o = n.createTracker(r);
  o.move("> "), o.shift(2);
  const a = n.indentLines(
    n.containerFlow(e, o.current()),
    pS
  );
  return i(), a;
}
function pS(e, t, n) {
  return ">" + (n ? "" : " ") + e;
}
function mS(e, t) {
  return _u(e, t.inConstruct, !0) && !_u(e, t.notInConstruct, !1);
}
function _u(e, t, n) {
  if (typeof t == "string" && (t = [t]), !t || t.length === 0)
    return n;
  let r = -1;
  for (; ++r < t.length; )
    if (e.includes(t[r]))
      return !0;
  return !1;
}
function Eu(e, t, n, r) {
  let i = -1;
  for (; ++i < n.unsafe.length; ) {
    const o = n.unsafe[i];
    if (o.character === `
` && !o.before && !o.after && mS(n.stack, o))
      return /[\t ]/.test(r.before) ? "" : " ";
  }
  return `\\
`;
}
function gS(e, t) {
  const n = String(e);
  let r = n.indexOf(t), i = r, o = 0, a = 0;
  if (typeof t != "string")
    throw new TypeError("Expected substring");
  for (; r !== -1; )
    r === i ? ++o > a && (a = o) : o = 1, i = r + t.length, r = n.indexOf(t, i);
  return a;
}
function yS(e, t) {
  return !!(t.options.fences === !1 && e.value && // If there’s no info…
  !e.lang && // And there’s a non-whitespace character…
  /[^\n\r ]/.test(e.value) && // And the value doesn’t start or end in a blank…
  !/^[\t ]*(?:[\n\r]|$)|(?:^|[\n\r])[\t ]*$/.test(e.value));
}
function vS(e) {
  const t = e.options.fence || "`";
  if (t !== "`" && t !== "~")
    throw new Error(
      "Cannot serialize code with `" + t + "` for `options.fence`, expected `` ` `` or `~`"
    );
  return t;
}
function bS(e, t, n, r) {
  const i = vS(n), o = e.value || "";
  if (yS(e, n)) {
    const u = n.enter("codeIndented"), p = n.indentLines(o, wS);
    return u(), p;
  }
  const a = n.createTracker(r), s = i.repeat(Math.max(gS(o, i) + 1, 3)), l = n.enter("codeFenced"), c = i === "`" ? "GraveAccent" : "Tilde";
  let f = a.move(s);
  if (e.lang) {
    const u = n.enter(`codeFencedLang${c}`);
    f += a.move(
      n.safe(e.lang, {
        before: f,
        after: " ",
        encode: ["`"],
        ...a.current()
      })
    ), u();
  }
  if (e.lang && e.meta) {
    const u = n.enter(`codeFencedMeta${c}`);
    f += a.move(" "), f += a.move(
      n.safe(e.meta, {
        before: f,
        after: `
`,
        encode: ["`"],
        ...a.current()
      })
    ), u();
  }
  return f += a.move(`
`), o && (f += a.move(o + `
`)), f += a.move(s), l(), f;
}
function wS(e, t, n) {
  return (n ? "" : "    ") + e;
}
function Ul(e) {
  const t = e.options.quote || '"';
  if (t !== '"' && t !== "'")
    throw new Error(
      "Cannot serialize title with `" + t + "` for `options.quote`, expected `\"`, or `'`"
    );
  return t;
}
function xS(e, t, n, r) {
  const i = Ul(n), o = i === '"' ? "Quote" : "Apostrophe", a = n.enter("definition");
  let s = n.enter("label");
  const l = n.createTracker(r);
  let c = l.move("[");
  return c += l.move(
    n.safe(n.associationId(e), {
      before: c,
      after: "]",
      ...l.current()
    })
  ), c += l.move("]: "), s(), // If there’s no url, or…
  !e.url || // If there are control characters or whitespace.
  /[\0- \u007F]/.test(e.url) ? (s = n.enter("destinationLiteral"), c += l.move("<"), c += l.move(
    n.safe(e.url, { before: c, after: ">", ...l.current() })
  ), c += l.move(">")) : (s = n.enter("destinationRaw"), c += l.move(
    n.safe(e.url, {
      before: c,
      after: e.title ? " " : `
`,
      ...l.current()
    })
  )), s(), e.title && (s = n.enter(`title${o}`), c += l.move(" " + i), c += l.move(
    n.safe(e.title, {
      before: c,
      after: i,
      ...l.current()
    })
  ), c += l.move(i), s()), a(), c;
}
function kS(e) {
  const t = e.options.emphasis || "*";
  if (t !== "*" && t !== "_")
    throw new Error(
      "Cannot serialize emphasis with `" + t + "` for `options.emphasis`, expected `*`, or `_`"
    );
  return t;
}
jl.attention = SS;
jl.peek = CS;
function jl(e, t, n, r) {
  const i = n.enter("phrasing"), o = n.containerPhrasing({ type: "root", children: [e] }, r);
  return i(), o;
}
function SS(e, t) {
  return {
    construct: "emphasis",
    markers: kS(t) === "*" ? ["*", "_"] : ["_", "*"],
    sizes: [1]
  };
}
function CS(e, t, n) {
  return n.options.emphasis || "*";
}
function IS(e) {
  return "&#x" + e.toString(16).toUpperCase() + ";";
}
function _S(e, t) {
  let n = !1;
  return Ml(e, function(r) {
    if ("value" in r && /\r?\n|\r/.test(r.value) || r.type === "break")
      return n = !0, Bs;
  }), !!((!e.depth || e.depth < 3) && Nl(e) && (t.options.setext || n));
}
function ES(e, t, n, r) {
  const i = Math.max(Math.min(6, e.depth || 1), 1), o = n.createTracker(r);
  if (_S(e, n)) {
    const u = n.enter("headingSetext"), p = n.enter("phrasing"), h = n.containerPhrasing(e, {
      ...o.current(),
      before: `
`,
      after: `
`
    });
    return p(), u(), h + `
` + (i === 1 ? "=" : "-").repeat(
      // The whole size…
      h.length - // Minus the position of the character after the last EOL (or
      // 0 if there is none)…
      (Math.max(h.lastIndexOf("\r"), h.lastIndexOf(`
`)) + 1)
    );
  }
  const a = "#".repeat(i), s = n.enter("headingAtx"), l = n.enter("phrasing");
  o.move(a + " ");
  let c = n.containerPhrasing(e, {
    before: "# ",
    after: `
`,
    ...o.current()
  });
  const f = c.charCodeAt(0);
  return (f === 9 || f === 32) && (c = IS(f) + c.slice(1)), c = c ? a + " " + c : a, n.options.closeAtx && (c += " " + a), l(), s(), c;
}
Jh.peek = TS;
function Jh(e) {
  return e.value || "";
}
function TS() {
  return "<";
}
Zh.peek = AS;
function Zh(e, t, n, r) {
  const i = Ul(n), o = i === '"' ? "Quote" : "Apostrophe", a = n.enter("image");
  let s = n.enter("label");
  const l = n.createTracker(r);
  let c = l.move("![");
  return c += l.move(
    n.safe(e.alt, { before: c, after: "]", ...l.current() })
  ), c += l.move("]("), s(), // If there’s no url but there is a title…
  !e.url && e.title || // If there are control characters or whitespace.
  /[\0- \u007F]/.test(e.url) ? (s = n.enter("destinationLiteral"), c += l.move("<"), c += l.move(
    n.safe(e.url, { before: c, after: ">", ...l.current() })
  ), c += l.move(">")) : (s = n.enter("destinationRaw"), c += l.move(
    n.safe(e.url, {
      before: c,
      after: e.title ? " " : ")",
      ...l.current()
    })
  )), s(), e.title && (s = n.enter(`title${o}`), c += l.move(" " + i), c += l.move(
    n.safe(e.title, {
      before: c,
      after: i,
      ...l.current()
    })
  ), c += l.move(i), s()), c += l.move(")"), a(), c;
}
function AS() {
  return "!";
}
ep.peek = NS;
function ep(e, t, n, r) {
  const i = e.referenceType, o = n.enter("imageReference");
  let a = n.enter("label");
  const s = n.createTracker(r);
  let l = s.move("![");
  const c = n.safe(e.alt, {
    before: l,
    after: "]",
    ...s.current()
  });
  l += s.move(c + "]["), a();
  const f = n.stack;
  n.stack = f.filter(function(p) {
    return p !== "phrasing";
  }), a = n.enter("reference");
  const u = n.safe(n.associationId(e), {
    before: l,
    after: "]",
    ...s.current()
  });
  return a(), n.stack = f, o(), i === "full" || !c || c !== u ? l += s.move(u + "]") : i === "shortcut" ? l = l.slice(0, -1) : l += s.move("]"), l;
}
function NS() {
  return "!";
}
tp.peek = PS;
function tp(e, t, n) {
  let r = e.value || "", i = "`", o = -1;
  for (; new RegExp("(^|[^`])" + i + "([^`]|$)").test(r); )
    i += "`";
  for (/[^\n\r ]/.test(r) && (/^[\n\r ]/.test(r) && /[\n\r ]$/.test(r) || /^`|`$/.test(r)) && (r = " " + r + " "); ++o < n.unsafe.length; ) {
    const a = n.unsafe[o], s = n.compilePattern(a);
    if (!a.atBreak) continue;
    let l;
    for (; l = s.exec(r); ) {
      let c = l.index;
      r.charCodeAt(c) === 10 && r.charCodeAt(c - 1) === 13 && c--, r = r.slice(0, c) + " " + r.slice(l.index + 1);
    }
  }
  return i + r + i;
}
function PS() {
  return "`";
}
function np(e, t) {
  const n = Nl(e);
  return !!(!t.options.resourceLink && // If there’s a url…
  e.url && // And there’s no title…
  !e.title && // And the content of `node` is a single text node…
  e.children && e.children.length === 1 && e.children[0].type === "text" && // And if the url is the same as the content…
  (n === e.url || "mailto:" + n === e.url) && // And that starts w/ a protocol…
  /^[a-z][+\-.a-z]+:/i.test(e.url) && // And that doesn’t contain ASCII control codes (character escapes and
  // references don’t work), space, or angle brackets…
  !/[\0- <>\u007F]/.test(e.url));
}
rp.peek = DS;
function rp(e, t, n, r) {
  const i = Ul(n), o = i === '"' ? "Quote" : "Apostrophe", a = n.createTracker(r);
  if (np(e, n)) {
    const f = n.stack;
    n.stack = f.filter(function(h) {
      return h !== "phrasing";
    });
    const u = n.enter("autolink");
    let p = a.move("<");
    return p += a.move(
      n.containerPhrasing(e, {
        before: p,
        after: ">",
        ...a.current()
      })
    ), p += a.move(">"), u(), n.stack = f, p;
  }
  const s = n.enter("link");
  let l = n.enter("label"), c = a.move("[");
  return c += a.move(
    n.containerPhrasing(e, {
      before: c,
      after: "](",
      ...a.current()
    })
  ), c += a.move("]("), l(), // If there’s no url but there is a title…
  !e.url && e.title || // If there are control characters or whitespace.
  /[\0- \u007F]/.test(e.url) ? (l = n.enter("destinationLiteral"), c += a.move("<"), c += a.move(
    n.safe(e.url, { before: c, after: ">", ...a.current() })
  ), c += a.move(">")) : (l = n.enter("destinationRaw"), c += a.move(
    n.safe(e.url, {
      before: c,
      after: e.title ? " " : ")",
      ...a.current()
    })
  )), l(), e.title && (l = n.enter(`title${o}`), c += a.move(" " + i), c += a.move(
    n.safe(e.title, {
      before: c,
      after: i,
      ...a.current()
    })
  ), c += a.move(i), l()), c += a.move(")"), s(), c;
}
function DS(e, t, n) {
  return np(e, n) ? "<" : "[";
}
ip.peek = RS;
function ip(e, t, n, r) {
  const i = e.referenceType, o = n.enter("linkReference");
  let a = n.enter("label");
  const s = n.createTracker(r);
  let l = s.move("[");
  const c = n.containerPhrasing(e, {
    before: l,
    after: "]",
    ...s.current()
  });
  l += s.move(c + "]["), a();
  const f = n.stack;
  n.stack = f.filter(function(p) {
    return p !== "phrasing";
  }), a = n.enter("reference");
  const u = n.safe(n.associationId(e), {
    before: l,
    after: "]",
    ...s.current()
  });
  return a(), n.stack = f, o(), i === "full" || !c || c !== u ? l += s.move(u + "]") : i === "shortcut" ? l = l.slice(0, -1) : l += s.move("]"), l;
}
function RS() {
  return "[";
}
function Hl(e) {
  const t = e.options.bullet || "*";
  if (t !== "*" && t !== "+" && t !== "-")
    throw new Error(
      "Cannot serialize items with `" + t + "` for `options.bullet`, expected `*`, `+`, or `-`"
    );
  return t;
}
function OS(e) {
  const t = Hl(e), n = e.options.bulletOther;
  if (!n)
    return t === "*" ? "-" : "*";
  if (n !== "*" && n !== "+" && n !== "-")
    throw new Error(
      "Cannot serialize items with `" + n + "` for `options.bulletOther`, expected `*`, `+`, or `-`"
    );
  if (n === t)
    throw new Error(
      "Expected `bullet` (`" + t + "`) and `bulletOther` (`" + n + "`) to be different"
    );
  return n;
}
function FS(e) {
  const t = e.options.bulletOrdered || ".";
  if (t !== "." && t !== ")")
    throw new Error(
      "Cannot serialize items with `" + t + "` for `options.bulletOrdered`, expected `.` or `)`"
    );
  return t;
}
function op(e) {
  const t = e.options.rule || "*";
  if (t !== "*" && t !== "-" && t !== "_")
    throw new Error(
      "Cannot serialize rules with `" + t + "` for `options.rule`, expected `*`, `-`, or `_`"
    );
  return t;
}
function LS(e, t, n, r) {
  const i = n.enter("list"), o = n.bulletCurrent;
  let a = e.ordered ? FS(n) : Hl(n);
  const s = e.ordered ? a === "." ? ")" : "." : OS(n);
  let l = t && n.bulletLastUsed ? a === n.bulletLastUsed : !1;
  if (!e.ordered) {
    const f = e.children ? e.children[0] : void 0;
    if (
      // Bullet could be used as a thematic break marker:
      (a === "*" || a === "-") && // Empty first list item:
      f && (!f.children || !f.children[0]) && // Directly in two other list items:
      n.stack[n.stack.length - 1] === "list" && n.stack[n.stack.length - 2] === "listItem" && n.stack[n.stack.length - 3] === "list" && n.stack[n.stack.length - 4] === "listItem" && // That are each the first child.
      n.indexStack[n.indexStack.length - 1] === 0 && n.indexStack[n.indexStack.length - 2] === 0 && n.indexStack[n.indexStack.length - 3] === 0 && (l = !0), op(n) === a && f
    ) {
      let u = -1;
      for (; ++u < e.children.length; ) {
        const p = e.children[u];
        if (p && p.type === "listItem" && p.children && p.children[0] && p.children[0].type === "thematicBreak") {
          l = !0;
          break;
        }
      }
    }
  }
  l && (a = s), n.bulletCurrent = a;
  const c = n.containerFlow(e, r);
  return n.bulletLastUsed = a, n.bulletCurrent = o, i(), c;
}
function MS(e) {
  const t = e.options.listItemIndent || "one";
  if (t !== "tab" && t !== "one" && t !== "mixed")
    throw new Error(
      "Cannot serialize items with `" + t + "` for `options.listItemIndent`, expected `tab`, `one`, or `mixed`"
    );
  return t;
}
function zS(e, t, n, r) {
  const i = MS(n);
  let o = n.bulletCurrent || Hl(n);
  t && t.type === "list" && t.ordered && (o = (typeof t.start == "number" && t.start > -1 ? t.start : 1) + (n.options.incrementListMarker === !1 ? 0 : t.children.indexOf(e)) + o);
  let a = o.length + 1;
  (i === "tab" || i === "mixed" && (t && t.type === "list" && t.spread || e.spread)) && (a = Math.ceil(a / 4) * 4);
  const s = n.createTracker(r);
  s.move(o + " ".repeat(a - o.length)), s.shift(a);
  const l = n.enter("listItem"), c = n.indentLines(
    n.containerFlow(e, s.current()),
    f
  );
  return l(), c;
  function f(u, p, h) {
    return p ? (h ? "" : " ".repeat(a)) + u : (h ? o : o + " ".repeat(a - o.length)) + u;
  }
}
function BS(e, t, n, r) {
  const i = n.enter("paragraph"), o = n.enter("phrasing"), a = n.containerPhrasing(e, r);
  return o(), i(), a;
}
function US(e, t, n, r) {
  if (!e.children.some(function(s) {
    return fS(s);
  })) return n.containerFlow(e, r);
  const o = n.enter("phrasing"), a = n.containerPhrasing(e, r);
  return o(), a;
}
function jS(e) {
  const t = e.options.strong || "*";
  if (t !== "*" && t !== "_")
    throw new Error(
      "Cannot serialize strong with `" + t + "` for `options.strong`, expected `*`, or `_`"
    );
  return t;
}
$l.attention = HS;
$l.peek = $S;
function $l(e, t, n, r) {
  const i = n.enter("phrasing"), o = n.containerPhrasing({ type: "root", children: [e] }, r);
  return i(), o;
}
function HS(e, t) {
  return {
    construct: "strong",
    markers: jS(t) === "*" ? ["*", "_"] : ["_", "*"],
    sizes: [2]
  };
}
function $S(e, t, n) {
  return n.options.strong || "*";
}
function WS(e, t, n, r) {
  const i = t ? t.children : [], o = i.indexOf(e);
  return n.safe(e.value, {
    ...r,
    afterNode: i[o + 1],
    beforeNode: i[o - 1]
  });
}
function VS(e) {
  const t = e.options.ruleRepetition || 3;
  if (t < 3)
    throw new Error(
      "Cannot serialize rules with repetition `" + t + "` for `options.ruleRepetition`, expected `3` or more"
    );
  return t;
}
function qS(e, t, n) {
  const r = (op(n) + (n.options.ruleSpaces ? " " : "")).repeat(VS(n));
  return n.options.ruleSpaces ? r.slice(0, -1) : r;
}
const ap = {
  blockquote: hS,
  break: Eu,
  code: bS,
  definition: xS,
  emphasis: jl,
  hardBreak: Eu,
  heading: ES,
  html: Jh,
  image: Zh,
  imageReference: ep,
  inlineCode: tp,
  link: rp,
  linkReference: ip,
  list: LS,
  listItem: zS,
  paragraph: BS,
  root: US,
  strong: $l,
  text: WS,
  thematicBreak: qS
};
function GS() {
  return {
    enter: {
      table: YS,
      tableData: Tu,
      tableHeader: Tu,
      tableRow: XS
    },
    exit: {
      codeText: QS,
      table: KS,
      tableData: es,
      tableHeader: es,
      tableRow: es
    }
  };
}
function YS(e) {
  const t = e._align;
  this.enter(
    {
      type: "table",
      align: t.map(function(n) {
        return n === "none" ? null : n;
      }),
      children: []
    },
    e
  ), this.data.inTable = !0;
}
function KS(e) {
  this.exit(e), this.data.inTable = void 0;
}
function XS(e) {
  this.enter({ type: "tableRow", children: [] }, e);
}
function es(e) {
  this.exit(e);
}
function Tu(e) {
  this.enter({ type: "tableCell", children: [] }, e);
}
function QS(e) {
  let t = this.resume();
  this.data.inTable && (t = t.replace(/\\([\\|])/g, JS));
  const n = this.stack[this.stack.length - 1];
  n.type, n.value = t, this.exit(e);
}
function JS(e, t) {
  return t === "|" ? t : e;
}
function ZS(e) {
  const t = e || {}, n = t.tableCellPadding, r = t.tablePipeAlign, i = t.stringLength, o = n ? " " : "|";
  return {
    unsafe: [
      { character: "\r", inConstruct: "tableCell" },
      { character: `
`, inConstruct: "tableCell" },
      // A pipe, when followed by a tab or space (padding), or a dash or colon
      // (unpadded delimiter row), could result in a table.
      { atBreak: !0, character: "|", after: "[	 :-]" },
      // A pipe in a cell must be encoded.
      { character: "|", inConstruct: "tableCell" },
      // A colon must be followed by a dash, in which case it could start a
      // delimiter row.
      { atBreak: !0, character: ":", after: "-" },
      // A delimiter row can also start with a dash, when followed by more
      // dashes, a colon, or a pipe.
      // This is a stricter version than the built in check for lists, thematic
      // breaks, and setex heading underlines though:
      // <https://github.com/syntax-tree/mdast-util-to-markdown/blob/51a2038/lib/unsafe.js#L57>
      { atBreak: !0, character: "-", after: "[:|-]" }
    ],
    handlers: {
      inlineCode: p,
      table: a,
      tableCell: l,
      tableRow: s
    }
  };
  function a(h, m, y, v) {
    return c(f(h, y, v), h.align);
  }
  function s(h, m, y, v) {
    const g = u(h, y, v), x = c([g]);
    return x.slice(0, x.indexOf(`
`));
  }
  function l(h, m, y, v) {
    const g = y.enter("tableCell"), x = y.enter("phrasing"), w = y.containerPhrasing(h, {
      ...v,
      before: o,
      after: o
    });
    return x(), g(), w;
  }
  function c(h, m) {
    return uS(h, {
      align: m,
      // @ts-expect-error: `markdown-table` types should support `null`.
      alignDelimiters: r,
      // @ts-expect-error: `markdown-table` types should support `null`.
      padding: n,
      // @ts-expect-error: `markdown-table` types should support `null`.
      stringLength: i
    });
  }
  function f(h, m, y) {
    const v = h.children;
    let g = -1;
    const x = [], w = m.enter("table");
    for (; ++g < v.length; )
      x[g] = u(v[g], m, y);
    return w(), x;
  }
  function u(h, m, y) {
    const v = h.children;
    let g = -1;
    const x = [], w = m.enter("tableRow");
    for (; ++g < v.length; )
      x[g] = l(v[g], h, m, y);
    return w(), x;
  }
  function p(h, m, y) {
    let v = ap.inlineCode(h, m, y);
    return y.stack.includes("tableCell") && (v = v.replace(/\|/g, "\\$&")), v;
  }
}
function eC() {
  return {
    exit: {
      taskListCheckValueChecked: Au,
      taskListCheckValueUnchecked: Au,
      paragraph: nC
    }
  };
}
function tC() {
  return {
    unsafe: [{ atBreak: !0, character: "-", after: "[:|-]" }],
    handlers: { listItem: rC }
  };
}
function Au(e) {
  const t = this.stack[this.stack.length - 2];
  t.type, t.checked = e.type === "taskListCheckValueChecked";
}
function nC(e) {
  const t = this.stack[this.stack.length - 2];
  if (t && t.type === "listItem" && typeof t.checked == "boolean") {
    const n = this.stack[this.stack.length - 1];
    n.type;
    const r = n.children[0];
    if (r && r.type === "text") {
      const i = t.children;
      let o = -1, a;
      for (; ++o < i.length; ) {
        const s = i[o];
        if (s.type === "paragraph") {
          a = s;
          break;
        }
      }
      a === n && (r.value = r.value.slice(1), r.value.length === 0 ? n.children.shift() : n.position && r.position && typeof r.position.start.offset == "number" && (r.position.start.column++, r.position.start.offset++, n.position.start = Object.assign({}, r.position.start)));
    }
  }
  this.exit(e);
}
function rC(e, t, n, r) {
  const i = e.children[0], o = typeof e.checked == "boolean" && i && i.type === "paragraph", a = "[" + (e.checked ? "x" : " ") + "] ", s = n.createTracker(r);
  o && s.move(a);
  let l = ap.listItem(e, t, n, {
    ...r,
    ...s.current()
  });
  return o && (l = l.replace(/^(?:[*+-]|\d+\.)([\r\n]| {1,3})/, c)), l;
  function c(f) {
    return f + a;
  }
}
function iC() {
  return [
    D0(),
    Z0(),
    rS(),
    GS(),
    eC()
  ];
}
function oC(e) {
  return {
    extensions: [
      R0(),
      eS(e),
      iS(),
      ZS(e),
      tC()
    ]
  };
}
const aC = {
  tokenize: fC,
  partial: !0
}, sp = {
  tokenize: hC,
  partial: !0
}, lp = {
  tokenize: pC,
  partial: !0
}, cp = {
  tokenize: mC,
  partial: !0
}, sC = {
  tokenize: gC,
  partial: !0
}, up = {
  name: "wwwAutolink",
  tokenize: uC,
  previous: fp
}, dp = {
  name: "protocolAutolink",
  tokenize: dC,
  previous: hp
}, Rn = {
  name: "emailAutolink",
  tokenize: cC,
  previous: pp
}, ln = {};
function lC() {
  return {
    text: ln
  };
}
let ur = 48;
for (; ur < 123; )
  ln[ur] = Rn, ur++, ur === 58 ? ur = 65 : ur === 91 && (ur = 97);
ln[43] = Rn;
ln[45] = Rn;
ln[46] = Rn;
ln[95] = Rn;
ln[72] = [Rn, dp];
ln[104] = [Rn, dp];
ln[87] = [Rn, up];
ln[119] = [Rn, up];
function cC(e, t, n) {
  const r = this;
  let i, o;
  return a;
  function a(u) {
    return !$s(u) || !pp.call(r, r.previous) || Wl(r.events) ? n(u) : (e.enter("literalAutolink"), e.enter("literalAutolinkEmail"), s(u));
  }
  function s(u) {
    return $s(u) ? (e.consume(u), s) : u === 64 ? (e.consume(u), l) : n(u);
  }
  function l(u) {
    return u === 46 ? e.check(sC, f, c)(u) : u === 45 || u === 95 || ht(u) ? (o = !0, e.consume(u), l) : f(u);
  }
  function c(u) {
    return e.consume(u), i = !0, l;
  }
  function f(u) {
    return o && i && vt(r.previous) ? (e.exit("literalAutolinkEmail"), e.exit("literalAutolink"), t(u)) : n(u);
  }
}
function uC(e, t, n) {
  const r = this;
  return i;
  function i(a) {
    return a !== 87 && a !== 119 || !fp.call(r, r.previous) || Wl(r.events) ? n(a) : (e.enter("literalAutolink"), e.enter("literalAutolinkWww"), e.check(aC, e.attempt(sp, e.attempt(lp, o), n), n)(a));
  }
  function o(a) {
    return e.exit("literalAutolinkWww"), e.exit("literalAutolink"), t(a);
  }
}
function dC(e, t, n) {
  const r = this;
  let i = "", o = !1;
  return a;
  function a(u) {
    return (u === 72 || u === 104) && hp.call(r, r.previous) && !Wl(r.events) ? (e.enter("literalAutolink"), e.enter("literalAutolinkHttp"), i += String.fromCodePoint(u), e.consume(u), s) : n(u);
  }
  function s(u) {
    if (vt(u) && i.length < 5)
      return i += String.fromCodePoint(u), e.consume(u), s;
    if (u === 58) {
      const p = i.toLowerCase();
      if (p === "http" || p === "https")
        return e.consume(u), l;
    }
    return n(u);
  }
  function l(u) {
    return u === 47 ? (e.consume(u), o ? c : (o = !0, l)) : n(u);
  }
  function c(u) {
    return u === null || $o(u) || Oe(u) || vr(u) || ya(u) ? n(u) : e.attempt(sp, e.attempt(lp, f), n)(u);
  }
  function f(u) {
    return e.exit("literalAutolinkHttp"), e.exit("literalAutolink"), t(u);
  }
}
function fC(e, t, n) {
  let r = 0;
  return i;
  function i(a) {
    return (a === 87 || a === 119) && r < 3 ? (r++, e.consume(a), i) : a === 46 && r === 3 ? (e.consume(a), o) : n(a);
  }
  function o(a) {
    return a === null ? n(a) : t(a);
  }
}
function hC(e, t, n) {
  let r, i, o;
  return a;
  function a(c) {
    return c === 46 || c === 95 ? e.check(cp, l, s)(c) : c === null || Oe(c) || vr(c) || c !== 45 && ya(c) ? l(c) : (o = !0, e.consume(c), a);
  }
  function s(c) {
    return c === 95 ? r = !0 : (i = r, r = void 0), e.consume(c), a;
  }
  function l(c) {
    return i || r || !o ? n(c) : t(c);
  }
}
function pC(e, t) {
  let n = 0, r = 0;
  return i;
  function i(a) {
    return a === 40 ? (n++, e.consume(a), i) : a === 41 && r < n ? o(a) : a === 33 || a === 34 || a === 38 || a === 39 || a === 41 || a === 42 || a === 44 || a === 46 || a === 58 || a === 59 || a === 60 || a === 63 || a === 93 || a === 95 || a === 126 ? e.check(cp, t, o)(a) : a === null || Oe(a) || vr(a) ? t(a) : (e.consume(a), i);
  }
  function o(a) {
    return a === 41 && r++, e.consume(a), i;
  }
}
function mC(e, t, n) {
  return r;
  function r(s) {
    return s === 33 || s === 34 || s === 39 || s === 41 || s === 42 || s === 44 || s === 46 || s === 58 || s === 59 || s === 63 || s === 95 || s === 126 ? (e.consume(s), r) : s === 38 ? (e.consume(s), o) : s === 93 ? (e.consume(s), i) : (
      // `<` is an end.
      s === 60 || // So is whitespace.
      s === null || Oe(s) || vr(s) ? t(s) : n(s)
    );
  }
  function i(s) {
    return s === null || s === 40 || s === 91 || Oe(s) || vr(s) ? t(s) : r(s);
  }
  function o(s) {
    return vt(s) ? a(s) : n(s);
  }
  function a(s) {
    return s === 59 ? (e.consume(s), r) : vt(s) ? (e.consume(s), a) : n(s);
  }
}
function gC(e, t, n) {
  return r;
  function r(o) {
    return e.consume(o), i;
  }
  function i(o) {
    return ht(o) ? n(o) : t(o);
  }
}
function fp(e) {
  return e === null || e === 40 || e === 42 || e === 95 || e === 91 || e === 93 || e === 126 || Oe(e);
}
function hp(e) {
  return !vt(e);
}
function pp(e) {
  return !(e === 47 || $s(e));
}
function $s(e) {
  return e === 43 || e === 45 || e === 46 || e === 95 || ht(e);
}
function Wl(e) {
  let t = e.length, n = !1;
  for (; t--; ) {
    const r = e[t][1];
    if ((r.type === "labelLink" || r.type === "labelImage") && !r._balanced) {
      n = !0;
      break;
    }
    if (r._gfmAutolinkLiteralWalkedInto) {
      n = !1;
      break;
    }
  }
  return e.length > 0 && !n && (e[e.length - 1][1]._gfmAutolinkLiteralWalkedInto = !0), n;
}
const yC = {
  tokenize: IC,
  partial: !0
};
function vC() {
  return {
    document: {
      91: {
        name: "gfmFootnoteDefinition",
        tokenize: kC,
        continuation: {
          tokenize: SC
        },
        exit: CC
      }
    },
    text: {
      91: {
        name: "gfmFootnoteCall",
        tokenize: xC
      },
      93: {
        name: "gfmPotentialFootnoteCall",
        add: "after",
        tokenize: bC,
        resolveTo: wC
      }
    }
  };
}
function bC(e, t, n) {
  const r = this;
  let i = r.events.length;
  const o = r.parser.gfmFootnotes || (r.parser.gfmFootnotes = []);
  let a;
  for (; i--; ) {
    const l = r.events[i][1];
    if (l.type === "labelImage") {
      a = l;
      break;
    }
    if (l.type === "gfmFootnoteCall" || l.type === "labelLink" || l.type === "label" || l.type === "image" || l.type === "link")
      break;
  }
  return s;
  function s(l) {
    if (!a || !a._balanced)
      return n(l);
    const c = Gt(r.sliceSerialize({
      start: a.end,
      end: r.now()
    }));
    return c.codePointAt(0) !== 94 || !o.includes(c.slice(1)) ? n(l) : (e.enter("gfmFootnoteCallLabelMarker"), e.consume(l), e.exit("gfmFootnoteCallLabelMarker"), t(l));
  }
}
function wC(e, t) {
  let n = e.length;
  for (; n--; )
    if (e[n][1].type === "labelImage" && e[n][0] === "enter") {
      e[n][1];
      break;
    }
  e[n + 1][1].type = "data", e[n + 3][1].type = "gfmFootnoteCallLabelMarker";
  const r = {
    type: "gfmFootnoteCall",
    start: Object.assign({}, e[n + 3][1].start),
    end: Object.assign({}, e[e.length - 1][1].end)
  }, i = {
    type: "gfmFootnoteCallMarker",
    start: Object.assign({}, e[n + 3][1].end),
    end: Object.assign({}, e[n + 3][1].end)
  };
  i.end.column++, i.end.offset++, i.end._bufferIndex++;
  const o = {
    type: "gfmFootnoteCallString",
    start: Object.assign({}, i.end),
    end: Object.assign({}, e[e.length - 1][1].start)
  }, a = {
    type: "chunkString",
    contentType: "string",
    start: Object.assign({}, o.start),
    end: Object.assign({}, o.end)
  }, s = [
    // Take the `labelImageMarker` (now `data`, the `!`)
    e[n + 1],
    e[n + 2],
    ["enter", r, t],
    // The `[`
    e[n + 3],
    e[n + 4],
    // The `^`.
    ["enter", i, t],
    ["exit", i, t],
    // Everything in between.
    ["enter", o, t],
    ["enter", a, t],
    ["exit", a, t],
    ["exit", o, t],
    // The ending (`]`, properly parsed and labelled).
    e[e.length - 2],
    e[e.length - 1],
    ["exit", r, t]
  ];
  return e.splice(n, e.length - n + 1, ...s), e;
}
function xC(e, t, n) {
  const r = this, i = r.parser.gfmFootnotes || (r.parser.gfmFootnotes = []);
  let o = 0, a;
  return s;
  function s(u) {
    return e.enter("gfmFootnoteCall"), e.enter("gfmFootnoteCallLabelMarker"), e.consume(u), e.exit("gfmFootnoteCallLabelMarker"), l;
  }
  function l(u) {
    return u !== 94 ? n(u) : (e.enter("gfmFootnoteCallMarker"), e.consume(u), e.exit("gfmFootnoteCallMarker"), e.enter("gfmFootnoteCallString"), e.enter("chunkString").contentType = "string", c);
  }
  function c(u) {
    if (
      // Too long.
      o > 999 || // Closing brace with nothing.
      u === 93 && !a || // Space or tab is not supported by GFM for some reason.
      // `\n` and `[` not being supported makes sense.
      u === null || u === 91 || Oe(u)
    )
      return n(u);
    if (u === 93) {
      e.exit("chunkString");
      const p = e.exit("gfmFootnoteCallString");
      return i.includes(Gt(r.sliceSerialize(p))) ? (e.enter("gfmFootnoteCallLabelMarker"), e.consume(u), e.exit("gfmFootnoteCallLabelMarker"), e.exit("gfmFootnoteCall"), t) : n(u);
    }
    return Oe(u) || (a = !0), o++, e.consume(u), u === 92 ? f : c;
  }
  function f(u) {
    return u === 91 || u === 92 || u === 93 ? (e.consume(u), o++, c) : c(u);
  }
}
function kC(e, t, n) {
  const r = this, i = r.parser.gfmFootnotes || (r.parser.gfmFootnotes = []);
  let o, a = 0, s;
  return l;
  function l(m) {
    return e.enter("gfmFootnoteDefinition")._container = !0, e.enter("gfmFootnoteDefinitionLabel"), e.enter("gfmFootnoteDefinitionLabelMarker"), e.consume(m), e.exit("gfmFootnoteDefinitionLabelMarker"), c;
  }
  function c(m) {
    return m === 94 ? (e.enter("gfmFootnoteDefinitionMarker"), e.consume(m), e.exit("gfmFootnoteDefinitionMarker"), e.enter("gfmFootnoteDefinitionLabelString"), e.enter("chunkString").contentType = "string", f) : n(m);
  }
  function f(m) {
    if (
      // Too long.
      a > 999 || // Closing brace with nothing.
      m === 93 && !s || // Space or tab is not supported by GFM for some reason.
      // `\n` and `[` not being supported makes sense.
      m === null || m === 91 || Oe(m)
    )
      return n(m);
    if (m === 93) {
      e.exit("chunkString");
      const y = e.exit("gfmFootnoteDefinitionLabelString");
      return o = Gt(r.sliceSerialize(y)), e.enter("gfmFootnoteDefinitionLabelMarker"), e.consume(m), e.exit("gfmFootnoteDefinitionLabelMarker"), e.exit("gfmFootnoteDefinitionLabel"), p;
    }
    return Oe(m) || (s = !0), a++, e.consume(m), m === 92 ? u : f;
  }
  function u(m) {
    return m === 91 || m === 92 || m === 93 ? (e.consume(m), a++, f) : f(m);
  }
  function p(m) {
    return m === 58 ? (e.enter("definitionMarker"), e.consume(m), e.exit("definitionMarker"), i.includes(o) || i.push(o), Te(e, h, "gfmFootnoteDefinitionWhitespace")) : n(m);
  }
  function h(m) {
    return t(m);
  }
}
function SC(e, t, n) {
  return e.check(eo, t, e.attempt(yC, t, n));
}
function CC(e) {
  e.exit("gfmFootnoteDefinition");
}
function IC(e, t, n) {
  const r = this;
  return Te(e, i, "gfmFootnoteDefinitionIndent", 5);
  function i(o) {
    const a = r.events[r.events.length - 1];
    return a && a[1].type === "gfmFootnoteDefinitionIndent" && a[2].sliceSerialize(a[1], !0).length === 4 ? t(o) : n(o);
  }
}
function _C(e) {
  let n = (e || {}).singleTilde;
  const r = {
    name: "strikethrough",
    tokenize: o,
    resolveAll: i
  };
  return n == null && (n = !0), {
    text: {
      126: r
    },
    insideSpan: {
      null: [r]
    },
    attentionMarkers: {
      null: [126]
    }
  };
  function i(a, s) {
    let l = -1;
    for (; ++l < a.length; )
      if (a[l][0] === "enter" && a[l][1].type === "strikethroughSequenceTemporary" && a[l][1]._close) {
        let c = l;
        for (; c--; )
          if (a[c][0] === "exit" && a[c][1].type === "strikethroughSequenceTemporary" && a[c][1]._open && // If the sizes are the same:
          a[l][1].end.offset - a[l][1].start.offset === a[c][1].end.offset - a[c][1].start.offset) {
            a[l][1].type = "strikethroughSequence", a[c][1].type = "strikethroughSequence";
            const f = {
              type: "strikethrough",
              start: Object.assign({}, a[c][1].start),
              end: Object.assign({}, a[l][1].end)
            }, u = {
              type: "strikethroughText",
              start: Object.assign({}, a[c][1].end),
              end: Object.assign({}, a[l][1].start)
            }, p = [["enter", f, s], ["enter", a[c][1], s], ["exit", a[c][1], s], ["enter", u, s]], h = s.parser.constructs.insideSpan.null;
            h && qt(p, p.length, 0, va(h, a.slice(c + 1, l), s)), qt(p, p.length, 0, [["exit", u, s], ["enter", a[l][1], s], ["exit", a[l][1], s], ["exit", f, s]]), qt(a, c - 1, l - c + 3, p), l = c + p.length - 2;
            break;
          }
      }
    for (l = -1; ++l < a.length; )
      a[l][1].type === "strikethroughSequenceTemporary" && (a[l][1].type = "data");
    return a;
  }
  function o(a, s, l) {
    const c = this.previous, f = this.events;
    let u = 0;
    return p;
    function p(m) {
      return c === 126 && f[f.length - 1][1].type !== "characterEscape" ? l(m) : (a.enter("strikethroughSequenceTemporary"), h(m));
    }
    function h(m) {
      const y = Vo(c);
      if (m === 126)
        return u > 1 ? l(m) : (a.consume(m), u++, h);
      if (u < 2 && !n) return l(m);
      const v = a.exit("strikethroughSequenceTemporary"), g = Vo(m);
      return v._open = !g || g === 2 && !!y, v._close = !y || y === 2 && !!g, s(m);
    }
  }
}
class EC {
  /**
   * Create a new edit map.
   */
  constructor() {
    this.map = [], this.index = /* @__PURE__ */ new Map();
  }
  /**
   * Create an edit: a remove and/or add at a certain place.
   *
   * @param {number} index
   *   Index at which to apply the edit.
   * @param {number} remove
   *   Count of items to remove at the index.
   * @param {Array<Event>} add
   *   Items to add at the index.
   * @returns {undefined}
   *   Nothing.
   */
  add(t, n, r) {
    TC(this, t, n, r);
  }
  // To do: add this when moving to `micromark`.
  // /**
  //  * Create an edit: but insert `add` before existing additions.
  //  *
  //  * @param {number} index
  //  * @param {number} remove
  //  * @param {Array<Event>} add
  //  * @returns {undefined}
  //  */
  // addBefore(index, remove, add) {
  //   addImplementation(this, index, remove, add, true)
  // }
  /**
   * Done, change the events.
   *
   * @param {Array<Event>} events
   *   List of events to apply the edits to.
   * @returns {undefined}
   *   Nothing.
   */
  consume(t) {
    if (this.map.sort(function(o, a) {
      return o[0] - a[0];
    }), this.map.length === 0)
      return;
    let n = this.map.length;
    const r = [];
    for (; n > 0; )
      n -= 1, r.push(t.slice(this.map[n][0] + this.map[n][1]), this.map[n][2]), t.length = this.map[n][0];
    r.push(t.slice()), t.length = 0;
    let i = r.pop();
    for (; i; ) {
      for (const o of i)
        t.push(o);
      i = r.pop();
    }
    this.map.length = 0, this.index.clear();
  }
}
function TC(e, t, n, r) {
  if (n === 0 && r.length === 0)
    return;
  const i = e.index.get(t);
  if (i) {
    i[1] += n, i[2].push(...r);
    return;
  }
  const o = [t, n, r];
  e.map.push(o), e.index.set(t, o);
}
function AC(e, t) {
  let n = !1;
  const r = [];
  for (; t < e.length; ) {
    const i = e[t];
    if (n) {
      if (i[0] === "enter")
        i[1].type === "tableContent" && r.push(e[t + 1][1].type === "tableDelimiterMarker" ? "left" : "none");
      else if (i[1].type === "tableContent") {
        if (e[t - 1][1].type === "tableDelimiterMarker") {
          const o = r.length - 1;
          r[o] = r[o] === "left" ? "center" : "right";
        }
      } else if (i[1].type === "tableDelimiterRow")
        break;
    } else i[0] === "enter" && i[1].type === "tableDelimiterRow" && (n = !0);
    t += 1;
  }
  return r;
}
function NC() {
  return {
    flow: {
      null: {
        name: "table",
        tokenize: PC,
        resolveAll: DC
      }
    }
  };
}
function PC(e, t, n) {
  const r = this;
  let i = 0, o = 0, a;
  return s;
  function s(N) {
    let P = r.events.length - 1;
    for (; P > -1; ) {
      const {
        type: $
      } = r.events[P][1];
      if ($ === "lineEnding" || // Note: markdown-rs uses `whitespace` instead of `linePrefix`
      $ === "linePrefix")
        P--;
      else
        break;
    }
    const M = P > -1 ? r.events[P][1].type : null, W = M === "tableHead" || M === "tableRow" ? I : l;
    return W === I && r.parser.lazy[r.now().line] ? n(N) : W(N);
  }
  function l(N) {
    return e.enter("tableHead"), e.enter("tableRow"), c(N);
  }
  function c(N) {
    return N === 124 || (a = !0, o += 1), f(N);
  }
  function f(N) {
    return N === null ? n(N) : le(N) ? o > 1 ? (o = 0, r.interrupt = !0, e.exit("tableRow"), e.enter("lineEnding"), e.consume(N), e.exit("lineEnding"), h) : n(N) : ye(N) ? Te(e, f, "whitespace")(N) : (o += 1, a && (a = !1, i += 1), N === 124 ? (e.enter("tableCellDivider"), e.consume(N), e.exit("tableCellDivider"), a = !0, f) : (e.enter("data"), u(N)));
  }
  function u(N) {
    return N === null || N === 124 || Oe(N) ? (e.exit("data"), f(N)) : (e.consume(N), N === 92 ? p : u);
  }
  function p(N) {
    return N === 92 || N === 124 ? (e.consume(N), u) : u(N);
  }
  function h(N) {
    return r.interrupt = !1, r.parser.lazy[r.now().line] ? n(N) : (e.enter("tableDelimiterRow"), a = !1, ye(N) ? Te(e, m, "linePrefix", r.parser.constructs.disable.null.includes("codeIndented") ? void 0 : 4)(N) : m(N));
  }
  function m(N) {
    return N === 45 || N === 58 ? v(N) : N === 124 ? (a = !0, e.enter("tableCellDivider"), e.consume(N), e.exit("tableCellDivider"), y) : A(N);
  }
  function y(N) {
    return ye(N) ? Te(e, v, "whitespace")(N) : v(N);
  }
  function v(N) {
    return N === 58 ? (o += 1, a = !0, e.enter("tableDelimiterMarker"), e.consume(N), e.exit("tableDelimiterMarker"), g) : N === 45 ? (o += 1, g(N)) : N === null || le(N) ? k(N) : A(N);
  }
  function g(N) {
    return N === 45 ? (e.enter("tableDelimiterFiller"), x(N)) : A(N);
  }
  function x(N) {
    return N === 45 ? (e.consume(N), x) : N === 58 ? (a = !0, e.exit("tableDelimiterFiller"), e.enter("tableDelimiterMarker"), e.consume(N), e.exit("tableDelimiterMarker"), w) : (e.exit("tableDelimiterFiller"), w(N));
  }
  function w(N) {
    return ye(N) ? Te(e, k, "whitespace")(N) : k(N);
  }
  function k(N) {
    return N === 124 ? m(N) : N === null || le(N) ? !a || i !== o ? A(N) : (e.exit("tableDelimiterRow"), e.exit("tableHead"), t(N)) : A(N);
  }
  function A(N) {
    return n(N);
  }
  function I(N) {
    return e.enter("tableRow"), D(N);
  }
  function D(N) {
    return N === 124 ? (e.enter("tableCellDivider"), e.consume(N), e.exit("tableCellDivider"), D) : N === null || le(N) ? (e.exit("tableRow"), t(N)) : ye(N) ? Te(e, D, "whitespace")(N) : (e.enter("data"), L(N));
  }
  function L(N) {
    return N === null || N === 124 || Oe(N) ? (e.exit("data"), D(N)) : (e.consume(N), N === 92 ? B : L);
  }
  function B(N) {
    return N === 92 || N === 124 ? (e.consume(N), L) : L(N);
  }
}
function DC(e, t) {
  let n = -1, r = !0, i = 0, o = [0, 0, 0, 0], a = [0, 0, 0, 0], s = !1, l = 0, c, f, u;
  const p = new EC();
  for (; ++n < e.length; ) {
    const h = e[n], m = h[1];
    h[0] === "enter" ? m.type === "tableHead" ? (s = !1, l !== 0 && (Nu(p, t, l, c, f), f = void 0, l = 0), c = {
      type: "table",
      start: Object.assign({}, m.start),
      // Note: correct end is set later.
      end: Object.assign({}, m.end)
    }, p.add(n, 0, [["enter", c, t]])) : m.type === "tableRow" || m.type === "tableDelimiterRow" ? (r = !0, u = void 0, o = [0, 0, 0, 0], a = [0, n + 1, 0, 0], s && (s = !1, f = {
      type: "tableBody",
      start: Object.assign({}, m.start),
      // Note: correct end is set later.
      end: Object.assign({}, m.end)
    }, p.add(n, 0, [["enter", f, t]])), i = m.type === "tableDelimiterRow" ? 2 : f ? 3 : 1) : i && (m.type === "data" || m.type === "tableDelimiterMarker" || m.type === "tableDelimiterFiller") ? (r = !1, a[2] === 0 && (o[1] !== 0 && (a[0] = a[1], u = Co(p, t, o, i, void 0, u), o = [0, 0, 0, 0]), a[2] = n)) : m.type === "tableCellDivider" && (r ? r = !1 : (o[1] !== 0 && (a[0] = a[1], u = Co(p, t, o, i, void 0, u)), o = a, a = [o[1], n, 0, 0])) : m.type === "tableHead" ? (s = !0, l = n) : m.type === "tableRow" || m.type === "tableDelimiterRow" ? (l = n, o[1] !== 0 ? (a[0] = a[1], u = Co(p, t, o, i, n, u)) : a[1] !== 0 && (u = Co(p, t, a, i, n, u)), i = 0) : i && (m.type === "data" || m.type === "tableDelimiterMarker" || m.type === "tableDelimiterFiller") && (a[3] = n);
  }
  for (l !== 0 && Nu(p, t, l, c, f), p.consume(t.events), n = -1; ++n < t.events.length; ) {
    const h = t.events[n];
    h[0] === "enter" && h[1].type === "table" && (h[1]._align = AC(t.events, n));
  }
  return e;
}
function Co(e, t, n, r, i, o) {
  const a = r === 1 ? "tableHeader" : r === 2 ? "tableDelimiter" : "tableData", s = "tableContent";
  n[0] !== 0 && (o.end = Object.assign({}, Vr(t.events, n[0])), e.add(n[0], 0, [["exit", o, t]]));
  const l = Vr(t.events, n[1]);
  if (o = {
    type: a,
    start: Object.assign({}, l),
    // Note: correct end is set later.
    end: Object.assign({}, l)
  }, e.add(n[1], 0, [["enter", o, t]]), n[2] !== 0) {
    const c = Vr(t.events, n[2]), f = Vr(t.events, n[3]), u = {
      type: s,
      start: Object.assign({}, c),
      end: Object.assign({}, f)
    };
    if (e.add(n[2], 0, [["enter", u, t]]), r !== 2) {
      const p = t.events[n[2]], h = t.events[n[3]];
      if (p[1].end = Object.assign({}, h[1].end), p[1].type = "chunkText", p[1].contentType = "text", n[3] > n[2] + 1) {
        const m = n[2] + 1, y = n[3] - n[2] - 1;
        e.add(m, y, []);
      }
    }
    e.add(n[3] + 1, 0, [["exit", u, t]]);
  }
  return i !== void 0 && (o.end = Object.assign({}, Vr(t.events, i)), e.add(i, 0, [["exit", o, t]]), o = void 0), o;
}
function Nu(e, t, n, r, i) {
  const o = [], a = Vr(t.events, n);
  i && (i.end = Object.assign({}, a), o.push(["exit", i, t])), r.end = Object.assign({}, a), o.push(["exit", r, t]), e.add(n + 1, 0, o);
}
function Vr(e, t) {
  const n = e[t], r = n[0] === "enter" ? "start" : "end";
  return n[1][r];
}
const RC = {
  name: "tasklistCheck",
  tokenize: FC
};
function OC() {
  return {
    text: {
      91: RC
    }
  };
}
function FC(e, t, n) {
  const r = this;
  return i;
  function i(l) {
    return (
      // Exit if there’s stuff before.
      r.previous !== null || // Exit if not in the first content that is the first child of a list
      // item.
      !r._gfmTasklistFirstContentOfListItem ? n(l) : (e.enter("taskListCheck"), e.enter("taskListCheckMarker"), e.consume(l), e.exit("taskListCheckMarker"), o)
    );
  }
  function o(l) {
    return Oe(l) ? (e.enter("taskListCheckValueUnchecked"), e.consume(l), e.exit("taskListCheckValueUnchecked"), a) : l === 88 || l === 120 ? (e.enter("taskListCheckValueChecked"), e.consume(l), e.exit("taskListCheckValueChecked"), a) : n(l);
  }
  function a(l) {
    return l === 93 ? (e.enter("taskListCheckMarker"), e.consume(l), e.exit("taskListCheckMarker"), e.exit("taskListCheck"), s) : n(l);
  }
  function s(l) {
    return le(l) ? t(l) : ye(l) ? e.check({
      tokenize: LC
    }, t, n)(l) : n(l);
  }
}
function LC(e, t, n) {
  return Te(e, r, "whitespace");
  function r(i) {
    return i === null ? n(i) : t(i);
  }
}
function MC(e) {
  return _h([
    lC(),
    vC(),
    _C(e),
    NC(),
    OC()
  ]);
}
const zC = {};
function BC(e) {
  const t = (
    /** @type {Processor<Root>} */
    this
  ), n = e || zC, r = t.data(), i = r.micromarkExtensions || (r.micromarkExtensions = []), o = r.fromMarkdownExtensions || (r.fromMarkdownExtensions = []), a = r.toMarkdownExtensions || (r.toMarkdownExtensions = []);
  i.push(MC(n)), o.push(iC()), a.push(oC(n));
}
function Ws({
  components: e,
  highlights: t = [],
  ...n
}) {
  const r = ve(), i = (a) => Ap.map(
    a,
    (s) => typeof s == "string" && s.trim().length > 12 && t.some((l) => l.includes(s.trim())) ? /* @__PURE__ */ d("mark", { children: s }) : s
  ), o = {
    td: ({ children: a, style: s }) => /* @__PURE__ */ d("td", { style: s, children: i(a) }),
    th: ({ children: a, style: s }) => /* @__PURE__ */ d("th", { style: s, children: i(a) }),
    img: () => null,
    a: ({ children: a }) => /* @__PURE__ */ d("span", { children: a }),
    table: ({ children: a }) => /* @__PURE__ */ d(
      "div",
      {
        className: "markdown-table-scroll",
        role: "region",
        "aria-label": r("markdownRenderer.documentTable"),
        tabIndex: 0,
        children: /* @__PURE__ */ d("table", { children: a })
      }
    ),
    ...e
  };
  return /* @__PURE__ */ d(
    k0,
    {
      ...n,
      skipHtml: !0,
      remarkPlugins: [BC],
      components: o
    }
  );
}
const UC = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: Ws
}, Symbol.toStringTag, { value: "Module" }));
var jC = Object.defineProperty, vi = (e, t) => jC(e, "name", { value: t, configurable: !0 }), mp = {
  Automatic: "automatic",
  Manual: "manual"
}, Vl = "Tabs", [HC, r_] = /* @__PURE__ */ Pn(Vl, [
  ca
]), gp = ca(), [$C, ql] = HC(Vl), WC = /* @__PURE__ */ C.forwardRef(
  // blank line to reduce diff noise
  /* @__PURE__ */ vi(function(t, n) {
    const {
      __scopeTabs: r,
      value: i,
      onValueChange: o,
      defaultValue: a,
      orientation: s = "horizontal",
      dir: l,
      activationMode: c = mp.Automatic,
      ...f
    } = t, u = ea(l), [p, h] = Qi({
      prop: i,
      onChange: o,
      defaultProp: a ?? "",
      caller: Vl
    });
    return /* @__PURE__ */ d(
      $C,
      {
        scope: r,
        baseId: qn(),
        value: p,
        onValueChange: h,
        orientation: s,
        dir: u,
        activationMode: c,
        children: /* @__PURE__ */ d(
          Je.div,
          {
            dir: u,
            "data-orientation": s,
            ...f,
            ref: n
          }
        )
      }
    );
  }, "Tabs")
), VC = "TabsList", qC = /* @__PURE__ */ C.forwardRef(
  // blank line to reduce diff noise
  /* @__PURE__ */ vi(function(t, n) {
    const { __scopeTabs: r, loop: i = !0, ...o } = t, a = ql(VC, r), s = gp(r);
    return /* @__PURE__ */ d(
      Tf,
      {
        asChild: !0,
        ...s,
        orientation: a.orientation,
        dir: a.dir,
        loop: i,
        children: /* @__PURE__ */ d(
          Je.div,
          {
            role: "tablist",
            "aria-orientation": a.orientation,
            ...o,
            ref: n
          }
        )
      }
    );
  }, "TabsList")
), GC = "TabsTrigger", YC = /* @__PURE__ */ C.forwardRef(
  /* @__PURE__ */ vi(function(t, n) {
    const { __scopeTabs: r, value: i, disabled: o = !1, ...a } = t, s = ql(GC, r), l = gp(r), c = Gl(s.baseId, i), f = Yl(s.baseId, i), u = i === s.value;
    return /* @__PURE__ */ d(
      Af,
      {
        asChild: !0,
        ...l,
        focusable: !o,
        active: u,
        children: /* @__PURE__ */ d(
          Je.button,
          {
            type: "button",
            role: "tab",
            "aria-selected": u,
            "aria-controls": f,
            "data-state": u ? "active" : "inactive",
            "data-disabled": o ? "" : void 0,
            disabled: o,
            id: c,
            ...a,
            ref: n,
            onMouseDown: ke(t.onMouseDown, (p) => {
              !o && p.button === 0 && p.ctrlKey === !1 ? (p.currentTarget.focus(), s.onValueChange(i)) : p.preventDefault();
            }),
            onKeyDown: ke(t.onKeyDown, (p) => {
              o || p.target !== p.currentTarget || [" ", "Enter"].includes(p.key) && s.onValueChange(i);
            }),
            onFocus: ke(t.onFocus, () => {
              const p = s.activationMode !== mp.Manual;
              !u && !o && p && s.onValueChange(i);
            })
          }
        )
      }
    );
  }, "TabsTrigger")
), KC = "TabsContent", Di = /* @__PURE__ */ C.forwardRef(
  /* @__PURE__ */ vi(function(t, n) {
    const { __scopeTabs: r, value: i, forceMount: o, children: a, ...s } = t, l = ql(KC, r), c = Gl(l.baseId, i), f = Yl(l.baseId, i), u = i === l.value, p = C.useRef(u);
    return C.useEffect(() => {
      const h = requestAnimationFrame(() => p.current = !1);
      return () => cancelAnimationFrame(h);
    }, []), /* @__PURE__ */ d(li, { present: o || u, children: ({ present: h }) => /* @__PURE__ */ d(
      Je.div,
      {
        "data-state": u ? "active" : "inactive",
        "data-orientation": l.orientation,
        role: "tabpanel",
        "aria-labelledby": c,
        hidden: !h,
        id: f,
        tabIndex: 0,
        ...s,
        ref: n,
        style: {
          ...t.style,
          animationDuration: p.current ? "0s" : void 0
        },
        children: h && a
      }
    ) });
  }, "TabsContent")
);
function Gl(e, t) {
  return `${e}-trigger-${t}`;
}
vi(Gl, "makeTriggerId");
function Yl(e, t) {
  return `${e}-content-${t}`;
}
vi(Yl, "makeContentId");
function XC(e, t, n = 500) {
  const r = t.trim();
  if (!r) return [];
  const i = new RegExp(
    r.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
    "giu"
  ), o = [];
  for (const a of e.matchAll(i))
    if (o.push({ start: a.index, end: a.index + a[0].length }), o.length >= n) break;
  return o;
}
function QC(e, t, n = 30) {
  return [t, ...e.filter((r) => r.id !== t.id)].slice(
    0,
    n
  );
}
const Io = () => CSS.highlights;
function Pu(e) {
  const t = ve(), [n, r] = F(""), [i, o] = F(0), [a, s] = F(0), [l, c] = F(!1), f = ue(null), u = ue([]);
  Z(() => {
    r(""), o(0), c(!1);
  }, [e.identity]), Z(() => {
    if (!e.ready || !e.content.current || !e.libraryId) return;
    const h = e.content.current.closest(".inspector-content");
    if (!h) return;
    const m = gt(e.libraryId, "readingPositions"), y = xn(m, []), v = Array.isArray(y) ? y.find((I) => I.id === e.identity) : void 0, g = requestAnimationFrame(() => {
      h.scrollTop = Number.isFinite(v?.top) ? Math.max(0, v.top) : 0, c(h.scrollTop > 40);
    });
    let x, w = v?.top || 0;
    const k = () => {
      const I = xn(m, []);
      wn(
        m,
        QC(
          Array.isArray(I) ? I : [],
          { id: e.identity, top: w },
          200
        )
      );
    }, A = () => {
      w = h.scrollTop, clearTimeout(x), x = setTimeout(k, 250);
    };
    return h.addEventListener("scroll", A, { passive: !0 }), () => {
      cancelAnimationFrame(g), clearTimeout(x), h.removeEventListener("scroll", A), k();
    };
  }, [e.ready, e.identity, e.libraryId, e.content]), Z(() => {
    const h = e.content.current;
    if (u.current = [], o(0), h && e.ready && n.trim()) {
      const y = document.createTreeWalker(h, NodeFilter.SHOW_TEXT), v = [];
      let g = "", x, w = null;
      for (; x = y.nextNode(); ) {
        const k = x.parentElement?.closest(
          "p,h1,h2,h3,h4,h5,h6,li,td,th,pre,blockquote"
        ) || null;
        w && k !== w && (g += `
`), w = k;
        const A = x.textContent || "";
        v.push({
          node: x,
          start: g.length,
          end: g.length + A.length
        }), g += A;
      }
      for (const k of XC(g, n)) {
        const A = v.find((L) => L.end > k.start), I = v.find((L) => L.end >= k.end);
        if (!A || !I) continue;
        const D = document.createRange();
        D.setStart(A.node, k.start - A.start), D.setEnd(I.node, k.end - I.start), u.current.push(D);
      }
    }
    s(u.current.length);
    const m = window.Highlight;
    return m && Io()?.set("reader-matches", new m(...u.current)), () => {
      Io()?.delete("reader-matches"), Io()?.delete("reader-current");
    };
  }, [n, e.ready, e.identity, e.content]), Z(() => {
    const h = u.current[i], m = window.Highlight;
    m && Io()?.set(
      "reader-current",
      new m(...h ? [h] : [])
    ), h && h.startContainer.parentElement?.scrollIntoView({
      block: "center",
      behavior: "auto"
    });
  }, [i, a, n]);
  function p(h) {
    a && o((m) => (m + h + a) % a);
  }
  return /* @__PURE__ */ b("div", { className: "reader-tools", children: [
    /* @__PURE__ */ b("label", { className: "reader-find", children: [
      /* @__PURE__ */ d(ii, { size: 16 }),
      /* @__PURE__ */ d(
        "input",
        {
          ref: f,
          type: "search",
          "data-reader-find": "",
          "aria-label": t("readerTools.findInDocument"),
          placeholder: t("readerTools.findInDocument2"),
          maxLength: 200,
          value: n,
          onChange: (h) => r(h.target.value),
          onKeyDown: (h) => {
            h.key === "Enter" && (h.preventDefault(), p(h.shiftKey ? -1 : 1)), h.key === "Escape" && (h.stopPropagation(), r(""));
          }
        }
      )
    ] }),
    n && /* @__PURE__ */ b(Ye, { children: [
      /* @__PURE__ */ d("output", { role: "status", "aria-live": "polite", children: a ? `${i + 1} / ${a}${a === 500 ? "+" : ""}` : t("readerTools.noMatches") }),
      /* @__PURE__ */ d(
        "button",
        {
          className: "icon",
          "aria-label": t("readerTools.previousTextMatch"),
          disabled: !a,
          onClick: () => p(-1),
          children: /* @__PURE__ */ d(um, { size: 16 })
        }
      ),
      /* @__PURE__ */ d(
        "button",
        {
          className: "icon",
          "aria-label": t("readerTools.nextTextMatch"),
          disabled: !a,
          onClick: () => p(1),
          children: /* @__PURE__ */ d(us, { size: 16 })
        }
      ),
      /* @__PURE__ */ d(
        "button",
        {
          className: "icon",
          "aria-label": t("readerTools.clearDocumentSearch"),
          onClick: () => {
            r(""), f.current?.focus();
          },
          children: /* @__PURE__ */ d(nn, { size: 16 })
        }
      )
    ] }),
    l && !n && /* @__PURE__ */ d(
      "button",
      {
        className: "resume-reading",
        title: t("readerTools.youWereTakenBackTo"),
        onClick: () => {
          e.content.current?.closest(".inspector-content")?.scrollTo(0, 0), c(!1);
        },
        children: t("readerTools.backToTop")
      }
    )
  ] });
}
async function yp(e, t) {
  for (let n = 0; n < 3; n++) {
    const r = await fetch(e, { signal: t });
    if (r.status === 202 || r.headers.get("Content-Type")?.includes("application/json")) {
      const i = await r.json().catch(() => ({}));
      if (r.ok && typeof i.job_id == "string") {
        await _n(i, t);
        continue;
      }
      if (r.ok && i.ready === !0) continue;
      throw new Error(i.error || xe("preview.preparationUnavailable"));
    }
    if (!r.ok) throw new Error(xe("preview.unavailable"));
    return r;
  }
  throw new Error(
    xe("preview.preparationNotFinished")
  );
}
function JC({ doc: e }) {
  const t = ve(), [n, r] = F(1), [i, o] = F(), [a, s] = F(), [l, c] = F(""), [f, u] = F(!0), p = `${e.document_id}:${e.version}:${n}`, h = a?.identity === p ? a.url : "";
  return Z(() => {
    const m = new AbortController();
    let y = "";
    return s(void 0), c(""), u(!0), yp(
      $p(e, n),
      m.signal
    ).then(async (v) => {
      if (!v.ok)
        throw new Error(
          (await v.json().catch(() => ({}))).error || t("pdfPreview.pageUnavailable")
        );
      const g = Number(v.headers.get("X-PDF-Page-Count")), x = await v.blob();
      m.signal.aborted || (y = URL.createObjectURL(x), s({ identity: p, url: y }), Number.isInteger(g) && g > 0 && o(g));
    }).catch((v) => {
      m.signal.aborted || c(v.message);
    }).finally(() => {
      m.signal.aborted || u(!1);
    }), () => {
      m.abort(), y && URL.revokeObjectURL(y);
    };
  }, [e.document_id, e.version, n, p]), /* @__PURE__ */ b("div", { className: "pdf-preview-container", children: [
    /* @__PURE__ */ b("div", { className: "pdf-navigation", children: [
      /* @__PURE__ */ d(
        "button",
        {
          className: "icon",
          "aria-label": t("pdfPreview.previousPdfPage"),
          disabled: n === 1 || f,
          onClick: () => r(n - 1),
          children: /* @__PURE__ */ d(cm, { size: 16 })
        }
      ),
      /* @__PURE__ */ b("span", { "aria-live": "polite", children: [
        t("pdfPreview.page"),
        " ",
        n,
        i ? " " + t("pdfPreview.ofPages", { pages: i }) : ""
      ] }),
      /* @__PURE__ */ d(
        "button",
        {
          className: "icon",
          "aria-label": t("pdfPreview.nextPdfPage"),
          disabled: !i || n >= i || f,
          onClick: () => r(n + 1),
          children: /* @__PURE__ */ d(Ko, { size: 16 })
        }
      ),
      /* @__PURE__ */ d(
        "a",
        {
          href: En(e),
          target: "_blank",
          rel: "noopener noreferrer",
          "aria-label": t("pdfPreview.openOriginalPdf"),
          children: /* @__PURE__ */ d(el, { size: 15 })
        }
      )
    ] }),
    f && /* @__PURE__ */ b("p", { className: "secondary", role: "status", children: [
      t("pdfPreview.loadingPage"),
      " ",
      n,
      "…"
    ] }),
    l && /* @__PURE__ */ b("p", { className: "notice", role: "status", children: [
      t("pdfPreview.pdfPagePreviewUnavailable"),
      " ",
      l,
      ".",
      " ",
      /* @__PURE__ */ d(
        "a",
        {
          href: En(e, !0),
          onClick: (m) => {
            m.preventDefault(), Wi(e);
          },
          children: t("pdfPreview.downloadPdf")
        }
      )
    ] }),
    h && /* @__PURE__ */ d(
      "img",
      {
        className: "image-preview pdf-page-preview",
        alt: t("pdfPreview.pageOfFile", { page: n, name: e.filename }),
        src: h,
        onError: () => c(t("pdfPreview.pagePreviewUnavailable"))
      }
    )
  ] });
}
const Du = () => typeof document < "u" && document.documentElement.classList.contains("dark");
function ZC() {
  const [e, t] = F(Du);
  Z(() => {
    const r = () => t(Du());
    r();
    const i = new MutationObserver(r);
    return i.observe(document.documentElement, { attributes: !0, attributeFilter: ["class"] }), () => i.disconnect();
  }, []);
  const n = e ? "dark" : "light";
  return { mode: n, theme: n, setAppearance: (r) => {
  } };
}
function Ru(e, t) {
  (t == null || t > e.length) && (t = e.length);
  for (var n = 0, r = Array(t); n < t; n++) r[n] = e[n];
  return r;
}
function eI(e) {
  if (Array.isArray(e)) return e;
}
function tI(e, t) {
  var n = e == null ? null : typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
  if (n != null) {
    var r, i, o, a, s = [], l = !0, c = !1;
    try {
      if (o = (n = n.call(e)).next, t !== 0) for (; !(l = (r = o.call(n)).done) && (s.push(r.value), s.length !== t); l = !0) ;
    } catch (f) {
      c = !0, i = f;
    } finally {
      try {
        if (!l && n.return != null && (a = n.return(), Object(a) !== a)) return;
      } finally {
        if (c) throw i;
      }
    }
    return s;
  }
}
function nI() {
  throw new TypeError(`Invalid attempt to destructure non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.`);
}
function rI(e, t) {
  return eI(e) || tI(e, t) || iI(e, t) || nI();
}
function iI(e, t) {
  if (e) {
    if (typeof e == "string") return Ru(e, t);
    var n = {}.toString.call(e).slice(8, -1);
    return n === "Object" && e.constructor && (n = e.constructor.name), n === "Map" || n === "Set" ? Array.from(e) : n === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(n) ? Ru(e, t) : void 0;
  }
}
const vp = Object.entries, Ou = Object.setPrototypeOf, oI = Object.isFrozen, aI = Object.getPrototypeOf, sI = Object.getOwnPropertyDescriptor;
let nt = Object.freeze, at = Object.seal, qr = Object.create, bp = typeof Reflect < "u" && Reflect, Vs = bp.apply, qs = bp.construct;
nt || (nt = function(t) {
  return t;
});
at || (at = function(t) {
  return t;
});
Vs || (Vs = function(t, n) {
  for (var r = arguments.length, i = new Array(r > 2 ? r - 2 : 0), o = 2; o < r; o++) i[o - 2] = arguments[o];
  return t.apply(n, i);
});
qs || (qs = function(t) {
  for (var n = arguments.length, r = new Array(n > 1 ? n - 1 : 0), i = 1; i < n; i++) r[i - 1] = arguments[i];
  return new t(...r);
});
const fr = Qe(Array.prototype.forEach), lI = Qe(Array.prototype.lastIndexOf), Fu = Qe(Array.prototype.pop), Ri = Qe(Array.prototype.push), cI = Qe(Array.prototype.splice), Zr = Array.isArray, zi = Qe(String.prototype.toLowerCase), ts = Qe(String.prototype.toString), Lu = Qe(String.prototype.match), Oi = Qe(String.prototype.replace), Mu = Qe(String.prototype.indexOf), uI = Qe(String.prototype.trim), dI = Qe(Number.prototype.toString), fI = Qe(Boolean.prototype.toString), zu = typeof BigInt > "u" ? null : Qe(BigInt.prototype.toString), Bu = typeof Symbol > "u" ? null : Qe(Symbol.prototype.toString), xt = Qe(Object.prototype.hasOwnProperty), Fi = Qe(Object.prototype.toString), ft = Qe(RegExp.prototype.test), $n = hI(TypeError);
function Qe(e) {
  return function(t) {
    t instanceof RegExp && (t.lastIndex = 0);
    for (var n = arguments.length, r = new Array(n > 1 ? n - 1 : 0), i = 1; i < n; i++) r[i - 1] = arguments[i];
    return Vs(e, t, r);
  };
}
function hI(e) {
  return function() {
    for (var t = arguments.length, n = new Array(t), r = 0; r < t; r++) n[r] = arguments[r];
    return qs(e, n);
  };
}
function Ce(e, t) {
  let n = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : zi;
  if (Ou && Ou(e, null), !Zr(t)) return e;
  let r = t.length;
  for (; r--; ) {
    let i = t[r];
    if (typeof i == "string") {
      const o = n(i);
      o !== i && (oI(t) || (t[r] = o), i = o);
    }
    e[i] = !0;
  }
  return e;
}
function pI(e) {
  for (let t = 0; t < e.length; t++) xt(e, t) || (e[t] = null);
  return e;
}
function Dt(e) {
  const t = qr(null);
  for (const r of vp(e)) {
    var n = rI(r, 2);
    const i = n[0], o = n[1];
    xt(e, i) && (Zr(o) ? t[i] = pI(o) : o && typeof o == "object" && o.constructor === Object ? t[i] = Dt(o) : t[i] = o);
  }
  return t;
}
function mI(e) {
  switch (typeof e) {
    case "string":
      return e;
    case "number":
      return dI(e);
    case "boolean":
      return fI(e);
    case "bigint":
      return zu ? zu(e) : "0";
    case "symbol":
      return Bu ? Bu(e) : "Symbol()";
    case "undefined":
      return Fi(e);
    case "function":
    case "object": {
      if (e === null) return Fi(e);
      const t = e, n = Mt(t, "toString");
      if (typeof n == "function") {
        const r = n(t);
        return typeof r == "string" ? r : Fi(r);
      }
      return Fi(e);
    }
    default:
      return Fi(e);
  }
}
function Mt(e, t) {
  for (; e !== null; ) {
    const r = sI(e, t);
    if (r) {
      if (r.get) return Qe(r.get);
      if (typeof r.value == "function") return Qe(r.value);
    }
    e = aI(e);
  }
  function n() {
    return null;
  }
  return n;
}
function gI(e) {
  try {
    return ft(e, ""), !0;
  } catch {
    return !1;
  }
}
const Uu = nt([
  "a",
  "abbr",
  "acronym",
  "address",
  "area",
  "article",
  "aside",
  "audio",
  "b",
  "bdi",
  "bdo",
  "big",
  "blink",
  "blockquote",
  "body",
  "br",
  "button",
  "canvas",
  "caption",
  "center",
  "cite",
  "code",
  "col",
  "colgroup",
  "content",
  "data",
  "datalist",
  "dd",
  "decorator",
  "del",
  "details",
  "dfn",
  "dialog",
  "dir",
  "div",
  "dl",
  "dt",
  "element",
  "em",
  "fieldset",
  "figcaption",
  "figure",
  "font",
  "footer",
  "form",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "head",
  "header",
  "hgroup",
  "hr",
  "html",
  "i",
  "img",
  "input",
  "ins",
  "kbd",
  "label",
  "legend",
  "li",
  "main",
  "map",
  "mark",
  "marquee",
  "menu",
  "menuitem",
  "meter",
  "nav",
  "nobr",
  "ol",
  "optgroup",
  "option",
  "output",
  "p",
  "picture",
  "pre",
  "progress",
  "q",
  "rp",
  "rt",
  "ruby",
  "s",
  "samp",
  "search",
  "section",
  "select",
  "shadow",
  "slot",
  "small",
  "source",
  "spacer",
  "span",
  "strike",
  "strong",
  "style",
  "sub",
  "summary",
  "sup",
  "table",
  "tbody",
  "td",
  "template",
  "textarea",
  "tfoot",
  "th",
  "thead",
  "time",
  "tr",
  "track",
  "tt",
  "u",
  "ul",
  "var",
  "video",
  "wbr"
]), ns = nt([
  "svg",
  "a",
  "altglyph",
  "altglyphdef",
  "altglyphitem",
  "animatecolor",
  "animatemotion",
  "animatetransform",
  "circle",
  "clippath",
  "defs",
  "desc",
  "ellipse",
  "enterkeyhint",
  "exportparts",
  "filter",
  "font",
  "g",
  "glyph",
  "glyphref",
  "hkern",
  "image",
  "inputmode",
  "line",
  "lineargradient",
  "marker",
  "mask",
  "metadata",
  "mpath",
  "part",
  "path",
  "pattern",
  "polygon",
  "polyline",
  "radialgradient",
  "rect",
  "stop",
  "style",
  "switch",
  "symbol",
  "text",
  "textpath",
  "title",
  "tref",
  "tspan",
  "view",
  "vkern"
]), rs = nt([
  "feBlend",
  "feColorMatrix",
  "feComponentTransfer",
  "feComposite",
  "feConvolveMatrix",
  "feDiffuseLighting",
  "feDisplacementMap",
  "feDistantLight",
  "feDropShadow",
  "feFlood",
  "feFuncA",
  "feFuncB",
  "feFuncG",
  "feFuncR",
  "feGaussianBlur",
  "feImage",
  "feMerge",
  "feMergeNode",
  "feMorphology",
  "feOffset",
  "fePointLight",
  "feSpecularLighting",
  "feSpotLight",
  "feTile",
  "feTurbulence"
]), yI = nt([
  "animate",
  "color-profile",
  "cursor",
  "discard",
  "font-face",
  "font-face-format",
  "font-face-name",
  "font-face-src",
  "font-face-uri",
  "foreignobject",
  "hatch",
  "hatchpath",
  "mesh",
  "meshgradient",
  "meshpatch",
  "meshrow",
  "missing-glyph",
  "script",
  "set",
  "solidcolor",
  "unknown",
  "use"
]), is = nt([
  "math",
  "menclose",
  "merror",
  "mfenced",
  "mfrac",
  "mglyph",
  "mi",
  "mlabeledtr",
  "mmultiscripts",
  "mn",
  "mo",
  "mover",
  "mpadded",
  "mphantom",
  "mroot",
  "mrow",
  "ms",
  "mspace",
  "msqrt",
  "mstyle",
  "msub",
  "msup",
  "msubsup",
  "mtable",
  "mtd",
  "mtext",
  "mtr",
  "munder",
  "munderover",
  "mprescripts"
]), vI = nt([
  "maction",
  "maligngroup",
  "malignmark",
  "mlongdiv",
  "mscarries",
  "mscarry",
  "msgroup",
  "mstack",
  "msline",
  "msrow",
  "semantics",
  "annotation",
  "annotation-xml",
  "mprescripts",
  "none"
]), ju = nt(["#text"]), Hu = nt([
  "accept",
  "action",
  "align",
  "alt",
  "autocapitalize",
  "autocomplete",
  "autopictureinpicture",
  "autoplay",
  "background",
  "bgcolor",
  "border",
  "capture",
  "cellpadding",
  "cellspacing",
  "checked",
  "cite",
  "class",
  "clear",
  "color",
  "cols",
  "colspan",
  "command",
  "commandfor",
  "controls",
  "controlslist",
  "coords",
  "crossorigin",
  "datetime",
  "decoding",
  "default",
  "dir",
  "disabled",
  "disablepictureinpicture",
  "disableremoteplayback",
  "download",
  "draggable",
  "enctype",
  "enterkeyhint",
  "exportparts",
  "face",
  "for",
  "headers",
  "height",
  "hidden",
  "high",
  "href",
  "hreflang",
  "id",
  "inert",
  "inputmode",
  "integrity",
  "ismap",
  "kind",
  "label",
  "lang",
  "list",
  "loading",
  "loop",
  "low",
  "max",
  "maxlength",
  "media",
  "method",
  "min",
  "minlength",
  "multiple",
  "muted",
  "name",
  "nonce",
  "noshade",
  "novalidate",
  "nowrap",
  "open",
  "optimum",
  "part",
  "pattern",
  "placeholder",
  "playsinline",
  "popover",
  "popovertarget",
  "popovertargetaction",
  "poster",
  "preload",
  "pubdate",
  "radiogroup",
  "readonly",
  "rel",
  "required",
  "rev",
  "reversed",
  "role",
  "rows",
  "rowspan",
  "spellcheck",
  "scope",
  "selected",
  "shape",
  "size",
  "sizes",
  "slot",
  "span",
  "srclang",
  "start",
  "src",
  "srcset",
  "step",
  "style",
  "summary",
  "tabindex",
  "title",
  "translate",
  "type",
  "usemap",
  "valign",
  "value",
  "width",
  "wrap",
  "xmlns"
]), os = nt([
  "accent-height",
  "accumulate",
  "additive",
  "alignment-baseline",
  "amplitude",
  "ascent",
  "attributename",
  "attributetype",
  "azimuth",
  "basefrequency",
  "baseline-shift",
  "begin",
  "bias",
  "by",
  "class",
  "clip",
  "clippathunits",
  "clip-path",
  "clip-rule",
  "color",
  "color-interpolation",
  "color-interpolation-filters",
  "color-profile",
  "color-rendering",
  "cx",
  "cy",
  "d",
  "dx",
  "dy",
  "diffuseconstant",
  "direction",
  "display",
  "divisor",
  "dominant-baseline",
  "dur",
  "edgemode",
  "elevation",
  "end",
  "exponent",
  "fill",
  "fill-opacity",
  "fill-rule",
  "filter",
  "filterunits",
  "flood-color",
  "flood-opacity",
  "font-family",
  "font-size",
  "font-size-adjust",
  "font-stretch",
  "font-style",
  "font-variant",
  "font-weight",
  "fx",
  "fy",
  "g1",
  "g2",
  "glyph-name",
  "glyphref",
  "gradientunits",
  "gradienttransform",
  "height",
  "href",
  "id",
  "image-rendering",
  "in",
  "in2",
  "intercept",
  "k",
  "k1",
  "k2",
  "k3",
  "k4",
  "kerning",
  "keypoints",
  "keysplines",
  "keytimes",
  "lang",
  "lengthadjust",
  "letter-spacing",
  "kernelmatrix",
  "kernelunitlength",
  "lighting-color",
  "local",
  "marker-end",
  "marker-mid",
  "marker-start",
  "markerheight",
  "markerunits",
  "markerwidth",
  "maskcontentunits",
  "maskunits",
  "max",
  "mask",
  "mask-type",
  "media",
  "method",
  "mode",
  "min",
  "name",
  "numoctaves",
  "offset",
  "operator",
  "opacity",
  "order",
  "orient",
  "orientation",
  "origin",
  "overflow",
  "paint-order",
  "path",
  "pathlength",
  "patterncontentunits",
  "patterntransform",
  "patternunits",
  "pointer-events",
  "points",
  "preservealpha",
  "preserveaspectratio",
  "primitiveunits",
  "r",
  "rx",
  "ry",
  "radius",
  "refx",
  "refy",
  "repeatcount",
  "repeatdur",
  "restart",
  "result",
  "rotate",
  "scale",
  "seed",
  "shape-rendering",
  "slope",
  "specularconstant",
  "specularexponent",
  "spreadmethod",
  "startoffset",
  "stddeviation",
  "stitchtiles",
  "stop-color",
  "stop-opacity",
  "stroke-dasharray",
  "stroke-dashoffset",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-miterlimit",
  "stroke-opacity",
  "stroke",
  "stroke-width",
  "style",
  "surfacescale",
  "systemlanguage",
  "tabindex",
  "tablevalues",
  "targetx",
  "targety",
  "transform",
  "transform-origin",
  "text-anchor",
  "text-decoration",
  "text-orientation",
  "text-rendering",
  "textlength",
  "type",
  "u1",
  "u2",
  "unicode",
  "values",
  "vector-effect",
  "viewbox",
  "visibility",
  "version",
  "vert-adv-y",
  "vert-origin-x",
  "vert-origin-y",
  "width",
  "word-spacing",
  "wrap",
  "writing-mode",
  "xchannelselector",
  "ychannelselector",
  "x",
  "x1",
  "x2",
  "xmlns",
  "y",
  "y1",
  "y2",
  "z",
  "zoomandpan"
]), $u = nt([
  "accent",
  "accentunder",
  "align",
  "bevelled",
  "close",
  "columnalign",
  "columnlines",
  "columnspacing",
  "columnspan",
  "denomalign",
  "depth",
  "dir",
  "display",
  "displaystyle",
  "encoding",
  "fence",
  "frame",
  "height",
  "href",
  "id",
  "largeop",
  "length",
  "linethickness",
  "lquote",
  "lspace",
  "mathbackground",
  "mathcolor",
  "mathsize",
  "mathvariant",
  "maxsize",
  "minsize",
  "movablelimits",
  "notation",
  "numalign",
  "open",
  "rowalign",
  "rowlines",
  "rowspacing",
  "rowspan",
  "rspace",
  "rquote",
  "scriptlevel",
  "scriptminsize",
  "scriptsizemultiplier",
  "selection",
  "separator",
  "separators",
  "stretchy",
  "subscriptshift",
  "supscriptshift",
  "symmetric",
  "voffset",
  "width",
  "xmlns"
]), _o = nt([
  "xlink:href",
  "xml:id",
  "xlink:title",
  "xml:space",
  "xmlns:xlink"
]), bI = at(/{{[\w\W]*|^[\w\W]*}}/g), wI = at(/<%[\w\W]*|^[\w\W]*%>/g), xI = at(/\${[\w\W]*/g), kI = at(/^data-[\-\w.\u00B7-\uFFFF]+$/), SI = at(/^aria-[\-\w]+$/), Wu = at(/^(?:(?:(?:f|ht)tps?|mailto|tel|callto|sms|cid|xmpp|matrix):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i), CI = at(/^(?:\w+script|data):/i), II = at(/[\u0000-\u0020\u00A0\u1680\u180E\u2000-\u2029\u205F\u3000]/g), _I = at(/^html$/i), EI = at(/^[a-z][.\w]*(-[.\w]+)+$/i), Vu = at(/<[/\w!]/g), qu = at(/<[/\w]/g), TI = at(/<\/no(script|embed|frames)/i), AI = at(/\/>/i), Nt = {
  element: 1,
  attribute: 2,
  text: 3,
  cdataSection: 4,
  entityReference: 5,
  entityNode: 6,
  processingInstruction: 7,
  comment: 8,
  document: 9,
  documentType: 10,
  documentFragment: 11,
  notation: 12
}, wp = [
  "style",
  "script",
  "xmp",
  "iframe",
  "noembed",
  "noframes",
  "plaintext",
  "noscript"
], NI = nt(Ce({}, wp)), PI = (function() {
  const e = {};
  return fr(wp, (t) => {
    e[t] = at(new RegExp("</" + t + "(?=[\\t\\n\\f\\r />])", "i"));
  }), nt(e);
})(), DI = function() {
  return typeof window > "u" ? null : window;
}, RI = function(t, n) {
  if (typeof t != "object" || typeof t.createPolicy != "function") return null;
  let r = null;
  const i = "data-tt-policy-suffix";
  n && n.hasAttribute(i) && (r = n.getAttribute(i));
  const o = "dompurify" + (r ? "#" + r : "");
  try {
    return t.createPolicy(o, {
      createHTML(a) {
        return a;
      },
      createScriptURL(a) {
        return a;
      }
    });
  } catch {
    return console.warn("TrustedTypes policy " + o + " could not be created."), null;
  }
}, Gu = function() {
  return {
    afterSanitizeAttributes: [],
    afterSanitizeElements: [],
    afterSanitizeShadowDOM: [],
    beforeSanitizeAttributes: [],
    beforeSanitizeElements: [],
    beforeSanitizeShadowDOM: [],
    uponSanitizeAttribute: [],
    uponSanitizeElement: [],
    uponSanitizeShadowNode: []
  };
}, Wn = function(t, n, r, i) {
  return xt(t, n) && Zr(t[n]) ? Ce(i.base ? Dt(i.base) : {}, t[n], i.transform) : r;
}, as = function(t, n, r) {
  const i = xt(t, n) ? t[n] : void 0;
  return i && typeof i == "object" ? Dt(i) : r();
};
function xp() {
  let e = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : DI();
  const t = (V) => xp(V);
  if (t.version = "3.4.16", t.removed = [], !e || !e.document || e.document.nodeType !== Nt.document || !e.Element)
    return t.isSupported = !1, t;
  let n = e.document;
  const r = n, i = r.currentScript;
  e.DocumentFragment;
  const o = e.HTMLTemplateElement, a = e.Node, s = e.Element, l = e.NodeFilter;
  e.NamedNodeMap === void 0 && (e.NamedNodeMap || e.MozNamedAttrMap), e.HTMLFormElement;
  const c = e.DOMParser, f = e.trustedTypes, u = s.prototype, p = Mt(u, "cloneNode"), h = Mt(u, "remove"), m = Mt(u, "removeAttributeNode"), y = Mt(u, "nextSibling"), v = Mt(u, "childNodes"), g = Mt(u, "parentNode"), x = Mt(u, "shadowRoot"), w = Mt(u, "attributes"), k = a && a.prototype ? Mt(a.prototype, "nodeType") : null, A = a && a.prototype ? Mt(a.prototype, "nodeName") : null, I = a && a.prototype ? Mt(a.prototype, "ownerDocument") : null, D = function(S) {
    return k ? k(S) : S.nodeType;
  }, L = function(S) {
    return A ? A(S) : S.nodeName;
  };
  if (typeof o == "function") {
    const V = n.createElement("template");
    V.content && V.content.ownerDocument && (n = V.content.ownerDocument);
  }
  let B, N = "", P, M = !1, W = 0;
  const $ = function() {
    if (W > 0) throw $n('A configured TRUSTED_TYPES_POLICY callback (createHTML or createScriptURL) must not call DOMPurify.sanitize, as that causes infinite recursion. Do not pass a policy whose callbacks wrap DOMPurify as TRUSTED_TYPES_POLICY; see the "DOMPurify and Trusted Types" section of the README.');
  }, U = function(S) {
    $(), W++;
    try {
      return B.createHTML(S);
    } finally {
      W--;
    }
  }, X = function(S) {
    $(), W++;
    try {
      return B.createScriptURL(S);
    } finally {
      W--;
    }
  }, J = function() {
    return M || (P = RI(f, i), M = !0), P;
  }, te = n, he = te.implementation, E = te.createNodeIterator, ze = te.createDocumentFragment, Q = te.getElementsByTagName, T = r.importNode;
  let ee = Gu();
  t.isSupported = typeof vp == "function" && typeof g == "function" && he && he.createHTMLDocument !== void 0;
  const Be = bI, K = wI, He = xI, de = kI, Fe = SI, Le = CI, O = II, ne = EI;
  let Se = Wu, ae = null;
  const Pe = Ce({}, [
    ...Uu,
    ...ns,
    ...rs,
    ...is,
    ...ju
  ]);
  let Ie = null;
  const cn = Ce({}, [
    ...Hu,
    ...os,
    ...$u,
    ..._o
  ]);
  let rt = Object.seal(qr(null, {
    tagNameCheck: {
      writable: !0,
      configurable: !1,
      enumerable: !0,
      value: null
    },
    attributeNameCheck: {
      writable: !0,
      configurable: !1,
      enumerable: !0,
      value: null
    },
    allowCustomizedBuiltInElements: {
      writable: !0,
      configurable: !1,
      enumerable: !0,
      value: !1
    }
  })), jt = null, un = null;
  const Ze = Object.seal(qr(null, {
    tagCheck: {
      writable: !0,
      configurable: !1,
      enumerable: !0,
      value: null
    },
    attributeCheck: {
      writable: !0,
      configurable: !1,
      enumerable: !0,
      value: null
    }
  }));
  let On = !0, Ht = !0, dn = !1, tr = !0, It = !1, z = !0, q = !1, ie = !1, se = null, je = null, _e = !1, me = !1, Ne = !1, _t = !1, st = !0, Kt = !1;
  const $t = "user-content-";
  let Xt = !0, Ue = !1, $e = {}, We = null;
  const no = Ce({}, [
    "annotation-xml",
    "audio",
    "colgroup",
    "desc",
    "foreignobject",
    "head",
    "iframe",
    "math",
    "mi",
    "mn",
    "mo",
    "ms",
    "mtext",
    "noembed",
    "noframes",
    "noscript",
    "plaintext",
    "script",
    "selectedcontent",
    "style",
    "svg",
    "template",
    "thead",
    "title",
    "video",
    "xmp"
  ]);
  let bi = null;
  const ro = Ce({}, [
    "audio",
    "video",
    "img",
    "source",
    "image",
    "track"
  ]);
  let io = null;
  const Cr = Ce({}, [
    "alt",
    "class",
    "for",
    "id",
    "label",
    "name",
    "pattern",
    "placeholder",
    "role",
    "summary",
    "title",
    "value",
    "style",
    "xmlns"
  ]), Qt = "http://www.w3.org/1998/Math/MathML", fn = "http://www.w3.org/2000/svg", lt = "http://www.w3.org/1999/xhtml";
  let Fn = lt, nr = !1, Ir = null;
  const oo = Ce({}, [
    Qt,
    fn,
    lt
  ], ts), rr = nt([
    "mi",
    "mo",
    "mn",
    "ms",
    "mtext"
  ]);
  let Ln = Ce({}, rr);
  const wi = nt(["annotation-xml"]);
  let ir = Ce({}, wi);
  const xi = Ce({}, [
    "title",
    "style",
    "font",
    "a",
    "script"
  ]);
  let Jt = null;
  const ki = ["application/xhtml+xml", "text/html"], _r = "text/html";
  let Me = null, hn = null;
  const Er = n.createElement("form"), pn = function(S) {
    return S instanceof RegExp || S instanceof Function;
  }, Tr = function() {
    let S = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {};
    if (hn && hn === S) return;
    (!S || typeof S != "object") && (S = {}), S = Dt(S), Jt = ki.indexOf(S.PARSER_MEDIA_TYPE) === -1 ? _r : S.PARSER_MEDIA_TYPE, Me = Jt === "application/xhtml+xml" ? ts : zi, ae = Wn(S, "ALLOWED_TAGS", Pe, { transform: Me }), Ie = Wn(S, "ALLOWED_ATTR", cn, { transform: Me }), Ir = Wn(S, "ALLOWED_NAMESPACES", oo, { transform: ts }), io = Wn(S, "ADD_URI_SAFE_ATTR", Cr, {
      transform: Me,
      base: Cr
    }), bi = Wn(S, "ADD_DATA_URI_TAGS", ro, {
      transform: Me,
      base: ro
    }), We = Wn(S, "FORBID_CONTENTS", no, { transform: Me }), jt = Wn(S, "FORBID_TAGS", Dt({}), { transform: Me }), un = Wn(S, "FORBID_ATTR", Dt({}), { transform: Me }), $e = xt(S, "USE_PROFILES") ? S.USE_PROFILES && typeof S.USE_PROFILES == "object" ? Dt(S.USE_PROFILES) : S.USE_PROFILES : !1, On = S.ALLOW_ARIA_ATTR !== !1, Ht = S.ALLOW_DATA_ATTR !== !1, dn = S.ALLOW_UNKNOWN_PROTOCOLS || !1, tr = S.ALLOW_SELF_CLOSE_IN_ATTR !== !1, It = S.SAFE_FOR_TEMPLATES || !1, z = S.SAFE_FOR_XML !== !1, q = S.WHOLE_DOCUMENT || !1, me = S.RETURN_DOM || !1, Ne = S.RETURN_DOM_FRAGMENT || !1, _t = S.RETURN_TRUSTED_TYPE || !1, _e = S.FORCE_BODY || !1, st = S.SANITIZE_DOM !== !1, Kt = S.SANITIZE_NAMED_PROPS || !1, Xt = S.KEEP_CONTENT !== !1, Ue = S.IN_PLACE || !1, Se = gI(S.ALLOWED_URI_REGEXP) ? S.ALLOWED_URI_REGEXP : Wu, Fn = typeof S.NAMESPACE == "string" ? S.NAMESPACE : lt, Ln = as(S, "MATHML_TEXT_INTEGRATION_POINTS", () => Ce({}, rr)), ir = as(S, "HTML_INTEGRATION_POINTS", () => Ce({}, wi));
    const R = as(S, "CUSTOM_ELEMENT_HANDLING", () => qr(null));
    if (rt = qr(null), xt(R, "tagNameCheck") && pn(R.tagNameCheck) && (rt.tagNameCheck = R.tagNameCheck), xt(R, "attributeNameCheck") && pn(R.attributeNameCheck) && (rt.attributeNameCheck = R.attributeNameCheck), xt(R, "allowCustomizedBuiltInElements") && typeof R.allowCustomizedBuiltInElements == "boolean" && (rt.allowCustomizedBuiltInElements = R.allowCustomizedBuiltInElements), at(rt), It && (Ht = !1), Ne && (me = !0), $e && (ae = Ce({}, ju), Ie = qr(null), $e.html === !0 && (Ce(ae, Uu), Ce(Ie, Hu)), $e.svg === !0 && (Ce(ae, ns), Ce(Ie, os), Ce(Ie, _o)), $e.svgFilters === !0 && (Ce(ae, rs), Ce(Ie, os), Ce(Ie, _o)), $e.mathMl === !0 && (Ce(ae, is), Ce(Ie, $u), Ce(Ie, _o))), Ze.tagCheck = null, Ze.attributeCheck = null, xt(S, "ADD_TAGS") && (typeof S.ADD_TAGS == "function" ? Ze.tagCheck = S.ADD_TAGS : Zr(S.ADD_TAGS) && (ae === Pe && (ae = Dt(ae)), Ce(ae, S.ADD_TAGS, Me))), xt(S, "ADD_ATTR") && (typeof S.ADD_ATTR == "function" ? Ze.attributeCheck = S.ADD_ATTR : Zr(S.ADD_ATTR) && (Ie === cn && (Ie = Dt(Ie)), Ce(Ie, S.ADD_ATTR, Me))), xt(S, "ADD_FORBID_CONTENTS") && Zr(S.ADD_FORBID_CONTENTS) && (We === no && (We = Dt(We)), Ce(We, S.ADD_FORBID_CONTENTS, Me)), Xt && (ae["#text"] = !0), q && Ce(ae, [
      "html",
      "head",
      "body"
    ]), ae.table && (Ce(ae, ["tbody"]), delete jt.tbody), S.TRUSTED_TYPES_POLICY) {
      if (typeof S.TRUSTED_TYPES_POLICY.createHTML != "function") throw $n('TRUSTED_TYPES_POLICY configuration option must provide a "createHTML" hook.');
      if (typeof S.TRUSTED_TYPES_POLICY.createScriptURL != "function") throw $n('TRUSTED_TYPES_POLICY configuration option must provide a "createScriptURL" hook.');
      const H = B;
      B = S.TRUSTED_TYPES_POLICY;
      try {
        N = U("");
      } catch (G) {
        throw B = H, G;
      }
    } else S.TRUSTED_TYPES_POLICY === null ? (B = void 0, N = "") : (B === void 0 && (B = J()), B && typeof N == "string" && (N = U("")));
    nt && nt(S), hn = S;
  }, et = Ce({}, [
    ...ns,
    ...rs,
    ...yI
  ]), Mn = Ce({}, [...is, ...vI]), Et = function(S, R, H) {
    return R.namespaceURI === lt ? S === "svg" : R.namespaceURI === Qt ? S === "svg" && (H === "annotation-xml" || Ln[H]) : !!et[S];
  }, ka = function(S, R, H) {
    return R.namespaceURI === lt ? S === "math" : R.namespaceURI === fn ? S === "math" && ir[H] : !!Mn[S];
  }, ao = function(S, R, H) {
    return R.namespaceURI === fn && !ir[H] || R.namespaceURI === Qt && !Ln[H] ? !1 : !Mn[S] && (xi[S] || !et[S]);
  }, zn = function(S) {
    let R = g(S);
    (!R || !R.tagName) && (R = {
      namespaceURI: Fn,
      tagName: "template"
    });
    const H = zi(S.tagName), G = zi(R.tagName);
    return Ir[S.namespaceURI] ? S.namespaceURI === fn ? Et(H, R, G) : S.namespaceURI === Qt ? ka(H, R, G) : S.namespaceURI === lt ? ao(H, R, G) : !!(Jt === "application/xhtml+xml" && Ir[S.namespaceURI]) : !1;
  }, Zt = function(S) {
    Ri(t.removed, { element: S });
    try {
      g(S).removeChild(S);
    } catch {
      if (h(S), !g(S)) throw $n("a node selected for removal could not be detached from its tree and cannot be safely returned; refusing to sanitize in place");
    }
  }, so = function(S, R, H) {
    try {
      m(S, R);
    } catch {
      try {
        S.removeAttribute(H);
      } catch {
      }
    }
  }, Tt = function(S) {
    Ar(S);
    const R = v(S);
    if (R) {
      const G = [];
      fr(R, (re) => {
        Ri(G, re);
      }), fr(G, (re) => {
        try {
          h(re);
        } catch {
        }
      });
    }
    const H = w(S);
    if (H) for (let G = H.length - 1; G >= 0; --G) {
      const re = H[G], ge = re && re.name;
      typeof ge == "string" && so(S, re, ge);
    }
  }, mt = function(S, R, H) {
    if (!H) try {
      H = R.getAttributeNode(S);
    } catch {
      H = null;
    }
    Ri(t.removed, {
      attribute: H || null,
      from: R
    });
    try {
      H ? m(R, H) : R.removeAttribute(S);
    } catch {
      try {
        R.removeAttribute(S);
      } catch {
      }
    }
    if (S === "is")
      if (me || Ne) try {
        Zt(R);
      } catch {
      }
      else try {
        R.setAttribute(S, "");
      } catch {
      }
  }, Si = function(S) {
    const R = w(S);
    if (R)
      for (let H = R.length - 1; H >= 0; --H) {
        const G = R[H], re = G && G.name;
        typeof re != "string" || Ie[Me(re)] || so(S, G, re);
      }
  }, Ar = function(S) {
    const R = [S];
    for (; R.length > 0; ) {
      const H = R.pop();
      D(H) === Nt.element && Si(H);
      const G = v(H);
      if (G) for (let re = G.length - 1; re >= 0; --re) R.push(G[re]);
    }
  }, lo = function(S, R) {
    return z ? S === "patchsrc" ? !0 : S === "for" && R !== "label" && R !== "output" : !1;
  }, Nr = function(S) {
    if (!z) return;
    const R = [S];
    for (; R.length > 0; ) {
      const H = R.pop(), G = D(H);
      if (G === Nt.processingInstruction || G === Nt.comment && ft(qu, H.data)) {
        try {
          h(H);
        } catch {
        }
        continue;
      }
      if (G === Nt.element) {
        const ge = H, we = Me(L(H));
        try {
          ge.hasAttribute && ge.hasAttribute("patchsrc") && ge.removeAttribute("patchsrc"), ge.hasAttribute && ge.hasAttribute("for") && lo("for", we) && ge.removeAttribute("for");
        } catch {
        }
      }
      const re = v(H);
      if (re) for (let ge = re.length - 1; ge >= 0; --ge) R.push(re[ge]);
    }
  }, tt = function(S) {
    let R = null, H = null;
    if (_e) S = "<remove></remove>" + S;
    else {
      const ge = Lu(S, /^[\r\n\t ]+/);
      H = ge && ge[0];
    }
    Jt === "application/xhtml+xml" && Fn === lt && (S = '<html xmlns="http://www.w3.org/1999/xhtml"><head></head><body>' + S + "</body></html>");
    const G = B ? U(S) : S;
    if (Fn === lt) try {
      R = new c().parseFromString(G, Jt);
    } catch {
    }
    if (!R || !R.documentElement) {
      R = he.createDocument(Fn, "template", null);
      try {
        R.documentElement.innerHTML = nr ? N : G;
      } catch {
      }
    }
    const re = R.body || R.documentElement;
    return S && H && re.insertBefore(n.createTextNode(H), re.childNodes[0] || null), Fn === lt ? Q.call(R, q ? "html" : "body")[0] : q ? R.documentElement : re;
  }, Ci = function(S) {
    const R = I ? I(S) : S.ownerDocument;
    return E.call(R || S, S, l.SHOW_ELEMENT | l.SHOW_COMMENT | l.SHOW_TEXT | l.SHOW_PROCESSING_INSTRUCTION | l.SHOW_CDATA_SECTION, null);
  }, mn = function(S) {
    return S = Oi(S, Be, " "), S = Oi(S, K, " "), S = Oi(S, He, " "), S;
  }, or = function(S) {
    var R;
    S.normalize();
    const H = I ? I(S) : S.ownerDocument, G = E.call(H || S, S, l.SHOW_TEXT | l.SHOW_COMMENT | l.SHOW_CDATA_SECTION | l.SHOW_PROCESSING_INSTRUCTION, null);
    let re = G.nextNode();
    for (; re; )
      re.data = mn(re.data), re = G.nextNode();
    const ge = (R = S.querySelectorAll) === null || R === void 0 ? void 0 : R.call(S, "template");
    ge && fr(ge, (we) => {
      Bn(we.content) && or(we.content);
    });
  }, Pr = function(S) {
    const R = A ? A(S) : null;
    return typeof R != "string" || Me(R) !== "form" ? !1 : typeof S.nodeName != "string" || typeof S.textContent != "string" || typeof S.removeChild != "function" || S.attributes !== w(S) || typeof S.removeAttribute != "function" || typeof S.removeAttributeNode != "function" || typeof S.getAttributeNode != "function" || typeof S.setAttribute != "function" || typeof S.namespaceURI != "string" || typeof S.insertBefore != "function" || typeof S.hasChildNodes != "function" || S.nodeType !== k(S) || S.childNodes !== v(S);
  }, Bn = function(S) {
    if (!k || typeof S != "object" || S === null) return !1;
    try {
      return k(S) === Nt.documentFragment;
    } catch {
      return !1;
    }
  }, Wt = function(S) {
    if (!k || typeof S != "object" || S === null) return !1;
    try {
      return typeof k(S) == "number";
    } catch {
      return !1;
    }
  };
  function Ft(V, S, R) {
    V.length !== 0 && fr(V, (H) => {
      H.call(t, S, R, hn);
    });
  }
  const bt = function(S, R) {
    return !!(z && S.hasChildNodes() && !Wt(S.firstElementChild) && ft(Vu, S.textContent) && ft(Vu, S.innerHTML) || z && S.namespaceURI === lt && NI[R] && (Wt(S.firstElementChild) || typeof S.textContent == "string" && ft(PI[R], S.textContent)) || S.nodeType === Nt.processingInstruction || z && S.nodeType === Nt.comment && ft(qu, S.data));
  }, ct = function(S, R) {
    if (S instanceof RegExp) return ft(S, R);
    if (S instanceof Function) {
      for (var H = arguments.length, G = new Array(H > 2 ? H - 2 : 0), re = 2; re < H; re++) G[re - 2] = arguments[re];
      return !!S(R, ...G);
    }
    return !1;
  }, Lt = function(S, R, H) {
    if (!jt[R] && ar(R) && ct(rt.tagNameCheck, R)) return !1;
    if (Xt && !We[R]) {
      const G = g(S), re = v(S);
      if (re && G) {
        const ge = re.length;
        for (let we = ge - 1; we >= 0; --we) {
          const _ = S === H ? p(re[we], !0) : re[we];
          G.insertBefore(_, y(S));
        }
      }
    }
    return Zt(S), !0;
  }, Ii = function(S, R, H, G) {
    return S.length === 0 ? R : R === H || R === G ? Dt(R) : R;
  }, Un = function(S, R) {
    return S === R || g(S) !== null ? !1 : (Ue && Ar(S), !0);
  }, co = function(S, R) {
    if (Ft(ee.beforeSanitizeElements, S, null), Un(S, R)) return !0;
    if (Pr(S))
      return Zt(S), !0;
    const H = Me(L(S));
    if (ae = Ii(ee.uponSanitizeElement, ae, Pe, se), Ft(ee.uponSanitizeElement, S, {
      tagName: H,
      allowedTags: ae
    }), Un(S, R)) return !0;
    if (bt(S, H))
      return Zt(S), !0;
    if (jt[H] || !(Ze.tagCheck instanceof Function && Ze.tagCheck(H)) && !ae[H]) {
      const G = Lt(S, H, R);
      return G === !1 && (Ft(ee.afterSanitizeElements, S, null), Un(S, R)) ? !0 : G;
    }
    if (D(S) === Nt.element && !zn(S) || (H === "noscript" || H === "noembed" || H === "noframes") && ft(TI, S.innerHTML))
      return Zt(S), !0;
    if (It && S.nodeType === Nt.text) {
      const G = mn(S.textContent);
      S.textContent !== G && (Ri(t.removed, { element: S.cloneNode() }), S.textContent = G);
    }
    return Ft(ee.afterSanitizeElements, S, null), Un(S, R);
  }, Dr = function(S, R, H) {
    if (un[R] || lo(R, S) || st && (R === "id" || R === "name") && (H in n || H in Er)) return !1;
    const G = Ie[R] || Ze.attributeCheck instanceof Function && Ze.attributeCheck(R, S);
    return Ht && ft(de, R) || On && ft(Fe, R) ? !0 : G ? io[R] || ft(Se, Oi(H, O, "")) || (R === "src" || R === "xlink:href" || R === "href") && S !== "script" && Mu(H, "data:") === 0 && bi[S] || dn && !ft(Le, Oi(H, O, "")) ? !0 : !H : ar(S) && ct(rt.tagNameCheck, S) && ct(rt.attributeNameCheck, R, S) || R === "is" && rt.allowCustomizedBuiltInElements && ct(rt.tagNameCheck, H);
  }, Rr = Ce({}, [
    "annotation-xml",
    "color-profile",
    "font-face",
    "font-face-format",
    "font-face-name",
    "font-face-src",
    "font-face-uri",
    "missing-glyph"
  ]), ar = function(S) {
    return !Rr[zi(S)] && ft(ne, S);
  }, _i = function(S, R, H, G) {
    if (B && typeof f == "object" && typeof f.getAttributeType == "function" && !H) switch (f.getAttributeType(S, R)) {
      case "TrustedHTML":
        return U(G);
      case "TrustedScriptURL":
        return X(G);
    }
    return G;
  }, uo = function(S, R, H, G) {
    try {
      return H ? S.setAttributeNS(H, R, G) : S.setAttribute(R, G), Pr(S) ? (Zt(S), !1) : !0;
    } catch {
      return mt(R, S), !1;
    }
  }, fo = function(S, R) {
    if (Ft(ee.beforeSanitizeAttributes, S, null), Un(S, R)) return;
    const H = S.attributes;
    if (!H || Pr(S)) return;
    Ie = Ii(ee.uponSanitizeAttribute, Ie, cn, je);
    const G = {
      attrName: "",
      attrValue: "",
      keepAttr: !0,
      allowedAttributes: Ie,
      forceKeepAttr: void 0
    };
    let re = H.length;
    const ge = Me(S.nodeName);
    for (; re--; ) {
      const we = H[re], _ = we.name, j = we.namespaceURI, ce = we.value, Ae = Me(_), be = ce;
      let pe = _ === "value" ? be : uI(be), At = !1;
      if (G.attrName = Ae, G.attrValue = pe, G.keepAttr = !0, G.forceKeepAttr = void 0, Ft(ee.uponSanitizeAttribute, S, G), pe = G.attrValue, Kt && (Ae === "id" || Ae === "name") && Mu(pe, $t) !== 0 && (mt(_, S, we), pe = $t + pe, At = !0), z && ft(/((--!?|])>)|<\/(style|script|title|xmp|textarea|noscript|iframe|noembed|noframes)/i, pe)) {
        mt(_, S, we);
        continue;
      }
      if (Ae === "attributename" && Lu(pe, "href")) {
        mt(_, S, we);
        continue;
      }
      if (!G.forceKeepAttr) {
        if (!G.keepAttr) {
          mt(_, S, we);
          continue;
        }
        if (!tr && ft(AI, pe)) {
          mt(_, S, we);
          continue;
        }
        if (It && (pe = mn(pe)), !Dr(ge, Ae, pe)) {
          mt(_, S, we);
          continue;
        }
        pe = _i(ge, Ae, j, pe), pe !== be && uo(S, _, j, pe) && At && Fu(t.removed);
      }
    }
    Ft(ee.afterSanitizeAttributes, S, null), Un(S, R);
  }, sr = function(S) {
    let R = null;
    const H = Ci(S);
    for (Ft(ee.beforeSanitizeShadowDOM, S, null); R = H.nextNode(); )
      if (Ft(ee.uponSanitizeShadowNode, R, null), co(R, S), fo(R, S), Bn(R.content) && sr(R.content), D(R) === Nt.element) {
        const G = x(R);
        Bn(G) && (Or(G), sr(G));
      }
    Ft(ee.afterSanitizeShadowDOM, S, null);
  }, Or = function(S) {
    const R = [{
      node: S,
      shadow: null
    }];
    for (; R.length > 0; ) {
      const H = R.pop();
      if (H.shadow) {
        sr(H.shadow);
        continue;
      }
      const G = H.node, re = D(G) === Nt.element, ge = v(G);
      if (ge) for (let we = ge.length - 1; we >= 0; --we) R.push({
        node: ge[we],
        shadow: null
      });
      if (re) {
        const we = A ? A(G) : null;
        if (typeof we == "string" && Me(we) === "template") {
          const _ = G.content;
          Bn(_) && R.push({
            node: _,
            shadow: null
          });
        }
      }
      if (re) {
        const we = x(G);
        Bn(we) && R.push({
          node: null,
          shadow: we
        }, {
          node: we,
          shadow: null
        });
      }
    }
  };
  return t.sanitize = function(V) {
    let S = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {}, R = null, H = null, G = null, re = null;
    if (nr = !V, nr && (V = "<!-->"), typeof V != "string" && !Wt(V) && (V = mI(V), typeof V != "string"))
      throw $n("dirty is not a string, aborting");
    if (!t.isSupported) return V;
    ie ? (ae = se, Ie = je) : Tr(S), (ee.uponSanitizeElement.length > 0 || ee.uponSanitizeAttribute.length > 0) && (ae = Dt(ae)), ee.uponSanitizeAttribute.length > 0 && (Ie = Dt(Ie)), t.removed = [];
    const ge = Ue && typeof V != "string" && Wt(V);
    if (ge) {
      Nr(V);
      const j = L(V);
      if (typeof j == "string") {
        const ce = Me(j);
        if (!ae[ce] || jt[ce])
          throw Tt(V), $n("root node is forbidden and cannot be sanitized in-place");
      }
      if (Pr(V))
        throw Tt(V), $n("root node is clobbered and cannot be sanitized in-place");
      try {
        Or(V);
      } catch (ce) {
        throw Tt(V), ce;
      }
    } else if (Wt(V))
      R = tt("<!---->"), H = R.ownerDocument.importNode(V, !0), H.nodeType === Nt.element && H.nodeName === "BODY" || H.nodeName === "HTML" ? R = H : R.appendChild(H), Or(R);
    else {
      if (!me && !It && !q && V.indexOf("<") === -1) return B && _t ? U(V) : V;
      if (R = tt(V), !R) return me ? null : _t ? N : "";
    }
    R && _e && Zt(R.firstChild);
    const we = ge ? V : R;
    try {
      const j = Ci(we);
      for (; G = j.nextNode(); )
        co(G, we), fo(G, we), Bn(G.content) && sr(G.content);
    } catch (j) {
      throw ge && (Tt(V), fr(t.removed, (ce) => {
        ce.element && Ar(ce.element);
      })), j;
    }
    if (ge) {
      let j = !1;
      if (fr(t.removed, (ce) => {
        ce.element && (ce.element === V && (j = !0), Ar(ce.element));
      }), j) throw $n("a node selected for removal could not be safely returned; refusing to sanitize in place");
      return It && or(V), V;
    }
    if (me) {
      if (It && or(R), Ne)
        for (re = ze.call(R.ownerDocument); R.firstChild; ) re.appendChild(R.firstChild);
      else re = R;
      return (Ie.shadowroot || Ie.shadowrootmode) && (re = T.call(r, re, !0)), re;
    }
    let _ = q ? R.outerHTML : R.innerHTML;
    return q && ae["!doctype"] && R.ownerDocument && R.ownerDocument.doctype && R.ownerDocument.doctype.name && ft(_I, R.ownerDocument.doctype.name) && (_ = "<!DOCTYPE " + R.ownerDocument.doctype.name + `>
` + _), It && (_ = mn(_)), B && _t ? U(_) : _;
  }, t.setConfig = function() {
    let V = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {};
    Tr(V), ie = !0, se = ae, je = Ie;
  }, t.clearConfig = function() {
    hn = null, ie = !1, se = null, je = null, B = P, N = "";
  }, t.isValidAttribute = function(V, S, R) {
    hn || Tr({});
    const H = Me(V), G = Me(S);
    return Dr(H, G, R);
  }, t.addHook = function(V, S) {
    typeof S == "function" && xt(ee, V) && Ri(ee[V], S);
  }, t.removeHook = function(V, S) {
    if (xt(ee, V)) {
      if (S !== void 0) {
        const R = lI(ee[V], S);
        return R === -1 ? void 0 : cI(ee[V], R, 1)[0];
      }
      return Fu(ee[V]);
    }
  }, t.removeHooks = function(V) {
    xt(ee, V) && (ee[V] = []);
  }, t.removeAllHooks = function() {
    ee = Gu();
  }, t;
}
var OI = xp();
function Yu(e) {
  if (typeof e == "string") return e || xe("organizationHistory.unfiled");
  if (Array.isArray(e))
    return e.filter((n) => typeof n == "string").join(", ") || xe("organizationHistory.noTopics");
  if (!e || typeof e != "object") return "";
  const t = e;
  return [t.name, t.folder, t.relation, t.document_id, t.version].filter((n) => typeof n == "string").join(" · ");
}
function kp({
  documentId: e
}) {
  const t = ve(), [n, r] = F(!1), [i, o] = F(), [a, s] = F(), [l, c] = F(""), [f, u] = F(0), p = ri();
  return Z(() => {
    o(void 0);
  }, [p, e]), Z(() => {
    if (!n) return;
    const h = new AbortController();
    s(void 0), c("");
    const m = new URLSearchParams({ id: e, limit: "20" });
    return i && m.set("cursor", i), Ee(
      "organization-history?" + m,
      void 0,
      h.signal
    ).then(
      async (y) => "job_id" in y ? await _n(y, h.signal) : y
    ).then((y) => {
      h.signal.aborted || s(y);
    }).catch((y) => {
      h.signal.aborted || c(y.message);
    }), () => h.abort();
  }, [n, e, i, f, p]), /* @__PURE__ */ b(
    "details",
    {
      className: "organization-history",
      onToggle: (h) => r(h.currentTarget.open),
      children: [
        /* @__PURE__ */ d("summary", { children: t("organizationHistory.organizationAndConnectionHistory") }),
        n && /* @__PURE__ */ b(Ye, { children: [
          /* @__PURE__ */ d("p", { className: "secondary", children: t("organizationHistory.recordedChangesToThisFile") }),
          /* @__PURE__ */ d(
            "button",
            {
              onClick: () => {
                o(void 0), u((h) => h + 1);
              },
              children: t("organizationHistory.refreshOrganizationHistory")
            }
          ),
          l ? /* @__PURE__ */ b("p", { role: "alert", children: [
            l,
            " ",
            /* @__PURE__ */ d(
              "button",
              {
                onClick: () => {
                  o(void 0), u((h) => h + 1);
                },
                children: t("organizationHistory.reloadHistory")
              }
            )
          ] }) : a ? /* @__PURE__ */ b(Ye, { children: [
            !a.entries.length && /* @__PURE__ */ d("p", { children: t("organizationHistory.noSavedChangesWereReturned") }),
            /* @__PURE__ */ d("ol", { children: a.entries.map((h) => /* @__PURE__ */ b("li", { children: [
              /* @__PURE__ */ d("strong", { children: h.action }),
              " ·",
              " ",
              h.version || t("organizationHistory.versionNotRecorded"),
              /* @__PURE__ */ d("p", { children: h.reason || t("organizationHistory.reasonNotRecorded") }),
              Yu(h.value) && /* @__PURE__ */ b("p", { children: [
                t("organizationHistory.recordedValue"),
                " ",
                Yu(h.value)
              ] }),
              h.effective_owner !== void 0 && /* @__PURE__ */ b("p", { children: [
                t("organizationHistory.project"),
                " ",
                h.effective_owner?.name || t("organizationHistory.unassigned")
              ] }),
              h.target_document_id && /* @__PURE__ */ b("p", { children: [
                t("organizationHistory.connectedFile"),
                " ",
                h.target_document_id,
                " ·",
                " ",
                h.target_version || t("organizationHistory.versionNotRecorded")
              ] }),
              /* @__PURE__ */ b("small", { children: [
                h.actor || t("organizationHistory.reviewerNotRecorded"),
                " ·",
                " ",
                h.timestamp || t("organizationHistory.dateNotRecorded")
              ] })
            ] }, h.id)) }),
            a.limitations?.map((h) => /* @__PURE__ */ d("p", { className: "secondary", children: h }, h)),
            i && /* @__PURE__ */ d("button", { onClick: () => o(void 0), children: t("organizationHistory.firstHistoryPage") }),
            a.has_more && /* @__PURE__ */ d(
              "button",
              {
                onClick: () => o(a.next_cursor || void 0),
                children: t("organizationHistory.nextHistoryPage")
              }
            )
          ] }) : /* @__PURE__ */ d("p", { role: "status", children: t("organizationHistory.loadingHistory") })
        ] })
      ]
    }
  );
}
function gn(e) {
  return e && typeof e == "object" && !Array.isArray(e) ? e : {};
}
function Ve(e) {
  return typeof e == "string" ? e : "";
}
function FI({
  link: e,
  showClaims: t = !0
}) {
  const n = gn(e), r = gn(e.proof), i = gn(r.review), o = Ve(n.reviewed_by) || Ve(i.actor), a = Ve(i.reason) || Ve(n.reason), s = Ve(n.reviewed_at), l = Ve(r.criterion), c = {
    entails_target_claim: "The source claim supports the target claim.",
    incompatible_claims: "The claims make incompatible statements about the same subject.",
    shared_subject: "The passages share a subject or explicit reference; this does not establish agreement."
  }, f = gn(r.source), u = gn(r.target);
  return /* @__PURE__ */ b(
    "section",
    {
      className: "connection-provenance",
      "aria-label": "Connection origin and reasoning",
      children: [
        /* @__PURE__ */ b("dl", { children: [
          /* @__PURE__ */ d("dt", { children: "Origin" }),
          /* @__PURE__ */ d("dd", { children: o ? "Reviewed connection" : Object.keys(r).length ? "Automatic evidence check" : "Not recorded" }),
          /* @__PURE__ */ d("dt", { children: "Reviewer" }),
          /* @__PURE__ */ d("dd", { children: o || "Not recorded" }),
          /* @__PURE__ */ d("dt", { children: "Review date" }),
          /* @__PURE__ */ d("dd", { children: s || "Not recorded on this connection; see history below" }),
          n.decision_id != null && /* @__PURE__ */ b(Ye, { children: [
            /* @__PURE__ */ d("dt", { children: "Decision" }),
            /* @__PURE__ */ d("dd", { children: Ve(n.decision_id) })
          ] }),
          n.correction_id != null && /* @__PURE__ */ b(Ye, { children: [
            /* @__PURE__ */ d("dt", { children: "Correction" }),
            /* @__PURE__ */ d("dd", { children: Ve(n.correction_id) })
          ] })
        ] }),
        /* @__PURE__ */ d("p", { children: a || c[l] || "No explanation was recorded for this connection." }),
        typeof n.confidence == "number" && /* @__PURE__ */ b("p", { children: [
          "Model score: ",
          n.confidence.toFixed(2),
          ". This is a model estimate, not a measure of evidence strength."
        ] }),
        t && Ve(f.text) && Ve(u.text) && /* @__PURE__ */ b("details", { children: [
          /* @__PURE__ */ d("summary", { children: "Exact claims used for this connection" }),
          /* @__PURE__ */ b("p", { children: [
            /* @__PURE__ */ b("strong", { children: [
              "Source · ",
              e.source_version
            ] }),
            /* @__PURE__ */ d("br", {}),
            Ve(f.text)
          ] }),
          /* @__PURE__ */ b("p", { children: [
            /* @__PURE__ */ b("strong", { children: [
              "Target · ",
              e.version
            ] }),
            /* @__PURE__ */ d("br", {}),
            Ve(u.text)
          ] })
        ] }),
        !!e.additional_evidence?.length && /* @__PURE__ */ b("p", { children: [
          "This connection also has ",
          e.additional_evidence.length,
          " additional evidence record(s). The original review is preserved."
        ] }),
        e.additional_evidence?.map((p, h) => {
          const m = gn(p.proof), y = gn(m.review), v = gn(m.source), g = gn(m.target);
          return /* @__PURE__ */ b("details", { children: [
            /* @__PURE__ */ b("summary", { children: [
              "Additional evidence record ",
              h + 1
            ] }),
            /* @__PURE__ */ b("p", { children: [
              "Reviewer: ",
              Ve(y.actor) || "Not recorded"
            ] }),
            /* @__PURE__ */ d("p", { children: Ve(y.reason) || "Reason not recorded" }),
            /* @__PURE__ */ b("p", { children: [
              /* @__PURE__ */ b("strong", { children: [
                "Source · ",
                Ve(p.source_version) || e.source_version,
                " ·",
                " ",
                Ve(p.source_chunk_id)
              ] }),
              /* @__PURE__ */ d("br", {}),
              Ve(v.text) || "Claim text not recorded"
            ] }),
            /* @__PURE__ */ b("p", { children: [
              /* @__PURE__ */ b("strong", { children: [
                "Target · ",
                Ve(p.version) || e.version,
                " ·",
                " ",
                Ve(p.target_chunk_id)
              ] }),
              /* @__PURE__ */ d("br", {}),
              Ve(g.text) || "Claim text not recorded"
            ] })
          ] }, h);
        }),
        /* @__PURE__ */ d(
          kp,
          {
            documentId: e.source_document_id
          },
          e.source_document_id
        )
      ]
    }
  );
}
const Ku = 40;
function LI(e, t = Lp) {
  const n = [];
  return e.changed && n.push(t("factChanges.factsChanged", { count: e.changed })), e.added && n.push(t("factChanges.addedCount", { count: e.added })), e.removed && n.push(t("factChanges.removedCount", { count: e.removed })), n.join(" · ") || t("factChanges.noFactsChanged");
}
function MI({ item: e }) {
  const t = ve();
  return e.kind === "changed" ? /* @__PURE__ */ b("li", { "data-kind": "changed", children: [
    /* @__PURE__ */ d("del", { children: e.old }),
    /* @__PURE__ */ d("span", { "aria-hidden": "true", children: " → " }),
    /* @__PURE__ */ d("ins", { children: e.new })
  ] }) : /* @__PURE__ */ b("li", { "data-kind": e.kind, children: [
    /* @__PURE__ */ d("span", { className: "fact-change-kind", children: e.kind === "added" ? t("factChanges.added") : t("factChanges.removed") }),
    " ",
    e.kind === "added" ? e.new : e.old
  ] });
}
function zI(e) {
  const t = ve(), [n, r] = F(!1), [i, o] = F(!1), [a, s] = F(), [l, c] = F("");
  Z(() => {
    r(!1), o(!1), s(void 0), c("");
  }, [e.documentId, e.version]), Z(() => {
    if (!n || a) return;
    let m = !0;
    return Ee(
      `changes?id=${encodeURIComponent(e.documentId)}&version=${encodeURIComponent(e.version)}`
    ).then((y) => m && s(y)).catch((y) => m && c(y.message)), () => {
      m = !1;
    };
  }, [n, a, e.documentId, e.version]);
  const f = LI(e.counts, t);
  if (!(e.counts.changed + e.counts.added + e.counts.removed)) return /* @__PURE__ */ d("p", { className: "fact-changes secondary", children: f });
  const p = (a?.items || []).filter(
    (m) => ["changed", "added", "removed"].includes(m.kind)
  ), h = e.counts.same_fact;
  return /* @__PURE__ */ b("div", { className: "fact-changes", children: [
    /* @__PURE__ */ d(
      "button",
      {
        type: "button",
        className: "fact-changes-toggle",
        "aria-expanded": n,
        onClick: () => r(!n),
        children: f
      }
    ),
    n && /* @__PURE__ */ d("div", { className: "fact-changes-list", role: "region", "aria-label": t("factChanges.whatChangedIn", { version: e.version }), children: l ? /* @__PURE__ */ b("p", { role: "alert", children: [
      t("factChanges.couldNotLoadTheChanges"),
      " ",
      l
    ] }) : a ? /* @__PURE__ */ b(Ye, { children: [
      /* @__PURE__ */ b("p", { className: "secondary", children: [
        t("factChanges.since"),
        " ",
        a.previous || t("factChanges.thePreviousVersion"),
        h ? " · " + t("factChanges.rewordedKeptTheSameFact", { count: h }) : ""
      ] }),
      /* @__PURE__ */ d("ul", { children: (i ? p : p.slice(0, Ku)).map((m, y) => /* @__PURE__ */ d(MI, { item: m }, y)) }),
      !i && p.length > Ku && /* @__PURE__ */ b("button", { type: "button", onClick: () => o(!0), children: [
        t("factChanges.showAll"),
        " ",
        p.length
      ] })
    ] }) : /* @__PURE__ */ d("p", { className: "secondary", children: t("factChanges.loading") }) })
  ] });
}
function BI(e) {
  const t = ve(), [n, r] = F(!1), [i, o] = F(e.doc.description || ""), [a, s] = F(!1), [l, c] = F(""), f = sn();
  Z(() => {
    r(!1), o(e.doc.description || ""), c("");
  }, [e.doc.document_id, e.doc.version, e.doc.description]);
  const u = n || e.current && !e.doc.description;
  async function p() {
    if (!(a || !i.trim())) {
      s(!0), c("");
      try {
        const h = await qp(e.doc, i.trim());
        Kr(), r(!1), e.onSaved(h.version);
      } catch (h) {
        c(h.message);
      } finally {
        s(!1);
      }
    }
  }
  return /* @__PURE__ */ b("section", { className: "image-description", "aria-label": t("imageDescription.imageDescription"), children: [
    /* @__PURE__ */ d("h3", { children: t("imageDescription.description") }),
    e.doc.description ? !n && /* @__PURE__ */ d("p", { children: e.doc.description }) : /* @__PURE__ */ d("p", { className: "secondary", children: e.current ? t("imageDescription.thisImageIsStoredBut") : t("imageDescription.thisVersionHasNoDescription") }),
    u ? /* @__PURE__ */ b(
      "form",
      {
        onSubmit: (h) => {
          h.preventDefault(), p();
        },
        children: [
          /* @__PURE__ */ d("label", { htmlFor: f, children: t("imageDescription.whatDoesThisImageShow") }),
          /* @__PURE__ */ d(
            "textarea",
            {
              id: f,
              rows: 3,
              maxLength: ld,
              value: i,
              onChange: (h) => o(h.target.value)
            }
          ),
          l && /* @__PURE__ */ b("p", { role: "alert", children: [
            t("imageDescription.couldNotSaveTheDescription"),
            " ",
            l
          ] }),
          /* @__PURE__ */ b("div", { className: "image-description-actions", children: [
            /* @__PURE__ */ d("button", { type: "submit", disabled: a || !i.trim(), children: t(a ? "imageDescription.saving" : "imageDescription.saveAsNewVersion") }),
            n && /* @__PURE__ */ d("button", { type: "button", onClick: () => r(!1), children: t("imageDescription.cancel") })
          ] })
        ]
      }
    ) : e.current && /* @__PURE__ */ d("button", { type: "button", onClick: () => r(!0), children: t("imageDescription.changeDescription") })
  ] });
}
function Gs(e) {
  return e && typeof e == "object" && !Array.isArray(e) ? e : void 0;
}
function yn(e, t = "name") {
  if (typeof e == "string" && e.trim()) return e;
  const r = Gs(e)?.[t];
  return typeof r == "string" && r.trim() ? r : void 0;
}
function Ys({
  doc: e,
  highlights: t = [],
  libraryId: n,
  active: r = !0
}) {
  const i = ve(), o = ri(), [a, s] = F(o);
  Z(() => {
    r && s(o);
  }, [r, o]);
  const [l, c] = F(""), f = ue(null), u = sn(), [p, h] = F([]), [m, y] = F(""), [v, g] = F(!0), [x, w] = F(), [k, A] = F("");
  Z(
    () => () => {
      k && URL.revokeObjectURL(k);
    },
    [k]
  );
  const { theme: I } = ZC(), D = Dp(["--preview-font", "--preview-ink", "--preview-surface"]), L = { font: D["--preview-font"], ink: D["--preview-ink"], surface: D["--preview-surface"] }, B = Sn(e), N = B === "CSV" || B === "Word" ? a : "";
  return Z(() => {
    c(""), w(void 0), A(""), y(""), g(!0);
    const P = new AbortController();
    return ["Text", "Markdown", "HTML"].includes(B) ? Xp(e, P.signal).then(c).catch((M) => {
      M.name !== "AbortError" && y(M.message);
    }).finally(() => {
      P.signal.aborted || g(!1);
    }) : B === "CSV" || B === "Word" ? Ee(
      `card?id=${encodeURIComponent(e.document_id)}&version=${encodeURIComponent(e.version)}`,
      void 0,
      P.signal
    ).then((M) => {
      P.signal.aborted || (w(M.table), c(M.evidence.map((W) => W.text).join(`

`)));
    }).catch((M) => {
      P.signal.aborted || y(M.message);
    }).finally(() => {
      P.signal.aborted || g(!1);
    }) : B === "Image" ? yp(En(e), P.signal).then((M) => M.blob()).then((M) => {
      P.signal.aborted || A(URL.createObjectURL(M));
    }).catch((M) => {
      P.signal.aborted || y(M.message);
    }).finally(() => {
      P.signal.aborted || g(!1);
    }) : g(!1), () => P.abort();
  }, [e.document_id, e.version, B, N]), Z(() => {
    const P = f.current;
    if (!P || v || m || B !== "Markdown") {
      h([]);
      return;
    }
    const M = Array.from(
      P.querySelectorAll("h1,h2,h3,h4")
    ).slice(0, 80);
    h(
      M.map((W, $) => {
        const U = `${u}-section-${$}`;
        return W.id = U, W.tabIndex = -1, {
          id: U,
          text: W.textContent || i("documentInspector.section"),
          level: Number(W.tagName.slice(1))
        };
      })
    );
  }, [l, v, m, B, u]), m && B !== "PDF" ? /* @__PURE__ */ b("p", { role: "status", children: [
    m,
    " ",
    i("documentInspector.metadataHistoryAndDownloadRemain"),
    /* @__PURE__ */ d(
      "a",
      {
        href: En(e, !0),
        onClick: (P) => {
          P.preventDefault(), Wi(e);
        },
        children: i("documentInspector.downloadOriginal")
      }
    )
  ] }) : v ? /* @__PURE__ */ d("p", { className: "secondary", role: "status", children: i("documentInspector.loadingPreview") }) : B === "Image" ? /* @__PURE__ */ d(
    "img",
    {
      className: "image-preview",
      src: k,
      alt: e.filename,
      onError: () => y(i("documentInspector.imagePreviewFailed"))
    }
  ) : B === "PDF" ? /* @__PURE__ */ d(JC, { doc: e }, e.document_id + ":" + e.version) : B === "HTML" ? /* @__PURE__ */ d(
    "iframe",
    {
      className: "html-preview",
      title: e.filename,
      sandbox: "",
      srcDoc: `<meta http-equiv="Content-Security-Policy" content="default-src &#39;none&#39;; style-src &#39;unsafe-inline&#39;; img-src data:; form-action &#39;none&#39;; base-uri &#39;none&#39;"><style>:root{color-scheme:${I}}body{margin:0;padding:8px;font:15px/23px ${L.font};color:${L.ink};background:${L.surface};overflow-wrap:anywhere}h1,h2,h3{font-size:16px;line-height:22px}pre,table{display:block;max-width:100%;overflow:auto}pre{white-space:pre;font-size:13px}</style>` + OI.sanitize(l, {
        FORBID_TAGS: [
          "script",
          "iframe",
          "object",
          "embed",
          "meta",
          "base",
          "link",
          "form",
          "input",
          "button",
          "textarea",
          "select",
          "style",
          "svg",
          "math"
        ],
        FORBID_ATTR: [
          "href",
          "src",
          "srcset",
          "action",
          "formaction",
          "xlink:href",
          "poster",
          "background",
          "style"
        ]
      })
    }
  ) : B === "Markdown" ? /* @__PURE__ */ b("div", { className: "document-text-preview", children: [
    /* @__PURE__ */ d(
      Pu,
      {
        content: f,
        ready: !v,
        identity: e.document_id + ":" + e.version,
        libraryId: n
      }
    ),
    p.length > 0 && /* @__PURE__ */ b("label", { className: "document-outline", children: [
      i("documentInspector.onThisPage"),
      /* @__PURE__ */ b(
        "select",
        {
          "aria-label": i("documentInspector.onThisPage"),
          value: "",
          onChange: (P) => {
            const M = document.getElementById(P.target.value);
            M?.scrollIntoView({ block: "start", behavior: "auto" }), M?.focus({ preventScroll: !0 });
          },
          children: [
            /* @__PURE__ */ d("option", { value: "", children: i("documentInspector.jumpToSection") }),
            p.map((P) => /* @__PURE__ */ b("option", { value: P.id, children: [
              " ".repeat(Math.max(0, P.level - 1)),
              P.text
            ] }, P.id))
          ]
        }
      )
    ] }),
    /* @__PURE__ */ d("div", { className: "prose", ref: f, children: /* @__PURE__ */ d(
      Ws,
      {
        highlights: t,
        components: {
          p: ({ children: P }) => {
            const M = typeof P == "string" ? P : "";
            return /* @__PURE__ */ d("p", { children: M.length > 12 && t.some((W) => W.includes(M)) ? /* @__PURE__ */ d("mark", { children: P }) : P });
          },
          img: () => null,
          a: ({ children: P }) => /* @__PURE__ */ d("span", { children: P })
        },
        children: l
      }
    ) })
  ] }) : B === "Text" ? /* @__PURE__ */ b("div", { className: "document-text-preview", children: [
    /* @__PURE__ */ d(
      Pu,
      {
        content: f,
        ready: !v,
        identity: e.document_id + ":" + e.version,
        libraryId: n
      }
    ),
    /* @__PURE__ */ d("div", { ref: f, children: /* @__PURE__ */ d("pre", { className: "text-preview", children: l }) })
  ] }) : x?.length ? /* @__PURE__ */ b("div", { className: "preview-table-wrap", children: [
    /* @__PURE__ */ b("p", { className: "extracted-preview-label", children: [
      i("documentInspector.previewFirst"),
      " ",
      x.length - 1,
      " ",
      i("documentInspector.dataRowsUpTo6")
    ] }),
    /* @__PURE__ */ d("table", { className: "card-table", children: /* @__PURE__ */ d("tbody", { children: x.map((P, M) => /* @__PURE__ */ d("tr", { children: P.map(
      (W, $) => M === 0 ? /* @__PURE__ */ d("th", { children: W }, $) : /* @__PURE__ */ d("td", { children: W }, $)
    ) }, M)) }) })
  ] }) : B === "Word" && l ? /* @__PURE__ */ b("div", { className: "prose", children: [
    /* @__PURE__ */ d("p", { className: "extracted-preview-label", children: i("documentInspector.extractedContentPreviewDownloadFor") }),
    /* @__PURE__ */ d(
      Ws,
      {
        components: {
          img: () => null,
          a: ({ children: P }) => /* @__PURE__ */ d("span", { children: P })
        },
        children: l
      }
    )
  ] }) : /* @__PURE__ */ d("p", { className: "secondary", children: i("documentInspector.thisFormatHasNoBrowser") });
}
function Gr({
  e,
  highlight: t = !1
}) {
  const n = ve();
  return /* @__PURE__ */ b("div", { className: "passage", id: "evidence-" + e.evidence_id, children: [
    /* @__PURE__ */ d(
      "a",
      {
        href: "#evidence-" + e.evidence_id,
        onClick: (r) => {
          r.preventDefault(), r.currentTarget.closest(".passage")?.scrollIntoView({ block: "nearest" });
        },
        children: ad(e)
      }
    ),
    /* @__PURE__ */ d("small", { children: e.basis === "description" ? n("documentInspector.imageDescription") : n("documentInspector.textEvidence") }),
    e.text && /* @__PURE__ */ d("p", { children: t ? /* @__PURE__ */ d("mark", { children: As(e, 900) }) : As(e, 900) }),
    e.text.length > 900 && /* @__PURE__ */ b("details", { children: [
      /* @__PURE__ */ d("summary", { children: n("documentInspector.viewCompletePassage") }),
      /* @__PURE__ */ d("pre", { className: "complete-passage", children: e.text })
    ] })
  ] });
}
function UI(e) {
  const t = ve(), n = Jn(), r = ue(null), i = ue(null);
  Z(() => {
    if (!e.expanded || e.hidden) return;
    const O = requestAnimationFrame(() => r.current?.focus());
    return () => cancelAnimationFrame(O);
  }, [e.doc.document_id, e.doc.version, e.expanded, e.hidden]);
  const [o, a] = F(0);
  Z(() => {
  }, [e.doc.document_id]);
  const [s, l] = F(), [c, f] = F({
    id: e.doc.document_id,
    source: e.doc.version,
    version: e.doc.version,
    request: e.evidenceNavigation?.sequence
  }), u = e.evidenceNavigation, h = (u?.document_id === e.doc.document_id && u.version === e.match?.version && u.sequence !== c.request ? u.version : void 0) || (c.id === e.doc.document_id && c.source === e.doc.version ? c.version : e.doc.version), m = (O) => f({
    id: e.doc.document_id,
    source: e.doc.version,
    version: O,
    request: e.evidenceNavigation?.sequence
  }), y = s?.document.document_id === e.doc.document_id && s.document.version === h ? s : void 0, [v, g] = F(e.initialTab || "preview"), x = e.onTabChange ? e.initialTab || "preview" : v, w = (O) => {
    g(O), e.onTabChange?.(O);
  }, [k, A] = F(), [I, D] = F(!1), [L, B] = F(!1), N = ue(0);
  Z(() => {
    N.current++, A(void 0), D(!1), B(!1);
  }, [e.doc.document_id, e.refreshKey]);
  const P = ue({
    id: e.doc.document_id,
    version: e.doc.version
  });
  Z(() => {
    P.current.id === e.doc.document_id && P.current.version !== e.doc.version && D(!0), P.current = { id: e.doc.document_id, version: e.doc.version };
  }, [e.doc.document_id, e.doc.version]);
  async function M(O = !1) {
    if (L) return;
    B(!0);
    const ne = e.doc.document_id, Se = N.current;
    try {
      const ae = await Ee(
        `history?id=${encodeURIComponent(ne)}&offset=${O && k?.versions.length || 0}${O && k ? "&head=" + k.head : ""}`
      );
      if (Se !== N.current) return;
      A((Pe) => ({
        ...ae,
        versions: O ? [...Pe?.versions || [], ...ae.versions] : ae.versions
      }));
    } catch (ae) {
      $(ae.message);
    } finally {
      Se === N.current && B(!1);
    }
  }
  Z(() => {
    !e.hidden && (x === "history" || I) && !k && M();
  }, [x, I, k, e.hidden]);
  const [W, $] = F(""), [U, X] = F({ busy: !1 }), J = ue(0);
  Z(() => (X({ busy: !1 }), () => {
    J.current++;
  }), [e.doc.document_id, h]);
  const [te, he] = F(), [E, ze] = F("");
  Z(
    () => w(e.initialTab || "preview"),
    [e.doc.document_id, e.initialTab]
  ), Z(() => {
    const O = e.evidenceNavigation;
    O?.document_id === e.doc.document_id && O.version === e.match?.version && (m(O.version), w("evidence"));
  }, [e.evidenceNavigation?.sequence]), Z(() => {
    if (e.hidden) return;
    const O = new AbortController();
    return l(
      (ne) => ne?.document.document_id === e.doc.document_id && ne.document.version === h ? ne : void 0
    ), $(""), Ee(
      "document?id=" + e.doc.document_id + "&version=" + h + "&section=" + (["details", "connections", "evidence"].includes(x) ? "details" : "summary"),
      void 0,
      O.signal
    ).then((ne) => {
      O.signal.aborted || (l(ne), ne.versions.length > 1 && A({
        versions: [...ne.versions].reverse(),
        has_more: !1,
        head: ne.current_version
      }));
    }).catch((ne) => {
      ne.name !== "AbortError" && $(ne.message);
    }), () => O.abort();
  }, [
    e.doc.document_id,
    h,
    e.refreshKey,
    o,
    ["details", "connections", "evidence"].includes(x),
    e.hidden
  ]), Z(() => {
    if (he(void 0), ze(""), !e.link || e.hidden) return;
    w("connections");
    const O = e.link, ne = new AbortController();
    return Ee(
      `link?id=${O.source_document_id}&version=${O.source_version}&target=${O.document_id}&target_version=${O.version}&source_chunk=${encodeURIComponent(O.source_chunk_id)}&target_chunk=${encodeURIComponent(O.target_chunk_id)}`,
      void 0,
      ne.signal
    ).then(he).catch((Se) => {
      Se.name !== "AbortError" && ze(Se.message);
    }), () => ne.abort();
  }, [e.link, e.hidden]);
  const Q = y?.document.document_id === e.doc.document_id && y.document.version === h ? y.document : k?.versions.find(
    (O) => O.document_id === e.doc.document_id && O.version === h
  ) || { ...e.doc, version: h }, T = y && h !== y.current_version, ee = `${e.libraryId || ""}:${Q.document_id}:${Q.version}`, [Be, K] = F();
  Z(() => {
    !e.hidden && x === "preview" ? K(ee) : K(
      (O) => O === ee ? O : void 0
    );
  }, [e.hidden, ee, x]);
  const He = !e.hidden || Be === ee, de = e.match?.document_id === Q.document_id && e.match?.version === h && !T ? e.match : void 0, Fe = de ? lh(de, e.evaluate) : [], Le = ue(null);
  return Z(() => {
    if (x === "evidence" && de && y) {
      const O = requestAnimationFrame(() => {
        const ne = e.evidenceNavigation;
        if (ne?.agent && ne.evidence_id) {
          const Se = document.getElementById(
            "evidence-" + ne.evidence_id
          );
          Se && Le.current?.contains(Se) && (Se.dataset.agentHighlight = "true", Se.scrollIntoView({ block: "nearest" }));
        } else Le.current?.focus();
      });
      return () => cancelAnimationFrame(O);
    }
    !de && x === "evidence" && w("preview");
  }, [x, de, y]), /* @__PURE__ */ b(
    "aside",
    {
      tabIndex: -1,
      onKeyDown: (O) => {
        if ((O.metaKey || O.ctrlKey) && O.key.toLowerCase() === "f") {
          const ne = O.currentTarget.querySelector(
            "[data-reader-find]"
          );
          ne && (O.preventDefault(), ne.focus(), ne.select());
        }
      },
      className: "inspector" + (e.hidden ? " hidden" : ""),
      "aria-label": e.hidden ? void 0 : t("documentInspector.documentInspector"),
      "aria-hidden": e.hidden || void 0,
      children: [
        /* @__PURE__ */ b("div", { className: "inspector-heading", children: [
          /* @__PURE__ */ b("div", { children: [
            /* @__PURE__ */ d("h2", { title: Q.filename, children: ch(
              Q.filename,
              y?.organization?.folder || e.doc.folder
            ) }),
            /* @__PURE__ */ b("p", { className: "secondary", children: [
              T ? t("documentInspector.historicalVersion") : (y ? y.organization?.folder : e.doc.folder) || t("documentInspector.unfiled"),
              " "
            ] })
          ] }),
          /* @__PURE__ */ b(
            "button",
            {
              className: "reader-expand",
              "aria-label": e.expanded ? t("documentInspector.showFileList") : t("documentInspector.expandReader"),
              title: e.expanded ? t("documentInspector.showTheFileListBeside") : t("documentInspector.expandReader"),
              onClick: e.onExpand,
              children: [
                e.expanded ? /* @__PURE__ */ d(Sm, { size: 15 }) : /* @__PURE__ */ d(km, { size: 15 }),
                /* @__PURE__ */ d("span", { children: e.expanded ? t("documentInspector.showFileList") : t("documentInspector.expandReader") })
              ]
            }
          ),
          /* @__PURE__ */ d(
            "button",
            {
              ref: r,
              className: e.expanded ? "reader-back close-inspector" : "icon close-inspector",
              "aria-label": e.expanded ? t("documentInspector.backToLibrary") : t("documentInspector.closeInspector"),
              onClick: () => {
                w("preview"), e.onClose();
              },
              children: e.expanded ? /* @__PURE__ */ b(Ye, { children: [
                /* @__PURE__ */ d(om, { size: 16 }),
                " ",
                t("documentInspector.backToLibrary")
              ] }) : /* @__PURE__ */ d(nn, { size: 20 })
            }
          )
        ] }),
        /* @__PURE__ */ b("div", { className: "inspector-meta", children: [
          /* @__PURE__ */ b("span", { title: Q.filename, children: [
            $i(t, Sn(Q)),
            " · ",
            h,
            Q.created_at ? " · " + t("documentInspector.savedOn", { date: new Date(Q.created_at).toLocaleDateString() }) : ""
          ] }),
          /* @__PURE__ */ b(fa, { children: [
            /* @__PURE__ */ d(ha, { asChild: !0, children: /* @__PURE__ */ d("button", { className: "icon", "aria-label": t("documentInspector.documentActions"), title: t("documentInspector.documentActions"), children: /* @__PURE__ */ d(Xo, {}) }) }),
            /* @__PURE__ */ d(pa, { container: n, children: /* @__PURE__ */ b(ma, { className: "menu", align: "end", children: [
              /* @__PURE__ */ b(
                yt,
                {
                  onSelect: () => e.onUpdate({
                    ...e.doc,
                    version: y?.current_version || e.doc.version
                  }),
                  children: [
                    /* @__PURE__ */ d(hd, { size: 14, "aria-hidden": "true" }),
                    " ",
                    t("documentInspector.updateFile")
                  ]
                }
              ),
              /* @__PURE__ */ b(
                yt,
                {
                  disabled: !!T,
                  onSelect: () => e.onMove({
                    ...e.doc,
                    version: y?.current_version || e.doc.version
                  }),
                  children: [
                    /* @__PURE__ */ d(Qo, { size: 14, "aria-hidden": "true" }),
                    " ",
                    t("documentInspector.moveTo")
                  ]
                }
              ),
              /* @__PURE__ */ b(yt, { onSelect: () => w("history"), children: [
                /* @__PURE__ */ d(Jo, { size: 14, "aria-hidden": "true" }),
                " ",
                t("documentInspector.viewVersions")
              ] }),
              /* @__PURE__ */ d(Ho, { className: "menu-separator" }),
              /* @__PURE__ */ b(
                yt,
                {
                  className: "menu-danger",
                  onSelect: () => e.onDelete({
                    ...e.doc,
                    version: y?.current_version || e.doc.version
                  }),
                  children: [
                    /* @__PURE__ */ d(Zo, { size: 14, "aria-hidden": "true" }),
                    " ",
                    t("documentInspector.deleteDocument")
                  ]
                }
              )
            ] }) })
          ] })
        ] }),
        /* @__PURE__ */ b(WC, { value: x, onValueChange: w, children: [
          /* @__PURE__ */ d(qC, { className: "tabs", "aria-label": t("documentInspector.documentTabs"), children: [
            "preview",
            ...de ? ["evidence"] : [],
            "history",
            "connections",
            "details"
          ].map((O) => /* @__PURE__ */ b(YC, { value: O, children: [
            O === "history" ? /* @__PURE__ */ d(zb, { size: 16 }) : O === "preview" ? /* @__PURE__ */ d(Jr, { size: 16 }) : O === "evidence" ? /* @__PURE__ */ d(Bb, { size: 16 }) : O === "connections" ? /* @__PURE__ */ d(Bc, { size: 16 }) : /* @__PURE__ */ d(wm, { className: "tab-icon", size: 16, "aria-hidden": "true" }),
            t(O === "history" ? "documentInspector.versions" : O === "preview" ? "documentInspector.document" : O === "evidence" ? "documentInspector.evidence" : O === "connections" ? "documentInspector.connections" : "documentInspector.details")
          ] }, O)) }),
          /* @__PURE__ */ b("div", { className: "inspector-content", ref: i, children: [
            /* @__PURE__ */ b(Di, { value: "preview", children: [
              y && sd(Q.filename, Q.mime_type) && /* @__PURE__ */ d(
                BI,
                {
                  doc: Q,
                  current: !T,
                  onSaved: (O) => {
                    m(O), e.onVersion(O);
                  }
                }
              ),
              de && /* @__PURE__ */ b("section", { className: "search-context", "aria-label": t("documentInspector.searchContext"), children: [
                e.evaluate && /* @__PURE__ */ d(Ps, { doc: de }),
                /* @__PURE__ */ b("small", { children: [
                  h,
                  " ·",
                  " ",
                  e.evaluate && de.answer_check ? de.answer_check.status === "answers" ? t("documentInspector.thisFileHasTheAnswer") : t("documentInspector.relatedToTheQuestion") : t("documentInspector.retrievedPassages"),
                  e.evaluate && e.unavailable ? t("documentInspector.answerCheckingUnavailable") : ""
                ] }),
                /* @__PURE__ */ b("details", { className: "result-explanation", children: [
                  /* @__PURE__ */ d("summary", { children: t("documentInspector.whyThisResult") }),
                  /* @__PURE__ */ d("p", { children: t("documentInspector.searchReturnedPassages", { count: Fe.length }) })
                ] }),
                /* @__PURE__ */ d("button", { onClick: () => w("evidence"), children: t("documentInspector.viewEvidence") })
              ] }),
              !T && !e.hidden && /* @__PURE__ */ d(Fm, { doc: Q, onOpenFile: e.onSelect }),
              He && /* @__PURE__ */ d(
                Ys,
                {
                  libraryId: e.libraryId,
                  active: !e.hidden,
                  doc: Q,
                  highlights: e.evaluate && !T && de?.answer_check?.status === "answers" ? de.evidence?.filter((O) => O.evidence_id === de.answer_check?.evidence_id).map((O) => O.text) : []
                },
                Q.document_id + ":" + Q.version
              ),
              T && y && /* @__PURE__ */ b("p", { className: "notice", children: [
                t("documentInspector.original"),
                " ",
                h,
                t("documentInspector.currentOrganizationAndLinksAre"),
                /* @__PURE__ */ d(
                  "button",
                  {
                    onClick: () => {
                      m(y.current_version), e.onVersion(y.current_version);
                    },
                    children: t("documentInspector.backToCurrentVersion")
                  }
                )
              ] }),
              !T && y && !!y.connections.length && /* @__PURE__ */ b("section", { className: "connected-files", children: [
                /* @__PURE__ */ d("h3", { children: t("documentInspector.relatedDocuments") }),
                y.connections.slice(0, 5).map((O) => /* @__PURE__ */ b("button", { onClick: () => e.onLink(O), children: [
                  /* @__PURE__ */ d(Jr, { size: 22 }),
                  /* @__PURE__ */ b("span", { children: [
                    /* @__PURE__ */ d("strong", { children: (O.source_document_id === Q.document_id ? O.target_filename : O.source_filename).replace(/\.[^.]+$/, "") }),
                    /* @__PURE__ */ b("small", { children: [
                      O.relation,
                      ["supports", "contradicts"].includes(O.relation) ? O.source_document_id === Q.document_id ? t("documentInspector.outgoing") : t("documentInspector.incoming") : ""
                    ] })
                  ] }),
                  /* @__PURE__ */ d(Ko, { size: 16 })
                ] }, ic(O))),
                /* @__PURE__ */ d(
                  "button",
                  {
                    className: "link-button",
                    onClick: () => w("connections"),
                    children: t("documentInspector.whyLinked")
                  }
                )
              ] })
            ] }),
            W ? /* @__PURE__ */ b("div", { role: "alert", children: [
              t("documentInspector.documentDetailsUnavailable"),
              " ",
              W,
              /* @__PURE__ */ d("button", { onClick: () => a((O) => O + 1), children: t("documentInspector.retryDetails") })
            ] }) : y ? /* @__PURE__ */ b(Ye, { children: [
              /* @__PURE__ */ d(Di, { value: "evidence", children: de && /* @__PURE__ */ b(
                "section",
                {
                  className: "why-file",
                  ref: Le,
                  tabIndex: -1,
                  "aria-label": t("documentInspector.searchEvidence"),
                  children: [
                    /* @__PURE__ */ b("h3", { children: [
                      /* @__PURE__ */ d(Jr, { size: 20 }),
                      t("documentInspector.whyThisFile"),
                      " ",
                      h
                    ] }),
                    e.evaluate && /* @__PURE__ */ d(Ps, { doc: de }),
                    /* @__PURE__ */ d("p", { className: "secondary", children: e.evaluate && de.answer_check ? de.answer_check.status === "answers" ? t("documentInspector.theHighlightedPassageAnswersThe") : t("documentInspector.thesePassagesAreRelatedTo") : t("documentInspector.retrievedPassagesFromThisVersion") }),
                    Fe.filter((O, ne) => O.priority < 3 || ne === 0).map((O) => /* @__PURE__ */ b("section", { children: [
                      /* @__PURE__ */ b("h4", { children: [
                        O.role,
                        " · ",
                        h,
                        " · ",
                        ad(O.evidence)
                      ] }),
                      /* @__PURE__ */ d(
                        Gr,
                        {
                          e: O.evidence,
                          highlight: O.priority === 0
                        }
                      )
                    ] }, O.evidence.evidence_id)),
                    Fe.filter((O, ne) => O.priority === 3 && ne > 0).length > 0 && /* @__PURE__ */ b("details", { children: [
                      /* @__PURE__ */ d("summary", { children: t("documentInspector.otherRetrievedPassages") }),
                      Fe.filter((O, ne) => O.priority === 3 && ne > 0).map((O) => /* @__PURE__ */ d(
                        Gr,
                        {
                          e: O.evidence
                        },
                        O.evidence.evidence_id
                      ))
                    ] }),
                    /* @__PURE__ */ d("button", { onClick: () => w("preview"), children: t("documentInspector.returnToOriginal") })
                  ]
                }
              ) }),
              /* @__PURE__ */ b(Di, { value: "history", children: [
                /* @__PURE__ */ d("h3", { children: t("documentInspector.everySavedVersion") }),
                /* @__PURE__ */ d("p", { className: "secondary", children: t("documentInspector.chooseAVersionToPin") }),
                (k?.versions || [Q]).map((O) => /* @__PURE__ */ b("div", { className: "version-entry", children: [
                  /* @__PURE__ */ b(
                    "button",
                    {
                      className: "version-row " + (h === O.version ? "selected" : ""),
                      onClick: () => {
                        m(O.version), e.onVersion(O.version), w("preview");
                      },
                      children: [
                        /* @__PURE__ */ b("strong", { children: [
                          O.version,
                          O.version === y.current_version ? t("documentInspector.current") : ""
                        ] }),
                        /* @__PURE__ */ d("span", { children: new Date(O.created_at || "").toLocaleString() }),
                        /* @__PURE__ */ b("small", { children: [
                          O.filename,
                          " · ",
                          O.size?.toLocaleString(),
                          " ",
                          t("documentInspector.bytes")
                        ] })
                      ]
                    }
                  ),
                  O.fact_changes && /* @__PURE__ */ d(
                    zI,
                    {
                      documentId: e.doc.document_id,
                      version: O.version,
                      counts: O.fact_changes
                    }
                  )
                ] }, O.version)),
                k?.has_more && /* @__PURE__ */ d(
                  "button",
                  {
                    disabled: L,
                    onClick: () => {
                      M(!0);
                    },
                    children: t("documentInspector.loadOlderVersions")
                  }
                )
              ] }),
              /* @__PURE__ */ b(Di, { value: "details", children: [
                /* @__PURE__ */ d("h3", { children: t("documentInspector.fileDetails") }),
                y.indexing_error && /* @__PURE__ */ d("p", { className: "secondary", children: y.indexing_error }),
                U.error && /* @__PURE__ */ b("p", { role: "alert", children: [
                  t("documentInspector.indexingRetryFailed"),
                  " ",
                  U.error
                ] }),
                y.organization?.status === "failed" && /* @__PURE__ */ d(
                  "button",
                  {
                    disabled: U.busy,
                    onClick: async () => {
                      if (U.busy) return;
                      const O = ++J.current;
                      X({ busy: !0 });
                      try {
                        await Ee("retry-index", {
                          document_id: Q.document_id,
                          expected_version: Q.version
                        }), O === J.current && (X({ busy: !1 }), a((ne) => ne + 1));
                      } catch (ne) {
                        O === J.current && X({
                          busy: !1,
                          error: ne.message
                        });
                      }
                    },
                    children: U.busy ? t("documentInspector.retryingIndexing") : t("documentInspector.retryIndexing")
                  }
                ),
                /* @__PURE__ */ b("dl", { className: "document-details", children: [
                  /* @__PURE__ */ d("dt", { children: t("documentInspector.originalFilename") }),
                  /* @__PURE__ */ d("dd", { children: Q.filename }),
                  /* @__PURE__ */ d("dt", { children: t("documentInspector.type") }),
                  /* @__PURE__ */ d("dd", { children: Q.mime_type }),
                  /* @__PURE__ */ d("dt", { children: t("documentInspector.size") }),
                  /* @__PURE__ */ b("dd", { children: [
                    Q.size?.toLocaleString() ?? "—",
                    " ",
                    t("documentInspector.bytes")
                  ] }),
                  /* @__PURE__ */ d("dt", { children: t("documentInspector.version") }),
                  /* @__PURE__ */ b("dd", { children: [
                    h,
                    t(T ? "documentInspector.historical" : "documentInspector.current")
                  ] }),
                  /* @__PURE__ */ d("dt", { children: t("documentInspector.saved") }),
                  /* @__PURE__ */ d("dd", { children: Q.created_at ? new Date(Q.created_at).toLocaleString() : "—" }),
                  !T && /* @__PURE__ */ b(Ye, { children: [
                    /* @__PURE__ */ d("dt", { children: t("documentInspector.folder") }),
                    /* @__PURE__ */ d("dd", { children: y.organization?.folder || t("documentInspector.unfiled") }),
                    /* @__PURE__ */ d("dt", { children: t("documentInspector.project") }),
                    /* @__PURE__ */ d("dd", { children: yn(
                      y.organization_review?.effective_owner
                    ) || yn(
                      y.organization_review?.canonical_project
                    ) || t("documentInspector.unassigned") }),
                    /* @__PURE__ */ d("dt", { children: t("documentInspector.topics") }),
                    /* @__PURE__ */ d("dd", { children: y.organization?.groups?.join(", ") || "—" })
                  ] }),
                  /* @__PURE__ */ d("dt", { children: t("documentInspector.processing") }),
                  /* @__PURE__ */ d("dd", { children: T ? t("documentInspector.historicalOriginal") : Do(y.organization?.status) }),
                  /* @__PURE__ */ d("dt", { children: t("documentInspector.organization") }),
                  /* @__PURE__ */ d("dd", { children: T ? t("documentInspector.organizationNotRecordedForThis") : y.organization_review?.origin === "manual" ? t("documentInspector.placedByYou") : y.organization?.organization_status === "not_evaluated" ? t("documentInspector.notPlacedInAFolder") : y.organization?.organization_status === "evaluated" ? t("documentInspector.placedEarlier") : y.organization?.organization_status || t("documentInspector.notPlacedInAFolder") })
                ] }),
                /* @__PURE__ */ d(
                  kp,
                  {
                    documentId: Q.document_id
                  },
                  Q.document_id
                ),
                !T && /* @__PURE__ */ b("details", { className: "why-here", children: [
                  /* @__PURE__ */ d("summary", { children: t("documentInspector.whyThisFolder") }),
                  /* @__PURE__ */ d("p", { className: "secondary", children: y.organization_review?.origin === "manual" ? t("documentInspector.youPlacedThisFileIn") : typeof y.organization_review?.organization_reason == "string" ? y.organization_review.organization_reason : t("documentInspector.thisFolderWasSetEarlier") }),
                  yn(
                    y.organization_review?.effective_owner
                  ) && /* @__PURE__ */ b("p", { children: [
                    t("documentInspector.effectiveProject"),
                    " ",
                    yn(
                      y.organization_review?.effective_owner
                    )
                  ] }),
                  yn(
                    y.organization_review?.automatic_owner_suggestion
                  ) && /* @__PURE__ */ b("p", { children: [
                    t("documentInspector.automaticProjectSuggestion"),
                    " ",
                    yn(
                      y.organization_review?.automatic_owner_suggestion
                    )
                  ] }),
                  Object.prototype.hasOwnProperty.call(
                    y.organization_review || {},
                    "manual_folder_override"
                  ) && /* @__PURE__ */ b("p", { children: [
                    t("documentInspector.manualFolderPlacement"),
                    " ",
                    yn(
                      y.organization_review?.manual_folder_override,
                      "folder"
                    ) || t("documentInspector.noneRecorded")
                  ] }),
                  Array.isArray(
                    y.organization_review?.correction_provenance
                  ) && (() => {
                    const ne = [...y.organization_review.correction_provenance].reverse().map((Se) => Gs(Se)?.reason).find(
                      (Se) => typeof Se == "string" && !!Se.trim()
                    );
                    return ne ? /* @__PURE__ */ b("p", { children: [
                      t("documentInspector.projectCorrectionReason"),
                      " ",
                      ne
                    ] }) : null;
                  })(),
                  typeof y.organization_review?.project_scope == "string" && /* @__PURE__ */ b("p", { children: [
                    t("documentInspector.projectScope"),
                    " ",
                    y.organization_review.project_scope || t("documentInspector.unspecified")
                  ] }),
                  y.evidence.filter(
                    (O) => !Array.isArray(
                      y.organization_review?.evidence_ids
                    ) || y.organization_review.evidence_ids.includes(
                      O.evidence_id
                    )
                  ).slice(0, 3).map((O) => /* @__PURE__ */ d(Gr, { e: O }, O.evidence_id))
                ] })
              ] }),
              /* @__PURE__ */ b(Di, { value: "connections", children: [
                /* @__PURE__ */ d("h3", { children: t("documentInspector.documentConnections") }),
                T ? /* @__PURE__ */ d("p", { className: "secondary", children: t("documentInspector.currentLinksAreNotHistorical") }) : /* @__PURE__ */ b(Ye, { children: [
                  !y.connections.length && /* @__PURE__ */ d("p", { className: "secondary", children: t("documentInspector.noValidatedConnectionsForThis") }),
                  y.connections.map((O) => /* @__PURE__ */ b(
                    "button",
                    {
                      className: "connection-row",
                      onClick: () => e.onLink(O),
                      children: [
                        /* @__PURE__ */ d(Bc, { size: 18 }),
                        /* @__PURE__ */ b("span", { children: [
                          /* @__PURE__ */ b("strong", { children: [
                            O.source_filename,
                            " ",
                            ["supports", "contradicts"].includes(O.relation) ? "→" : t("documentInspector.and"),
                            " ",
                            O.target_filename
                          ] }),
                          /* @__PURE__ */ b("small", { children: [
                            O.relation,
                            " · ",
                            O.source_version,
                            " / ",
                            O.version
                          ] })
                        ] })
                      ]
                    },
                    ic(O)
                  )),
                  e.link && /* @__PURE__ */ b("section", { className: "link-evidence", children: [
                    /* @__PURE__ */ d("h3", { children: e.link.relation[0].toUpperCase() + e.link.relation.slice(1) }),
                    /* @__PURE__ */ b("p", { className: "secondary", children: [
                      e.link.source_filename,
                      " (",
                      e.link.source_version,
                      ")",
                      " ",
                      ["supports", "contradicts"].includes(e.link.relation) ? "→" : t("documentInspector.and"),
                      " ",
                      e.link.target_filename,
                      " (",
                      e.link.version,
                      ")"
                    ] }),
                    e.visibleIds && [e.link.source_document_id, e.link.document_id].some(
                      (O) => !e.visibleIds.includes(O)
                    ) && /* @__PURE__ */ d("p", { className: "secondary", children: t("documentInspector.aLinkedEndpointIsOutside") }),
                    /* @__PURE__ */ d(
                      FI,
                      {
                        link: e.link,
                        showClaims: !1
                      }
                    ),
                    E ? /* @__PURE__ */ d("p", { role: "alert", children: E }) : te ? /* @__PURE__ */ b(Ye, { children: [
                      (() => {
                        const O = e.link?.additional_evidence?.[0], ne = Gs(
                          e.link?.proof ?? O?.proof
                        ), Se = yn(
                          ne?.source,
                          "text"
                        ), ae = yn(
                          ne?.target,
                          "text"
                        );
                        return Se && ae ? /* @__PURE__ */ b("details", { className: "link-claim-proof", children: [
                          /* @__PURE__ */ d("summary", { children: t(O ? "documentInspector.additionalCheckedReference" : "documentInspector.claimsUsedForThisConnection") }),
                          /* @__PURE__ */ d("p", { className: "secondary", children: t("documentInspector.theConnectionWasCheckedAgainst") }),
                          /* @__PURE__ */ b("p", { children: [
                            /* @__PURE__ */ d("strong", { children: t("documentInspector.sourceClaim") }),
                            /* @__PURE__ */ d("br", {}),
                            Se
                          ] }),
                          /* @__PURE__ */ b("p", { children: [
                            /* @__PURE__ */ d("strong", { children: t("documentInspector.targetClaim") }),
                            /* @__PURE__ */ d("br", {}),
                            ae
                          ] })
                        ] }) : null;
                      })(),
                      /* @__PURE__ */ d("h4", { children: t("documentInspector.sourcePassage") }),
                      te.source.map((O) => /* @__PURE__ */ d(Gr, { e: O }, O.evidence_id)),
                      /* @__PURE__ */ d("h4", { children: t("documentInspector.targetPassage") }),
                      te.target.map((O) => /* @__PURE__ */ d(Gr, { e: O }, O.evidence_id)),
                      /* @__PURE__ */ d(
                        "button",
                        {
                          className: "link-button",
                          onClick: () => e.onSelect({
                            document_id: e.link.source_document_id === Q.document_id ? e.link.document_id : e.link.source_document_id,
                            version: e.link.source_document_id === Q.document_id ? e.link.version : e.link.source_version,
                            filename: e.link.source_document_id === Q.document_id ? e.link.target_filename : e.link.source_filename,
                            mime_type: "application/octet-stream"
                          }),
                          children: t("documentInspector.viewConnectedFile")
                        }
                      )
                    ] }) : /* @__PURE__ */ d("p", { role: "status", children: t("documentInspector.loadingSupportingPassages") })
                  ] })
                ] })
              ] })
            ] }) : x !== "preview" ? /* @__PURE__ */ d("p", { role: "status", children: t("documentInspector.loadingDocumentDetails") }) : null
          ] })
        ] }),
        /* @__PURE__ */ b("footer", { className: "inspector-footer", children: [
          /* @__PURE__ */ d("label", { className: "version-select", children: /* @__PURE__ */ d(
            "select",
            {
              "aria-label": t("documentInspector.previewVersion"),
              onFocus: () => D(!0),
              value: h,
              onChange: (O) => {
                m(O.target.value), e.onVersion(O.target.value);
              },
              children: (k?.versions.some((O) => O.version === Q.version) ? k.versions : [Q, ...k?.versions || []]).map((O) => /* @__PURE__ */ b("option", { value: O.version, children: [
                O.version,
                O.version === (y?.current_version || e.doc.version) ? t("documentInspector.current") : ""
              ] }, O.version))
            }
          ) }),
          k?.has_more && I && /* @__PURE__ */ d("button", { disabled: L, onClick: () => {
            M(!0);
          }, children: t("documentInspector.olderVersions") }),
          /* @__PURE__ */ b("div", { children: [
            /* @__PURE__ */ b("button", { className: "open-file", title: t("documentInspector.previewTheOriginalFile"), onClick: () => e.onOpen(!0), children: [
              /* @__PURE__ */ d(el, { size: 18 }),
              t("documentInspector.openFile")
            ] }),
            /* @__PURE__ */ d(
              "a",
              {
                className: "button icon",
                "aria-label": t("documentInspector.downloadVersion", { version: h }),
                title: t("documentInspector.downloadTheOriginalVersion", { version: h }),
                href: En(Q, !0),
                onClick: (O) => {
                  O.preventDefault(), Wi(Q);
                },
                children: /* @__PURE__ */ d(Fo, { size: 20 })
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ d(ci, { open: e.open, onOpenChange: e.onOpen, children: /* @__PURE__ */ b(ui, { container: n, children: [
          /* @__PURE__ */ d(di, { className: "overlay" }),
          /* @__PURE__ */ b(
            fi,
            {
              className: "preview-dialog",
              onCloseAutoFocus: (O) => {
                O.preventDefault(), e.onPreviewClose();
              },
              children: [
                /* @__PURE__ */ b(hi, { children: [
                  Q.filename,
                  " · ",
                  h
                ] }),
                /* @__PURE__ */ d(pi, { className: "sr-only", children: t("documentInspector.originalFilePreviewOfThe") }),
                /* @__PURE__ */ d(
                  Yi,
                  {
                    className: "icon preview-close",
                    "aria-label": t("documentInspector.closeFilePreview"),
                    children: /* @__PURE__ */ d(nn, {})
                  }
                ),
                /* @__PURE__ */ d(Ys, { doc: Q }, Q.document_id + ":" + Q.version),
                /* @__PURE__ */ b(
                  "a",
                  {
                    className: "button",
                    href: En(Q, !0),
                    onClick: (O) => {
                      O.preventDefault(), Wi(Q);
                    },
                    children: [
                      /* @__PURE__ */ d(Fo, { size: 18 }),
                      t("documentInspector.download"),
                      " ",
                      h
                    ]
                  }
                )
              ]
            }
          )
        ] }) })
      ]
    }
  );
}
const jI = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  EvidencePassage: Gr,
  Preview: Ys,
  default: UI
}, Symbol.toStringTag, { value: "Module" }));
export {
  jc as BRAIN_VIEWS,
  e_ as BrainApp,
  t_ as brainTokenNames,
  Rp as defaultWords
};
