const router = require('express').Router();
const { body, param } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticateAdmin } = require('../middleware/auth');
const groupController = require('../controllers/groupController');

/**
 * @swagger
 * /api/elections/{electionId}/groups:
 *   get:
 *     tags: [Voter Groups]
 *     summary: List voter groups for an election
 *     security: [{ bearerAuth: [] }]
 */
router.get('/:electionId/groups', authenticateAdmin, [
  param('electionId').isInt(),
  validate
], groupController.list);

/**
 * @swagger
 * /api/elections/{electionId}/groups:
 *   post:
 *     tags: [Voter Groups]
 *     summary: Create a voter group
 *     security: [{ bearerAuth: [] }]
 */
router.post('/:electionId/groups', authenticateAdmin, [
  param('electionId').isInt(),
  body('name').trim().notEmpty(),
  validate
], groupController.create);

/**
 * @swagger
 * /api/elections/groups/{id}:
 *   put:
 *     tags: [Voter Groups]
 *     summary: Rename a voter group
 *     security: [{ bearerAuth: [] }]
 */
router.put('/groups/:id', authenticateAdmin, [
  param('id').isInt(),
  body('name').trim().notEmpty(),
  validate
], groupController.update);

/**
 * @swagger
 * /api/elections/groups/{id}:
 *   delete:
 *     tags: [Voter Groups]
 *     summary: Delete a voter group
 *     security: [{ bearerAuth: [] }]
 */
router.delete('/groups/:id', authenticateAdmin, [
  param('id').isInt(),
  validate
], groupController.delete);

module.exports = router;
