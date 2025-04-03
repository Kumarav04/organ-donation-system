const express = require('express');
const router = express.Router();
const donorService = require('./appService');
const service = require('./appService');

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
router.get('/recipient-count', service.getRecipientCountByBloodGroup);

// Transplant logiv
router.get('/transplants', service.getTransplants);
router.post('/record-transplant', service.recordTransplant);
router.post('/update-transplant', service.updateTransplant);
router.delete('/delete-transplant/:id', service.deleteTransplant);

// Banks
router.get('/banks', service.getBanks);
router.get('/banks/:id', service.getBanksById);
router.post('/update-bank', service.updateBank);
router.post('/insert-bank', service.insertBank);
router.delete('/delete-bank/:id', service.deleteBank);

// Hospitals
router.get('/hospitals', service.getHospitals);
router.get('/hospitals/:id', service.getHospitalsById);
router.post('/update-hospital', service.updateHospital);
router.post('/insert-hospital', service.insertHospital);
router.post('/record-donation', service.recordDonation);
router.get('/donations', service.getDonations);
router.delete('/delete-hospital/:id', service.deleteHospital);

// Organs
router.get('/organs', service.getOrgans);
router.get('/organs/:bankId/:organId', service.getOrgansById);
router.post('update-organ', service.updateOrgan);
router.post('insert-organ', service.insertOrgan);
router.delete('/delete-organ/:bankId/:organId', service.deleteOrgan);

// Receives
router.get('/receives', service.getReceives);
router.post('/update-receive', service.updateReceive);
router.post('/link-recipient', service.linkRecipient);
router.delete('/delete-receive/:transplantId/:recipientId', service.deleteReceive);

// Matching System
router.get('/matches', service.getMatches);
router.get('/matches/:id', service.getMatchById);
router.post('/generate-matches', service.generateMatches);
router.post('/insert-match', service.insertMatch);
router.post('/update-match', service.updateMatch);
router.delete('/delete-match/:id', service.deleteMatch);

// Match_Organ_Info
router.get('/match-organ-info', service.getMatchOrganInfo);
router.get('/match-organ-info/:matchId', service.getMatchOrganInfoById);
router.post('/assign-organ', service.assignOrgan);
router.post('/update-match-organ', service.updateMatchOrgan);
router.delete('/delete-match-organ/:matchId', service.deleteMatchOrgan);

module.exports = router;
