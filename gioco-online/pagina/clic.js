// A double click counts as one click. Its second click would land on whatever the first one has just brought up (a
// card, a button, a window), so it goes nowhere. A single click is never touched. Where clicking the same thing twice
// means two things (taking two copies of a card), that button says so with data-piu-volte.
addEventListener('click', (e) => {
  if (e.detail < 2 || e.target.closest?.('[data-piu-volte]')) return;
  e.preventDefault();
  e.stopImmediatePropagation();
}, true);
