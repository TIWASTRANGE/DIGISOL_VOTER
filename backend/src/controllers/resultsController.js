const Election = require('../models/Election');
const Vote = require('../models/Vote');
const Voucher = require('../models/Voucher');

const resultsController = {
  // Turnout and audit trail are always returned; vote counts only once unsealed.
  async getAdminResults(req, res) {
    try {
      const election = await Election.findById(req.params.id);
      if (!election) {
        return res.status(404).json({ error: 'Election not found' });
      }

      const sealed = Election.isSealed(election);
      const [results, audit, turnout] = await Promise.all([
        sealed ? [] : Vote.getResultsByElection(election.id),
        Vote.getAuditTrail(election.id),
        Voucher.stats(election.id),
      ]);

      res.json({
        election,
        sealed,
        turnout,
        results,
        audit,
        total_submissions: audit.length
      });
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  },

  // Live election monitor: public, read-only. While sealed it only reports turnout.
  async getPublicResults(req, res) {
    try {
      const election = await Election.findById(req.params.id);
      if (!election || election.status === 'draft' || !election.live_election_monitor) {
        return res.status(404).json({ error: 'Live results are not available for this election' });
      }

      const sealed = Election.isSealed(election);
      const [results, turnout] = await Promise.all([
        sealed ? [] : Vote.getPublicResults(election.id),
        Voucher.stats(election.id),
      ]);

      res.json({
        election: {
          id: election.id,
          title: election.title,
          description: election.description,
          status: election.status,
          end_date: election.end_date
        },
        sealed,
        turnout,
        results
      });
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  }
};

module.exports = resultsController;
