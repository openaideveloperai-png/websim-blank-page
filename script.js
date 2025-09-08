const SOURCE_URL = "https://websim.com/components";

async function fetchAndInject(url) {
  const app = document.getElementById("app");
  const loader = document.getElementById("loader");
  try {
    const res = await fetch(url, { mode: "cors" });
    if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);
    const text = await res.text();

    // Create a temporary container to parse fetched HTML
    const parser = new DOMParser();
    const doc = parser.parseFromString(text, "text/html");

    // Inject styles from the fetched page
    const styleNodes = Array.from(doc.querySelectorAll("link[rel=stylesheet], style"));
    styleNodes.forEach((node) => {
      // Clone and append to head to avoid removing from parsed doc
      document.head.appendChild(node.cloneNode(true));
    });

    // Inject scripts from fetched page (non-blocking, executed in order)
    const scriptNodes = Array.from(doc.querySelectorAll("script"));
    const bodyContent = doc.body.innerHTML || text;

    // Replace app content with fetched body content
    app.innerHTML = bodyContent;

    // Append and execute scripts sequentially
    for (const s of scriptNodes) {
      const newScript = document.createElement("script");
      if (s.src) {
        newScript.src = s.src;
        // preserve CORS behavior
        newScript.crossOrigin = s.crossOrigin || null;
        await new Promise((resolve, reject) => {
          newScript.onload = resolve;
          newScript.onerror = reject;
          document.body.appendChild(newScript);
        });
      } else {
        newScript.textContent = s.textContent;
        document.body.appendChild(newScript);
      }
    }

    // Remove loader if present
    if (loader && loader.parentNode) loader.remove();
    console.log("Injected content from", url);
  } catch (err) {
    console.error(err);
    if (loader) loader.textContent = "Unable to load components. See console for details.";
    // Show a simple link fallback
    const fallback = document.createElement("div");
    fallback.style.marginTop = "12px";
    fallback.innerHTML = `<a href="${url}" target="_blank" rel="noopener">Open components in a new tab</a>`;
    app.appendChild(fallback);
  }
}

window.addEventListener("DOMContentLoaded", () => {
  fetchAndInject(SOURCE_URL);
});