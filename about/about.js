const brushPoints = [
  [-26, 167], [40, 130], [111, 100], [184, 89], [256, 93], [315, 113],
  [355, 146], [355, 182], [319, 217], [251, 240], [176, 270], [120, 306],
  [98, 352], [116, 396], [162, 431], [229, 448], [296, 440], [351, 410],
  [393, 361], [423, 301],
];
const reducedMotion = (window.hhMotionPreference || matchMedia('(prefers-reduced-motion: reduce)'));

function installPortraitReveal(card, index) {
  const canvas = card.querySelector('canvas');
  const context = canvas.getContext('2d');
  const photo = card.querySelector('.clear-portrait');
  const pixelPhoto = card.querySelector('.pixel-portrait');
  const {width, height} = canvas;
  const stroke = new Path2D();
  let length = 0;

  for (const [step, [x, y]] of brushPoints.entries()) {
    const brushX = index % 2 ? width - x : x;
    if (step === 0) {
      stroke.moveTo(brushX, y);
    } else {
      const [previousX, previousY] = brushPoints[step - 1];
      length += Math.hypot(x - previousX, y - previousY);
      stroke.lineTo(brushX, y);
    }
  }

  let hovered = false;
  let open = false;
  let head = 0;
  let tail = 0;
  let frame;

  function paint() {
    context.clearRect(0, 0, width, height);
    if (head - tail < .01 || !photo.naturalWidth) return;

    const visible = head - tail;
    context.save();
    context.strokeStyle = '#fff';
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.lineWidth = 16 + 164 * Math.min(1, visible / 72);
    context.setLineDash([visible, length + 1]);
    context.lineDashOffset = -tail;
    context.stroke(stroke);
    context.globalCompositeOperation = 'source-in';
    context.drawImage(photo, 0, 0, width, height);

    if (!reducedMotion.matches && pixelPhoto.naturalWidth && head < length * .55) {
      context.globalCompositeOperation = 'source-atop';
      context.globalAlpha = .65 * (1 - head / (length * .55));
      context.imageSmoothingEnabled = false;
      context.drawImage(pixelPhoto, 0, 0, width, height);
    }
    context.restore();
  }

  function update() {
    const show = hovered || card.matches(':focus-visible, [aria-pressed="true"]');
    if (show === open) return;
    open = show;
    cancelAnimationFrame(frame);

    if (reducedMotion.matches) {
      head = open ? length : 0;
      tail = 0;
      paint();
      return;
    }

    if (open && head - tail < .01) head = tail = 0;
    const startHead = head;
    const startTail = tail;
    const targetHead = open ? length : head;
    const targetTail = open ? 0 : head;
    const start = performance.now();

    function animate(now) {
      const progress = Math.min(1, (now - start) / 560);
      const eased = 1 - (1 - progress) ** 3;
      head = startHead + (targetHead - startHead) * eased;
      tail = startTail + (targetTail - startTail) * eased;
      paint();
      if (progress < 1) frame = requestAnimationFrame(animate);
    }

    frame = requestAnimationFrame(animate);
  }

  reducedMotion.addEventListener('change', () => {
    if (!reducedMotion.matches) return;
    cancelAnimationFrame(frame);
    head = open ? length : 0;
    tail = 0;
    paint();
  });
  photo.addEventListener('load', paint);
  card.parentElement.addEventListener('pointerenter', event => {
    if (event.pointerType === 'touch') return;
    hovered = true;
    update();
  });
  card.parentElement.addEventListener('pointerleave', () => {
    hovered = false;
    update();
  });
  card.addEventListener('focus', update);
  card.addEventListener('blur', () => requestAnimationFrame(update));
  card.addEventListener('click', () => {
    card.setAttribute('aria-pressed', String(card.getAttribute('aria-pressed') !== 'true'));
    update();
  });
}

document.querySelectorAll('.team-card').forEach(installPortraitReveal);
