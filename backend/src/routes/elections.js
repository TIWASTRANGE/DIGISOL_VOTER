const router = require('express').Router();
const { body, param, query } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticateAdmin } = require('../middleware/auth');
const electionController = require('../controllers/electionController');
const votingController = require('../controllers/votingController');

/**
 * @swagger
 * /api/elections:
 *   get:
 *     tags: [Elections]
 *     summary: List all elections
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Array of elections
 */
router.get('/', authenticateAdmin, electionController.list);

/**
 * @swagger
 * /api/elections/{id}:
 *   get:
 *     tags: [Elections]
 *     summary: Get election by ID
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Election details with positions, groups, and stats
 */
router.get('/:id', authenticateAdmin, [
  param('id').isInt(),
  validate
], electionController.getById);

/**
 * @swagger
 * /api/elections:
 *   post:
 *     tags: [Elections]
 *     summary: Create a new election
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title]
 *             properties:
 *               title: { type: string }
 *               description: { type: string }
 *               voting_method: { type: string, enum: [direct, multi_vote] }
 *               shuffle_candidates: { type: boolean }
 *               require_voter_name: { type: boolean }
 *               seal_results: { type: boolean }
 *               show_results_after_vote: { type: boolean }
 *               live_election_monitor: { type: boolean }
 *               allow_skip_positions: { type: boolean }
 *               start_date: { type: string, format: date-time }
 *               end_date: { type: string, format: date-time }
 *     responses:
 *       201:
 *         description: Created election
 */
router.post('/', authenticateAdmin, [
  body('title').trim().notEmpty().isLength({ max: 255 }),
  body('voting_method').optional().isIn(['direct', 'multi_vote']),
  validate
], electionController.create);

/**
 * @swagger
 * /api/elections/{id}:
 *   put:
 *     tags: [Elections]
 *     summary: Update an election
 *     security: [{ bearerAuth: [] }]
 */
router.put('/:id', authenticateAdmin, [
  param('id').isInt(),
  body('title').optional().trim().notEmpty(),
  validate
], electionController.update);

/**
 * @swagger
 * /api/elections/{id}/preview:
 *   get:
 *     tags: [Elections]
 *     summary: Preview the ballot exactly as voters will see it (no voucher, nothing is recorded)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: group_id
 *         description: Preview the ballot of a voucher in this voter group
 *         schema: { type: integer }
 */
router.get('/:id/preview', authenticateAdmin, [
  param('id').isInt(),
  query('group_id').optional().isInt(),
  validate
], votingController.preview);

/**
 * @swagger
 * /api/elections/{id}/publish:
 *   post:
 *     tags: [Elections]
 *     summary: Publish an election (makes it votable)
 *     security: [{ bearerAuth: [] }]
 */
router.post('/:id/publish', authenticateAdmin, [
  param('id').isInt(),
  validate
], electionController.publish);

/**
 * @swagger
 * /api/elections/{id}/close:
 *   post:
 *     tags: [Elections]
 *     summary: Close an election early
 *     security: [{ bearerAuth: [] }]
 */
router.post('/:id/close', authenticateAdmin, [
  param('id').isInt(),
  validate
], electionController.close);

/**
 * @swagger
 * /api/elections/{id}:
 *   delete:
 *     tags: [Elections]
 *     summary: Delete a draft election
 *     security: [{ bearerAuth: [] }]
 */
router.delete('/:id', authenticateAdmin, [
  param('id').isInt(),
  validate
], electionController.delete);

module.exports = router;
