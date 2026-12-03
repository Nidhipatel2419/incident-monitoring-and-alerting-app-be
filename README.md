
# Real-Time Incident Monitoring & Alerting Platform

A backend application built using NestJS, Node.js, TypeScript, PostgreSQL, Redis, and BullMQ to monitor operational events from multiple applications, evaluate configurable rules, automatically create incidents, and process notifications asynchronously.

## 1. Project Overview

The Incident Monitoring & Alerting Platform provides centralized monitoring for multiple applications and services.

It receives operational events, validates and stores them, evaluates configurable monitoring rules, and automatically generates incidents when predefined thresholds are reached.

Notifications are processed asynchronously using Redis and BullMQ to ensure efficient event processing.

### Key Features

- Event ingestion from multiple services.
- Event payload validation.
- Idempotent event processing to prevent duplicate records.
- Configurable monitoring rules.
- Automatic incident generation based on event thresholds.
- Incident acknowledgement and resolution.
- Prevention of duplicate active incidents.
- Dashboard statistics and monitoring.
- Asynchronous notification processing.
- Automated testing using Jest.
- Docker and Docker Compose support.

## 2. Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | Backend runtime |
| TypeScript | Programming language |
| NestJS | Backend framework |
| PostgreSQL | Relational database |
| TypeORM | Database ORM |
| Redis | Queue storage |
| BullMQ | Background job processing |
| Jest | Unit and integration testing |
| Docker | Application containerization |
| Docker Compose | Multi-container management |

## 3. System Architecture

```text
       Payment Service
       Authentication Service
       API Service
              |
              |
              v
      NestJS Backend API
              |
              v
       Event Validation
              |
              v
       Idempotency Check
              |
              v
       PostgreSQL
              |
              v
       Rule Evaluation
              |
       +------+------+
       |             |
   Threshold      Threshold
   Not Reached    Reached
       |             |
       |             v
       |       Create Incident
       |             |
       |             v
       |       Notification Job
       |             |
       |             v
       |        Redis Queue
       |             |
       |             v
       |       BullMQ Worker
       |             |
       |             v
       |       Send Notification
       |
       v
   Continue Monitoring
```

## 4. Database Entities

The application uses PostgreSQL with the following primary tables:

### Events

Stores all incoming operational events.

| Column | Description |
|---|---|
| id | Unique database ID |
| eventId | Unique event identifier |
| service | Source application/service |
| eventType | Type of operational event |
| severity | Event severity |
| message | Event description |
| metadata | Additional JSON metadata |
| occurredAt | Event occurrence timestamp |
| createdAt | Database insertion timestamp |

### Rules

Stores configurable monitoring rules.

| Column | Description |
|---|---|
| id | Unique rule ID |
| service | Service name |
| eventType | Event type to monitor |
| thresholdCount | Minimum event count |
| timeWindowSeconds | Evaluation time window |
| incidentSeverity | Severity of generated incident |
| enabled | Rule enabled/disabled status |
| createdAt | Creation timestamp |
| updatedAt | Last update timestamp |

### Incidents

Stores automatically generated incidents.

| Column | Description |
|---|---|
| id | Unique database ID |
| incidentId | Unique incident identifier |
| ruleId | Triggered rule reference |
| service | Affected service |
| severity | Incident severity |
| status | OPEN / ACKNOWLEDGED / RESOLVED |
| createdAt | Incident creation timestamp |
| acknowledgedAt | Acknowledgement timestamp |
| resolvedAt | Resolution timestamp |

### Incident Events

Maps incidents to the events that triggered them.

- incidentId
- eventId

## 5. Configurable Monitoring Rules

The application supports configurable rules stored in PostgreSQL.

Initial rules:

| Service | Event Type | Threshold | Time Window | Incident Severity |
|---|---|---:|---:|---|
| payment-service | PAYMENT_FAILURE | 5 | 60 seconds | CRITICAL |
| authentication-service | LOGIN_FAILURE | 10 | 60 seconds | HIGH |
| api-service | HIGH_LATENCY | 5 | 60 seconds | WARNING |

### Rule Evaluation Logic

1. Receive a new event.
2. Find enabled rules matching its service and event type.
3. Count matching events within the configured time window.
4. Compare the count with the configured threshold.
5. If the threshold is reached, check for an existing active incident.
6. Create a new incident if no active incident exists.
7. Associate the triggering events with the incident.
8. Add a notification job to BullMQ.

## 6. API Documentation

Base URL:

```text
http://localhost:3000/api
```

### Event Management

#### POST /api/events

Receives operational events from external applications.

Request:

```json
{
  "eventId": "evt-10001",
  "service": "payment-service",
  "eventType": "PAYMENT_FAILURE",
  "severity": "CRITICAL",
  "message": "Payment gateway request failed",
  "metadata": {
    "gateway": "example-gateway"
  },
  "occurredAt": "2026-12-01T10:15:00.000Z"
}
```

Features:
- Validates incoming payload.
- Prevents duplicate event ingestion.
- Persists valid events.
- Evaluates matching monitoring rules.
- Automatically creates incidents when thresholds are reached.

### Rule Management

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/rules | Create a monitoring rule |
| GET | /api/rules | Retrieve all rules |
| PATCH | /api/rules/:id | Update an existing rule |

Example POST /api/rules:

```json
{
  "service": "payment-service",
  "eventType": "PAYMENT_FAILURE",
  "thresholdCount": 5,
  "timeWindowSeconds": 60,
  "incidentSeverity": "CRITICAL",
  "enabled": true
}
```

### Incident Management

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/incidents | Retrieve all incidents |
| GET | /api/incidents/:id | Retrieve incident details |
| PATCH | /api/incidents/:id/acknowledge | Acknowledge an incident |
| PATCH | /api/incidents/:id/resolve | Resolve an incident |

Incident lifecycle:

```text
OPEN
  |
  v
ACKNOWLEDGED
  |
  v
RESOLVED
```

Business rules:
- Prevent duplicate active incidents for the same rule and service.
- Only OPEN incidents can be acknowledged.
- RESOLVED incidents cannot be acknowledged.
- A new threshold breach after resolution can generate a new incident.

### Dashboard Statistics

#### GET /api/dashboard/stats

Returns aggregated monitoring statistics.

Response includes:

- Total number of events received.
- Event count grouped by severity.
- Number of active incidents.
- Number of resolved incidents.
- Most frequently failing service.
- List of recent incidents.

## 7. Asynchronous Notification Processing

Redis and BullMQ are used to process notifications in the background.

Workflow:

1. An incident is created.
2. A notification job is added to the BullMQ queue.
3. Redis stores the queued job.
4. A background worker picks up the job.
5. The worker processes the notification.
6. Failed jobs can be retried using configured retry policies.

This approach prevents notification processing from blocking the event ingestion API.

## 8. Project Setup

### Prerequisites

Install the following:

- Node.js 20.11 or later (compatible with your NestJS version).
- npm
- PostgreSQL
- Redis
- Docker (optional)

### Clone Repository

```bash
git clone git@github.com:Nidhipatel2419/incident-monitoring-and-alerting-app-be.git

cd <project-folder>
```

### Install Dependencies

```bash
npm install
```

### Environment Configuration

Create a `.env` file in the project root.

```env
PORT=3000

DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USERNAME=postgres
DATABASE_PASSWORD=your_password
DATABASE_NAME=incident_monitoring

REDIS_HOST=localhost
REDIS_PORT=6379
```

Configure additional environment variables according to your application configuration.

### Start PostgreSQL

Create the database:

```sql
CREATE DATABASE incident_monitoring;
```

### Start Redis

If Redis is installed locally:

```bash
redis-server
```

Alternatively, use Docker:

```bash
docker run -d \
  --name incident-redis \
  -p 6379:6379 \
  redis:7
```

### Run Application

Development:

```bash
npm run start:dev
```

Production:

```bash
npm run build

npm run start:prod
```

## 9. Docker Setup

Build and start application services:

```bash
docker compose up --build
```

Stop services:

```bash
docker compose down
```

Note: Configure PostgreSQL, Redis, and application services in `docker-compose.yml`.

## 10. Testing

Run unit tests:

```bash
npm run test
```

Run tests in watch mode:

```bash
npm run test:watch
```

Run test coverage:

```bash
npm run test:cov
```

### Important Test Scenarios

- Valid event ingestion.
- Invalid event payload rejection.
- Duplicate event prevention.
- Rule creation and updating.
- Rule threshold evaluation.
- Event time-window validation.
- Automatic incident creation.
- Prevention of duplicate active incidents.
- Incident acknowledgement and resolution.
- Dashboard statistics calculation.
- Notification retry handling.

## 11. HTTP Status Codes

| Status Code | Description |
|---|---|
| 200 | Successful request |
| 201 | Resource successfully created |
| 400 | Invalid request payload |
| 404 | Resource not found |
| 409 | Conflict or invalid state transition |
| 500 | Internal server error |

## 12. Future Enhancements

- Email and Slack notification integrations.
- Real-time dashboard updates using WebSockets.
- Role-based access control.
- Incident assignment to engineers.
- Advanced filtering and pagination.
- Historical event analytics.
- Configurable notification channels.
- Monitoring and health-check endpoints.

---

**Project:** Real-Time Incident Monitoring & Alerting Platform

**Framework:** NestJS

**Database:** PostgreSQL

**Queue:** Redis + BullMQ

**Testing:** Jest
