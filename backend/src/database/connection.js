/* File: src/database/connection.js */
const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const boom = require('@hapi/boom');

let db;

try {
  /* Inicializando o Firebase Admin */
  initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    }),
  });

  db = getFirestore();
} catch (error) {
  console.error('Erro ao conectar com o Firebase:', error);
  throw boom.internal('Erro ao conectar com o Firebase.', error);
}

module.exports = db;



