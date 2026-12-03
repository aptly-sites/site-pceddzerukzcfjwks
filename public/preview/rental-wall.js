(async function () {
  const panel = document.querySelector('.rental-panel');
  const wall = panel.querySelector('.rental-wall');
  try {
    const response = await fetch('https://app.getaptly.com/api/portal/listings/PcedDzeRuKZCfJwkS');
    if (!response.ok) return;
    const {data} = await response.json();
    // Show one view of every home before using additional listing photos.
    const listings = data.filter(home => home.publishedForRent !== false).map(home => ({
      photos: [...new Set([...(home.photo || []), ...(home.marketingFiles || [])])].filter(url => /^https:\/\//.test(url)),
      address: home.address?.address || home.name,
      city: home.address?.city || ''
    }));
    const homes = [];
    for (let view = 0; view < 4; view++) {
      for (const listing of listings) {
        if (listing.photos[view]) homes.push({...listing, src:listing.photos[view]});
      }
    }
    if (!homes.length) return;
    function face(home) {
      const figure = document.createElement('figure');
      const image = new Image();
      image.loading='lazy';
      setRentalPhoto(image,home.src,480);
      image.alt = home.address;
      const caption = document.createElement('figcaption');
      caption.textContent = home.city;
      figure.append(image, caption);
      return figure;
    }
    const tiles = homes.slice(0, 10).map(home => {
      const tile = document.createElement('div');
      tile.append(face(home));
      wall.append(tile);
      return tile;
    });
    panel.classList.add('has-homes');
    if (homes.length <= tiles.length) return;
    let next = tiles.length, index = 0, visible = false, timer;
    const reduced = (window.hhMotionPreference || matchMedia('(prefers-reduced-motion:reduce)'));
    let loading = false;
    async function advance() {
      if (loading) return;
      const tile = tiles[index++ % tiles.length];
      const replacement = face(homes[next++ % homes.length]);
      loading = true;
      try {
        await replacement.querySelector('img').decode();
      } catch {
        return;
      } finally {
        loading = false;
      }
      if (!visible || document.hidden || reduced.matches) return;
      replacement.className = 'incoming';
      tile.append(replacement);
      tile.classList.add('turning');
      setTimeout(() => {
        tile.firstElementChild.remove();
        replacement.className = '';
        tile.classList.remove('turning');
      }, 760);
    }
    function schedule() {
      clearInterval(timer);
      if (visible && !document.hidden && !reduced.matches) timer = setInterval(advance, 2900);
    }
    new IntersectionObserver(([entry]) => {visible = entry.isIntersecting; schedule();}).observe(wall);
    reduced.addEventListener('change', schedule);
    document.addEventListener('visibilitychange', schedule);
  } catch {
    // The browse link remains available if the feed cannot be loaded.
  }
})();
