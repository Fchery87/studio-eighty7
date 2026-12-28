// Run in a fresh, isolated Vite browser page with synthetic CMS services loaded:
// await (await import('/tests/services.browser.mjs')).checkConfirmedBooking()
export async function checkConfirmedBooking() {
  const row = document.querySelector('#services li button');
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
  const waitFor = async (condition, message) => {
    for (let i = 0; i < 60; i++) {
      await frame();
      if (condition()) return;
    }
    throw new Error(message);
  };

  const originalFetch = window.fetch;
  let confirmations = 0;
  window.fetch = async url => {
    if (url !== '/api/contact') throw new Error('Unexpected fetch during confirmation test');
    confirmations++;
    return Response.json({ success: true });
  };
  try {
    row.click();
    await waitFor(() => document.activeElement.matches('#book input:checked'), 'Missing initial focus');
    const title = document.activeElement.value;
    const form = document.querySelector('#book form');
    for (const [name, value] of Object.entries({ name: 'Test', email: 'test@example.invalid', message: 'Fixture only' })) {
      const field = form.elements.namedItem(name);
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value').set.call(field, value);
      field.dispatchEvent(new Event('input', { bubbles: true }));
    }
    await frame();
    form.requestSubmit();
    const confirmed = () => document.querySelector('#book h3')?.textContent === 'Request sent';
    await waitFor(confirmed, 'Missing synthetic confirmation');
    row.focus();
    await frame();
    if (!confirmed()) throw new Error('Confirmation dismissed without activation');
    row.click();
    await waitFor(() => document.activeElement.matches('#book input:checked') && document.activeElement.value === title,
      'Service activation did not restore focus after confirmation');
    if (confirmations !== 1) throw new Error('Service activation submitted again');
  } finally {
    window.fetch = originalFetch;
  }
}
