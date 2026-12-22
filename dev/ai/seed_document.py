"""Local development only: index the sample-*.md files as company and tender documents, because Ingestion cannot take in a file yet.

It runs inside the llm-ingestion container and calls Ingestion's own store stage, so R&G creates the
collection and the rows and vectors are written by the same code a real ingest would use. What it replaces:
upload, decryption, parsing and chunking (one chunk per "##" section). See docker-compose.yml.

For the tender it also marks R&G's collection active and owned by one test department, which Tender and IAM
events would do. TENDER and DEPARTMENT must match AI_TENDER and AI_IDENTITY in rsbuild.config.ts.

    docker compose exec -T llm-ingestion python /dev-ai/seed_document.py
"""

import asyncio
import os
import uuid
from pathlib import Path

import asyncpg
from qdrant_client import AsyncQdrantClient

from ingestion.application.store import StoreStage
from ingestion.domain.chunks import Chunk
from ingestion.domain.collections import TENANT_WIDE_ID, Placed
from ingestion.infrastructure.config import Settings
from ingestion.infrastructure.gateway_client import GatewayClient
from ingestion.infrastructure.pools import create_pool
from ingestion.infrastructure.postgres.chunks import PgChunks
from ingestion.infrastructure.postgres.intents import PgIntents
from ingestion.infrastructure.postgres.roles import PgRoles
from ingestion.infrastructure.postgres.tx import PgTxRunner
from ingestion.infrastructure.postgres.versions import PgVersions
from ingestion.infrastructure.outbox import PgOutbox
from ingestion.infrastructure.qdrant.adapter import QdrantIndex
from ingestion.infrastructure.rg_client import RgClient

TENANT = uuid.UUID(os.environ.get("SEED_TENANT_ID", "7ca648b2-b432-4744-884c-35fd556a310c"))
TENDER = uuid.UUID("b1d00000-0000-4000-8000-000000000001")
DEPARTMENT = uuid.UUID("de9a0000-0000-4000-8000-000000000001")


async def open_tender_collection() -> None:
    conn = await asyncpg.connect(os.environ["MIGRATION_DATABASE_URL"])
    try:
        async with conn.transaction():
            await conn.execute("SET LOCAL ROLE rag_owner")
            await conn.execute("SELECT set_config('app.tenant_id', $1, true)", str(TENANT))
            tag = await conn.execute(
                "UPDATE public.collections SET status = 'active', owning_departments = ARRAY[$1]::uuid[]"
                " WHERE tender_id = $2 AND type = 'tender'",
                DEPARTMENT, TENDER,
            )
            if tag != "UPDATE 1":
                raise SystemExit(f"the tender collection was not opened ({tag})")
    finally:
        await conn.close()


async def seed(path: Path, tender: uuid.UUID) -> None:
    name = path.name
    company = tender == TENANT_WIDE_ID
    level = "TENANT_WIDE" if company else "TENDER"
    document = uuid.uuid5(TENANT, name if company else f"{tender}/{name}")
    version = uuid.uuid5(document, "1")  # an already indexed file is left as it is, even if edited
    text = path.read_text()
    sections = [s.strip().split("\n", 1) for s in text.split("## ") if s.strip()]
    settings = Settings()
    worker_dsn = settings.database_url.replace("ing_app_login", "ing_activity_login")
    pool = await create_pool(worker_dsn, "seed", settings)
    qdrant = AsyncQdrantClient(url=settings.qdrant_url, timeout=30)
    rg = RgClient(settings.rg_base_url, 30.0)
    gateway = GatewayClient(os.environ["GATEWAY_BASE_URL"], "/v1/embeddings", 120.0)
    runner = PgTxRunner(pool)
    try:
        out = await rg.resolve(TENANT, tender)
        if not isinstance(out, Placed):
            raise SystemExit(f"R&G did not place the collection: {out}")
        p = out.placement
        embedded = await gateway.embed(TENANT, [f"{h}\n{body}" for h, body in sections], payer="tenant")
        vectors = getattr(embedded, "vectors", None)
        if not vectors:
            raise SystemExit(f"the gateway did not embed: {embedded}")

        async def add_version(tx) -> None:  # type: ignore[no-untyped-def]
            await tx.execute(
                "INSERT INTO ingestion.document_version (document_version_id, tenant_id, tender_id, document_id,"
                " version_number, object_key, object_version_id, wrapped_data_key, data_key_version, media_type,"
                " size_bytes, sha256, document_role, role_confidence, role_set_by_person, role_version,"
                " tender_restricted, is_replacement, state, collection_id, physical_collection, shard_key,"
                " knowledge_level) VALUES ($1,$2,$10,$3,1,$9,'1','seed',1,'text/markdown',$4,"
                " $5,'specification',1.0,true,1,false,false,'parsing'::ingestion.version_state,$6,$7,$8,"
                " $11) ON CONFLICT (document_version_id) DO NOTHING",
                version, TENANT, document, len(text), "0" * 64, p.collection_id, p.physical_collection, p.shard_key,
                f"seed/{name}",
                None if company else tender,
                level,
            )

        await runner.run(TENANT, add_version)
        chunks = [
            Chunk(
                document_version_id=version, chunk_ordinal=i, index_generation=p.active_index_generation,
                collection_id=p.collection_id, tenant_id=TENANT, tender_id=tender, document_id=document,
                document_version=1, knowledge_level=level, language="en", script_direction="ltr",
                document_role="specification", document_title=name, text=f"{heading}\n{body}",
                lane="text", parser_id="seed", parser_version="1", chunker_version="1",
                embedding_model_version=getattr(embedded, "model", None) or "nomic-embed-text",
                profile_version="1", profile_ingestion_version="1", language_config_version="1",
                vector=tuple(vectors[i]), heading_path=(heading,), page_number=1,
            )
            for i, (heading, body) in enumerate(sections)
        ]
        stage = StoreStage(
            runner, PgVersions(), PgChunks(), QdrantIndex(qdrant), rg, PgOutbox(), PgIntents(), PgRoles()
        )
        result = await stage.run(TENANT, version, chunks, dimension=len(vectors[0]), role_version=1)
        print(f"{level} {name}: {len(chunks)} chunks (dimension {len(vectors[0])}) in collection {p.collection_id}")
        print(f"committed={result.committed}")
    finally:
        await gateway.aclose()
        await rg.aclose()
        await qdrant.close()
        await pool.drain_and_close()


async def main() -> None:
    for path in sorted(Path(__file__).parent.glob("sample-*.md")):
        await seed(path, TENANT_WIDE_ID)
        await seed(path, TENDER)
    await open_tender_collection()


asyncio.run(main())
