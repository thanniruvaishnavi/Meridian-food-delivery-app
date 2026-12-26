import chromadb
import httpx
from app.config import settings

KNOWLEDGE_BASE = [
    {"id": "policy_missing_item", "text": "Missing Item Policy: If a customer reports a missing item, verify the order details. For confirmed missing items, issue a full refund for the missing item within 24 hours or offer redelivery if feasible.", "category": "missing_item"},
    {"id": "policy_refund", "text": "Refund Policy: Refunds are processed within 3-5 business days. Full refunds for cancelled orders, partial refunds for quality issues. Refunds credited to original payment method.", "category": "refund_request"},
    {"id": "policy_late_delivery", "text": "Late Delivery Policy: If delivery exceeds estimated time by more than 30 minutes, customer is eligible for a 20% discount on next order. If food arrives cold or spoiled, full refund is issued.", "category": "late_delivery"},
    {"id": "policy_wrong_order", "text": "Wrong Order Policy: Verify through photos if possible. Issue full refund for confirmed wrong orders. Customer can keep incorrect items. Reorder processed at no extra charge.", "category": "wrong_order"},
    {"id": "policy_cancelled", "text": "Cancellation Policy: Free cancellation within 2 minutes of placing order. If restaurant has started preparing, 50% cancellation fee applies. Full refund for restaurant-initiated cancellations.", "category": "order_cancelled"},
    {"id": "faq_track_order", "text": "Track your order: Use the Order Tracker in the app to see real-time location of your delivery partner. Status updates: Pending > Confirmed > Preparing > Assigned > Picked Up > Delivered.", "category": "other"},
    {"id": "faq_contact_partner", "text": "To contact your delivery partner: Once order is assigned, you can call your delivery partner directly through the app. Phone number is visible after order is picked up.", "category": "other"},
    {"id": "policy_quality", "text": "Food Quality Policy: If food quality is unsatisfactory, upload a photo within 1 hour of delivery. Eligible for 50% refund or replacement. Restaurant is notified to improve quality standards.", "category": "quality_issue"},
    {"id": "policy_partner_issue", "text": "Delivery Partner Issue Policy: Report unprofessional behavior immediately. Partner accounts are reviewed and suspended if multiple complaints received. Full refund if delivery partner fails to deliver.", "category": "delivery_partner_issue"},
]

AUTO_RESOLVABLE_CATEGORIES = ["missing_item", "refund_request", "late_delivery", "wrong_order"]

FALLBACK_RESPONSES = {
    "missing_item": "I'm sorry to hear about your missing item! We've flagged your order for review. A full refund for the missing item will be processed within 24 hours to your original payment method. You'll receive a confirmation email shortly.",
    "refund_request": "Your refund request has been received. Based on our policy, refunds are processed within 3-5 business days to your original payment method. We've initiated the review process for your order.",
    "late_delivery": "We sincerely apologize for the delayed delivery! As per our policy, you're eligible for a 20% discount on your next order. If your food arrived cold or unsatisfactory, please let us know and we'll issue a full refund.",
    "wrong_order": "We're very sorry you received the wrong order! We've flagged this with the restaurant. You're entitled to a full refund and you may keep the incorrect items. A replacement order can be processed at no extra charge.",
    "quality_issue": "We apologize for the quality issue with your food. Please take a photo within 1 hour of delivery and share it with us. You're eligible for a 50% refund or a full replacement. We've also notified the restaurant.",
    "order_cancelled": "Your cancellation has been noted. If cancelled within 2 minutes of placing, you'll receive a full refund. If the restaurant had already started preparing, a 50% fee may apply. Refunds are processed within 3-5 business days.",
    "delivery_partner_issue": "We take delivery partner conduct very seriously. Your report has been flagged for immediate review. The partner's account will be investigated. If delivery failed, you'll receive a full refund within 24 hours.",
    "other": "Thank you for reaching out to Meridian Support. Your concern has been logged and our team will review it. For urgent issues, please use the Escalate button to reach a human agent directly. We typically respond within 2-4 hours.",
}

class RAGService:
    def __init__(self):
        self._client = None
        self.collection_name = "meridian_knowledge_base"
        self.collection = None
        self._initialized = False

    def _get_client(self):
        if self._client is None:
            try:
                self._client = chromadb.HttpClient(
                    host=settings.CHROMA_HOST,
                    port=int(settings.CHROMA_PORT),
                    tenant="default_tenant",
                    database="default_database"
                )
            except Exception:
                self._client = chromadb.HttpClient(
                    host=settings.CHROMA_HOST,
                    port=int(settings.CHROMA_PORT)
                )
        return self._client

    async def initialize(self):
        """Try to connect to ChromaDB. Non-fatal if unavailable."""
        import asyncio
        for attempt in range(3):
            try:
                client = self._get_client()
                self.collection = client.get_or_create_collection(
                    name=self.collection_name,
                    metadata={"hnsw:space": "cosine"}
                )
                if self.collection.count() == 0:
                    await self._seed_knowledge_base()
                self._initialized = True
                print(f"✅ ChromaDB connected — {self.collection.count()} documents in knowledge base")
                return
            except Exception as e:
                if attempt < 2:
                    await asyncio.sleep(2)
                else:
                    print(f"⚠️  ChromaDB unavailable ({e}). RAG will use policy-based fallback responses.")
                    self.collection = None
                    self._initialized = False

    async def _get_embedding(self, text: str) -> list[float]:
        """Get embedding from Mistral. Returns dummy if no API key."""
        api_key = settings.MISTRAL_API_KEY
        if not api_key or api_key in ("your-mistral-api-key", ""):
            return [0.0] * 1024

        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                response = await client.post(
                    "https://api.mistral.ai/v1/embeddings",
                    headers={"Authorization": f"Bearer {api_key}"},
                    json={"model": settings.MISTRAL_EMBED_MODEL, "input": [text]}
                )
                response.raise_for_status()
                return response.json()["data"][0]["embedding"]
        except Exception as e:
            print(f"⚠️  Embedding failed: {e}")
            return [0.0] * 1024

    async def _seed_knowledge_base(self):
        """Seed ChromaDB with policy documents."""
        try:
            for entry in KNOWLEDGE_BASE:
                embedding = await self._get_embedding(entry["text"])
                self.collection.add(
                    ids=[entry["id"]],
                    embeddings=[embedding],
                    documents=[entry["text"]],
                    metadatas=[{"category": entry["category"]}]
                )
            print(f"✅ Seeded {len(KNOWLEDGE_BASE)} policy documents into ChromaDB")
        except Exception as e:
            print(f"⚠️  Seeding failed: {e}")

    async def classify_issue(self, issue_description: str) -> str:
        """Classify issue using Mistral. Falls back to keyword matching."""
        api_key = settings.MISTRAL_API_KEY
        if not api_key or api_key in ("your-mistral-api-key", ""):
            return self._keyword_classify(issue_description)

        try:
            prompt = (
                "Classify this customer support issue into exactly one category.\n"
                "Categories: missing_item, wrong_order, late_delivery, refund_request, "
                "order_cancelled, quality_issue, delivery_partner_issue, other\n"
                f"Issue: {issue_description}\n"
                "Respond with ONLY the category name, nothing else."
            )
            response = await self._call_llm(prompt, max_tokens=20)
            category = response.strip().lower().strip(".")
            valid = ["missing_item", "wrong_order", "late_delivery", "refund_request",
                     "order_cancelled", "quality_issue", "delivery_partner_issue", "other"]
            return category if category in valid else self._keyword_classify(issue_description)
        except Exception as e:
            print(f"⚠️  Classification failed: {e}")
            return self._keyword_classify(issue_description)

    def _keyword_classify(self, text: str) -> str:
        """Simple keyword-based classification fallback."""
        text_lower = text.lower()
        if any(w in text_lower for w in ["missing", "not received", "didn't get", "not in"]):
            return "missing_item"
        if any(w in text_lower for w in ["wrong", "different", "incorrect", "not what"]):
            return "wrong_order"
        if any(w in text_lower for w in ["late", "delayed", "slow", "taking too long", "cold"]):
            return "late_delivery"
        if any(w in text_lower for w in ["refund", "money back", "charge", "payment"]):
            return "refund_request"
        if any(w in text_lower for w in ["cancel", "cancelled"]):
            return "order_cancelled"
        if any(w in text_lower for w in ["quality", "bad", "stale", "spoiled", "taste"]):
            return "quality_issue"
        if any(w in text_lower for w in ["driver", "partner", "delivery person", "rude"]):
            return "delivery_partner_issue"
        return "other"

    async def retrieve_context(self, query: str, n_results: int = 3) -> list[str]:
        """Retrieve relevant policy documents from ChromaDB."""
        if not self.collection:
            return []
        try:
            query_embedding = await self._get_embedding(query)
            results = self.collection.query(
                query_embeddings=[query_embedding],
                n_results=min(n_results, self.collection.count())
            )
            return results["documents"][0] if results["documents"] else []
        except Exception as e:
            print(f"⚠️  Retrieval failed: {e}")
            return []

    async def generate_response(
        self,
        issue_description: str,
        category: str,
        context_docs: list[str],
        order_info: dict | None = None
    ) -> tuple[str, bool]:
        """Generate AI response. Falls back to policy-based response."""
        api_key = settings.MISTRAL_API_KEY
        if not api_key or api_key in ("your-mistral-api-key", ""):
            fallback = FALLBACK_RESPONSES.get(category, FALLBACK_RESPONSES["other"])
            auto_resolved = category in AUTO_RESOLVABLE_CATEGORIES
            return fallback, auto_resolved

        try:
            context = "\n".join(context_docs) if context_docs else "Use general Meridian support policies."
            order_context = f"\nOrder details: {order_info}" if order_info else ""

            prompt = (
                "You are Meridian's intelligent customer support AI. Help resolve this customer issue.\n\n"
                f"Customer Issue: {issue_description}\n"
                f"Issue Category: {category}\n"
                f"{order_context}\n\n"
                f"Relevant Policies:\n{context}\n\n"
                "Provide a helpful, empathetic response that:\n"
                "1. Acknowledges the customer's issue\n"
                "2. Explains what action will be taken based on our policies\n"
                "3. Gives a clear resolution timeline\n"
                "4. Is concise (3-4 sentences max)\n\n"
                "End your response with exactly: [AUTO_RESOLVE: YES] or [AUTO_RESOLVE: NO]"
            )

            response_text = await self._call_llm(prompt)
            auto_resolved = "[AUTO_RESOLVE: YES]" in response_text
            clean_response = (
                response_text
                .replace("[AUTO_RESOLVE: YES]", "")
                .replace("[AUTO_RESOLVE: NO]", "")
                .strip()
            )

            if not clean_response:
                raise ValueError("Empty response from LLM")

            return clean_response, auto_resolved

        except Exception as e:
            print(f"⚠️  LLM generation failed: {e}. Using policy fallback.")
            fallback = FALLBACK_RESPONSES.get(category, FALLBACK_RESPONSES["other"])
            auto_resolved = category in AUTO_RESOLVABLE_CATEGORIES
            return fallback, auto_resolved

    async def process_support_ticket(self, issue_description: str, order_info: dict | None = None) -> dict:
        """Main pipeline: classify → retrieve → generate. Always returns a valid response."""
        try:
            category = await self.classify_issue(issue_description)
            context_docs = await self.retrieve_context(issue_description)
            response_text, auto_resolved = await self.generate_response(
                issue_description, category, context_docs, order_info
            )
            escalation_required = not auto_resolved and category not in AUTO_RESOLVABLE_CATEGORIES

            return {
                "category": category,
                "rag_response": response_text,
                "auto_resolved": auto_resolved,
                "escalation_required": escalation_required,
            }
        except Exception as e:
            print(f"❌ RAG pipeline failed completely: {e}")
            # Last-resort fallback — never let the endpoint crash
            return {
                "category": "other",
                "rag_response": "Thank you for contacting Meridian Support. Your issue has been recorded and our team will review it. For immediate assistance, please click 'Escalate' to speak with a human agent.",
                "auto_resolved": False,
                "escalation_required": True,
            }

    async def _call_llm(self, prompt: str, max_tokens: int = 300) -> str:
        """Call Mistral LLM API with proper timeout and error handling."""
        async with httpx.AsyncClient(timeout=25.0) as client:
            response = await client.post(
                "https://api.mistral.ai/v1/chat/completions",
                headers={"Authorization": f"Bearer {settings.MISTRAL_API_KEY}"},
                json={
                    "model": settings.MISTRAL_MODEL,
                    "messages": [{"role": "user", "content": prompt}],
                    "max_tokens": max_tokens,
                    "temperature": 0.3,
                }
            )
            response.raise_for_status()
            return response.json()["choices"][0]["message"]["content"]


rag_service = RAGService()
