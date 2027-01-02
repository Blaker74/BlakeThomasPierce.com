(() => {
  // Edit data-youtube in index.html and the individual song pages.
  // See docs/all-yall-youtube.md, docs/sikeston-youtube.md and docs/nobody-to-somebody-youtube.md.
  const enabledScopes = new Set();
  document.querySelectorAll("a[data-youtube]").forEach((link) => {
    const id = (link.getAttribute("data-youtube") || "").trim();
    const valid = /^[A-Za-z0-9_-]{11}$/.test(id);
    if (valid) {
      link.href = "https://youtu.be/" + id;
      link.hidden = false;
      enabledScopes.add(link.closest("article") || document);
      const container = link.closest("[data-youtube-container]");
      if (container) container.hidden = false;
    } else {
      link.removeAttribute("href");
      link.hidden = true;
    }
  });
  document.querySelectorAll("[data-before-youtube]").forEach((el) => {
    if (enabledScopes.has(el.closest("article") || document)) el.hidden = true;
  });
})();
