---
plan: "1.1"
phase: 1
wave: 1
depends_on: []
files_modified:
  - backend/package.json
  - backend/tsconfig.json
  - backend/src/index.ts
  - backend/src/redis.ts
  - .gitignore
requirements_addressed: [INFRA-01, INFRA-03]
autonomous: true
must_haves:
  truths:
    - "backend/package.json exists with TypeScript and Express dependencies"
    - "backend/tsconfig.json exists with strict mode enabled"
    - "backend/src/index.ts creates Express server listening on PORT env var"
    - "backend/src/redis.ts exports Redis singleton using ioredis"
    - "backend code compiles to JavaScript without TypeScript errors"
  artifacts:
    - path: "backend/package.json"
      provides: "Project metadata and dependencies"
      min_lines: 15
      must_contain: ["typescript", "express", "ioredis", "ts-node", "node-cron", "axios"]
    - path: "backend/tsconfig.json"
      provides: "TypeScript configuration in strict mode"
      must_contain: ["strict", "true", "target", "module"]
    - path: "backend/src/index.ts"
      provides: "Express server entry point"
      must_contain: ["import", "express", "app.listen"]
    - path: "backend/src/redis.ts"
      provides: "Redis client singleton"
      must_contain: ["export", "Redis", "new Redis"]
    - path: ".gitignore"
      provides: "VCS ignore rules"
      must_contain: ["node_modules", ".env"]
  key_links:
    - from: "backend/package.json"
      to: "backend/src/index.ts"
      via: "npm dependencies (express, ioredis)"
      pattern: "dependencies"
    - from: "backend/tsconfig.json"
      to: "backend/src/**"
      via: "TypeScript compilation config"
      pattern: "strict"
    - from: "backend/src/index.ts"
      to: "backend/src/redis.ts"
      via: "import Redis client"
      pattern: "import.*redis"
---

<objective>
Crear la estructura base del monorepo con configuración TypeScript, dependencias iniciales y cliente Redis singleton.

**Purpose:** Establecer los cimientos para que el backend pueda compilar TypeScript sin errores y acceder a Redis.

**Output:**
- Directorio backend/ con src/, package.json, tsconfig.json, .gitignore
- Express server que inicia en backend/src/index.ts
- Redis client singleton en backend/src/redis.ts
- All TypeScript dependencies installed and configured
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/PROJECT.md
@.planning/ROADMAP.md
@.planning/REQUIREMENTS.md
</context>

<tasks>

<task type="auto">
  <name>Task 1.1.1: Crear estructura de directorios y package.json</name>
  <files>backend/package.json, backend/.gitignore</files>
  <read_first>
    - backend/package.json (if exists)
    - root .gitignore (to check existing patterns)
  </read_first>
  <action>
    1. Create directory structure:
       - mkdir -p backend/src backend/src/routes frontend
    
    2. Create backend/package.json with:
       {
         "name": "timefm-backend",
         "version": "0.0.1",
         "description": "Backend para Asesor de Dólar Cripto",
         "type": "module",
         "main": "dist/index.js",
         "scripts": {
           "dev": "ts-node src/index.ts",
           "build": "tsc",
           "start": "node dist/index.js",
           "typecheck": "tsc --noEmit"
         },
         "dependencies": {
           "express": "^4.18.2",
           "ioredis": "^5.3.2",
           "node-cron": "^3.0.2",
           "axios": "^1.6.0"
         },
         "devDependencies": {
           "typescript": "^5.2.0",
           "ts-node": "^10.9.1",
           "@types/express": "^4.17.17",
           "@types/node": "^20.3.1"
         }
       }
    
    3. Create backend/.gitignore with:
       node_modules/
       .env
       .env.local
       .env.*.local
       dist/
       *.log
       .DS_Store
       .vscode/
    
    4. Run: npm install (from backend/ directory to lock dependencies)
  </action>
  <verify>
    <automated>
      test -f backend/package.json && \
      grep -q '"typescript"' backend/package.json && \
      grep -q '"express"' backend/package.json && \
      grep -q '"ioredis"' backend/package.json && \
      grep -q '"node-cron"' backend/package.json && \
      grep -q '"axios"' backend/package.json && \
      test -f backend/package-lock.json
    </automated>
  </verify>
  <done>
    - backend/package.json exists with all required dependencies
    - node_modules/ installed with package-lock.json
    - backend/.gitignore created with node_modules and .env patterns
  </done>
</task>

<task type="auto">
  <name>Task 1.1.2: Configurar tsconfig.json en strict mode</name>
  <files>backend/tsconfig.json</files>
  <read_first>
    - backend/package.json (to verify TypeScript version)
    - backend/tsconfig.json (if exists)
  </read_first>
  <action>
    Create backend/tsconfig.json with TypeScript strict mode enabled:
    {
      "compilerOptions": {
        "target": "ES2020",
        "module": "ES2020",
        "lib": ["ES2020"],
        "outDir": "./dist",
        "rootDir": "./src",
        "strict": true,
        "esModuleInterop": true,
        "skipLibCheck": true,
        "forceConsistentCasingInFileNames": true,
        "resolveJsonModule": true,
        "declaration": true,
        "declarationMap": true,
        "sourceMap": true,
        "moduleResolution": "node",
        "allowSyntheticDefaultImports": true
      },
      "include": ["src/**/*"],
      "exclude": ["node_modules", "dist"]
    }
  </action>
  <verify>
    <automated>
      test -f backend/tsconfig.json && \
      grep -q '"strict": true' backend/tsconfig.json && \
      grep -q '"target": "ES2020"' backend/tsconfig.json && \
      grep -q '"module": "ES2020"' backend/tsconfig.json && \
      grep -q '"outDir": "./dist"' backend/tsconfig.json
    </automated>
  </verify>
  <done>
    - tsconfig.json exists with strict: true
    - Output target is ES2020 modules
    - Source maps and declaration files enabled for debugging
  </done>
</task>

<task type="auto">
  <name>Task 1.1.3: Crear Redis client singleton</name>
  <files>backend/src/redis.ts</files>
  <read_first>
    - backend/package.json (to verify ioredis is listed)
    - backend/tsconfig.json (to verify TypeScript config)
  </read_first>
  <action>
    Create backend/src/redis.ts with Redis singleton using ioredis:
    
    import Redis from 'ioredis';

    const redis = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379', 10),
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
    });

    redis.on('error', (err) => {
      console.error('Redis connection error:', err);
    });

    redis.on('connect', () => {
      console.log('Connected to Redis');
    });

    export default redis;
  </action>
  <verify>
    <automated>
      test -f backend/src/redis.ts && \
      grep -q "import Redis from 'ioredis'" backend/src/redis.ts && \
      grep -q "new Redis" backend/src/redis.ts && \
      grep -q "export default redis" backend/src/redis.ts
    </automated>
  </verify>
  <done>
    - backend/src/redis.ts exports Redis singleton
    - Singleton reads REDIS_HOST and REDIS_PORT from environment
    - Error handling and reconnection logic included
  </done>
</task>

<task type="auto">
  <name>Task 1.1.4: Crear Express server básico en index.ts</name>
  <files>backend/src/index.ts</files>
  <read_first>
    - backend/package.json (to verify express and ts-node listed)
    - backend/src/redis.ts (to see Redis client export)
    - backend/tsconfig.json (to verify TypeScript config)
  </read_first>
  <action>
    Create backend/src/index.ts with basic Express server:
    
    import express from 'express';
    import redis from './redis.js';

    const app = express();
    const PORT = process.env.PORT || 3000;

    // Middleware
    app.use(express.json());

    // Health check route (placeholder, will be moved to routes/ in Plan 1.2)
    app.get('/health', async (req, res) => {
      try {
        const redisStatus = await redis.ping();
        res.json({
          status: 'ok',
          redis: redisStatus === 'PONG' ? 'ok' : 'error',
        });
      } catch (error) {
        res.status(500).json({
          status: 'error',
          redis: 'error',
          message: String(error),
        });
      }
    });

    // Start server
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  </action>
  <verify>
    <automated>
      test -f backend/src/index.ts && \
      grep -q "import express from 'express'" backend/src/index.ts && \
      grep -q "import redis from './redis" backend/src/index.ts && \
      grep -q "app.listen" backend/src/index.ts && \
      grep -q "app.get('/health'" backend/src/index.ts
    </automated>
  </verify>
  <done>
    - backend/src/index.ts created with Express server
    - Server imports Redis client singleton
    - Placeholder /health endpoint present (verifies Redis connectivity)
    - Server listens on PORT environment variable
  </done>
</task>

<task type="auto">
  <name>Task 1.1.5: Verificar compilación TypeScript sin errores</name>
  <files>backend/src/index.ts, backend/src/redis.ts, backend/tsconfig.json</files>
  <read_first>
    - backend/src/index.ts (to check syntax)
    - backend/src/redis.ts (to check syntax)
    - backend/package.json (to verify TypeScript is installed)
  </read_first>
  <action>
    Run TypeScript compiler to verify strict mode compliance:
    
    1. From backend/ directory, run: npm run typecheck
    2. If errors occur:
       - Verify all import paths use .js extensions for ESM (e.g., './redis.js')
       - Ensure all variables are typed (strict mode)
       - Check that all async functions have proper return types
    3. Once typecheck passes, run: npm run build to generate dist/ directory
  </action>
  <verify>
    <automated>
      cd backend && npm run typecheck 2>&1 | grep -q "Found 0 errors" && \
      cd backend && npm run build && \
      test -d backend/dist && \
      test -f backend/dist/index.js && \
      test -f backend/dist/redis.js
    </automated>
  </verify>
  <done>
    - TypeScript compilation succeeds with zero errors in strict mode
    - backend/dist/ directory created with compiled JavaScript
    - All .ts files in backend/src/ compile to corresponding .js files in dist/
  </done>
</task>

</tasks>

<verification>
After all tasks complete:

1. Verify directory structure:
   - ls -la backend/src/ contains: index.ts, redis.ts, routes/ (empty)
   - ls -la backend/ contains: package.json, package-lock.json, tsconfig.json, dist/, node_modules/

2. Verify TypeScript compilation:
   - backend/dist/index.js exists and is valid JavaScript
   - npm run typecheck in backend/ reports "Found 0 errors"

3. Verify dependencies:
   - npm ls (from backend/) shows all required packages installed

4. Verify code structure:
   - grep "export default redis" backend/dist/redis.js succeeds
   - grep "app.listen" backend/dist/index.js succeeds
</verification>

<success_criteria>
- [x] Monorepo structure created (backend/, frontend/ directories)
- [x] backend/package.json includes all dependencies: typescript, ts-node, express, ioredis, node-cron, axios
- [x] backend/tsconfig.json configured with strict: true
- [x] backend/src/redis.ts exports Redis singleton with proper error handling
- [x] backend/src/index.ts creates Express server with /health endpoint
- [x] TypeScript compilation succeeds without errors
- [x] backend/dist/ contains compiled JavaScript output
</success_criteria>

<output>
After completion, create `.planning/phases/01-foundation/01-PLAN-1.1-SUMMARY.md` with:
- Files created and their purpose
- TypeScript compilation success confirmation
- Dependencies installed (from package-lock.json)
- Next step: Plan 1.2 (Docker Compose setup)
</output>
