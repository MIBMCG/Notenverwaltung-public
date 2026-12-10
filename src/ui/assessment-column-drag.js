// Capture on the original child so a tap still activates its native button.
// Only a deliberate horizontal movement turns the gesture into a column move.
export function bindAssessmentColumnDrag(header, source, peers, move) {
  header.classList.add('gradesheet-movable');
  header.title = 'Zum Verschieben ziehen';
  let gesture = null;
  let suppressClick = false;
  const endEvents = ['lostpointercapture', 'pointerup', 'pointercancel'];

  function mark(cells, ...classes) {
    for (const cell of cells) cell.classList.add(...classes);
  }

  function clear(cells) {
    for (const cell of cells) cell.classList.remove('gradesheet-column-source',
      'gradesheet-column-target', 'gradesheet-column-before', 'gradesheet-column-after');
  }

  function start(g) {
    suppressClick = true;
    const table = header.closest('table');
    g.scroller = table.parentNode;
    g.cells = Array.from(table.querySelectorAll('th,td')).filter(cell => cell.dataset.assessmentId);
    g.sourceCells = g.cells.filter(cell => cell.dataset.assessmentId === source.id);
    mark(g.sourceCells, 'gradesheet-column-source');
    const card = document.createElement('div');
    card.className = 'gradesheet-drag-preview';
    card.setAttribute('aria-hidden', 'true');
    const title = document.createElement('strong');
    title.textContent = source.title || 'Leistung';
    card.appendChild(title);
    g.hint = document.createElement('span');
    card.appendChild(g.hint);
    // Keep the preview in the protected view so locking also removes it.
    header.appendChild(card);
    g.card = card;
  }

  function update(g) {
    const hit = document.elementFromPoint(g.x, g.y)?.closest('th');
    const target = hit && hit !== header && hit.parentNode === header.parentNode &&
      hit.dataset.blockId === header.dataset.blockId &&
      peers.find(item => item.id === hit.dataset.assessmentId);
    if (g.hit !== hit || !g.hint.textContent) {
      g.hit = hit;
      clear(g.targetCells);
      g.target = target;
      g.targetCells = [];
      g.card.classList.toggle('is-valid', !!target);
      if (target) {
        const before = peers.indexOf(target) < peers.indexOf(source);
        g.targetCells = g.cells.filter(cell => cell.dataset.assessmentId === target.id);
        mark(g.targetCells, 'gradesheet-column-target', before ? 'gradesheet-column-before' : 'gradesheet-column-after');
        g.hint.textContent = (before ? 'Vor „' : 'Nach „') + (target.title || 'Leistung') + '“ einfügen';
      } else {
        g.hint.textContent = hit === header ? 'Auf eine andere Leistung ziehen' : 'Hier nicht möglich';
      }
    }
    const win = document.defaultView;
    const w = g.card.offsetWidth || 0, h = g.card.offsetHeight || 0;
    g.card.style.left = Math.max(6, Math.min(g.x - w / 2, win.innerWidth - w - 6)) + 'px';
    g.card.style.top = (g.y > h + 22 ? g.y - h - 18 : Math.min(g.y + 24, win.innerHeight - h - 6)) + 'px';
  }

  // Scroll wide tables while the pointer rests near either visible edge.
  function scroll(g) {
    g.frame = 0;
    if (gesture !== g || header.isConnected === false) return;
    const box = g.scroller;
    if (!(box.scrollWidth > box.clientWidth)) return;
    const rect = box.getBoundingClientRect();
    const left = box.querySelector('.gradesheet-student-name')?.getBoundingClientRect().right || rect.left;
    const right = Math.min(rect.right, document.defaultView.innerWidth);
    if (g.y < rect.top || g.y > rect.bottom || g.x < rect.left || g.x > right) return;
    const step = g.x < left + 22 ? -9 : g.x > right - 22 ? 9 : 0;
    const previous = box.scrollLeft;
    if (!step) return;
    box.scrollLeft += step;
    if (box.scrollLeft !== previous) {
      update(g);
      g.frame = document.defaultView.requestAnimationFrame(() => scroll(g));
    }
  }

  function cancel() {
    const g = gesture;
    if (!g) return;
    gesture = null;
    const win = document.defaultView;
    win.removeEventListener('keydown', escape, true);
    win.removeEventListener('blur', cancel);
    for (const type of endEvents) document.removeEventListener(type, detached, true);
    if (g.frame) win.cancelAnimationFrame(g.frame);
    clear(g.sourceCells);
    clear(g.targetCells);
    if (g.card?.parentNode === header) header.removeChild(g.card);
    if (g.owner.hasPointerCapture?.(g.id)) g.owner.releasePointerCapture(g.id);
  }

  // When locking or switching views removes the captured node, the browser
  // dispatches lostpointercapture to the document instead of the old header.
  function detached(event) {
    if (gesture?.id === event.pointerId && !header.isConnected) cancel();
  }

  function escape(event) {
    if (!header.isConnected) return cancel();
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    cancel();
  }

  header.addEventListener('click', event => {
    if (!suppressClick || !event.detail) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  header.addEventListener('dragstart', event => event.preventDefault());
  header.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || gesture) return;
    suppressClick = false;
    event.target.setPointerCapture(event.pointerId);
    gesture = {id:event.pointerId, owner:event.target, origin:event.clientX, startY:event.clientY, sourceCells:[], targetCells:[]};
    document.defaultView.addEventListener('keydown', escape, true);
    document.defaultView.addEventListener('blur', cancel);
    for (const type of endEvents) document.addEventListener(type, detached, true);
  });
  header.addEventListener('pointermove', event => {
    const g = gesture;
    if (!g || event.pointerId !== g.id) return;
    if (!g.card && Math.abs(event.clientX - g.origin) < 7) {
      if (Math.abs(event.clientY - g.startY) >= 7) suppressClick = true;
      return;
    }
    if (!g.card) start(g);
    g.x = event.clientX;
    g.y = event.clientY;
    update(g);
    if (!g.frame) scroll(g);
  });
  for (const type of ['pointercancel','lostpointercapture']) {
    header.addEventListener(type, event => {
      if (gesture?.id === event.pointerId) cancel();
    });
  }
  header.addEventListener('pointerup', event => {
    const g = gesture;
    if (!g || event.pointerId !== g.id) return;
    if (g.card) {
      g.x = event.clientX;
      g.y = event.clientY;
      update(g);
    }
    cancel();
    if (g.target) return move(g.target);
  });
}
