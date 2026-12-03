const router = require('express').Router();
const { param } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticateAdmin } = require('../middleware/auth');
const resultsController = require('../controllers/resultsController');

/**
 * @swagger
 * /api/elections/{id}/results:
 *   get:
 *     tags: [Results]
 *     summary: Get election results (admin)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 */
router.get('/:id/results', authenticateAdmin, [
  param('id').isInt(),
  validate
], resultsController.getAdminResults);

/**
 * @swagger
 * /api/elections/{id}/results/public:
 *   get:
 *     tags: [Results]
 *     summary: Get election results (public, if enabled)
 *     description: "Live election monitor feed. 404 unless the election is published/closed and live_election_monitor is on. While sealed, returns turnout only (results: [], sealed: true)."
 */
router.get('/:id/results/public', [
  param('id').isInt(),
  validate
], resultsController.getPublicResults);

module.exports = router;
