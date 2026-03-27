# Activity Feed

A live activity feed application with priority-based event buffering. Built with Node.js/Express (backend) and AngularJS (frontend).

## Setup

```bash
cd activity-feed
npm install
npm start
```

Then open `http://localhost:3000` in your browser.

## How It Works

- **POST /events** — Submit an event with `type`, `message`, and `priority` (low/normal/high)
- **GET /events** — Retrieve all events, sorted by timestamp (newest first)
- **GET /events/stream** — SSE endpoint for real-time updates

Events are stored in memory with a maximum buffer of 50. When the buffer is full, the oldest low-priority event is dropped first, then the oldest normal-priority. High-priority events are never dropped. If the buffer contains only high-priority events, the new event is rejected with a 429 status.

---

## Design Questions

### 1. Which real-time approach did you choose and why?

I chose Server-Sent Events (SSE) over WebSockets and polling. The data flow in this application is one-directional, the server pushes new events to the browser, and there is no need for the browser to send data back over the same connection since new events are submitted via regular POST requests. SSE fits this pattern well. It is built into the browser natively via the `EventSource` API, so no additional libraries are needed on either side. It also works over standard HTTP, which avoids issues with proxies, load balancers, or firewalls that sometimes block WebSocket upgrades. On top of that, automatic reconnection is built in, so if the connection drops the browser reconnects on its own.

I considered WebSockets, which would be a better fit if we needed two-way real-time communication, for example in a chat app or collaborative editor. WebSockets also support binary data, which SSE does not. However, they require more setup including upgrade handshakes, ping/pong keepalive, and manual reconnection logic. That added complexity is not justified here. I also considered polling, which is the simplest to implement but wastes bandwidth and adds latency. With a 1 second poll interval and 100 clients, that would mean 100 requests per second even when nothing has changed. SSE delivers updates instantly with zero wasted requests.

### 2. How would the priority-based eviction change with database persistence?

With in-memory storage, eviction is straightforward: we loop through the array and splice out the first match. With a database, the eviction logic would become a query instead of a loop. Something like `DELETE FROM events WHERE id = (SELECT id FROM events WHERE priority = 'low' ORDER BY timestamp ASC LIMIT 1)`. This needs to be atomic, meaning it should be wrapped in a transaction to prevent two concurrent requests from evicting the same event. The buffer count check would also become a query: `SELECT COUNT(*) FROM events` before every insert, within the same transaction.

The architecture would shift from synchronous array operations to asynchronous database calls, meaning the eviction logic would need to be promise based. There is also a performance concern: checking the count, finding the eviction candidate, deleting it, and inserting the new event on every POST could be slow under load. Adding an index on the `priority` and `timestamp` columns would help. Another option would be to maintain a cached count in memory and only hit the database for the actual eviction.

### 3. What would break first at 10,000 connected clients?

SSE connections would be the first bottleneck. Each SSE client holds an open HTTP connection, and Node.js can handle many concurrent connections, but at 10,000 things start to strain. Memory usage grows because each connection consumes memory for the request and response objects along with TCP buffers. At that scale this could reach hundreds of megabytes. Broadcasting also becomes expensive since the current `broadcast` function loops through all 10,000 clients and writes to each one sequentially. A burst of events would cause noticeable delays. On top of that, OS level file descriptor limits would need to be raised, as the default is often 1024.

To handle this scale, I would run multiple server instances behind a load balancer and use Redis Pub/Sub so that when one instance receives a POST, it publishes the event and all instances push it to their connected clients. I would also replace the simple broadcast loop with a more efficient approach, such as batch writes or a dedicated library. If the requirements grew further, I would consider a managed service like AWS API Gateway or a message broker like RabbitMQ or Kafka to offload connection management entirely.

### 4. What did you intentionally leave out for production?

There is no authentication or authorization, so anyone can submit events or connect to the stream. In production I would add API keys or JWT tokens to control access. Input sanitization is also missing. The `type` and `message` fields accept any string, and production would need length limits, XSS prevention, and content validation. There is no rate limiting either, so a single client could flood the endpoint with requests.

Events are stored in memory and lost on server restart. A database like PostgreSQL or MongoDB would be needed for durability. There is no structured logging, no health check endpoint, and no metrics. I would add request logging and an endpoint like `GET /health` for monitoring. The server also runs on plain HTTP, so production would need TLS termination for HTTPS.

I did not write automated tests for this submission, but for production I would add unit tests for the eviction logic and integration tests for the API endpoints. Finally, the server does not clean up SSE connections on shutdown. Production would need signal handlers for SIGTERM to close connections cleanly before the process exits.
