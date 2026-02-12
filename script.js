/*
  Populate the components caption below the image using the provided
  component names so the UI reflects the files you gave.
*/
console.log("JavaScript is loaded and running.");

const components = [
  "components-gnvXLQkl",
  "root-DLD8UkLY",
  "site-Xm_IvsS4",
  "components-gnvXLQkl",
  "components"
];

function renderComponentsList() {
  const container = document.getElementById("components-list");
  if (!container) return;
  container.innerHTML = components
    .map((c, i) => `<span class="chip" title="${c}">${c}</span>`)
    .join(" ");
}

document.addEventListener("DOMContentLoaded", renderComponentsList);