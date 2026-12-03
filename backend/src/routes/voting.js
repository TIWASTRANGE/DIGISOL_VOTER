const router = require('express').Router();
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const votingController = require('../controllers/votingController');

/**
 * @swagger
 * /api/vote/validate:
 *   post:
 *     tags: [Voting]
 *     summary: Validate a voucher and get the ballot
 *     description: Public endpoint. Validates voucher code and returns eligible positions with nominees.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [code]
 *             properties:
 *               code: { type: string }
 *     responses:
 *       200:
 *         description: Ballot with positions and nominees
 *       400:
 *         description: Invalid or used voucher
 */
router.post('/validate', [
  body('code').trim().toUpperCase().notEmpty(),
  validate
], votingController.validateVoucher);

/**
 * @swagger
 * /api/vote/submit:
 *   post:
 *     tags: [Voting]
 *     summary: Submit ballot (all votes at once)
 *     description: Public endpoint. Submits all votes and marks voucher as used.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [voucher_id, votes]
 *             properties:
 *               voucher_id: { type: integer }
 *               voter_name: { type: string }
 *               votes:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required: [position_id, nominee_ids]
 *                   properties:
 *                     position_id: { type: integer }
 *                     nominee_ids: { type: array, items: { type: integer } }
 *     responses:
 *       200:
 *         description: Ballot submitted
 *       400:
 *         description: Validation error
 */
router.post('/submit', [
  body('voucher_id').isInt(),
  body('votes').isArray({ min: 0 }),
  body('votes.*.position_id').isInt(),
  body('votes.*.nominee_ids').isArray({ min: 1 }),
  validate
], votingController.submitBallot);

module.exports = router;
