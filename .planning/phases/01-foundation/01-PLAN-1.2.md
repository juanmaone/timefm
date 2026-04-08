---
plan: "1.2"
phase: 1
wave: 2
depends_on: ["1.1"]
files_modified:
  - docker-compose.yml
  - backend/Dockerfile
  - backend/src/routes/health.ts
  - .env.example
requirements_addressed: [INFRA-02, INFRA-04]
autonomous: true
must_haves:
  truths:
    - "docker-compose.yml defines backend and redis services"
    - "docker-compose up starts backend without errors"
    - "GET /health returns JSON with redis status"
    - "Redis service is accessible from backend container"
    - "Dockerfile builds backend from TypeScript to JavaScript"
  artifacts:
    - path: "docker-compose.yml"
      provides: "Multi-service orchestration config"
      must_contain: ["services", "backend", "redis", "build", "image"]
    - path: "backend/Dockerfile"
      provides: "Multi-stage backend build"
      must_contain: ["FROM", "as build", "npm run build", "npm start"]
    - path: "backend/src/routes/health.ts"
      provides: "Health check endpoint"
      must_contain: ["router.get", "/health", "redis.ping"]
    - path: ".env.example"
      provides: "Environment variable template"
      must_contain: ["PORT", "REDIS_URL", "REDIS_HOST", "REDIS_PORT"]
  key_links:
    - from: "docker-compose.yml"
      to: "backend/Dockerfile"
      via: "build context"
      pattern: "build"
    - from: "docker-compose.yml"
      to: "backend/src/index.ts"
      via: "port mapping and env vars"
      pattern: "ports|environment"
    - from: "backend/Dockerfile"
      to: "backend/src/**"
      via: "multi-stage build"
      pattern: "RUN npm run build"
    - from: "backend/src/routes/health.ts"
      to: "backend/src/redis.ts"
      via: "Redis client import"
      pattern: "import.*redis"
    - from: "backend/src/index.ts"
      to: "backend/src/routes/health.ts"
      via: "route registration"
      pattern: "app.use.*routes"
---

<objective>
Crear Docker Compose configuration con backend y Redis, implementar el endpoint /health que verifica la conexión Redis, y crear template de variables de entorno.

**Purpose:** Permitir que docker-compose up levante toda la infraestructura en un comando, con health check para validar la integración entre backend y Redis.

**Output:**
- docker-compose.yml con 2 servicios (backend, redis)
- backend/Dockerfile con build multi-stage
- backend/src/routes/health.ts con verificación Redis
- .env.example con variables de configuración
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/PROJECT.md
@.planning/ROADMAP.md
@.planning/REQUIREMENTS.md
@.planning/phases/01-foundation/01-PLAN-1.1-SUMMARY.md

# From Plan 1.1, backend/ has:
# - package.json with express, ioredis, ts-node, node-cron, axios
# - tsconfig.json in strict mode
# - src/index.ts with Express server
# - src/redis.ts with Redis singleton
# - dist/ with compiled JavaScript
</context>

<tasks>

<task type="auto">
  <name>Task 1.2.1: Crear Health router en backend/src/routes/health.ts</name>
  <files>backend/src/routes/health.ts</files>
  <read_first>
    - backend/src/redis.ts (to understand Redis export)
    - backend/src/index.ts (to understand server structure)
  </read_first>
  <action>
    Create backend/src/routes/health.ts with Express Router that verifies Redis connectivity:
    
    import express from 'express';
    import redis from '../redis.js';

    const router = express.Router();

    router.get('/health', async (req, res) => {
      try {
        // Verify Redis is accessible by sending PING command
        const redisResponse = await redis.ping();
        
        res.json({
          status: 'ok',
          redis: redisResponse === 'PONG' ? 'ok' : 'error',
          timestamp: new Date().toISOString(),
        });
      } catch (error) {
        res.status(503).json({
          status: 'error',
          redis: 'error',
          error: error instanceof Error ? error.message : 'Unknown error',
          timestamp: new Date().toISOString(),
        });
      }
    });

    export default router;
  </action>
  <verify>
    <automated>
      test -f backend/src/routes/health.ts && \
      grep -q "import express from 'express'" backend/src/routes/health.ts && \
      grep -q "import redis from '../redis" backend/src/routes/health.ts && \
      grep -q "router.get('/health'" backend/src/routes/health.ts && \
      grep -q "redis.ping()" backend/src/routes/health.ts && \
      grep -q "export default router" backend/src/routes/health.ts
    </automated>
  </verify>
  <done>
    - backend/src/routes/health.ts created
    - Router imports Redis singleton from src/redis.ts
    - GET /health endpoint returns JSON with status and redis fields
    - Handles both success (PONG) and error cases
    - Returns 503 on Redis connection failure
  </done>
</task>

<task type="auto">
  <name>Task 1.2.2: Actualizar backend/src/index.ts para usar routes/health.ts</name>
  <files>backend/src/index.ts</files>
  <read_first>
    - backend/src/index.ts (current version from Plan 1.1)
    - backend/src/routes/health.ts (to verify route structure)
  </read_first>
  <action>
    Replace the inline health endpoint in backend/src/index.ts with router import:
    
    REMOVE the inline /health route from index.ts (lines with app.get('/health'...))
    
    ADD at top with other imports:
    import healthRoutes from './routes/health.js';
    
    ADD after middleware setup (after app.use(express.json())):
    app.use('/', healthRoutes);
    
    Final structure should be:
    import express from 'express';
    import redis from './redis.js';
    import healthRoutes from './routes/health.js';

    const app = express();
    const PORT = process.env.PORT || 3000;

    app.use(express.json());
    app.use('/', healthRoutes);

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  </action>
  <verify>
    <automated>
      test -f backend/src/index.ts && \
      grep -q "import healthRoutes from './routes/health" backend/src/index.ts && \
      grep -q "app.use('/', healthRoutes)" backend/src/index.ts && \
      ! grep -q "app.get('/health'" backend/src/index.ts
    </automated>
  </verify>
  <done>
    - backend/src/index.ts updated to import health router
    - Inline /health endpoint removed
    - Health routes registered with app.use
  </done>
</task>

<task type="auto">
  <name>Task 1.2.3: Crear backend/Dockerfile con build multi-stage</name>
  <files>backend/Dockerfile</files>
  <read_first>
    - backend/package.json (to verify dependencies)
    - backend/tsconfig.json (to understand build config)
  </read_first>
  <action>
    Create backend/Dockerfile with multi-stage build (build stage → runtime stage):
    
    # Stage 1: Build
    FROM node:20-alpine AS build
    
    WORKDIR /app
    
    # Copy package files
    COPY package*.json ./
    
    # Install dependencies
    RUN npm ci
    
    # Copy source code
    COPY src ./src
    COPY tsconfig.json ./
    
    # Build TypeScript to JavaScript
    RUN npm run build
    
    # Stage 2: Runtime
    FROM node:20-alpine
    
    WORKDIR /app
    
    # Copy package files
    COPY package*.json ./
    
    # Install production dependencies only
    RUN npm ci --only=production
    
    # Copy compiled JavaScript from build stage
    COPY --from=build /app/dist ./dist
    
    # Expose port
    EXPOSE 3000
    
    # Health check (optional but recommended)
    HEALTHCHECK --interval=10s --timeout=5s --start-period=5s --retries=3 \
      CMD node -e "require('http').get('http://localhost:3000/health', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"
    
    # Start application
    CMD ["npm", "start"]
  </action>
  <verify>
    <automated>
      test -f backend/Dockerfile && \
      grep -q "FROM node:20-alpine AS build" backend/Dockerfile && \
      grep -q "RUN npm run build" backend/Dockerfile && \
      grep -q "FROM node:20-alpine" backend/Dockerfile && \
      grep -q "COPY --from=build /app/dist ./dist" backend/Dockerfile && \
      grep -q "npm ci --only=production" backend/Dockerfile && \
      grep -q "EXPOSE 3000" backend/Dockerfile
    </automated>
  </verify>
  <done>
    - backend/Dockerfile created with multi-stage build
    - Build stage compiles TypeScript using npm run build
    - Runtime stage includes only production dependencies
    - Compiled dist/ directory copied to runtime container
    - HEALTHCHECK configured for container orchestration
    - Application starts with npm start
  </done>
</task>

<task type="auto">
  <name>Task 1.2.4: Crear docker-compose.yml con backend y redis</name>
  <files>docker-compose.yml</files>
  <read_first>
    - backend/Dockerfile (to verify build context)
    - backend/package.json (to check PORT default)
  </read_first>
  <action>
    Create docker-compose.yml in project root (same level as backend/, frontend/):
    
    version: '3.8'

    services:
      redis:
        image: redis:7-alpine
        container_name: timefm-redis
        ports:
          - "6379:6379"
        volumes:
          - redis_data:/data
        healthcheck:
          test: ["CMD", "redis-cli", "ping"]
          interval: 5s
          timeout: 3s
          retries: 5
        networks:
          - timefm-network

      backend:
        build:
          context: ./backend
          dockerfile: Dockerfile
        container_name: timefm-backend
        ports:
          - "3000:3000"
        environment:
          PORT: 3000
          REDIS_HOST: redis
          REDIS_PORT: 6379
        depends_on:
          redis:
            condition: service_healthy
        networks:
          - timefm-network
        restart: unless-stopped

    volumes:
      redis_data:

    networks:
      timefm-network:
        driver: bridge
  </action>
  <verify>
    <automated>
      test -f docker-compose.yml && \
      grep -q "version: '3.8'" docker-compose.yml && \
      grep -q "redis:" docker-compose.yml && \
      grep -q "backend:" docker-compose.yml && \
      grep -q "image: redis:7-alpine" docker-compose.yml && \
      grep -q "context: ./backend" docker-compose.yml && \
      grep -q "REDIS_HOST: redis" docker-compose.yml && \
      grep -q "depends_on:" docker-compose.yml
    </automated>
  </verify>
  <done>
    - docker-compose.yml created with 2 services: redis and backend
    - redis service uses official alpine image with healthcheck
    - backend service builds from ./backend/Dockerfile
    - Environment variables set: PORT, REDIS_HOST, REDIS_PORT
    - Backend depends_on redis with service_healthy condition
    - Both services share timefm-network bridge network
    - Redis data persisted in named volume redis_data
  </done>
</task>

<task type="auto">
  <name>Task 1.2.5: Crear .env.example con variables de configuración</name>
  <files>.env.example</files>
  <read_first>
    - docker-compose.yml (to verify environment variables)
    - backend/src/redis.ts (to check expected env var names)
  </read_first>
  <action>
    Create .env.example in project root with configuration template:
    
    # Backend Server
    PORT=3000
    
    # Redis Connection
    REDIS_HOST=localhost
    REDIS_PORT=6379
    REDIS_URL=redis://localhost:6379
    
    # Node Environment
    NODE_ENV=development
  </action>
  <verify>
    <automated>
      test -f .env.example && \
      grep -q "PORT=" .env.example && \
      grep -q "REDIS_HOST=" .env.example && \
      grep -q "REDIS_PORT=" .env.example && \
      grep -q "REDIS_URL=" .env.example && \
      grep -q "NODE_ENV=" .env.example
    </automated>
  </verify>
  <done>
    - .env.example created with configuration template
    - Includes PORT (3000), REDIS_HOST (localhost), REDIS_PORT (6379)
    - REDIS_URL and NODE_ENV documented
    - Template ready for users to copy to .env for local development
  </done>
</task>

<task type="auto">
  <name>Task 1.2.6: Recompilar backend y verificar docker-compose up</name>
  <files>backend/src/index.ts, backend/src/routes/health.ts</files>
  <read_first>
    - backend/src/index.ts (updated version)
    - backend/src/routes/health.ts (new file)
    - backend/package.json (to verify build scripts)
  </read_first>
  <action>
    1. From backend/ directory, compile updated TypeScript:
       npm run build
    
    2. Verify dist/ has both index.js and routes/health.js:
       ls -la backend/dist/
       ls -la backend/dist/routes/
    
    3. Build Docker images:
       docker-compose build
    
    4. Start services:
       docker-compose up &
       (run in background)
    
    5. Wait 10 seconds for services to start
    
    6. Test health endpoint from host:
       curl http://localhost:3000/health
    
    7. Verify response contains { status: 'ok', redis: 'ok' }
    
    8. Stop services:
       docker-compose down
  </action>
  <verify>
    <automated>
      cd backend && npm run build && \
      test -f backend/dist/index.js && \
      test -f backend/dist/routes/health.js && \
      docker-compose build 2>&1 | grep -q "Successfully tagged" && \
      docker-compose up -d && \
      sleep 10 && \
      curl -s http://localhost:3000/health | grep -q '"status":"ok"' && \
      curl -s http://localhost:3000/health | grep -q '"redis":"ok"' && \
      docker-compose down
    </automated>
  </verify>
  <done>
    - backend/dist/ updated with compiled TypeScript including health routes
    - docker-compose build succeeds and tags images
    - docker-compose up -d starts both redis and backend services
    - curl http://localhost:3000/health returns JSON with status and redis fields
    - Response includes { status: "ok", redis: "ok" }
  </done>
</task>

</tasks>

<verification>
After all tasks complete:

1. Verify Docker Compose configuration:
   - docker-compose config returns valid YAML
   - Both services (redis, backend) are defined
   - Health checks are present for both

2. Verify endpoints:
   - curl http://localhost:3000/health (when running) returns status + redis
   - Response status code is 200 on success, 503 on Redis error

3. Verify file structure:
   - docker-compose.yml exists at project root
   - backend/Dockerfile exists
   - backend/src/routes/health.ts exists
   - .env.example exists with required variables

4. Verify TypeScript compilation:
   - npm run build (from backend/) completes with no errors
   - backend/dist/routes/health.js exists

5. Verify Docker build:
   - docker build backend/ succeeds
   - Images are tagged and ready for docker-compose
</verification>

<success_criteria>
- [x] docker-compose.yml created at project root with redis and backend services
- [x] backend/Dockerfile created with multi-stage build (TypeScript → JavaScript)
- [x] backend/src/routes/health.ts exports router with GET /health endpoint
- [x] GET /health returns { status: "ok", redis: "ok" } when Redis is connected
- [x] GET /health returns 503 error when Redis connection fails
- [x] backend/src/index.ts updated to use routes/health.ts
- [x] .env.example created with PORT, REDIS_HOST, REDIS_PORT, REDIS_URL, NODE_ENV
- [x] docker-compose build succeeds without errors
- [x] docker-compose up starts both Redis and backend services
- [x] Phase success criteria met: docker-compose up + curl /health returns ok
</success_criteria>

<output>
After completion, create `.planning/phases/01-foundation/01-PLAN-1.2-SUMMARY.md` with:
- Docker Compose structure and services defined
- Health endpoint verification results
- Files created (docker-compose.yml, Dockerfile, .env.example)
- docker-compose up and curl /health test results
- Status: Phase 1 complete, ready for Phase 2
</output>
