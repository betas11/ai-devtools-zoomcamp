# ==========================================
# STAGE 1: Build the Client (Frontend)
# ==========================================
FROM node:18-alpine AS client-builder

WORKDIR /app/client

# Copy dependency definitions
COPY client/package*.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY client/ .

# Build the React application (Output goes to /app/client/dist)
RUN npm run build


# ==========================================
# STAGE 2: Setup the Server (Backend)
# ==========================================
FROM node:18-alpine

WORKDIR /app

# Copy server dependency definitions
COPY server/package*.json ./

# Install production dependencies only
RUN npm ci --omit=dev

# Copy server source code
COPY server/ .

# Copy built frontend assets from Stage 1 to server's public folder
COPY --from=client-builder /app/client/dist ./public

# Set environment variables
ENV NODE_ENV=production
ENV PORT=4000

# Expose the port
EXPOSE 4000

# Start the server
CMD ["node", "index.js"]