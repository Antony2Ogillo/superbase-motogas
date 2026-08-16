function normalizeWhatsAppNumber(value) {
  return String(value || '').replace(/\D/g, '');
}

function buildWhatsAppMessage(row) {
  return [
    'Hello MotoGas,',
    '',
    `I would like to confirm order ${row.id}.`,
    '',
    `Product: ${row.quantity} x ${row.brand_name} ${String(row.size).toUpperCase()}`,
    `Type: ${row.type === 'new' ? 'New Cylinder' : 'Refill'}`,
    `Total: KSh ${Number(row.total).toLocaleString('en-KE')}`,
    '',
    'Customer details:',
    `Name: ${row.customer_name}`,
    `Phone: ${row.phone}`,
    '',
    'Delivery details:',
    `Country: ${row.country}`,
    `Region/County: ${row.region}`,
    `Area: ${row.area}`,
    `Address: ${row.address}`,
    '',
    'Please confirm availability and delivery details.'
  ].join('\n');
}

function buildWhatsAppUrl(number, row) {
  const normalized = normalizeWhatsAppNumber(number);
  if (!normalized) return null;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(buildWhatsAppMessage(row))}`;
}

module.exports = { normalizeWhatsAppNumber, buildWhatsAppMessage, buildWhatsAppUrl };
