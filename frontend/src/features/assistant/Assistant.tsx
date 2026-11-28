import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  ArrowRight,
  ArrowUp,
  FileCode2,
  FileText,
  FolderOpen,
  Maximize2,
  Minimize2,
  PanelRight,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import { api, assistantSocket } from "../../shared/api/client";
import type {
  AgentProvider,
  AgentSession,
} from "../../shared/api/contracts.generated";
import { emptyChat, reduceEvent } from "./core/state";
import { connectStream, type Stream } from "./core/stream";
import { ApprovalCard, DefaultCard, record, title } from "./core/cards";
import { ContextSummary } from "./ContextSummary";
import {
  defaultContextPolicy,
  filterCommandResult,
  filterContext,
  type ContextPolicy,
} from "./context";
import { Thread } from "./core/Thread";
import { ModelPicker, rememberModel } from "./ModelPicker";
import { toolLabels, toolRegistry } from "./toolRegistry";
import type { OpenDocument } from "./cards/ToolCards";
import { TransferReceipt } from "./cards/ToolCards";
import { Canvas, type CanvasPage } from "./Canvas";
import "./assistant.css";
export type BrowserCommand = (
  name: string,
  args: Record<string, unknown>,
  manual?: boolean,
  signal?: AbortSignal,
) => Promise<Record<string, unknown>>;

function closeUnusedSession(session: AgentSession) {
  // Let the creation request finish so its returned session can be explicitly
  // closed; aborting the POST could leave an unclaimed CLI running on the server.
  const stream = assistantSocket(session);
  const timeout = window.setTimeout(() => stream.close(), 10000);
  stream.onopen = () => {
    stream.send(JSON.stringify({ type: "close" }));
    stream.close();
  };
  stream.onclose = () => window.clearTimeout(timeout);
  stream.onerror = () => stream.close();
}

const widthKey = "symbiknow.assistant.width";
const minWidth = 320, maxWidth = 560, defaultWidth = 420;
const splitKey = "symbiknow.assistant.canvas-split";
const minSplit = 300, minCanvas = 360, defaultSplit = 440;

export default function Assistant({
  context: viewContext,
  command,
  changed,
  launcher,
  visible,
  setVisible,
}: {
  context: Record<string, unknown>;
  command: BrowserCommand;
  changed: () => void;
  launcher: HTMLElement | null;
  visible: boolean;
  setVisible: (visible: boolean) => void;
}) {
  const [contextPolicy, setContextPolicy] = useState({
    ...defaultContextPolicy,
  });
  const contextKey = JSON.stringify(filterContext(viewContext, contextPolicy));
  const context = useMemo<Record<string, unknown>>(
    () => JSON.parse(contextKey),
    [contextKey],
  );
  const [providers, setProviders] = useState<AgentProvider[]>([]);
  const [session, setSession] = useState<AgentSession>(),
    [state, setState] = useState(emptyChat);
  const [status, setStatus] = useState(""),
    [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false),
    [draft, setDraft] = useState("");
  const [stopping, setStopping] = useState(false),
    [submitted, setSubmitted] = useState(false);
  // The chat always opens docked; Expand is for this visit only.
  const [expanded, setExpanded] = useState(false);
  // Canvas pages live only in this chat: the agent writes them, the user reads them beside it.
  const [canvas, setCanvas] = useState<{ pages: CanvasPage[]; active: string; open: boolean }>({
    pages: [],
    active: "",
    open: false,
  });
  const canvasShown = canvas.open;
  const full = expanded || canvasShown;
  const placePage = (page: CanvasPage) =>
    setCanvas((current) => ({
      pages: current.pages.some((item) => item.title === page.title)
        ? current.pages.map((item) => (item.title === page.title ? page : item))
        : [...current.pages, page].slice(-12),
      active: page.title,
      open: true,
    }));
  const [canvasWide, setCanvasWide] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  const [chatSplit, setChatSplit] = useState(() => {
    try {
      return Number(localStorage.getItem(splitKey)) || defaultSplit;
    } catch {
      return defaultSplit;
    }
  });
  const split = (value: number) => {
    const room = body.current?.clientWidth || window.innerWidth;
    const next = Math.round(Math.min(Math.max(minSplit, room - minCanvas), Math.max(minSplit, value)));
    setChatSplit(next);
    return next;
  };
  const rememberSplit = (value: number) => {
    try {
      localStorage.setItem(splitKey, String(value));
    } catch {
      /* Preference storage may be disabled. */
    }
  };
  const [width, setWidth] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(widthKey));
      return saved >= minWidth && saved <= maxWidth ? saved : defaultWidth;
    } catch {
      return defaultWidth;
    }
  });
  // The chat is docked: it starts below the top bar and the page shrinks beside it.
  useEffect(() => {
    if (!visible) return;
    const root = document.documentElement;
    const place = () => {
      const content = document.querySelector(".workspace .content");
      root.style.setProperty("--assistant-top", `${Math.max(0, content?.getBoundingClientRect().top ?? 68)}px`);
    };
    root.style.setProperty("--assistant-w", `${width}px`);
    if (full) root.style.removeProperty("--assistant-dock");
    else root.style.setProperty("--assistant-dock", `${width}px`);
    place();
    const observer = new ResizeObserver(place);
    for (const element of document.querySelectorAll(".workspace .content, .topbar")) observer.observe(element);
    window.addEventListener("resize", place);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", place);
      for (const name of ["--assistant-top", "--assistant-w", "--assistant-dock"]) root.style.removeProperty(name);
    };
  }, [visible, width, full]);
  const rememberWidth = (value: number) => {
    try {
      localStorage.setItem(widthKey, String(value));
    } catch {
      /* Preference storage may be disabled. */
    }
  };
  const resize = (value: number) => setWidth(Math.min(maxWidth, Math.max(minWidth, Math.round(value))));
  const [providerLoading, setProviderLoading] = useState(false);
  const [providerError, setProviderError] = useState("");
  const [providerRefresh, setProviderRefresh] = useState(0);
  const [pendingDecisions, setPendingDecisions] = useState<string[]>([]);
  const connectionGeneration = useRef(0);
  useEffect(
    () => () => {
      connectionGeneration.current++;
    },
    [],
  );
  const socket = useRef<Stream | undefined>(undefined),
    latest = useRef({ context, command, changed, contextPolicy });
  latest.current = { context, command, changed, contextPolicy };
  const stateRef = useRef(state);
  stateRef.current = state;
  const composer = useRef<HTMLTextAreaElement>(null);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (visible) (session ? composer.current : panel.current)?.focus();
  }, [visible, session]);
  const uiCommands = useRef(new Set<AbortController>());
  const cancelUI = () => {
    for (const controller of uiCommands.current) controller.abort();
    uiCommands.current.clear();
  };
  const handled = useRef(new Set<string>()),
    decisions = useRef(new Set<string>());
  const running =
    submitted || state.runs.some((run) => run.status === "running");
  const send = (message: unknown) => socket.current?.send(message) || false;
  const updateContextPolicy = (next: ContextPolicy) => {
    // Apply exclusions immediately, including a command resolving in this event turn.
    latest.current.contextPolicy = next;
    latest.current.context = filterContext(viewContext, next);
    setContextPolicy(next);
    if (connected) send({ type: "context_update", ...latest.current.context });
  };
  useEffect(() => {
    if (!visible || session) return;
    const abort = new AbortController();
    setProviderLoading(true);
    setProviderError("");
    api<{ agents: AgentProvider[] }>("agents", undefined, abort.signal)
      .then((result) => {
        if (!abort.signal.aborted) setProviders(result.agents);
      })
      .catch((error) => {
        if (!abort.signal.aborted) setProviderError(String(error));
      })
      .finally(() => {
        if (!abort.signal.aborted) setProviderLoading(false);
      });
    return () => abort.abort();
  }, [visible, session, providerRefresh]);
  useEffect(() => {
    if (!session) return;
    const writeCalls = new Set<string>();
    const stream = connectStream({
      session: session.session_id,
      open: () => assistantSocket(session),
      sequence: () => stateRef.current.seq,
      context: () => latest.current.context,
      events: (events) => {
        const next = events.reduce(reduceEvent, stateRef.current);
        stateRef.current = next;
        setState(next);
      },
      connection: (connected, message) => {
        setConnected(connected);
        setStatus(message);
        if (!connected) {
          setSubmitted(false);
          setStopping(false);
          // The socket may have dropped before an approval reached the server.
          // Replayed receipts remain authoritative and the server deduplicates decisions.
          decisions.current.clear();
          setPendingDecisions([]);
          cancelUI();
        }
      },
      event: (value, reply) => {
        if (value.type === "run_started" || value.type === "request_error")
          setSubmitted(false);
        if (value.type === "run_finished" || value.type === "run_error") {
          setStopping(false);
          setSubmitted(false);
        }
        if (
          value.type === "tool_call_started" &&
          value.kind === "approval" &&
          value.id
        )
          writeCalls.add(value.id);
        if (
          value.seq > stateRef.current.seq &&
          (value.type === "tool_call_result" ||
            (value.type === "tool_call_error" && value.result !== undefined)) &&
          value.id &&
          writeCalls.has(value.id)
        )
          latest.current.changed();
        const expiry = value.expires_at || 0;
        if (
          value.type === "ui_command" &&
          value.id &&
          !handled.current.has(value.id) &&
          expiry > Date.now()
        ) {
          handled.current.add(value.id);
          if (value.name === "show_canvas") {
            const args = record(value.args);
            const page: CanvasPage = {
              title: String(args.title || "Canvas").slice(0, 200),
              format: args.format === "html" ? "html" : "markdown",
              content: String(args.content || ""),
            };
            placePage(page);
            reply({
              type: "ui_result",
              id: value.id,
              ok: true,
              result: { ok: true, shown: true, title: page.title, format: page.format },
            });
            return;
          }
          const controller = new AbortController();
          uiCommands.current.add(controller);
          const timer = window.setTimeout(
            () => controller.abort(),
            Math.max(0, expiry - Date.now() - 50),
          );
          void latest.current
            .command(
              value.name || "",
              {
                ...value.args,
                _agent: session!.provider,
                _expires_at: expiry,
              },
              false,
              controller.signal,
            )
            .then((rawResult) => {
              const result = filterCommandResult(
                rawResult,
                latest.current.contextPolicy,
              );
              if (result.state)
                reply({ type: "context_update", ...record(result.state) });
              reply({
                type: "ui_result",
                id: value.id,
                ok: result.ok !== false,
                result,
              });
              if (
                result.ok !== false &&
                window.innerWidth < 1150 &&
                result.reveal === true
              )
                setVisible(false);
            })
            .catch(() => {
              reply({
                type: "ui_result",
                id: value.id,
                ok: false,
                result: {
                  reason: controller.signal.aborted
                    ? "cancelled"
                    : "view_unavailable",
                },
              });
            })
            .finally(() => {
              window.clearTimeout(timer);
              uiCommands.current.delete(controller);
            });
        }
      },
    });
    socket.current = stream;
    return () => {
      cancelUI();
      stream.close();
      socket.current = undefined;
      setConnected(false);
    };
  }, [session]);
  useEffect(() => {
    if (connected) send({ type: "context_update", ...context });
  }, [context, connected]);
  async function choose(provider: string, model: string, effort: string) {
    const generation = ++connectionGeneration.current;
    setConnecting(true);
    setStatus("");
    try {
      const next = await api<AgentSession>("agent-sessions", {
        provider,
        model,
        effort,
      });
      if (generation !== connectionGeneration.current) {
        closeUnusedSession(next);
        return;
      }
      rememberModel(provider, model, effort);
      setState(emptyChat);
      stateRef.current = emptyChat;
      handled.current.clear();
      decisions.current.clear();
      setPendingDecisions([]);
      setSession(next);
    } catch (error) {
      if (generation === connectionGeneration.current) setStatus(String(error));
    } finally {
      if (generation === connectionGeneration.current) setConnecting(false);
    }
  }
  function reset() {
    connectionGeneration.current++;
    setConnecting(false);
    send({ type: "close" });
    setSession(undefined);
    setState(emptyChat);
    stateRef.current = emptyChat;
    setDraft("");
    setSubmitted(false);
    setStopping(false);
    setStatus("");
    setCanvas({ pages: [], active: "", open: false });
  }
  function close() {
    reset();
    setVisible(false);
    launcher?.focus();
  }
  function submit() {
    if (
      connected &&
      !running &&
      draft.trim() &&
      send({ type: "send", message: draft, context: latest.current.context })
    ) {
      setDraft("");
      setSubmitted(true);
    }
  }
  const open: OpenDocument = (doc, evidence_id) => {
    void command(
      evidence_id ? "highlight_evidence" : "open_document",
      {
        ...doc,
        ...(evidence_id && { evidence_id }),
        _agent: session?.provider || "agent",
      },
      true,
    )
      .then((result) => {
        if (result.ok === false)
          setStatus(String(result.reason || "View unavailable"));
      })
      .catch(() => setStatus("Could not open this item. Try again."));
  };
  function decide(id: string, approve: boolean) {
    if (decisions.current.has(id)) return;
    if (send({ type: "approval", id, approve })) {
      decisions.current.add(id);
      setPendingDecisions([...decisions.current]);
    }
  }
  return (
    <>
      {visible && (
        <aside
          ref={panel}
          tabIndex={-1}
          className={`assistant-panel${full ? " assistant-expanded" : ""}${canvasShown ? " assistant-with-canvas" : ""}`}
          id="assistant-panel"
          aria-label="Agent chat"
          onKeyDown={(event) => {
            if (event.key === "Escape" && !event.nativeEvent.isComposing) {
              event.preventDefault();
              event.stopPropagation();
              close();
            }
          }}
        >
          <header className="assistant-header">
            <span className="assistant-header-icon">
              <Sparkles size={16} />
            </span>
            <div className="assistant-heading">
              <strong>{session?.provider || "Ask an agent"}</strong>
              <small title={session?.model}>
                {session
                  ? `${session.model_name || "CLI default"}${session.effort ? ` · ${session.effort} effort` : ""}`
                  : "Your local CLI · Your account"}
              </small>
              {session && (
                <span
                  className="assistant-connection"
                  data-connected={connected}
                  title={connected ? "Connected · Changes require approval" : "Reconnecting…"}
                >
                  <span
                    className={connected ? "assistant-online-dot" : "assistant-offline-dot"}
                    aria-hidden="true"
                  />
                  <span className={connected ? "sr-only" : undefined}>
                    {connected ? "Connected" : "Reconnecting…"}
                  </span>
                </span>
              )}
            </div>
            <ContextSummary
              context={context}
              policy={contextPolicy}
              update={updateContextPolicy}
              connected={connected}
            />
            {session && (
              <button
                type="button"
                aria-label={canvasShown ? "Hide canvas" : "Show canvas"}
                title={canvasShown ? "Hide canvas" : "Show canvas"}
                aria-pressed={canvasShown}
                onClick={() => setCanvas({ ...canvas, open: !canvasShown })}
              >
                <PanelRight size={16} />
              </button>
            )}
            {session && (
              <button
                type="button"
                aria-label="New chat and choose model"
                title="New chat · Choose model"
                onClick={reset}
                disabled={
                  running ||
                  state.runs.some((run) =>
                    run.tools.some(
                      (tool) => tool.state === "awaiting_approval",
                    ),
                  )
                }
              >
                <Plus size={17} />
              </button>
            )}
            <button
              type="button"
              aria-label={full ? "Shrink chat" : "Expand chat"}
              title={full ? "Shrink chat" : "Expand chat"}
              onClick={() => {
                // Shrinking also tucks the canvas away; its pages stay for the header toggle.
                const next = !full;
                setExpanded(next);
                if (!next) setCanvas({ ...canvas, open: false });
              }}
            >
              {full ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
            <button type="button" aria-label="Close agent chat" title="Close" onClick={close}>
              <X size={17} />
            </button>
          </header>
          <div
            ref={body}
            className={`assistant-body${canvasWide ? " assistant-canvas-wide" : ""}`}
            style={{ "--chat-split": `${chatSplit}px` } as CSSProperties}
          >
          <div className="assistant-main">
          {!session ? (
            <ModelPicker
              providers={providers}
              providerLoading={providerLoading}
              providerError={providerError}
              retryProviders={() => setProviderRefresh((value) => value + 1)}
              connecting={connecting}
              choose={(provider, model, effort) =>
                void choose(provider, model, effort)
              }
            />
          ) : (
            <>
              <Thread
                runs={state.runs}
                provider={session.provider}
                modelName={session.model_name || "CLI default"}
                retry={(message) => {
                  if (
                    connected &&
                    !running &&
                    send({
                      type: "send",
                      message,
                      context: latest.current.context,
                    })
                  )
                    setSubmitted(true);
                }}
                retryDisabled={!connected || running}
                toolLabel={(name) => toolLabels[name] || title(name)}
                renderTool={(raw) => {
                  const tool = { ...raw, label: toolLabels[raw.name] };
                  const Card = toolRegistry[tool.name]?.card;
                  const page = record(tool.args);
                  if (tool.name === "show_canvas" && tool.state === "done")
                    return (
                      <button
                        type="button"
                        className="assistant-canvas-card"
                        disabled={!canvas.pages.some((item) => item.title === page.title)}
                        onClick={() => setCanvas({ ...canvas, active: String(page.title), open: true })}
                      >
                        {page.format === "html" ? <FileCode2 size={15} /> : <FileText size={15} />}
                        <span>
                          <strong>{String(page.title || "Canvas")}</strong>
                          <small>{page.format === "html" ? "HTML" : "Markdown"} · Canvas</small>
                        </span>
                        <ArrowRight size={14} aria-hidden="true" />
                      </button>
                    );
                  return tool.preview ? (
                    <ApprovalCard
                      tool={tool}
                      decide={decide}
                      disabled={
                        !connected || pendingDecisions.includes(tool.id)
                      }
                    >
                      {["done", "error"].includes(tool.state) &&
                        tool.result !== undefined &&
                        ["upload", "upload_folder"].includes(tool.name) && (
                          <TransferReceipt result={tool.result} />
                        )}
                    </ApprovalCard>
                  ) : Card ? (
                    <Card tool={tool} open={open} />
                  ) : (
                    <DefaultCard tool={tool} />
                  );
                }}
              >
                {!state.runs.length && (
                  <div className="assistant-welcome">
                    <span className="assistant-emblem">
                      <Sparkles size={24} />
                    </span>
                    <h2>What would you like to explore?</h2>
                    <p>
                      Your agent can search your library, open evidence, and
                      propose changes. Follow each step here.
                    </p>
                    <div className="assistant-suggestions">
                      {[
                        {
                          icon: Search,
                          title: "Find an answer",
                          prompt: "Help me find information about ",
                        },
                        {
                          icon: FileText,
                          title: "Explore this view",
                          prompt:
                            "What documents are in my current view? Help me understand them.",
                        },
                        {
                          icon: FolderOpen,
                          title: "Organize my library",
                          prompt:
                            "Review the organization of my library and suggest improvements. Ask before making changes.",
                        },
                      ].map((item) => (
                        <button
                          key={item.title}
                          type="button"
                          onClick={() => {
                            setDraft(item.prompt);
                            composer.current?.focus();
                          }}
                        >
                          <item.icon size={16} />
                          <span>{item.title}</span>
                          <ArrowRight size={14} aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </Thread>
              {submitted && (
                <div className="assistant-submitting" role="status">
                  Sending your message…
                </div>
              )}
              <form
                className="assistant-composer"
                onSubmit={(event) => {
                  event.preventDefault();
                  submit();
                }}
              >
                <div className="assistant-input-box">
                  <label htmlFor="assistant-message">
                    Message {session.provider}
                  </label>
                  <textarea
                    id="assistant-message"
                    ref={composer}
                    value={draft}
                    maxLength={32000}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (
                        event.key === "Enter" &&
                        !event.shiftKey &&
                        !event.nativeEvent.isComposing
                      ) {
                        event.preventDefault();
                        submit();
                      }
                    }}
                    rows={2}
                    placeholder="Ask about your library…"
                  />
                  <div className="assistant-compose-actions">
                    <small title="Enter to send · Shift + Enter for a new line">
                      <ShieldCheck size={13} aria-hidden="true" /> Changes require approval
                    </small>
                    {running && (
                      <button
                        type="button"
                        disabled={stopping || !connected}
                        onClick={() => {
                          if (send({ type: "cancel" })) {
                            cancelUI();
                            setStopping(true);
                          }
                        }}
                      >
                        <Square size={12} fill="currentColor" />
                        {stopping ? "Stopping…" : "Stop"}
                      </button>
                    )}
                    <button
                      type="submit"
                      className="assistant-primary"
                      aria-label="Send"
                      title="Send · Enter"
                      disabled={!connected || running || !draft.trim()}
                    >
                      <ArrowUp size={16} />
                    </button>
                  </div>
                </div>
              </form>
            </>
          )}
          {(status || state.error) && (
            <div className="assistant-status" role="status">
              {status || state.error}
              {session && !connected && (
                <button type="button" onClick={reset}>
                  New chat
                </button>
              )}
            </div>
          )}
          </div>
          {canvasShown && !canvasWide && (
            <div
              className="assistant-split"
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize canvas"
              aria-valuemin={minSplit}
              aria-valuenow={chatSplit}
              tabIndex={0}
              title="Drag to resize · double-click to reset"
              onDoubleClick={() => rememberSplit(split(defaultSplit))}
              onPointerDown={(event) => {
                event.preventDefault();
                const handle = event.currentTarget;
                const left = body.current?.getBoundingClientRect().left || 0;
                handle.setPointerCapture(event.pointerId);
                const move = (e: PointerEvent) => split(e.clientX - left);
                const up = (e: PointerEvent) => {
                  handle.removeEventListener("pointermove", move);
                  handle.removeEventListener("pointerup", up);
                  rememberSplit(split(e.clientX - left));
                };
                handle.addEventListener("pointermove", move);
                handle.addEventListener("pointerup", up);
              }}
              onKeyDown={(event) => {
                if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                event.preventDefault();
                event.stopPropagation();
                rememberSplit(split(chatSplit + (event.key === "ArrowRight" ? 40 : -40)));
              }}
            />
          )}
          {canvasShown && (
            <Canvas
              pages={canvas.pages}
              active={canvas.active}
              select={(title) => setCanvas({ ...canvas, active: title })}
              add={placePage}
              wide={canvasWide}
              setWide={setCanvasWide}
              close={(title) => {
                const pages = canvas.pages.filter((item) => item.title !== title);
                setCanvas({ pages, active: pages.at(-1)?.title || "", open: pages.length > 0 });
              }}
            />
          )}
          </div>
          {!full && (
            <div
              className="assistant-resizer"
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize chat"
              aria-valuemin={minWidth}
              aria-valuemax={maxWidth}
              aria-valuenow={width}
              tabIndex={0}
              onPointerDown={(event) => {
                event.preventDefault();
                const handle = event.currentTarget;
                handle.setPointerCapture(event.pointerId);
                const move = (e: PointerEvent) => resize(window.innerWidth - e.clientX);
                const up = (e: PointerEvent) => {
                  handle.removeEventListener("pointermove", move);
                  handle.removeEventListener("pointerup", up);
                  rememberWidth(Math.min(maxWidth, Math.max(minWidth, Math.round(window.innerWidth - e.clientX))));
                };
                handle.addEventListener("pointermove", move);
                handle.addEventListener("pointerup", up);
              }}
              onKeyDown={(event) => {
                if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                event.preventDefault();
                event.stopPropagation();
                const next = Math.min(maxWidth, Math.max(minWidth, width + (event.key === "ArrowLeft" ? 20 : -20)));
                setWidth(next);
                rememberWidth(next);
              }}
            />
          )}
        </aside>
      )}
    </>
  );
}
