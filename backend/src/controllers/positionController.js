const Position = require('../models/Position');
const Election = require('../models/Election');

// Published elections have votes tied to their positions; editing them (especially removing a nominee,
// which cascades to votes) would corrupt results. Answers the error itself and returns false.
async function ensureDraft(positionId, res) {
  const draft = await Position.isDraft(positionId);
  if (draft === null) res.status(404).json({ error: 'Position not found' });
  else if (!draft) res.status(400).json({ error: 'Categories can only be changed while the election is a draft' });
  return draft === true;
}

const positionController = {
  async list(req, res) {
    try {
      const positions = await Position.findByElection(req.params.electionId);
      res.json(positions);
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  },

  async create(req, res) {
    try {
      const election = await Election.findById(req.params.electionId);
      if (!election) {
        return res.status(404).json({ error: 'Election not found' });
      }
      if (election.status !== 'draft') {
        return res.status(400).json({ error: 'Can only add positions to draft elections' });
      }

      const position = await Position.create(req.params.electionId, req.body);
      res.status(201).json(position);
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  },

  async update(req, res) {
    try {
      if (!(await ensureDraft(req.params.id, res))) return;
      const position = await Position.update(req.params.id, req.body);
      if (!position) {
        return res.status(404).json({ error: 'Position not found' });
      }
      res.json(position);
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  },

  async delete(req, res) {
    try {
      const deleted = await Position.deleteDraft(req.params.id);
      if (!deleted) {
        return res.status(400).json({ error: 'Position not found or election is not draft' });
      }
      res.json({ message: 'Position deleted' });
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  },

  async assignNominee(req, res) {
    try {
      if (!(await ensureDraft(req.params.id, res))) return;
      const result = await Position.assignNominee(req.params.id, req.body.nominee_id);
      if (!result) {
        return res.json({ message: 'Nominee already assigned' });
      }
      res.status(201).json(result);
    } catch (err) {
      if (err.code === 'P2003') {
        return res.status(400).json({ error: 'Position or nominee not found' });
      }
      res.status(500).json({ error: 'Server error' });
    }
  },

  async removeNominee(req, res) {
    try {
      if (!(await ensureDraft(req.params.positionId, res))) return;
      const removed = await Position.removeNominee(req.params.positionId, req.params.nomineeId);
      if (!removed) {
        return res.status(404).json({ error: 'Assignment not found' });
      }
      res.json({ message: 'Nominee removed from position' });
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  }
};

module.exports = positionController;
