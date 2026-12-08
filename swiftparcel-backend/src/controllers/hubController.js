const NodeCache = require('node-cache');
const Hub = require('../models/Hub');

/** In-memory cache with a 60-second TTL */
const cache = new NodeCache({ stdTTL: 60 });

/** Single cache key – invalidation is one cache.del() call */
const HUBS_KEY = 'hubs:all';

/** GET /api/v1/hubs  — Public, cached */
async function listHubs(req, res, next) {
  try {
    const cached = cache.get(HUBS_KEY);

    if (cached) {
      // Served from cache
      res.set('X-Cache', 'HIT');
      return res.status(200).json({ success: true, count: cached.length, hubs: cached });
    }

    // Cache miss – query MongoDB
    const hubs = await Hub.find().sort({ city: 1 });
    cache.set(HUBS_KEY, hubs);

    res.set('X-Cache', 'MISS');
    res.status(200).json({ success: true, count: hubs.length, hubs });
  } catch (err) {
    next(err);
  }
}

/** PATCH /api/v1/hubs/:id  — Agent; invalidates cache */
async function toggleOperational(req, res, next) {
  try {
    const hub = await Hub.findById(req.params.id);
    if (!hub) {
      return res.status(404).json({ success: false, message: 'Hub not found' });
    }

    hub.isOperational = !hub.isOperational;
    await hub.save();

    // Invalidate the cached hub list so the next GET is a MISS
    cache.del(HUBS_KEY);

    res.status(200).json({ success: true, hub });
  } catch (err) {
    next(err);
  }
}

module.exports = { listHubs, toggleOperational };
