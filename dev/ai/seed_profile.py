"""Local development only: put a Domain Profile in R&G's cache, so it can draft without tender-service.

R&G refuses to draft under its fallback profile. This stores that same platform default profile, with R&G's
own cache code, under the made-up domain "local-dev", as if Tender had served it, with one change: its sufficiency threshold
is off. A rewrite searches with the instruction and the passage together, which the small local reranker scores
below the real threshold, so every rewrite would be refused. The answer is still verified and rated. It runs inside the
retrieval-generation container and lasts 30 days, or until Valkey is recreated:

    docker compose exec -T retrieval-generation python - < dev/ai/seed_profile.py
"""

import asyncio
import uuid
from dataclasses import replace

from rag.domain.packs.profile import PLATFORM_DEFAULT_BUNDLE
from rag.domain.retrieval.sufficiency import SufficiencyThreshold
from rag.infrastructure.cache.valkey import ValkeyCache
from rag.infrastructure.config import Settings
from rag.infrastructure.tender.packs import ValkeyPackCache

TENANT = uuid.UUID("7ca648b2-b432-4744-884c-35fd556a310c")
# Local only. The reranker here returns raw scores (about -11 to 8), so the floor is below any of them.
ANY_PASSAGE = SufficiencyThreshold(min_top_score=-100.0, min_chunks=1, chunk_score_floor=-100.0)


def local_bundle():
    profile = PLATFORM_DEFAULT_BUNDLE.domain_profile
    section = replace(profile.default_profile, sufficiency=ANY_PASSAGE)
    return replace(PLATFORM_DEFAULT_BUNDLE, domain_profile=replace(profile, default_profile=section))


async def main() -> None:
    cache = ValkeyCache(Settings().valkey_url)
    packs = ValkeyPackCache(cache, ttl_seconds=30 * 24 * 3600)
    await packs.put(TENANT, "local-dev", None, local_bundle())
    stored = await packs.get(TENANT, "local-dev", None)
    print("profile stored" if stored else "profile NOT stored")


asyncio.run(main())
