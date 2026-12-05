/* File: src/services/paymentService.js */
const { MercadoPagoConfig, Payment } = require('mercadopago');
const { getFirestore } = require('firebase-admin/firestore');
const boom = require('@hapi/boom');
const { addDays } = require('date-fns');

// Resolve credentials only when a payment operation is requested.
const getPaymentClient = () => {
  const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
  if (!accessToken) throw boom.serverUnavailable('Pagamento não configurado.');
  return new Payment(new MercadoPagoConfig({ accessToken }));
};


/* função para processar o pagamento */
const processPayment = async (paymentData) => {
  let payment;
  
  switch(paymentData.selectedPaymentMethod) {
    case 'bank_transfer':  // No caso de Pix
      payment = await processPixPayment(paymentData);
      break;
    case 'credit_card':  // No caso de cartão de crédito
      payment = await processCreditCardPayment(paymentData);
      break;
    default:
      throw boom.badRequest('Método de pagamento inválido.');
  }
  
  if (!payment) {
    throw boom.internal('Erro ao processar o pagamento.');
  }

  return payment;
};

/* função para validar e visualizar melhor os errors do MercadoPago */
function validateError(error) {
  let errorMessage = 'Unknown error cause';
  let errorStatus = 400;

  if(error.cause && Array.isArray(error.cause) && error.cause[0] && error.cause[0].description) {
    errorMessage = error.cause[0].description;
  }
  
  if(error.status) {
    errorStatus = error.status;
  }

  return { errorMessage, errorStatus };
}

/* função para processar oa primeira etapa do pagamento com pix */
const processPixPayment = async (paymentData) => {
  const { transaction_amount, payment_method_id, payer } = paymentData.paymentDetails;
  const { external_reference } = paymentData;

  const pixPaymentData = {
    transaction_amount,
    payment_method_id,
    payer,
    external_reference,
  };
  
  try {
    const pixPayment = await getPaymentClient().create({ body: pixPaymentData });
    
    const { status, status_detail, id, point_of_interaction, external_reference } = pixPayment;
    const transaction_data = point_of_interaction.transaction_data;

    return { status, status_detail, id, transaction_data, external_reference };
  } catch (error) {
    const { errorMessage } = validateError(error);
    throw boom.internal(errorMessage);
  }
};

/* Função que processa o pagamento com cartão de crédito */
const processCreditCardPayment = async (paymentData) => {
  const { paymentDetails, description, external_reference } = paymentData;

  const creditCardPaymentData = {
    description,
    three_d_secure_mode: 'optional',
    external_reference,
    ...paymentDetails
  };

  try {
    const creditCardPayment = await getPaymentClient().create({ body: creditCardPaymentData });
    const { status, status_detail, id } = creditCardPayment;

    if (status === 'approved') {
      await updateSubscription(paymentData.userId);
    }

    return { status, status_detail, id };
  } catch (error) {
    const { errorMessage } = validateError(error);
    throw boom.internal(errorMessage);
  }
};

/* Função que verifica o status do pagamento */
const verifyPaymentStatus = async (transactionData) => {
  const { paymentId } = transactionData;
  
  try {
    const payment = await getPaymentClient().get({ id: paymentId });

    const { status, status_detail } = payment;
    
    if (status === 'approved') {
      await updateSubscription(transactionData.userId);
    }

    return { status, status_detail, id: paymentId };

  } catch (error) {
    const { errorMessage } = validateError(error);
    throw boom.internal(errorMessage);
  }
};

/* Função que cancela o pagamento */
const cancelPayment = async (paymentId) => {
  try {
    const payment = await getPaymentClient().cancel({ id: paymentId });
    const { status, status_detail } = payment;

    return { status, status_detail, id: paymentId };
  } catch (error) {
    const { errorMessage } = validateError(error);
    throw boom.internal(errorMessage);
  }
};

/* Função que atualiza a assinatura do usuário no Firestore */
const updateSubscription = async (uid) => {
  const usersCollection = getFirestore().collection('usuários');

  const currentDate = new Date();
  const newExpiryDate = addDays(currentDate, 30); // Adiciona exatos 30 dias

  try {
    const snapshot = await usersCollection.where('uid', '==', uid).get();

    if (snapshot.empty) {
      throw boom.notFound('Usuário não encontrado');
    }

    let userDocRef;
    snapshot.forEach(doc => {
      userDocRef = doc.ref;
    });

    await userDocRef.update({
        assinaturaAtiva: true,
        dataExpiracaoAssinatura: newExpiryDate
    });

  } catch (error) {
      throw boom.internal('Erro ao atualizar a assinatura do usuário. Contacte um administrador', error);
  }
};

module.exports = {
  processPayment,
  verifyPaymentStatus,
  cancelPayment,
};

