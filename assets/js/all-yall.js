(() => {
  // Edit data-youtube in index.html and songs/all-yall/index.html.
  // See docs/all-yall-youtube.md.
  let enabled = false;
  document.querySelectorAll("a[data-youtube]").forEach((link) => {
    const id = (link.getAttribute("data-youtube") || "").trim();
    const valid = /^[A-Za-z0-9_-]{11}$/.test(id);
    if (valid) {
      link.href = "https://youtu.be/" + id;
      link.hidden = false;
      enabled = true;
      const container = link.closest("[data-youtube-container]");
      if (container) container.hidden = false;
    } else {
      link.removeAttribute("href");
      link.hidden = true;
    }
  });
  if (enabled) document.querySelectorAll("[data-before-youtube]").forEach((el) => { el.hidden = true; });
})();
