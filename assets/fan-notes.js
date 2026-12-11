(() => {
  const endpoint = 'https://bncqcdlzmawlmfworalq.supabase.co/rest/v1/rpc/btp_submit_fan_note';
  const publicKey = 'sb_publishable_yz-vrCD_has1enE2Zh5qyQ_IAz7gk80';
  for (const form of document.querySelectorAll('.fan-note form[data-note-topic]')) {
    const button = form.querySelector('button');
    const status = form.querySelector('.fan-note-status');
    let lastDraft, lastAttempt;
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (button.disabled) return;
      const sender = form.elements.sender.value.trim();
      const message = form.elements.message.value.trim();
      const company = form.elements.company.value;
      if (!sender || !message) {
        status.textContent = 'Please add your name and a note.';
        form.elements[sender ? 'message' : 'sender'].focus();
        return;
      }
      const draft = JSON.stringify([sender, message, company]);
      if (draft !== lastDraft) {
        lastDraft = draft;
        lastAttempt = crypto.randomUUID();
      }
      button.disabled = true;
      form.setAttribute('aria-busy', 'true');
      status.textContent = 'Sending your note…';
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { apikey: publicKey, 'Content-Type': 'application/json' },
          credentials: 'omit',
          signal: controller.signal,
          body: JSON.stringify({ note_id: lastAttempt, note_topic: form.dataset.noteTopic, sender, message, company })
        });
        const result = res.ok ? await res.json() : null;
        if (result === 'received') {
          status.textContent = 'Thanks! Your note was sent to Blake.';
          if (form.elements.message.value.trim() === message) form.elements.message.value = '';
        } else if (result === 'slow_down') {
          status.textContent = 'Too many notes were sent recently. Give it a little time before trying again.';
        } else if (result === 'invalid') {
          status.textContent = 'Check your name and note, then try again.';
        } else {
          throw new Error('No confirmation');
        }
      } catch {
        status.textContent = 'We couldn’t confirm your note was sent. Your text is still here; please try again.';
      } finally {
        clearTimeout(timeout);
        form.removeAttribute('aria-busy');
        button.disabled = false;
      }
    });
    button.disabled = false;
  }
})();
