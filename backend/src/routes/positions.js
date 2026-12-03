const router = require('express').Router();
const { body, param } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticateAdmin } = require('../middleware/auth');
const positionController = require('../controllers/positionController');

/**
 * @swagger
 * /api/elections/{electionId}/positions:
 *   get:
 *     tags: [Positions]
 *     summary: List positions for an election
 *     security: [{ bearerAuth: [] }]
 */
router.get('/:electionId/positions', authenticateAdmin, [
  param('electionId').isInt(),
  validate
], positionController.list);

/**
 * @swagger
 * /api/elections/{electionId}/positions:
 *   post:
 *     tags: [Positions]
 *     summary: Add a position to an election
 *     security: [{ bearerAuth: [] }]
 */
router.post('/:electionId/positions', authenticateAdmin, [
  param('electionId').isInt(),
  body('title').trim().notEmpty(),
  body('max_votes').optional().isInt({ min: 1 }),
  body('restricted_to_group_id').optional({ values: 'null' }).isInt(),
  validate
], positionController.create);

/**
 * @swagger
 * /api/elections/positions/{id}:
 *   put:
 *     tags: [Positions]
 *     summary: Update a position
 *     security: [{ bearerAuth: [] }]
 */
router.put('/positions/:id', authenticateAdmin, [
  param('id').isInt(),
  validate
], positionController.update);

/**
 * @swagger
 * /api/elections/positions/{id}:
 *   delete:
 *     tags: [Positions]
 *     summary: Delete a position
 *     security: [{ bearerAuth: [] }]
 */
router.delete('/positions/:id', authenticateAdmin, [
  param('id').isInt(),
  validate
], positionController.delete);

/**
 * @swagger
 * /api/elections/positions/{id}/nominees:
 *   post:
 *     tags: [Positions]
 *     summary: Assign a nominee to a position
 *     security: [{ bearerAuth: [] }]
 */
router.post('/positions/:id/nominees', authenticateAdmin, [
  param('id').isInt(),
  body('nominee_id').isInt(),
  validate
], positionController.assignNominee);

/**
 * @swagger
 * /api/elections/positions/{positionId}/nominees/{nomineeId}:
 *   delete:
 *     tags: [Positions]
 *     summary: Remove a nominee from a position
 *     security: [{ bearerAuth: [] }]
 */
router.delete('/positions/:positionId/nominees/:nomineeId', authenticateAdmin, [
  param('positionId').isInt(),
  param('nomineeId').isInt(),
  validate
], positionController.removeNominee);

module.exports = router;
