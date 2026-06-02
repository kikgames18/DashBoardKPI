// Shared validation helpers for data routes

export const CUSTOMER_TYPES = new Set(['individual', 'business', 'vip']);

export function normalizeText(value) {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed || null;
}

export function normalizePhone(phone) {
  return String(phone || '').replace(/\D/g, '');
}

export function toPositiveNumber(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return null;
  }
  return parsed;
}

export function toNullableNumber(value) {
  if (value === undefined || value === null || value === '') {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function parseJsonObject(value, fallback = {}) {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }
  if (typeof value === 'object' && !Array.isArray(value)) {
    return value;
  }
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed;
      }
    } catch (error) {
      return fallback;
    }
  }
  return fallback;
}

export async function getCustomerById(client, customerId) {
  if (!customerId) {
    return null;
  }
  const result = await client.query('SELECT * FROM customers WHERE id = $1', [customerId]);
  return result.rows[0] || null;
}

export async function upsertCustomer(
  client,
  { customerId, fullName, phone, email, customerType, notes },
) {
  const normalizedName = normalizeText(fullName);
  const normalizedPhoneValue = normalizeText(phone);
  const normalizedEmail = normalizeText(email);
  const normalizedNotes = normalizeText(notes);
  const type = CUSTOMER_TYPES.has(customerType) ? customerType : 'individual';

  if (!normalizedName || !normalizedPhoneValue) {
    throw new Error('Customer full name and phone are required');
  }

  if (customerId) {
    const existingById = await getCustomerById(client, customerId);
    if (!existingById) {
      throw new Error('Customer not found');
    }

    const updateResult = await client.query(
      `UPDATE customers
       SET full_name = $1,
           phone = $2,
           email = $3,
           customer_type = $4,
           notes = $5,
           updated_at = now()
       WHERE id = $6
       RETURNING *`,
      [normalizedName, normalizedPhoneValue, normalizedEmail, type, normalizedNotes, customerId],
    );

    return updateResult.rows[0];
  }

  const existingResult = await client.query(
    'SELECT id FROM customers WHERE full_name = $1 AND phone = $2',
    [normalizedName, normalizedPhoneValue],
  );

  if (existingResult.rows.length > 0) {
    const updateResult = await client.query(
      `UPDATE customers
       SET email = $1,
           customer_type = $2,
           notes = $3,
           updated_at = now()
       WHERE id = $4
       RETURNING *`,
      [normalizedEmail, type, normalizedNotes, existingResult.rows[0].id],
    );
    return updateResult.rows[0];
  }

  const insertResult = await client.query(
    `INSERT INTO customers (full_name, phone, email, customer_type, notes)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [normalizedName, normalizedPhoneValue, normalizedEmail, type, normalizedNotes],
  );

  return insertResult.rows[0];
}
