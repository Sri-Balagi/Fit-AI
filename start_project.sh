#!/bin/bash

# Function to kill background processes on exit
trap 'kill $(jobs -p)' EXIT

echo "Starting Backend..."
cd backend
source venv/bin/activate
uvicorn server:app --reload --port 8000 &
BACKEND_PID=$!
cd ..

echo "Starting Frontend..."
npm run dev

# Wait for backend
wait $BACKEND_PID
