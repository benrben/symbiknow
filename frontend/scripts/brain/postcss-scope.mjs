/**
 * Puts every rule of the brain stylesheet under one root class, so the sheet cannot reach the host page:
 *  - :root / html / body become the root element; `*` becomes the root and everything under it;
 *  - the original app's theme switch (:root[data-theme=light]) becomes the host's: light unless <html class="dark">;
 *  - keyframe names get a prefix (they are global in CSS);
 *  - rules for screens the package leaves out are dropped.
 * The output stays unlayered, so a host's Tailwind preflight (in @layer base) never beats it.
 */
export default function scope({ root = ".brain-root", prefix = "brain-", dropClasses = new Set(), dropPattern = null, include = () => true } = {}) {
  const lightHost = ":where(html:not(.dark))";
  const darkHost = ":where(html.dark)";
  const keyframes = new Set();
  let active = true;

  function transformSelector(selector) {
    let s = selector.trim();
    if (!s) return s;
    if (s.startsWith(root)) return s;
    // The original app's theme switch, in the host's terms.
    s = s
      .replace(/:root:not\(\[data-theme=["']?light["']?\]\)/g, darkHost)
      .replace(/:root\[data-theme=["']?light["']?\]/g, lightHost)
      .replace(/:root\[data-theme=["']?dark["']?\]/g, darkHost)
      .replace(/html\[data-theme=["']?light["']?\]/g, lightHost)
      .replace(/html\[data-theme=["']?dark["']?\]/g, darkHost);
    // :root or html or body standing alone as the first compound selector.
    const m = /^(:where\(html(?::not\(\.dark\)|\.dark)\)|:root|html|body)(.*)$/.exec(s);
    if (m) {
      const [, head, rest] = m;
      const host = head === ":root" || head === "html" || head === "body" ? "" : head;
      if (!host) {
        if (!rest.trim()) return root;
        if (/^[\s>+~]/.test(rest)) return `${root}${rest.startsWith(" ") ? rest : " " + rest}`;
        return `${root}${rest}`;
      }
      // host condition + (possibly) descendant body
      const tail = rest.trim().replace(/^(body|html|:root)\b/, "").trim();
      return tail ? `${host} ${root} ${tail}` : `${host} ${root}`;
    }
    if (s === "*") return `${root}, ${root} *`;
    if (s.startsWith("*")) return `${root}${s.slice(1)}, ${root} ${s}`;
    if (s.startsWith("::")) return `${root} ${s}`;
    return `${root} ${s}`;
  }
  const dropped = (selector) => {
    if (dropPattern) for (const m of selector.matchAll(/\.([\w-]+)/g)) if (dropPattern.test(m[1])) return true;
    for (const cls of dropClasses) if (selector.includes("." + cls) && new RegExp("\\." + cls.replace(/[-\\^$*+?.()|[\]{}]/g, "\\$&") + "(?![\\w-])").test(selector)) return true;
    return false;
  };

  return {
    postcssPlugin: "brain-scope",
    prepare() {
      return {
        Once(css, { result }) {
          active = include(result.opts.from || "");
          css.walkAtRules(/keyframes$/, (rule) => { keyframes.add(rule.params); });
        },
        OnceExit(css) {
          if (!active) return;
          css.walkAtRules(/keyframes$/, (rule) => {
            if (!rule.params.startsWith(prefix)) rule.params = prefix + rule.params;
            if (rule.parent && rule.parent.type === "atrule" && /keyframes$/.test(rule.parent.name)) return;
          });
          css.walkDecls(/^(animation|animation-name)$/, (decl) => {
            decl.value = decl.value.replace(/(^|[\s,])([A-Za-z_][\w-]*)(?=[\s,;]|$)/g, (all, lead, name) =>
              keyframes.has(name) ? `${lead}${prefix}${name}` : all);
          });
          const inKeyframes = (node) => { for (let p = node.parent; p; p = p.parent) if (p.type === "atrule" && /keyframes$/.test(p.name)) return true; return false; };
          css.walkRules((rule) => {
            if (inKeyframes(rule)) return;
            const parts = rule.selectors.filter((sel) => !dropped(sel));
            if (!parts.length) { rule.remove(); return; }
            rule.selectors = [...new Set(parts.flatMap((sel) => transformSelector(sel).split(/,\s*(?![^(]*\))/)))];
          });
          // Empty at-rules left behind by dropped rules.
          css.walkAtRules((at) => { if (/^(media|supports|container)$/.test(at.name) && at.nodes && !at.nodes.length) at.remove(); });
        },
      };
    },
  };
}
export const postcss = true;
