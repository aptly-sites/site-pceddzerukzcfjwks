const feed = 'https://app.getaptly.com/api/portal/listings/PcedDzeRuKZCfJwkS';

export async function publishedRentals() {
  const response = await fetch(feed, {
    signal: AbortSignal.timeout(5000),
    cf: {cacheTtl: 120}
  });
  if (!response.ok) throw new Error('Rental inventory is unavailable.');
  const payload = await response.json();
  return payload.data.filter(home => home._id && home.publishedForRent !== false);
}
