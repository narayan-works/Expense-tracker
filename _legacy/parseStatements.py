import pdfplumber
import re
import pandas as pd
import os

def extractTransactions(pdfPath):
    transactions = []
    with pdfplumber.open(pdfPath) as pdf:
        for page in pdf.pages:
            text = page.extract_text()
            lines = text.split('\n')

            for i, line in enumerate(lines):
                # Match lines that start with a date like 04/21
                if re.match(r'\d{2}/\d{2}', line):
                    parts = line.split()
                    try:
                        date = parts[0]
                        description = ' '.join(parts[1:-2])
                        amount = parts[-2].replace('$', '').replace(',', '')
                        balance = parts[-1].replace('$', '').replace(',', '')

                        transactions.append({
                            "date": date,
                            "description": description,
                            "amount": float(amount),
                            "balance": float(balance),
                            "account": "checking" if "3066" in pdfPath else "savings",
                            "sourceFile": os.path.basename(pdfPath)
                        })
                    except:
                        pass  # Ignore lines that don’t conform

    return transactions

def parseAllPdfs(folderPath, outputCsvPath):
    allTransactions = []
    for fileName in os.listdir(folderPath):
        if fileName.endswith(".pdf"):
            fullPath = os.path.join(folderPath, fileName)
            fileTransactions = extractTransactions(fullPath)
            allTransactions.extend(fileTransactions)

    df = pd.DataFrame(allTransactions)
    df.to_csv(outputCsvPath, index=False)
    print(f"✅ Transactions saved to {outputCsvPath}")

# Example usage
parseAllPdfs("statements", "output/transactions.csv")
