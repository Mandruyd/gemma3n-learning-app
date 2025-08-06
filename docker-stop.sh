#!/bin/bash

echo "🛑 Stopping Learning App..."

#!/bin/bash
echo "🛑 Stopping Learning App Docker services..."

# Stop all services
docker compose down

echo "✅ All services stopped."
echo ""
echo "💡 To start again: bash docker-start.sh"
echo "🧹 To clean everything: docker compose down -v --remove-orphans"

# Ask if user wants to stop Supabase
read -p "Do you want to stop Supabase as well? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "🗄️  Stopping Supabase..."
    cd supabase-docker && docker compose down
    cd ..
fi

echo "✅ Stopped successfully!"
