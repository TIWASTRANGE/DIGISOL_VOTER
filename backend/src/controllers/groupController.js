const VoterGroup = require('../models/VoterGroup');

const groupController = {
  async list(req, res) {
    try {
      const groups = await VoterGroup.findByElection(req.params.electionId);
      res.json(groups);
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  },

  async create(req, res) {
    try {
      const group = await VoterGroup.create(req.params.electionId, req.body.name);
      res.status(201).json(group);
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  },

  async update(req, res) {
    try {
      const group = await VoterGroup.update(req.params.id, req.body.name);
      if (!group) {
        return res.status(404).json({ error: 'Group not found' });
      }
      res.json(group);
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  },

  async delete(req, res) {
    try {
      const deleted = await VoterGroup.delete(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: 'Group not found' });
      }
      res.json({ message: 'Group deleted' });
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  }
};

module.exports = groupController;
