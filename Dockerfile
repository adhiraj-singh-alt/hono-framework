FROM oven/bun:1

WORKDIR /app

# Install dependencies (cached unless lockfile changes)
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

# Copy source and generate the Prisma client
COPY . .
RUN bunx prisma generate

EXPOSE 3000
CMD ["bun", "run", "start"]
