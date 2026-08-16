const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeWhatsAppNumber, buildWhatsAppMessage, buildWhatsAppUrl } = require('../lib/whatsapp');

test('normalizes a Kenyan WhatsApp number', () => {
  assert.equal(normalizeWhatsAppNumber('+254 712 345 678'), '254712345678');
  assert.equal(normalizeWhatsAppNumber('0712 345 678'), '0712345678');
});

test('returns null when WhatsApp destination is missing', () => {
  assert.equal(buildWhatsAppUrl('', { id:'MG-1' }), null);
});

test('builds an encoded WhatsApp URL with order details', () => {
  const row = { id:'MG-ABC', quantity:2, brand_name:'ProGas', size:'13kg', type:'refill', total:4900, customer_name:'Jane Doe', phone:'254712345678', country:'Kenya', region:'Nairobi County', area:'Kilimani', address:'House B4' };
  const url = buildWhatsAppUrl('+254712345678', row);
  assert.match(url, /^https:\/\/wa\.me\/254712345678\?text=/);
  assert.match(decodeURIComponent(url), /MG-ABC/);
  assert.match(decodeURIComponent(url), /Nairobi County/);
  assert.match(buildWhatsAppMessage(row), /Please confirm availability/);
});
