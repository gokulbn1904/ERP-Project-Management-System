# Quick Start Guide

Follow these steps to get the Mini ERP system running locally.

## Prerequisites

- Node.js v14+ (Download from https://nodejs.org/)
- MongoDB (Local or Atlas account from https://www.mongodb.com/cloud/atlas)
- Git
- Code editor (VS Code recommended)

## Step 1: Initial Setup (First Time Only)

### Clone or Extract Project
```bash
cd "ERP-Project-Management-System
"
```

### Backend Setup

```bash
# Navigate to backend folder
cd backend

# Install all dependencies
npm install

# Create .env file
# Copy content from .env.example or create new file with this content:
PORT=5000
MONGODB_URI=mongodb://localhost:27017/mini-erp
JWT_SECRET=mini_erp_jwt_secret_key_2026_secure
JWT_EXPIRE=7d
CLIENT_URL=http://localhost:5173
NODE_ENV=development

# Start backend server
npm run dev
```

✅ Backend will run on `http://localhost:5000`

### Frontend Setup (In New Terminal)

```bash
# Navigate to frontend folder
cd frontend

# Install all dependencies
npm install

# Start frontend server
npm run dev
```

✅ Frontend will run on `http://localhost:5173`

## Step 2: Database Setup

### Option A: Local MongoDB

**Windows:**
1. Download MongoDB Community Server from https://www.mongodb.com/try/download/community
2. Run the installer and follow the setup wizard
3. MongoDB will start automatically as a Windows service
4. Connection string: `mongodb://localhost:27017/mini-erp`

**macOS:**
```bash
# Install using Homebrew
brew tap mongodb/brew
brew install mongodb-community

# Start MongoDB
brew services start mongodb-community

# Connection string: mongodb://localhost:27017/mini-erp
```

**Linux (Ubuntu/Debian):**
```bash
# Install MongoDB
wget -qO - https://www.mongodb.org/static/pgp/server-5.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/5.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-5.0.list
sudo apt-get update
sudo apt-get install -y mongodb-org

# Start MongoDB
sudo systemctl start mongod

# Connection string: mongodb://localhost:27017/mini-erp
```

### Option B: MongoDB Atlas (Cloud - Recommended for Deployment)

1. Create account at https://www.mongodb.com/cloud/atlas
2. Create a free cluster
3. Create database user (username & password)
4. Get connection string
5. Update `MONGODB_URI` in `.env`:
   ```
   MONGODB_URI=mongodb+srv://username:password@your-cluster.mongodb.net/mini-erp?retryWrites=true&w=majority
   ```

## Step 3: Test the Application

1. Open `http://localhost:5173` in your browser
2. You should see the login page
3. Use demo credentials to login:
   - Email: `admin@erp.com`
   - Password: `password123`
   - Role: Admin

4. Other demo users:
   - Manager: `manager@erp.com` / `password123`
   - Developer: `dev@erp.com` / `password123`

## Stopping the Servers

**Backend:**
- Press `Ctrl + C` in the backend terminal

**Frontend:**
- Press `Ctrl + C` in the frontend terminal

## Restarting After Initial Setup

### Terminal 1 - Backend
```bash
cd backend
npm run dev
```

### Terminal 2 - Frontend
```bash
cd frontend
npm run dev
```

## Troubleshooting

### Backend won't start
1. Check if MongoDB is running
2. Check if port 5000 is available
3. Verify `.env` file exists and has correct values
4. Delete `node_modules` and run `npm install` again

### Frontend won't start
1. Check if port 5173 is available
2. Verify `.env` file exists
3. Delete `node_modules` and run `npm install` again

### Can't connect to MongoDB
1. Check if MongoDB service is running
2. Verify connection string in `.env`
3. If using Atlas, check if IP is whitelisted

### CORS Errors
1. Make sure `CLIENT_URL` in backend `.env` matches your frontend URL
2. Restart backend server after changing `.env`

## Environment Variables Explanation

### Backend (.env)

| Variable | Purpose | Default |
|----------|---------|---------|
| MONGODB_URI | MongoDB connection string | mongodb://localhost:27017/mini-erp |
| JWT_SECRET | Secret key for JWT tokens | mini_erp_jwt_secret_key_2026_secure |
| JWT_EXPIRE | JWT token expiration time | 7d |
| PORT | Server port | 5000 |
| CLIENT_URL | Frontend URL for CORS | http://localhost:5173 |
| NODE_ENV | Environment | development |

### Frontend (.env)

| Variable | Purpose | Default |
|----------|---------|---------|
| VITE_API_URL | Backend API URL | http://localhost:5000 |

## Next Steps

- Explore the dashboard
- Create projects and tasks
- Manage team members
- Check out the analytics
- Read README.md for deployment options

## Support

If you encounter issues:
1. Check the troubleshooting section
2. Review error messages in console
3. Ensure all prerequisites are installed
4. Check that MongoDB is running
5. Verify port availability
