FROM node:22-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy source code
COPY . .

# Build the application
RUN npm run build

# Expose the port the app runs on
EXPOSE 3000

# Start the application (push schema to DB, then start)
CMD ["sh", "-c", "npx prisma db push --accept-data-loss && npx tsx server.ts"]
