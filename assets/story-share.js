(() => {
  const box = document.querySelector('.story-share');
  if (!box) return;
  const button = box.querySelector('button');
  const status = box.querySelector('[role=status]');
  const input = box.querySelector('input');
  const link = document.querySelector('link[rel=canonical]');
  const url = link && new URL(link.href).origin === location.origin ? link.href : location.origin + location.pathname;
  const title = (document.querySelector('h1')?.textContent.trim() || 'Song story') + ' | Blake Thomas Pierce';
  box.hidden = false;
  button.addEventListener('click', async () => {
    status.textContent = '';
    input.hidden = true;
    if (navigator.share) {
      try { await navigator.share({title,url}); return; }
      catch (error) { if (error.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(url); status.textContent = 'Story link copied.'; }
    catch {
      input.value = url;
      input.hidden = false;
      input.focus();
      input.select();
      status.textContent = 'Copy the selected story link.';
    }
  });
})();