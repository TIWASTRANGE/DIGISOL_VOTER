const Election = require('../models/Election');

const electionController = {
  async list(req, res) {
    try {
      const elections = await Election.findAll();
      res.json(elections);
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  },

  async getById(req, res) {
    try {
      const election = await Election.findByIdWithDetails(req.params.id);
      if (!election) {
        return res.status(404).json({ error: 'Election not found' });
      }
      res.json(election);
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  },

  async create(req, res) {
    try {
      const election = await Election.create(req.body);
      res.status(201).json(election);
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  },

  async update(req, res) {
    try {
      const election = await Election.update(req.params.id, req.body);
      if (!election) {
        return res.status(404).json({ error: 'Election not found or no fields to update' });
      }
      res.json(election);
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  },

  async publish(req, res) {
    try {
      const { checks, execute } = await Election.publish(req.params.id);

      if (parseInt(checks.position_count) === 0) {
        return res.status(400).json({ error: 'Election must have at least one position' });
      }
      if (parseInt(checks.nominee_count) === 0) {
        return res.status(400).json({ error: 'Positions must have at least one nominee' });
      }
      if (parseInt(checks.voucher_count) === 0) {
        return res.status(400).json({ error: 'Election must have at least one voucher' });
      }

      const election = await execute();
      if (!election) {
        return res.status(400).json({ error: 'Election not found or not in draft status' });
      }
      res.json(election);
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  },

  async close(req, res) {
    try {
      const election = await Election.close(req.params.id);
      if (!election) {
        return res.status(400).json({ error: 'Election not found or not published' });
      }
      res.json(election);
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  },

  async delete(req, res) {
    try {
      const deleted = await Election.deleteDraft(req.params.id);
      if (!deleted) {
        return res.status(400).json({ error: 'Election not found or cannot delete non-draft election' });
      }
      res.json({ message: 'Election deleted' });
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  }
};

module.exports = electionController;
