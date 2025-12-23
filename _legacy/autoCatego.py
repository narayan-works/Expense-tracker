import pandas as pd
import ollama
import json, re

MODEL_NAME = "mistral"
BATCH_SIZE = 5

SYSTEM_PROMPT = (
    "You are a financial assistant that classifies transactions into one of the following categories:\n"
    "- food\n- transport\n- groceries\n- shopping\n- subscriptions\n- income\n- transfer\n- friends\n- uncategorized\n\n"
    "Each transaction has a description and amount. Return a JSON array of category names, in order, "
    "e.g. [\"food\",\"income\",\"shopping\"]. No extra text or explanation—JUST the JSON array."
)

def buildPrompt(descriptions, amounts):
    taskBlock = "[\n"
    for desc, amt in zip(descriptions, amounts):
        taskBlock += f"  {{\"description\": \"{desc}\", \"amount\": {amt}}},\n"
    taskBlock = taskBlock.rstrip(",\n") + "\n]\n"
    return taskBlock

def runBatchCategorization(descriptions, amounts):
    userPrompt = buildPrompt(descriptions, amounts)
    response = ollama.chat(model=MODEL_NAME, messages=[
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user",   "content": userPrompt}
    ])

    raw = response["message"]["content"].strip()
    try:
        categories = json.loads(raw)
    except json.JSONDecodeError:
        m = re.search(r"\[.*\]", raw, re.DOTALL)
        if not m:
            raise ValueError(f"No JSON array found in model output:\n{raw}")
        categories = json.loads(m.group(0))

    if not isinstance(categories, list) or len(categories) != len(descriptions):
        print(f"❌ JSON length mismatch: expected {len(descriptions)}, got {len(categories)}")
        categories = ["uncategorized"] * len(descriptions)

    return [c.lower() for c in categories]

def categorizeAll(df):
    descs = df['description'].tolist()
    amts  = df['amount'].tolist()
    cats  = []
    for i in range(0, len(df), BATCH_SIZE):
        batchDesc = descs[i:i+BATCH_SIZE]
        batchAmt  = amts[i:i+BATCH_SIZE]
        print(f"🌀 Processing rows {i+1}-{i+len(batchDesc)}")
        try:
            batchCats = runBatchCategorization(batchDesc, batchAmt)
        except Exception as e:
            print(f"❌ Batch error: {e}")
            batchCats = ["uncategorized"] * len(batchDesc)
        cats.extend(batchCats)
    df['category'] = cats[:len(df)]
    return df

if __name__ == "__main__":
    df = pd.read_csv("output/transactions.csv")
    dfTagged = categorizeAll(df)
    dfTagged.to_csv("output/transactions_tagged.csv", index=False)
    print("✅ Done!")
