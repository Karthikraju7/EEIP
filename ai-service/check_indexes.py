from qdrant_client import QdrantClient
from app.config import settings

client = QdrantClient(url=settings.qdrant_url, api_key=settings.qdrant_api_key or None)
names = [c.name for c in client.get_collections().collections]
print("collections:", names)

if settings.qdrant_collection in names:
    info = client.get_collection(settings.qdrant_collection)
    print("points:", info.points_count)
    print("indexes:", list(info.payload_schema.keys()))
else:
    print("collection not created yet")