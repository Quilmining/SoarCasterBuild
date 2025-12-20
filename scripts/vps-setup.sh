#!/bin/bash
# ===========================================
# SOARCASTER VPS SETUP SCRIPT
# ===========================================
# Run this on a fresh Ubuntu 24.04 VPS
# Usage: sudo bash scripts/vps-setup.sh
# ===========================================

set -e

echo "🪂 SoarCaster VPS Setup"
echo "========================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if running as root
if [ "$EUID" -ne 0 ]; then
  echo -e "${RED}Please run as root (sudo bash scripts/vps-setup.sh)${NC}"
  exit 1
fi

# ===========================================
# SYSTEM UPDATE
# ===========================================
echo -e "\n${YELLOW}[1/8] Updating system...${NC}"
apt update && apt upgrade -y

# ===========================================
# INSTALL ESSENTIALS
# ===========================================
echo -e "\n${YELLOW}[2/8] Installing essential packages...${NC}"
apt install -y \
  curl \
  git \
  build-essential \
  ca-certificates \
  gnupg \
  lsb-release \
  ufw \
  fail2ban \
  htop \
  unzip

# ===========================================
# INSTALL NODE.JS 20
# ===========================================
echo -e "\n${YELLOW}[3/8] Installing Node.js 20...${NC}"
if ! command -v node &> /dev/null; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  apt install -y nodejs
  npm install -g pnpm
  echo -e "${GREEN}Node.js $(node -v) installed${NC}"
else
  echo -e "${GREEN}Node.js already installed: $(node -v)${NC}"
fi

# ===========================================
# INSTALL POSTGRESQL + POSTGIS
# ===========================================
echo -e "\n${YELLOW}[4/8] Installing PostgreSQL + PostGIS...${NC}"
if ! command -v psql &> /dev/null; then
  apt install -y postgresql postgresql-contrib postgis postgresql-15-postgis-3
  
  # Start PostgreSQL
  systemctl enable postgresql
  systemctl start postgresql
  
  echo -e "${GREEN}PostgreSQL installed${NC}"
else
  echo -e "${GREEN}PostgreSQL already installed${NC}"
fi

# ===========================================
# CONFIGURE POSTGRESQL
# ===========================================
echo -e "\n${YELLOW}[5/8] Configuring PostgreSQL...${NC}"

# Generate a random password
DB_PASSWORD=$(openssl rand -base64 24 | tr -dc 'a-zA-Z0-9' | head -c 32)

# Create database and user
sudo -u postgres psql <<EOF
-- Create user if not exists
DO \$\$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'soarcaster') THEN
    CREATE USER soarcaster WITH PASSWORD '${DB_PASSWORD}';
  END IF;
END
\$\$;

-- Create database if not exists
SELECT 'CREATE DATABASE soarcaster OWNER soarcaster'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'soarcaster')\gexec

-- Connect to database and enable PostGIS
\c soarcaster
CREATE EXTENSION IF NOT EXISTS postgis;

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE soarcaster TO soarcaster;
GRANT ALL ON SCHEMA public TO soarcaster;
EOF

echo -e "${GREEN}PostgreSQL configured${NC}"
echo -e "${YELLOW}Database password: ${DB_PASSWORD}${NC}"
echo -e "${YELLOW}Save this password! You'll need it for .env${NC}"

# ===========================================
# INSTALL REDIS
# ===========================================
echo -e "\n${YELLOW}[6/8] Installing Redis...${NC}"
if ! command -v redis-server &> /dev/null; then
  apt install -y redis-server
  
  # Configure Redis to use systemd
  sed -i 's/supervised no/supervised systemd/' /etc/redis/redis.conf
  
  # Enable and start Redis
  systemctl enable redis-server
  systemctl restart redis-server
  
  echo -e "${GREEN}Redis installed and running${NC}"
else
  echo -e "${GREEN}Redis already installed${NC}"
fi

# ===========================================
# INSTALL NGINX
# ===========================================
echo -e "\n${YELLOW}[7/8] Installing Nginx...${NC}"
if ! command -v nginx &> /dev/null; then
  apt install -y nginx
  systemctl enable nginx
  systemctl start nginx
  echo -e "${GREEN}Nginx installed${NC}"
else
  echo -e "${GREEN}Nginx already installed${NC}"
fi

# Create Nginx config for SoarCaster
cat > /etc/nginx/sites-available/soarcaster <<'NGINX'
server {
    listen 80;
    server_name soarcaster.com www.soarcaster.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
NGINX

# Enable the site
ln -sf /etc/nginx/sites-available/soarcaster /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default

# Test and reload Nginx
nginx -t && systemctl reload nginx

# ===========================================
# CONFIGURE FIREWALL
# ===========================================
echo -e "\n${YELLOW}[8/8] Configuring firewall...${NC}"
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable
echo -e "${GREEN}Firewall configured${NC}"

# ===========================================
# SUMMARY
# ===========================================
echo -e "\n${GREEN}========================================${NC}"
echo -e "${GREEN}✅ VPS Setup Complete!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo "Next steps:"
echo ""
echo "1. Clone the repository:"
echo "   git clone https://github.com/Quilmining/SoarCasterBuild.git /var/www/soarcaster"
echo ""
echo "2. Create .env file:"
echo "   cd /var/www/soarcaster"
echo "   cp .env.example .env"
echo ""
echo "3. Update .env with these values:"
echo "   DATABASE_URL=\"postgresql://soarcaster:${DB_PASSWORD}@localhost:5432/soarcaster\""
echo "   REDIS_URL=\"redis://localhost:6379\""
echo ""
echo "4. Install dependencies and run migrations:"
echo "   pnpm install"
echo "   pnpm db:migrate"
echo "   pnpm db:seed"
echo ""
echo "5. Build and start:"
echo "   pnpm build"
echo "   pnpm start"
echo ""
echo "6. (Optional) Install SSL with Certbot:"
echo "   apt install certbot python3-certbot-nginx"
echo "   certbot --nginx -d soarcaster.com -d www.soarcaster.com"
echo ""
echo -e "${YELLOW}⚠️  Remember to point soarcaster.com DNS to this server!${NC}"
