import {aptly, clean, escape, fieldKey, fieldsFrom, findField, selectValue} from '../_lib/owner-leads.js';
import {publishedRentals} from '../_lib/rental-feed.js';

const board = '4rjJ6zaCihWrwbahi';
const boardPath = '/api/board/' + board;
const unavailable = 'Your message could not be sent. Please call leasing for help.';

function reply(message, status = 200) {
  return Response.json({message}, {
    status,
    headers: {'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'}
  });
}

export async function onRequestPost({request, env}) {
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) {
    return reply('Please submit the contact form from the listing page.', 415);
  }
  const origin = new URL(request.url).origin;
  const requestOrigin = request.headers.get('Origin');
  if (requestOrigin && requestOrigin !== origin) return reply('Please submit from our website.', 403);

  if (Number(request.headers.get('Content-Length')) > 20000) return reply('Request too large.', 413);
  let body;
  try {
    const raw = await request.text();
    if (raw.length > 20000) return reply('Request too large.', 413);
    body = JSON.parse(raw);
  } catch {
    return reply('Please check the contact form and try again.', 400);
  }
  if (clean(body?.website)) return reply('Your message has been sent to leasing.');

  const name = clean(body?.name, 140);
  const email = clean(body?.email, 180).toLowerCase();
  const phone = clean(body?.phone, 40);
  const message = typeof body?.message === 'string' ? body.message.trim().slice(0, 3000) : '';
  const listingId = clean(body?.listingId, 100);
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message || !/^[a-z\d_-]+$/i.test(listingId)) {
    return reply('Please enter your name, email and message.', 400);
  }
  if (phone && (!/^\+?[\d\s().-]{7,40}$/.test(phone) || phone.replace(/\D/g, '').length < 7)) {
    return reply('Please enter a valid phone number or leave it blank.', 400);
  }
  const token = env.APTLY_API_TOKEN || env.APTLY_API_KEY;
  if (!token) return reply(unavailable, 503);

  try {
    const homes = await publishedRentals();
    const home = homes.find(listing => listing._id === listingId);
    if (!home) return reply('This listing is no longer available. Please browse our current rentals.', 404);

    const [schema, configuration] = await Promise.all([
      aptly('/api/schema/' + board, token),
      aptly(boardPath + '/configuration', token)
    ]);
    const fields = fieldsFrom(schema, configuration);
    const contactField = findField(fields, [
      'Renter Lead', 'Renter Prospect', 'Prospective Tenant', 'Renter', 'Renters',
      'Applicant', 'Applicants', 'Tenant', 'Tenants', 'Resident', 'Residents', 'Contact', 'Contacts'
    ], ['person', 'persons']);
    const notesField = findField(fields, ['Description', 'Lead Description', 'Inquiry Details', 'Notes']);
    const phoneField = findField(fields, ['Phone Number', 'Phone', 'Mobile Phone']);
    if (!notesField) throw new Error('Renter Leads is missing a notes field.');
    if (phoneField?.optional === false && !phone) {
      return reply('Please enter a phone number so leasing can follow up.', 422);
    }

    const address = clean(home.address?.formattedAddress || home.address?.address, 280);
    const property = address || clean(home.marketingName || home.name, 280) || 'Rental listing';
    const listingUrl = new URL('/rentals/home', origin);
    listingUrl.searchParams.set('id', listingId);
    const notes = [
      'WEBSITE RENTAL INQUIRY', '', 'Listing: ' + property, 'URL: ' + listingUrl.href,
      '', 'Name: ' + name, 'Email: ' + email, 'Phone: ' + (phone || 'Not provided'),
      '', 'Message:', message
    ].join('\n');
    const card = {name: (name + ' – ' + property).slice(0, 250)};
    card[fieldKey(notesField)] = notesField.type === 'rich-text'
      ? '<p>' + escape(notes).replace(/\r?\n/g, '<br>') + '</p>'
      : notes;

    const addressField = findField(fields, ['Rental Property Address', 'Property Address', 'Address']);
    if (address && addressField) {
      card[fieldKey(addressField)] = addressField.type === 'address'
        ? {address: clean(home.address?.address, 280) || address, formattedAddress: address}
        : address;
    }
    const sourceField = findField(fields, ['Source', 'Lead Source']);
    const stageField = findField(fields, ['Stage', 'Lead Stage'], ['stageselect']);
    const source = sourceField && selectValue(sourceField, 'Website');
    const stage = stageField && (selectValue(stageField, 'New Leads') ??
      selectValue(stageField, 'New Lead') ?? selectValue(stageField, 'New'));
    if (source) card[fieldKey(sourceField)] = source;
    if (stage) card[fieldKey(stageField)] = stage;
    const emailField = findField(fields, ['Email', 'Email Address']);
    if (emailField) card[fieldKey(emailField)] = emailField.type === 'emails' ? [email] : email;
    if (phoneField && phone) {
      card[fieldKey(phoneField)] = phoneField.type === 'phones' ? [{number: phone, type: 'mobile'}] : phone;
    }

    if (contactField) {
      const [firstname, ...rest] = name.split(' ');
      const result = await aptly('/api/contacts', token, {
        method: 'POST',
        body: JSON.stringify({
          firstname, lastname: rest.join(' '), email, contactType: 'Tenant',
          ...(phone ? {phone: [{number: phone, type: 'mobile'}]} : {})
        })
      });
      const id = (result.data ?? result)?._id;
      if (!id) throw new Error('Missing contact confirmation.');
      card[fieldKey(contactField)] = contactField.type === 'persons' ? [{_id: id}] : {_id: id};
    }
    const created = await aptly(boardPath, token, {method: 'POST', body: JSON.stringify(card)});
    if (!(created.data ?? created)?._id) throw new Error('Missing renter lead confirmation.');
    return reply('Your message has been sent to leasing.');
  } catch (error) {
    console.error('Renter lead submission failed:', error instanceof Error ? error.message : 'Unknown upstream error');
    return reply(unavailable, 503);
  }
}
