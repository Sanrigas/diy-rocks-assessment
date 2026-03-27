var express = require('express');
var app = express();
var PORT = 3000;

// Middleware: parse JSON request bodies (like Flask's request.json)
app.use(express.json());

// Middleware: serve static files from /public (like Flask's static_folder)
app.use(express.static('public'));

// --- In-memory event storage ---

var MAX_EVENTS = 50;
var events = [];

// Priority order for eviction: drop low first, then normal, never high
var PRIORITY_ORDER = ['low', 'normal'];

// All connected SSE clients (list of response objects)
var clients = [];

// --- Helper functions ---

// Try to make room for a new event by dropping the oldest lowest-priority event.
// Returns true if room was made, false if buffer is full of high-priority only.
function makeRoom() {
  for (var p = 0; p < PRIORITY_ORDER.length; p++) {
    var priority = PRIORITY_ORDER[p];
    for (var i = 0; i < events.length; i++) {
      if (events[i].priority === priority) {
        events.splice(i, 1); // Remove this event
        return true;
      }
    }
  }
  // Only high-priority events remain — can't drop any
  return false;
}

// Send an event to all connected SSE clients
function broadcast(event) {
  clients.forEach(function(res) {
    res.write('data: ' + JSON.stringify(event) + '\n\n');
  });
}

// --- Routes ---

// POST /events — accept a new event
app.post('/events', function(req, res) {
  var type = req.body.type;
  var message = req.body.message;
  var priority = req.body.priority;

  // Validate required fields
  if (!type || !message || !priority) {
    return res.status(400).json({ error: 'Missing required fields: type, message, priority' });
  }

  // Validate priority value
  if (['low', 'normal', 'high'].indexOf(priority) === -1) {
    return res.status(400).json({ error: 'Priority must be "low", "normal", or "high"' });
  }

  // If buffer is full, try to make room
  if (events.length >= MAX_EVENTS) {
    var madeRoom = makeRoom();
    if (!madeRoom) {
      // Buffer is full of high-priority events only — reject
      return res.status(429).json({ error: 'Event buffer is full. Only high-priority events remain and cannot be dropped.' });
    }
  }

  var event = {
    id: Date.now() + '-' + Math.random().toString(36).substr(2, 5),
    type: type,
    message: message,
    priority: priority,
    timestamp: new Date().toISOString()
  };

  events.push(event);
  broadcast(event);

  return res.status(201).json(event);
});

// GET /events — return all events sorted by timestamp descending (newest first)
app.get('/events', function(req, res) {
  var sorted = events.slice().sort(function(a, b) {
    return new Date(b.timestamp) - new Date(a.timestamp);
  });
  return res.json(sorted);
});

// GET /events/stream — SSE endpoint for real-time updates
app.get('/events/stream', function(req, res) {
  // Set headers to keep the connection open for SSE
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive'
  });

  // Send an initial comment to establish the connection
  res.write(':\n\n');

  // Add this client to the list
  clients.push(res);

  // Remove client when they disconnect
  req.on('close', function() {
    clients = clients.filter(function(c) { return c !== res; });
  });
});

app.listen(PORT, function() {
  console.log('Activity feed server running at http://localhost:' + PORT);
});
