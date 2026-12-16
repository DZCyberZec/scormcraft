"""Chiama uno strumento del server MCP reale `scormcraft mcp` (apps/cli/src/mcp.rs) e stampa il testo della risposta.

Uso: python3 -I mcp_chiama.py <binario-scormcraft> <strumento> '<argomenti JSON>'
Esempio: ... course_import '{"path": "/tmp/x/corso", "source": "/tmp/f.zip"}'
Esce con 1 se la risposta è un errore.
"""
import json, subprocess, sys

binario, nome, argomenti = sys.argv[1], sys.argv[2], json.loads(sys.argv[3])
righe = [
    {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2024-11-05"}},
    {"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {"name": nome, "arguments": argomenti}},
]
p = subprocess.run([binario, "mcp"], input="".join(json.dumps(r) + "\n" for r in righe), capture_output=True, text=True, timeout=1800)
risposte = [json.loads(l) for l in p.stdout.splitlines() if l.strip()]
r = next(x for x in risposte if x.get("id") == 2)
if "error" in r:
    print(r["error"]); sys.exit(1)
print(r["result"]["content"][0]["text"])
sys.exit(1 if r["result"].get("isError") else 0)
