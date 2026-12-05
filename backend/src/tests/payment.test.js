const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Payment } = require('mercadopago');
const updates = [];
const adminId = require.resolve('firebase-admin/firestore');
// No credentials or Firebase traffic: replace only this test process's Admin export.
require.cache[adminId] = { id: adminId, filename: adminId, loaded: true, exports: {
  getFirestore: () => ({ collection: () => ({ where: () => ({ get: async () => ({
    empty: false, forEach: (fn) => fn({ ref: { update: async (data) => updates.push(data) } }),
  }) }) }) }),
} };
const service = require('../services/paymentService');
process.env.MERCADOPAGO_ACCESS_TOKEN = 'synthetic-test-token';

test('Pix uses current SDK create and returns direct response fields', async (t) => {
  const call = t.mock.method(Payment.prototype, 'create', async ({ body }) => {
    assert.equal(body.transaction_amount, 10);
    return { id: 123, status: 'pending', status_detail: 'waiting', point_of_interaction: { transaction_data: { qr_code: 'synthetic' } } };
  });
  const result = await service.processPayment({ selectedPaymentMethod: 'bank_transfer', paymentDetails: { transaction_amount: 10, payment_method_id: 'pix', payer: { email: 'test@example.invalid' } } });
  assert.equal(result.id, 123); assert.equal(result.transaction_data.qr_code, 'synthetic'); assert.equal(call.mock.callCount(), 1);
});
test('approved card uses create and updates subscription through fake Firestore', async (t) => {
  t.mock.method(Payment.prototype, 'create', async ({ body }) => {
    assert.equal(body.token, 'synthetic-card-token'); return { id: 456, status: 'approved', status_detail: 'accredited' };
  });
  const before = updates.length;
  const result = await service.processPayment({ selectedPaymentMethod: 'credit_card', userId: 'synthetic-user', paymentDetails: { token: 'synthetic-card-token', transaction_amount: 10 } });
  assert.equal(result.id, 456); assert.equal(updates.length, before + 1); assert.equal(updates.at(-1).assinaturaAtiva, true);
});
test('status uses SDK get with an id', async (t) => {
  t.mock.method(Payment.prototype, 'get', async (request) => { assert.deepEqual(request, { id: 123 }); return { status: 'pending', status_detail: 'waiting' }; });
  assert.equal((await service.verifyPaymentStatus({ paymentId: 123 })).status, 'pending');
});
test('cancellation uses current SDK cancel', async (t) => {
  t.mock.method(Payment.prototype, 'cancel', async (request) => { assert.deepEqual(request, { id: 123 }); return { status: 'cancelled' }; });
  assert.equal((await service.cancelPayment(123)).status, 'cancelled');
});
test('provider errors become controlled application errors', async (t) => {
  t.mock.method(Payment.prototype, 'get', async () => { throw { status: 400, cause: [{ description: 'Synthetic provider error' }] }; });
  await assert.rejects(service.verifyPaymentStatus({ paymentId: 123 }), /Synthetic provider error/);
});
test('invalid payment method is rejected before provider calls', async () => {
  await assert.rejects(service.processPayment({ selectedPaymentMethod: 'invalid' }), /Método de pagamento inválido/);
});
