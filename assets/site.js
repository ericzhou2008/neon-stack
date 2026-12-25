(() => {
  const fab = document.getElementById('fab');
  const side = document.getElementById('side');
  if (!fab || !side) return;

  const mq = window.matchMedia('(max-width:1100px)');

  // Build mobile drawer chrome once
  const title = side.querySelector('.t');
  if (title && !side.querySelector('.side-close')) {
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'side-close';
    closeBtn.setAttribute('aria-label', '关闭目录');
    closeBtn.textContent = '×';
    title.appendChild(closeBtn);

    const body = document.createElement('div');
    body.className = 'side-body';
    const move = [];
    for (const node of Array.from(side.childNodes)) {
      if (node === title) continue;
      move.push(node);
    }
    move.forEach((n) => body.appendChild(n));
    side.appendChild(body);
  }

  let scrim = document.querySelector('.nav-scrim');
  if (!scrim) {
    scrim = document.createElement('div');
    scrim.className = 'nav-scrim';
    scrim.setAttribute('aria-hidden', 'true');
    document.body.appendChild(scrim);
  }

  const setOpen = (open) => {
    side.classList.toggle('open', open);
    document.body.classList.toggle('nav-open', open && mq.matches);
    fab.setAttribute('aria-expanded', open ? 'true' : 'false');
    scrim.setAttribute('aria-hidden', open ? 'false' : 'true');
  };

  const close = () => setOpen(false);
  const toggle = () => setOpen(!side.classList.contains('open'));

  fab.setAttribute('aria-controls', 'side');
  fab.setAttribute('aria-expanded', 'false');
  fab.addEventListener('click', toggle);
  scrim.addEventListener('click', close);
  side.querySelector('.side-close')?.addEventListener('click', close);

  side.querySelectorAll('a').forEach((a) => {
    a.addEventListener('click', () => {
      if (mq.matches) close();
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
  });

  const onMq = () => {
    if (!mq.matches) close();
  };
  if (mq.addEventListener) mq.addEventListener('change', onMq);
  else mq.addListener(onMq);
})();
