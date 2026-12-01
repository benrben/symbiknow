# Shared base + adapters (not built)

Pointer and change already look like they could share a ModernBERT-style base; Eyes is a different UltraBERT embedder.

What it would take:
1. Retrain all three as one shared base plus three small adapters (or Eyes separate, pointer/change shared).
2. Re-embed every stored document (Eyes vectors would change).
3. Ship a new model pack and bump the Eyes model id so old vectors are treated as stale.

With `SYMBIKNOW_SENSES_RESIDENT=one` this saves almost no extra RAM (only one model is resident anyway). It mainly shortens swap time when switching senses. Deferred.
