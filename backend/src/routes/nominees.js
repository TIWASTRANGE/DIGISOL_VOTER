const router = require('express').Router();
const { body, param } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticateAdmin } = require('../middleware/auth');
const nomineeController = require('../controllers/nomineeController');
const { uploadPhoto } = require('../middleware/upload');

/**
 * @swagger
 * /api/nominees:
 *   get:
 *     tags: [Nominees]
 *     summary: List all nominees in the pool
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: division
 *         schema: { type: string }
 */
router.get('/', authenticateAdmin, nomineeController.list);

/**
 * @swagger
 * /api/nominees:
 *   post:
 *     tags: [Nominees]
 *     summary: Add a nominee to the pool
 *     security: [{ bearerAuth: [] }]
 */
router.post('/', authenticateAdmin, [
  body('full_name').trim().notEmpty(),
  validate
], nomineeController.create);

/**
 * @swagger
 * /api/nominees/bulk:
 *   post:
 *     tags: [Nominees]
 *     summary: Bulk import nominees
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               nominees:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     full_name: { type: string }
 *                     email: { type: string }
 *                     division: { type: string }
 *                     role: { type: string }
 */
router.post('/bulk', authenticateAdmin, [
  body('nominees').isArray({ min: 1, max: 1000 }),
  body('nominees.*.full_name').trim().notEmpty(),
  validate
], nomineeController.bulkCreate);

/**
 * @swagger
 * /api/nominees/{id}:
 *   put:
 *     tags: [Nominees]
 *     summary: Update a nominee
 *     security: [{ bearerAuth: [] }]
 */
router.put('/:id', authenticateAdmin, [
  param('id').isInt(),
  validate
], nomineeController.update);

/**
 * @swagger
 * /api/nominees/{id}:
 *   delete:
 *     tags: [Nominees]
 *     summary: Delete a nominee from the pool
 *     security: [{ bearerAuth: [] }]
 */
router.delete('/:id', authenticateAdmin, [
  param('id').isInt(),
  validate
], nomineeController.delete);

/**
 * @swagger
 * /api/nominees/{id}/photo:
 *   post:
 *     tags: [Nominees]
 *     summary: Upload or replace a nominee's photo (stored in Supabase Storage)
 *     description: "multipart/form-data with one file field named photo. JPG, PNG or WebP, max 5 MB. Returns the updated nominee with its new photo_url."
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               photo: { type: string, format: binary }
 *   delete:
 *     tags: [Nominees]
 *     summary: Remove a nominee's photo
 *     security: [{ bearerAuth: [] }]
 */
// Auth runs before multer, so unauthenticated requests never get their upload parsed.
router.post('/:id/photo', authenticateAdmin, [
  param('id').isInt(),
  validate
], uploadPhoto, nomineeController.uploadPhoto);

router.delete('/:id/photo', authenticateAdmin, [
  param('id').isInt(),
  validate
], nomineeController.removePhoto);

module.exports = router;
