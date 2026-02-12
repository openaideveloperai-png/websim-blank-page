const SOURCE_URL = "/components";

function setLoaderText(t) {
  const loader = document.getElementById("loader");
  if (loader) loader.textContent = t;
}

async function fetchAndHandle(url) {
  const app = document.getElementById("app");
  setLoaderText("Loading components…");
  try {
    const res = await fetch(url, { mode: "cors" });
    if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);

    const contentType = res.headers.get("content-type") || "";
    // If HTML, inject as before
    if (contentType.includes("text/html")) {
      const text = await res.text();
      const parser = new DOMParser();
      const doc = parser.parseFromString(text, "text/html");

      // Inject styles
      Array.from(doc.querySelectorAll("link[rel=stylesheet], style")).forEach((node) =>
        document.head.appendChild(node.cloneNode(true))
      );

      // Inject body content
      app.innerHTML = doc.body.innerHTML || text;

      // Execute scripts sequentially (preserve order)
      const scripts = Array.from(doc.querySelectorAll("script"));
      for (const s of scripts) {
        if (s.src) {
          await new Promise((resolve, reject) => {
            const sc = document.createElement("script");
            sc.src = s.src;
            sc.crossOrigin = s.crossOrigin || null;
            sc.onload = resolve;
            sc.onerror = reject;
            document.body.appendChild(sc);
          });
        } else {
          const sc = document.createElement("script");
          sc.textContent = s.textContent;
          document.body.appendChild(sc);
        }
      }

      const loader = document.getElementById("loader");
      if (loader && loader.parentNode) loader.remove();
      console.log("Injected HTML from", url);
      return;
    }

    // If JS module, load and execute as an ES module blob so local imports work
    if (contentType.includes("javascript") || contentType.includes("ecmascript") || url.endsWith(".js")) {
      const jsText = await res.text();
      // Create a blob -> objectURL and import it as a module
      const blob = new Blob([jsText], { type: "text/javascript" });
      const moduleUrl = URL.createObjectURL(blob);
      try {
        // dynamic import of module
        const mod = await import(moduleUrl);
        // If the module exports a default function/component that wants to mount, try calling it.
        // We support a few conventions:
        // - default is a function that returns HTML string -> inject
        // - default is a string -> inject
        // - default is a function that takes (root) and mounts -> call it
        const def = mod && mod.default;
        if (typeof def === "string") {
          app.innerHTML = def;
        } else if (typeof def === "function") {
          // If function returns a string, inject it; otherwise call with root element
          const result = def();
          if (typeof result === "string") app.innerHTML = result;
          else if (result instanceof Node) {
            app.innerHTML = "";
            app.appendChild(result);
          } else {
            // give module a chance to mount by passing root
            try { await def(app); } catch(e){ /* ignore */ }
          }
        } else if (mod && mod.mount && typeof mod.mount === "function") {
          await mod.mount(app);
        } else {
          // fallback: show raw module info
          app.innerHTML = `<pre style="white-space:pre-wrap;font-size:12px">Module loaded: ${Object.keys(mod).join(", ")}</pre>`;
        }
      } finally {
        URL.revokeObjectURL(moduleUrl);
      }
      const loader = document.getElementById("loader");
      if (loader && loader.parentNode) loader.remove();
      console.log("Executed JS module from", url);
      return;
    }

    // For other content types, display as text
    const txt = await res.text();
    app.innerHTML = `<pre style="white-space:pre-wrap;font-size:12px">${escapeHtml(txt)}</pre>`;
    const loader = document.getElementById("loader");
    if (loader && loader.parentNode) loader.remove();
  } catch (err) {
    console.error(err);
    setLoaderText("Unable to load components. See console for details.");
    const fallback = document.createElement("div");
    fallback.style.marginTop = "12px";
    fallback.innerHTML = `<a href="${url}" target="_blank" rel="noopener">Open components in a new tab</a>`;
    document.getElementById("app").appendChild(fallback);
  }
}

function escapeHtml(s) {
  return (s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

window.addEventListener("DOMContentLoaded", () => {
  fetchAndHandle(SOURCE_URL);
});