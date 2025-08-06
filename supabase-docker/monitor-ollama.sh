#!/bin/bash

# Ollama GPU Status and Performance Monitor
# This script shows the current status and performance metrics

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🔍 Ollama Performance Monitor${NC}"
echo "================================"

# Check if Ollama container is running
if ! docker ps | grep -q "learning-app-ollama"; then
    echo -e "${RED}❌ Ollama container is not running${NC}"
    echo "Start it with: ./start-ollama.sh"
    exit 1
fi

echo -e "${GREEN}✓ Ollama container is running${NC}"
echo ""

# Check GPU availability
if command -v nvidia-smi &> /dev/null; then
    echo -e "${BLUE}🖥 GPU Information:${NC}"
    nvidia-smi --query-gpu=name,driver_version,memory.total,memory.used,utilization.gpu --format=csv,noheader,nounits
    echo ""
    
    echo -e "${BLUE}🔥 GPU Processes:${NC}"
    nvidia-smi --query-compute-apps=pid,process_name,used_memory --format=csv,noheader,nounits
    echo ""
else
    echo -e "${YELLOW}ℹ No NVIDIA GPU detected or nvidia-smi not available${NC}"
    echo ""
fi

# Check Ollama status
echo -e "${BLUE}🤖 Ollama Status:${NC}"
if curl -s http://localhost:11434/api/tags &> /dev/null; then
    echo -e "${GREEN}✓ Ollama API is responding${NC}"
    
    echo -e "${BLUE}📚 Available Models:${NC}"
    docker exec learning-app-ollama ollama list
    echo ""
    
    echo -e "${BLUE}💾 Disk Usage:${NC}"
    docker exec learning-app-ollama du -sh /root/.ollama/models 2>/dev/null || echo "No models directory found"
    
else
    echo -e "${RED}❌ Ollama API is not responding${NC}"
fi

echo ""
echo -e "${BLUE}🔧 Container Stats:${NC}"
docker stats learning-app-ollama --no-stream --format "table {{.Container}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.MemPerc}}\t{{.NetIO}}\t{{.BlockIO}}"

echo ""
echo -e "${BLUE}📊 Recent Logs (last 10 lines):${NC}"
docker logs learning-app-ollama --tail 10

echo ""
echo -e "${BLUE}💡 Performance Tips:${NC}"
if command -v nvidia-smi &> /dev/null; then
    echo "- GPU models load faster and run 10-50x faster than CPU"
    echo "- Monitor GPU memory with: watch nvidia-smi"
else
    echo "- For better performance, consider GPU acceleration"
    echo "- CPU inference works but is slower"
fi
echo "- Models are cached in ./volumes/ollama for faster loading"
