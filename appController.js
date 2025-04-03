const express = require('express');
const router = express.Router();
const donorService = require('./appService');
const service = require('./appService');


router.get('/donors', donorService.getDonors);
router.get('/donors/:id', donorService.getDonorById);
router.post('/insert-donor', donorService.insertDonor);
router.post('/update-donor', donorService.updateDonor);
router.delete('/delete-donor/:id', donorService.deleteDonor);
router.post('/insert-consent', donorService.insertConsent);
router.post('/donors/projection', donorService.getDonorsWithProjection);
router.get('/donors-older-than-group-avg', donorService.getOlderDonorsThanGroupAvg);



// Recipients
router.get('/recipients', service.getRecipients);
router.get('/recipients/:id', service.getRecipientById);
router.post('/insert-recipient', service.insertRecipient);
router.post('/update-recipient', service.updateRecipient);
router.delete('/delete-recipient/:id', service.deleteRecipient);
router.get('/recipient-count', service.getRecipientCountByBloodGroup);

// Transplant logic
router.get('/transplants', service.getTransplants);
router.post('/record-transplant', service.recordTransplant);
router.post('/update-transplant', service.updateTransplant);
router.delete('/delete-transplant/:id', service.deleteTransplant);
router.get('/hospitals-with-transplants', service.getHospitalsWithTransplants);
router.post('/search-transplants', service.searchTransplants);


// Banks
router.get('/banks', service.getBanks);
router.get('/banks/:id', service.getBanksById);
router.post('/update-bank', service.updateBank);
router.post('/insert-bank', service.insertBank);
router.delete('/delete-bank/:id', service.deleteBank);
router.get('/banks/:id/stored-organs', service.getStoredOrgansByBank);
router.get('/complete-organ-banks', service.getCompleteOrganBanks);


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
router.get('/organs/:bankId/:organId', service.getOrganById);
router.post('/insert-organ', service.insertOrgan);
router.post('/update-organ', service.updateOrgan);
router.delete('/delete-organ/:bankId/:organId', service.deleteOrgan);

// Receives
router.get('/receives', service.getReceives);
router.post('/update-receive', service.updateReceive);
router.post('/link-recipient', service.linkRecipient);
router.delete('/delete-receive/:transplantId/:recipientId', service.deleteReceive);

// Matching System
router.get('/matches', service.getMatches);


module.exports = router;
