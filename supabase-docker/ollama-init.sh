#!/bin/bash

# Ollama initialization script
# This script starts Ollama and pulls recommended models for the learning app

echo "🚀 Starting Ollama server..."

# Start Ollama in the background
ollama serve &

# Wait for Ollama to be ready
echo "⏳ Waiting for Ollama to be ready..."
while ! curl -s http://localhost:11434/api/tags >/dev/null 2>&1; do
    sleep 2
done

echo "✅ Ollama server is ready!"

# Pull recommended model for language learning
echo "📥 Pulling gemma3n:e4b model..."

echo "Pulling gemma3n:e4b (Google's educational model)..."
ollama pull gemma3n:e4b

echo "✅ Model downloaded successfully!"

# List available models
echo "📋 Available models:"
ollama list

echo "🎉 Ollama setup complete! The server is ready to use."

# Keep the container running
wait
