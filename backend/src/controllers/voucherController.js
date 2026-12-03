const Voucher = require('../models/Voucher');
const Election = require('../models/Election');

const voucherController = {
  async list(req, res) {
    try {
      const vouchers = await Voucher.findByElection(req.params.electionId, {
        group_id: req.query.group_id,
        used: req.query.used !== undefined ? req.query.used === 'true' : undefined
      });
      res.json(vouchers);
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  },

  async generate(req, res) {
    try {
      const { electionId } = req.params;
      const election = await Election.findById(electionId);
      if (!election) {
        return res.status(404).json({ error: 'Election not found' });
      }

      const hasVotes = await Voucher.hasVotingStarted(electionId);
      if (hasVotes) {
        return res.status(400).json({ error: 'Cannot generate vouchers after voting has started' });
      }

      const vouchers = await Voucher.generate(electionId, req.body);
      res.status(201).json({ count: vouchers.length, vouchers });
    } catch (err) {
      if (err.code === 'P2002') {
        return res.status(409).json({ error: 'Duplicate voucher code generated. Try again.' });
      }
      res.status(500).json({ error: err.message || 'Server error' });
    }
  },

  async update(req, res) {
    try {
      const voucher = await Voucher.findById(req.params.id);
      if (!voucher) {
        return res.status(404).json({ error: 'Voucher not found' });
      }

      const hasVotes = await Voucher.hasVotingStarted(voucher.election_id);
      if (hasVotes) {
        return res.status(400).json({ error: 'Cannot edit vouchers after voting has started' });
      }

      const updated = await Voucher.update(req.params.id, req.body, voucher.group_id);
      res.json(updated);
    } catch (err) {
      if (err.code === 'P2002') {
        return res.status(409).json({ error: 'Voucher code already exists' });
      }
      res.status(500).json({ error: 'Server error' });
    }
  },

  async delete(req, res) {
    try {
      const deleted = await Voucher.delete(req.params.id);
      if (!deleted) {
        return res.status(400).json({ error: 'Voucher not found or already used' });
      }
      res.json({ message: 'Voucher deleted' });
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  }
};

module.exports = voucherController;
