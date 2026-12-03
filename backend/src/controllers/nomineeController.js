const Nominee = require('../models/Nominee');
const storage = require('../lib/storage');

const DUPLICATE = 'Someone with this name and email is already in the nominee pool.';

const nomineeController = {
  async list(req, res) {
    try {
      const nominees = await Nominee.findAll({
        search: req.query.search,
        division: req.query.division
      });
      res.json(nominees);
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  },

  async create(req, res) {
    try {
      if ((await Nominee.existingKeys()).has(Nominee.dupKey(req.body))) {
        return res.status(409).json({ error: DUPLICATE });
      }
      const nominee = await Nominee.create(req.body);
      res.status(201).json(nominee);
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  },

  // Adds every row that isn't already in the pool (or repeated earlier in the same upload); reports the rest as skipped.
  async bulkCreate(req, res) {
    try {
      const seen = await Nominee.existingKeys();
      const fresh = [];
      const skipped = [];
      for (const n of req.body.nominees) {
        const key = Nominee.dupKey(n);
        (seen.has(key) ? skipped : fresh).push(n);
        seen.add(key);
      }
      const created = fresh.length ? await Nominee.bulkCreate(fresh) : [];
      res.status(201).json({ count: created.length, nominees: created, skipped });
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  },

  async update(req, res) {
    try {
      const current = await Nominee.findById(req.params.id);
      if (current && (await Nominee.existingKeys(current.id)).has(Nominee.dupKey({ ...current, ...req.body }))) {
        return res.status(409).json({ error: DUPLICATE });
      }
      const nominee = await Nominee.update(req.params.id, req.body);
      if (!nominee) {
        return res.status(404).json({ error: 'Nominee not found' });
      }
      res.json(nominee);
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  },

  async delete(req, res) {
    try {
      const nominee = await Nominee.findById(req.params.id);
      if (nominee && await Nominee.isOnLiveBallot(nominee.id)) {
        return res.status(400).json({ error: 'This nominee is on a published or closed election ballot and can\'t be deleted.' });
      }
      const deleted = await Nominee.delete(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: 'Nominee not found' });
      }
      await storage.deletePhotoByUrl(nominee?.photo_url);
      res.json({ message: 'Nominee deleted' });
    } catch (err) {
      if (err.code === 'P2003') {
        return res.status(400).json({ error: 'Nominee is assigned to positions. Remove assignments first.' });
      }
      res.status(500).json({ error: 'Server error' });
    }
  },

  // Upload (or replace) a nominee's photo: validate → Supabase Storage → save URL → remove the old file.
  async uploadPhoto(req, res) {
    try {
      if (!storage.isStorageConfigured()) {
        return res.status(503).json({ error: 'Photo uploads are not configured on the server.' });
      }
      if (!req.file) {
        return res.status(400).json({ error: 'Choose a photo to upload.' });
      }
      const type = storage.detectImageType(req.file.buffer);
      if (!type) {
        return res.status(400).json({ error: 'Photo must be a JPG, PNG or WebP image.' });
      }
      const nominee = await Nominee.findById(req.params.id);
      if (!nominee) {
        return res.status(404).json({ error: 'Nominee not found' });
      }

      const { url } = await storage.uploadNomineePhoto(nominee.id, req.file.buffer, type);
      const updated = await Nominee.setPhoto(nominee.id, url);
      if (!updated) {
        await storage.deletePhotoByUrl(url); // nominee vanished mid-upload; don't leave an orphan
        return res.status(404).json({ error: 'Nominee not found' });
      }
      await storage.deletePhotoByUrl(nominee.photo_url);
      res.json(updated);
    } catch (err) {
      console.error('Photo upload failed:', err);
      res.status(502).json({ error: "Couldn't save the photo to storage. Try again." });
    }
  },

  async removePhoto(req, res) {
    try {
      const nominee = await Nominee.findById(req.params.id);
      if (!nominee) {
        return res.status(404).json({ error: 'Nominee not found' });
      }
      const updated = await Nominee.setPhoto(nominee.id, null);
      await storage.deletePhotoByUrl(nominee.photo_url);
      res.json(updated);
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  }
};

module.exports = nomineeController;
