const express = require('express');
const router = express.Router();
const donorService = require('./appservice');
const service = require('./appservice');

// Get all donors (paginated)
router.get('/donors', donorService.getDonors);

// Get one donor by ID
router.get('/donors/:id', donorService.getDonorById);

// Insert a new donor
router.post('/insert-donor', donorService.insertDonor);

// Update existing donor
router.post('/update-donor', donorService.updateDonor);

// Delete donor
router.delete('/delete-donor/:id', donorService.deleteDonor);

// Insert consent
router.post('/insert-consent', donorService.insertConsent);

// Recipients
router.get('/recipients', service.getRecipients);
router.get('/recipients/:id', service.getRecipientById);
router.post('/insert-recipient', service.insertRecipient);
router.post('/update-recipient', service.updateRecipient);
router.delete('/delete-recipient/:id', service.deleteRecipient);

// Transplant logiv
router.get('/transplants', service.getTransplants);
router.post('/record-transplant', service.recordTransplant);
router.post('/update-transplant', service.updateTransplant);
router.delete('/delete-transplant/:id', service.deleteTransplant);

module.exports = router;
