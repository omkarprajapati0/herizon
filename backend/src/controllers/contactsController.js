import { repo } from '../services/repository.js';
import { dispatch } from '../services/notifier.js';
import { bad, isString, isPhone } from '../middleware/validate.js';

export async function listContacts(req, res) {
  return res.json({ contacts: await repo.listContacts(req.userId) });
}

export async function createContact(req, res) {
  const b = req.body || {};
  if (!isString(b.contactName)) return bad(res, 'contactName is required');
  if (!isPhone(b.phone)) return bad(res, 'phone must be 7-15 digits, optional leading +');
  const contact = await repo.addContact(req.userId, {
    contact_name: b.contactName.trim(),
    phone: b.phone.trim(),
    relationship: isString(b.relationship) ? b.relationship.trim() : 'Friend',
    is_primary: Boolean(b.isPrimary),
  });
  return res.status(201).json({ contact });
}

export async function updateContact(req, res) {
  const b = req.body || {};
  const patch = {};
  if (b.contactName !== undefined) {
    if (!isString(b.contactName)) return bad(res, 'contactName must be a non-empty string');
    patch.contact_name = b.contactName.trim();
  }
  if (b.phone !== undefined) {
    if (!isPhone(b.phone)) return bad(res, 'phone must be 7-15 digits, optional leading +');
    patch.phone = b.phone.trim();
  }
  if (b.relationship !== undefined) patch.relationship = String(b.relationship).trim() || 'Friend';
  if (b.isPrimary !== undefined) patch.is_primary = Boolean(b.isPrimary);
  const contact = await repo.updateContact(req.userId, req.params.id, patch);
  if (!contact) return res.status(404).json({ error: 'contact not found' });
  return res.json({ contact });
}

export async function deleteContact(req, res) {
  const ok = await repo.deleteContact(req.userId, req.params.id);
  if (!ok) return res.status(404).json({ error: 'contact not found' });
  return res.json({ deleted: true });
}

export async function sendTestNotification(req, res) {
  const contactId = req.params.id;
  const contacts = await repo.listContacts(req.userId);
  const contact = contacts.find((c) => c.id === contactId);
  if (!contact) return res.status(404).json({ error: 'contact not found' });
  const results = await dispatch(req.userId, [contact], {
    type: 'test',
    message: 'HERIZON test notification: this guardian contact is correctly configured.',
    channel: 'sms',
  });
  return res.json({ results });
}
