const router = require('express').Router();
const { body, param } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticateAdmin } = require('../middleware/auth');
const voucherController = require('../controllers/voucherController');

/**
 * @swagger
 * /api/elections/{electionId}/vouchers:
 *   get:
 *     tags: [Vouchers]
 *     summary: List vouchers for an election
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: group_id
 *         schema: { type: integer }
 *       - in: query
 *         name: used
 *         schema: { type: boolean }
 */
router.get('/:electionId/vouchers', authenticateAdmin, [
  param('electionId').isInt(),
  validate
], voucherController.list);

/**
 * @swagger
 * /api/elections/{electionId}/vouchers/generate:
 *   post:
 *     tags: [Vouchers]
 *     summary: Generate vouchers in bulk
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [count]
 *             properties:
 *               count: { type: integer, minimum: 1, maximum: 500 }
 *               group_id: { type: integer }
 *               prefix: { type: string }
 *               suffix: { type: string }
 */
router.post('/:electionId/vouchers/generate', authenticateAdmin, [
  param('electionId').isInt(),
  body('count').isInt({ min: 1, max: 500 }),
  validate
], voucherController.generate);

/**
 * @swagger
 * /api/elections/vouchers/{id}:
 *   put:
 *     tags: [Vouchers]
 *     summary: Update a voucher (e.g. reassign group, change code)
 *     security: [{ bearerAuth: [] }]
 */
router.put('/vouchers/:id', authenticateAdmin, [
  param('id').isInt(),
  validate
], voucherController.update);

/**
 * @swagger
 * /api/elections/vouchers/{id}:
 *   delete:
 *     tags: [Vouchers]
 *     summary: Delete a voucher
 *     security: [{ bearerAuth: [] }]
 */
router.delete('/vouchers/:id', authenticateAdmin, [
  param('id').isInt(),
  validate
], voucherController.delete);

module.exports = router;
