const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');

// Get report by ID
router.get('/:id', reportController.getReport);

// Generate report from conversation
router.post('/generate', reportController.generateReport);

// Get all reports for a conversation
router.get('/conversation/:conversationId', reportController.getReportsByConversation);

// Get all reports for a user
router.get('/user/:userId', reportController.getReportsByUser);

// Delete report by ID
router.delete('/:id', reportController.deleteReport);

module.exports = router;
