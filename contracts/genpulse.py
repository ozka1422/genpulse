# { "Depends": "py-genlayer:test" }

from genlayer import *
import json


class GenPulse(gl.Contract):
    markets: TreeMap[u256, str]
    market_count: u256

    def __init__(self):
        self.market_count = u256(0)

    @gl.public.write
    def create_market(self, question: str, source_url: str) -> int:
        market_id = self.market_count
        market_data = {
            "id": int(market_id),
            "question": question,
            "source_url": source_url,
            "yes_pool": 0,
            "no_pool": 0,
            "resolved": False,
            "outcome": "PENDING"
        }
        self.markets[market_id] = json.dumps(market_data)
        self.market_count = u256(int(market_id) + 1)
        return int(market_id)

    @gl.public.write
    def place_bet(self, market_id: int, side: str, amount: int) -> str:
        mid = u256(market_id)
        if mid not in self.markets:
            raise Exception("Market does not exist")

        data = json.loads(self.markets[mid])
        if data["resolved"]:
            raise Exception("Market already resolved")

        choice = side.upper()
        if choice == "YES":
            data["yes_pool"] += amount
        elif choice == "NO":
            data["no_pool"] += amount
        else:
            raise Exception("Invalid side: choose YES or NO")

        self.markets[mid] = json.dumps(data)
        return f"Bet placed on {choice} for market {market_id}"

    @gl.public.write
    def resolve_market(self, market_id: int) -> str:
        mid = u256(market_id)
        if mid not in self.markets:
            raise Exception("Market does not exist")

        data = json.loads(self.markets[mid])
        if data["resolved"]:
            return data["outcome"]

        question = data["question"]
        url = data["source_url"]

        def evaluate_outcome() -> str:
            web_content = gl.get_webpage(url, mode="text")
            prompt = f"""
            You are an objective prediction market resolver.
            Question: {question}
            Web Source Content:
            {web_content[:4000]}

            Based strictly on the web source content above, has the event occurred and is the answer YES or NO?
            Respond with ONLY one word: YES, NO, or UNRESOLVED.
            """
            result = gl.exec_prompt(prompt).strip().upper()
            if "YES" in result:
                return "YES"
            if "NO" in result:
                return "NO"
            return "UNRESOLVED"

        final_outcome = gl.eq_principle_prompt_comparative(
            evaluate_outcome,
            "The outputs must match the exact outcome label (YES, NO, or UNRESOLVED)."
        )

        if final_outcome in ["YES", "NO"]:
            data["resolved"] = True
            data["outcome"] = final_outcome
            self.markets[mid] = json.dumps(data)

        return final_outcome

    @gl.public.view
    def get_market(self, market_id: int) -> str:
        mid = u256(market_id)
        if mid not in self.markets:
            return "{}"
        return self.markets[mid]

    @gl.public.view
    def get_market_count(self) -> int:
        return int(self.market_count)
